# elevate prep: examination state machine

Status: proposal, 2026-12-30. Scope: attempt lifecycle, autosave, deadlines and finalization.
Tables are in [DATABASE.md](DATABASE.md); request transport is in [system-architecture.md](system-architecture.md).

Labels: **VERIFIED** facts carry a source URL checked 2026-12-30; **UNVERIFIED** means not checked against a primary
source; everything else is a recommendation or an assumption (normative wording below is a recommendation).

## 1. Principles

1. The server owns time, accepted answers and scoring (DIRECTIVE section 9). The client clock is display only.
2. Every accepted write is idempotent and totally ordered per attempt by a server-issued lease epoch plus a client
   sequence number.
3. No answer is lost on the client before the server acknowledges its op id; no duplicate op changes state twice.
4. Finalization is a single transaction that both stops accepting writes and produces the result, so an attempt can
   never be stuck "submitted but unscored".
5. Expiry is enforced lazily on every request and proactively by a sweeper. Both call the same `finalize` function.

## 2. States

| Status | Meaning | Writes accepted | Terminal |
|---|---|---|---|
| `in_progress` | A section is active; one `attempt_sections` row has `completed_at IS NULL` | yes, before `deadline_at` | no |
| `section_break` | Between sections; `break_ends_at` is set | answer writes rejected (`rejected_closed`); attach allowed | no |
| `suspended` | Admin pause; `paused_at` set, audited | rejected (`rejected_closed`) | no |
| `submitted` | Finished by candidate, timeout or admin; `submitted_at` and `results` row set in same tx | rejected (`rejected_closed`) | yes |
| `invalidated` | Admin voided attempt; excluded from analytics; audited | rejected (`rejected_closed`) | yes |

There is no separate `scored` state: scoring is deterministic arithmetic over at most 64 answers (30 Math + 33 Critical
Thinking + 1 open, DIRECTIVE section 9), so it runs inside the submit/finalize transaction. An open-ended review is a
later `attempt_reviews` row and never changes the numeric score.

## 3. Transitions

| From | Trigger | To | Side effects |
|---|---|---|---|
| (none) | `startAttempt` (ownership + entitlement) | `in_progress` | consume credit, insert attempt, insert section 1 row, issue resume token, event `started` |
| `in_progress` | Section deadline or candidate submits section, another section remains | `section_break` if `break_after_seconds > 0`, else `in_progress` | close section row; insert next section row with `started_at` = now on submit, or the expired `deadline_at` on timeout (plus any break), and fixed `deadline_at` |
| `in_progress` | Section deadline or candidate submits section, no section remains | `submitted` | close section, score, insert `results`, submit_reason `candidate` or `timeout` |
| `in_progress` | `submitAttempt` from candidate | `submitted` | same finalize path, reason `candidate` |
| `section_break` | `break_ends_at` reached (on request or sweeper) | `in_progress` (next section starts at `break_ends_at`) or `submitted` | next section row already exists or is created at transition |
| `in_progress`, `section_break` | Admin `suspend` | `suspended` | audit log, event `suspended` |
| `suspended` | Admin `resume` | prior status | add pause duration to every open section `deadline_at` and to `break_ends_at`; audit log |
| any non-terminal | Admin `invalidate(reason)` | `invalidated` | audit log; `results` left or marked invalid by `invalidated_at`, never silently deleted |
| terminal | duplicate submit or late write | unchanged | return existing result or `rejected_closed`; no side effects |

Assumption to confirm: sections are forward-only and a break, if configured, consumes real time (the clock for the next
section starts at the fixed break end, not when the candidate returns). This prevents extra time from disconnecting.

## 4. Server deadline

- Section `started_at` and `deadline_at` are set by SQL `now()` in the start/advance transaction. No client timestamp is
  stored as authoritative.
- Check inside the locked write transaction: `clock_timestamp() >= deadline_at` (or overall deadline, which is the last
  section deadline). `clock_timestamp()` is used rather than `now()` because `now()` is the transaction start time and a
  transaction may wait on the row lock; both functions are VERIFIED in PostgreSQL:
  https://www.postgresql.org/docs/current/functions-datetime.html
- If the deadline has passed, the transaction makes **no** answer change, runs `finalize(reason='timeout')` for the
  attempt and returns `{ outcome: 'deadline_passed', deadlineAt, resultHref }`. Ops in that request are recorded in
  `attempt_events` as `rejected_expired` (or not at all; recording them aids support and dispute handling).
- Admin time extension: `UPDATE attempt_sections SET deadline_at = deadline_at + interval` plus
  `attempts.time_extension_seconds`, audited, allowed only while non-terminal and before the current deadline.
- Because `started_at` is always set from SQL time, client clock skew cannot shorten or extend the exam.

## 5. Lease and resume token

- On start or attach the server generates a random 256-bit resume token, stores only its SHA-256 hash in
  `attempts.lease_token_hash`, increments `lease_epoch`, stores the max `last_client_seq`, and returns the raw token over
  HTTPS. Only its hash is persisted; the token is sent on every exam write (header or server-function input).
- Middleware resolves the Better Auth session (`auth.api.getSession({ headers })`; VERIFIED:
  https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/faq.mdx), then the exam service
  checks `attempt.user_id = session.user.id` in the locked row.
- Attach/reattach is explicit: if the token matches, the same lease continues; a new attach (new device/tab) bumps
  `lease_epoch`, returns a fresh token and invalidates older leases. Writes from an old epoch get
  `rejected_lease` (HTTP 409) with current server state; that tab goes read-only and shows "active in another tab".
- Why a lease at all: ownership alone lets two open tabs interleave seq numbers; the epoch makes the newest tab the only
  writer and gives the old tab a clear signal instead of silent stale writes.
- Recommendation: hash the token with SHA-256. A 256-bit random token needs no slow password KDF; this is design
  rationale, not an external claim.

## 6. Autosave protocol

Client (browser):

1. On any answer/flag/strike change, write the op to an IndexedDB outbox (`attemptId`, `opId` UUID v4, `clientSeq`,
   answer payload) **before** any network call. IndexedDB is the local persistence required by DIRECTIVE section 9.
   Keep a local projection of answers for instant reload rendering, clearly marked unconfirmed until acked.
2. Flush batch when: 800 ms after the last change (recommended debounce), at most 5 s after the first unflushed change,
   on blur, on `visibilitychange` hidden, on route leave, and on reconnect. Batch cap: 100 ops or 256 KB (Zod enforced).
3. Send `saveAnswers({ attemptId, leaseToken, ops: [{ opId, clientSeq, sectionPosition, questionPosition, kind,
   selectedLabel?, openText?, flagged?, eliminated? }] })` as a POST server function.
4. Apply per-op acks: remove acked ops and earlier ops from the outbox; keep retrying the rest. Retry with exponential
   backoff (1 s, 2 s, 4 s, ... cap 15 s) with jitter, same `opId` and same `clientSeq`; never generate a new op id for a
   retry. Retry while online and on `visibilitychange` to visible.
5. Response also returns `serverNow`, `deadlineAt`, the current section snapshot and `lastClientSeq`, so the client can
   correct its timer and detect it has fallen behind.

Server (`saveAnswers` transaction, READ COMMITTED default; VERIFIED:
https://www.postgresql.org/docs/current/transaction-iso.html):

```sql
BEGIN;
SELECT * FROM attempts WHERE id = $1 FOR UPDATE;          -- serialises writers per attempt only
-- checks: owner (from session), status, lease_epoch + token hash, deadline
-- for each op in clientSeq order:
--   INSERT INTO attempt_events (attempt_id, op_id, ...) ... ON CONFLICT (attempt_id, op_id) DO NOTHING RETURNING id
--   if conflict and stored outcome is applied/stale/rejected_expired -> replay it; otherwise re-evaluate and update
--   if clientSeq <= attempt.last_client_seq -> outcome 'stale' (or idempotent replay by op_id)
--   if now >= deadline -> finalize('timeout'), reject remaining ops 'rejected_expired'
--   upsert attempt_answers only when op.clientSeq > existing row.client_seq; set server_rev = server_rev + 1
--   attempt.last_client_seq = greatest(last_client_seq, op.clientSeq)
COMMIT;
```

`FOR UPDATE` and the READ COMMITTED re-evaluation rules are VERIFIED:
https://www.postgresql.org/docs/current/sql-select.html and the isolation page above. Only one attempt row is locked, so
1,000 concurrent candidates never block each other.

Outcomes returned per op: `applied` (with `serverRev`), `stale` (with current server value), `rejected_closed`,
`rejected_lease`, `rejected_expired`. `attempt_events` keeps one row per `(attempt_id, op_id)` forever (retention
UNVERIFIED), so a retried request after a lost response returns the original outcome.

## 7. Stale-write rejection and conflict reconciliation

- Ordering key is `(lease_epoch, client_seq)`. A write from an older epoch is `rejected_lease` regardless of seq.
- Within the current epoch, an op with `clientSeq <= attempt.last_client_seq` that is not a known `opId` is `stale`.
  A lower seq can never overwrite a newer answer; the server returns the stored answer so the client can converge.
- A known `opId` with a final outcome (`applied`, `stale`, `rejected_expired`) returns it unchanged, even if seq now
  looks stale (idempotent replay, protects retries). `rejected_lease` and `rejected_closed` are not final (the client
  can re-attach, or a suspended attempt can resume): a retry is evaluated again and the event row is updated.
- Gaps are allowed: if ops 5 and 7 arrive without 6, 7 is applied and `last_client_seq = 7`; when 6 arrives later it is
  `stale` (7 was the candidate's later intent). This is the conflict policy: **last accepted server sequence wins**;
  the server never merges two answers. The losing tab's op is dropped and the UI shows the server value.
- Legal values are validated before sequence checks: MCQ label must be one of that question version's option labels,
  open text length ≤ 20,000 characters, question must belong to the attempt's exam version and section. Invalid ops are
  rejected as a whole request (Zod) or per op (recorded outcome); never partially applied outside a transaction. The
  whole batch commits or rolls back together.
- Server never trusts `clientSeq` for time or authorization; it only orders intents.

## 8. Submission

- `submitAttempt` is the same finalize path as expiry, with reason `candidate`. It may carry a final batch; ops are
  applied only if the server checks pass first (status, lease, deadline), so a submit arriving after the deadline
  finalizes with reason `timeout`, not `candidate`, and does not apply the batch.
- The transaction: lock attempt; verify owner, lease, non-terminal; if section active and ops valid apply them; close
  open sections (`completed_at = now()`, `completed_reason`); compute scores from `attempt_answers` joined to the
  immutable `exam_version_id` question sets; `INSERT ... ON CONFLICT (attempt_id) DO NOTHING` into `results`; set
  `submitted_at`, `submit_reason`, `scored_at`; insert outbox job rows; commit.
- Repeating submit is safe: if already `submitted`, return the existing result (200) with no new writes and no new
  outbox jobs. If `invalidated`, return 410-style "invalidated" status.
- Scoring (DIRECTIVE section 9): Math % = correct Math MCQs / 30; Critical Thinking % = correct CT MCQs / 33; combined
  = average of the two; open-ended excluded from numeric result. All labelled unofficial practice performance.
  `scored_at` equals `submitted_at` in practice; both are kept so a future scoring-version migration is traceable.

## 9. Finalization on expiry

Two triggers call one idempotent function:

1. **Lazy:** any request that locks an `in_progress`/`section_break` attempt and finds the deadline passed finalizes it
   in that transaction. This covers the candidate who submits late or refreshes after time is up.
2. **Sweeper:** a worker job (every 10–15 s) selects attempts with an open `attempt_sections` row whose `deadline_at` is
   in the past, using the partial index and `FOR UPDATE SKIP LOCKED` (VERIFIED SQL:
   https://www.postgresql.org/docs/current/sql-select.html), then calls `finalize` per attempt in its own short
   transaction. `SKIP LOCKED` means a worker never waits on a candidate's active write. Covers candidates who closed
   the browser and never return.

`finalize(attemptId, reason)` algorithm: lock attempt row; if status is terminal, return existing result; if status is
`suspended`, do not auto-finalize (admin decision); if `section_break`, check `break_ends_at` (expiry of the last
section still finalizes); otherwise close sections, score, insert `results` with `ON CONFLICT DO NOTHING`, set
`submitted`, commit. The job is re-runnable: the status check and the `results` primary key make double execution
harmless.

No separate "deadline queue" is required in PostgreSQL: the partial index on `attempt_sections(deadline_at)` is the
queue. This is why Redis delayed jobs are not needed at this scale (recommendation).

## 10. Network interruption and reload

- Offline: outbox keeps ops in IndexedDB; UI shows "saving… / offline, will retry" (save-state indicator, DIRECTIVE
  section 9). No guarantee of offline operation beyond queued writes; do not claim otherwise.
- Reload with pending ops: on mount, call `attach`/`resume`, receive server snapshot and `lastClientSeq`, replay
  outbox ops with their original `opId`/`clientSeq`. Server acknowledges applied ops or returns stale with server
  values, then the client reconciles.
- Lost response after commit: retry hits `(attempt_id, op_id)` conflict and returns the recorded `applied` outcome;
  the outbox clears.
- Deadline passed while offline: the next request returns `deadline_passed` and the result; unsent ops are recorded as
  `rejected_expired` and the client shows the submitted state from the server, not local edits.
- A second tab attaching bumps the lease; the old tab's writes get `rejected_lease` and it switches to read-only.

## 11. Verification

- Property tests on pure state-machine functions: no transition out of terminal states; stale/duplicate ops do not
  change answers; score arithmetic.
- Integration tests on real PostgreSQL: concurrent save vs submit, duplicate submit, retry after lost ack, save after
  deadline, sweeper racing lazy finalize, lease takeover, suspended not auto-finalized.
- Load test scenario: 1,000 attempts submit in a 10 s window plus sweeper; assert no duplicate results and p95 latency
  within targets set by the hosting/performance work (DIRECTIVE section 8). Do not claim capacity before this runs.

## Decisions recommended

1. Five statuses (`in_progress`, `section_break`, `suspended`, `submitted`, `invalidated`); scoring happens inside the
   submit/finalize transaction, so there is no intermediate `scored` state.
2. Server deadline from SQL `now()`/`clock_timestamp()`; reject late ops and finalize with reason `timeout`.
3. Lease epoch + hashed resume token per attach (newest tab wins) plus per-attempt monotonic `client_seq`.
4. Idempotency by `(attempt_id, op_id)` in `attempt_events`; retries reuse op ids; duplicates return recorded outcome.
5. Conflict policy: last accepted server sequence wins; stale ops return the stored server answer, no merging.
6. IndexedDB outbox with debounced batching and retry; server acks remove ops.
7. Finalization is lazy plus a `SKIP LOCKED` sweeper over the partial index; no Redis delayed queue.
8. Admin suspend freezes the clock by extending open deadlines on resume; invalidate is audited and terminal.

## Open questions

1. Are sections forward-only with a real-time break, as assumed here, or may candidates return to a section?
2. Should a candidate be able to submit a section early and skip remaining time, and does that end the whole attempt or
   only the section?
3. Retention period for `attempt_events` payloads (support vs privacy/minimisation), and whether identifiers inside
   payloads must be redacted on account deletion.
4. Is one open attempt per exam per user the rule, or should retakes be allowed before the first is submitted?
5. Should an admin-invalidated attempt keep its raw answers (for dispute) or be excluded from derived analytics only?
6. Confirm browser support matrix for IndexedDB and the target of 800 ms debounce / 5 s max wait under the load test.
