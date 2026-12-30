# elevate prep: database design

Status: proposal, 2026-12-30. PostgreSQL with Drizzle ORM and committed SQL migrations.
See [system-architecture.md](system-architecture.md) for module ownership and
[EXAM-STATE-MACHINE.md](EXAM-STATE-MACHINE.md) for how the exam tables are written.

Labels: **VERIFIED** facts carry a source URL; **UNVERIFIED** means not checked against a primary source.
Everything else is a design recommendation.

## 1. Conventions

- Primary keys: `uuid` generated in the database (`gen_random_uuid()`). Drizzle: `uuid().defaultRandom().primaryKey()`.
  VERIFIED: https://github.com/drizzle-team/drizzle-orm-docs/blob/main/src/content/docs/pg/indexes-constraints.mdx
- CHECK constraints via Drizzle `check(name, sql\`...\`)` in the table callback; partial indexes via `.where(sql\`...\`)`.
  VERIFIED: same URL.
- Timestamps: `timestamptz`, server-set with `now()`. Client clocks are never stored as authoritative time.
- Status columns: `text` plus a CHECK list (easier to migrate than PostgreSQL enums). Recommendation.
- Money: `bigint` in the smallest currency unit plus `currency char(3) CHECK (currency = 'KZT')`. Assumption: 1 KZT =
  100 tiyn (UNVERIFIED for the chosen payment provider). If the provider reports whole tenge, store whole tenge and rename
  the column; confirm before writing the payment adapter.
- Every foreign key is indexed (PostgreSQL does not index the referencing side automatically).
  VERIFIED: https://www.postgresql.org/docs/current/ddl-constraints.html
- Deletes: content and exam rows are never hard-deleted once referenced; use `archived_at`. User deletion anonymises
  personal fields and keeps attempt aggregates (retention policy UNVERIFIED legally).
- Migrations: `drizzle-kit generate` produces SQL files committed under `drizzle/`; production applies them in CI before
  the new app version starts. Command name UNVERIFIED for the pinned drizzle-kit version.

## 2. Identity (owned by identity module)

Better Auth owns its core tables (`user`, `session`, `account`, `verification`), plus admin plugin fields (`role`, ban
fields, `impersonatedBy` on session) and a `rateLimit` table when `rateLimit.storage = "database"` (option and default
VERIFIED: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/options.mdx; table name
`rateLimit` VERIFIED there). Generate these with the Better Auth CLI and pass the Drizzle schema to
`drizzleAdapter(db, { provider: "pg", schema })`. Adapter config VERIFIED:
https://github.com/better-auth/better-auth/blob/main/e2e/adapter/test/drizzle-adapter/adapter.drizzle.pg.test.ts
UNVERIFIED here: exact generated column list and which import path the pinned version uses
(`@better-auth/drizzle-adapter` appears in current docs/tests; older docs show `better-auth/adapters/drizzle`, VERIFIED
at https://github.com/better-auth/better-auth/blob/main/docs/content/docs/installation.mdx).

The DIRECTIVE's `users`, `sessions` and `roles` map to Better Auth's `user`, `session` and the `user.role` text field.
No separate `roles` table: four fixed roles live in code (`access-control.ts`). Recommendation.

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `profiles` | `user_id` PK FK user ON DELETE CASCADE, `display_name`, `birth_year smallint`, `locale`, `timezone`, `guardian_consent_at`, `marketing_opt_in bool` | CHECK `birth_year BETWEEN 1990 AND extract(year from now())` is not immutable, so validate in app; CHECK `locale IN ('en','ru','kk')` |
| `guardian_consents` | `id`, `user_id` FK, `guardian_email`, `token_hash`, `confirmed_at`, `created_at` | unique(`token_hash`); index(`user_id`) |

## 3. Content (owned by content module)

Authoring tables are mutable drafts; **versions are immutable** once published. Attempts reference versions only.

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `subjects` | `id`, `code`, `name` | unique(`code`) e.g. `math`, `critical_thinking` |
| `topics` | `id`, `subject_id` FK, `code`, `name`, `sort` | unique(`subject_id`,`code`) |
| `skills` | `id`, `topic_id` FK, `code`, `name` | unique(`topic_id`,`code`) |
| `questions` | `id`, `subject_id` FK, `current_version_id` FK nullable, `created_by` FK user, `archived_at` | index(`subject_id`) |
| `question_versions` | `id`, `question_id` FK, `version_no int`, `status`, `kind`, `stem jsonb` (Tiptap doc), `explanation jsonb`, `difficulty smallint`, `topic_id` FK, `skill_id` FK null, `content_hash`, `created_by`, `reviewed_by`, `published_at` | unique(`question_id`,`version_no`); CHECK `status IN ('draft','review','published','archived')`; CHECK `kind IN ('mcq','open')`; CHECK `difficulty BETWEEN 1 AND 5`; trigger rejects UPDATE of content columns when `status <> 'draft'` |
| `question_options` | `id`, `question_version_id` FK, `label char(1)`, `body jsonb`, `is_correct bool`, `sort` | unique(`question_version_id`,`label`); partial unique index on (`question_version_id`) WHERE `is_correct` (exactly one correct for single-answer MCQ; at-least-one enforced at publish) |
| `question_assets` | `id`, `question_version_id` FK, `storage_key`, `mime`, `bytes`, `sha256`, `alt_text`, `width`, `height` | CHECK `mime IN ('image/png','image/jpeg','image/webp')`; CHECK `bytes <= 5242880`; CHECK `alt_text <> ''` |
| `exam_templates` | `id`, `code`, `title`, `mode`, `created_by` | unique(`code`); CHECK `mode IN ('cardiff_mock','practice')` |
| `exam_versions` | `id`, `template_id` FK, `version_no`, `status`, `scoring_spec jsonb`, `allowed_tools text[]`, `published_at`, `published_by` | unique(`template_id`,`version_no`); partial unique (`template_id`) WHERE `status='published'` (one live version per template); trigger blocks edits once not draft |
| `exam_sections` | `id`, `exam_version_id` FK, `position smallint`, `subject_id` FK, `title`, `duration_seconds int`, `break_after_seconds int default 0` | unique(`exam_version_id`,`position`); CHECK `duration_seconds > 0` |
| `exam_question_sets` | `exam_section_id` FK, `position smallint`, `question_version_id` FK, `points smallint default 1`, `counts_in_score bool` | PK(`exam_section_id`,`position`); unique(`exam_section_id`,`question_version_id`); FK target must be `published` (checked at publish) |

Why no per-attempt copy of questions: the snapshot requirement (DIRECTIVE section 4) is met by referencing an immutable
`exam_version_id`. Immutability is enforced by triggers plus "published versions are never updated, only superseded".
This makes starting an attempt a single-row insert, which matters for the start-time burst.

Correct answers live only in `question_options.is_correct`. The exam client receives options without that column.

## 4. Exam (owned by exam module)

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `attempts` | `id`, `user_id` FK, `exam_version_id` FK, `entitlement_id` FK null, `status`, `current_section smallint`, `lease_epoch int default 0`, `lease_token_hash bytea`, `last_client_seq bigint default 0`, `break_ends_at timestamptz null`, `started_at`, `submitted_at`, `submit_reason`, `scored_at`, `invalidated_at`, `invalidated_reason`, `paused_at`, `time_extension_seconds int default 0`, `created_at`, `updated_at` | CHECK `status IN ('in_progress','section_break','suspended','submitted','invalidated')`; CHECK `status <> 'submitted' OR submitted_at IS NOT NULL`; CHECK `submit_reason IS NULL OR submit_reason IN ('candidate','timeout','admin')`; CHECK `status <> 'invalidated' OR invalidated_at IS NOT NULL`; CHECK `status <> 'section_break' OR break_ends_at IS NOT NULL`; CHECK `last_client_seq >= 0`; partial unique (`user_id`,`exam_version_id`) WHERE `status IN ('in_progress','section_break','suspended')` (one open attempt per exam per user); index(`user_id`,`started_at desc`) |
| `attempt_sections` | `attempt_id` FK, `position`, `started_at`, `deadline_at`, `completed_at`, `completed_reason` | PK(`attempt_id`,`position`); CHECK `deadline_at > started_at`; CHECK `completed_reason IS NULL OR completed_reason IN ('candidate','timeout','admin')`; partial unique(`attempt_id`) WHERE `completed_at IS NULL` (one active section); partial index(`deadline_at`) WHERE `completed_at IS NULL` (sweeper scan) |
| `attempt_answers` | `attempt_id` FK, `section_position`, `question_position`, `selected_label char(1) null`, `open_text text null`, `flagged bool`, `eliminated text[]`, `client_seq bigint not null default 0`, `server_rev int not null default 0`, `updated_at` | PK(`attempt_id`,`section_position`,`question_position`); CHECK `char_length(open_text) <= 20000`; CHECK `client_seq >= 0`; one row per question, created on first applied save; answers for one attempt and section are read by PK prefix |
| `attempt_events` | `id bigserial`, `attempt_id` FK, `op_id uuid not null`, `type`, `payload jsonb`, `outcome`, `lease_epoch int`, `client_seq bigint null`, `received_at` | unique(`attempt_id`,`op_id`) is the idempotency key; CHECK `outcome IN ('applied','stale','rejected_closed','rejected_lease','rejected_expired')`; index(`attempt_id`,`id`) |
| `results` | `attempt_id` PK FK, `scoring_spec_version`, `math_correct`, `math_total`, `ct_correct`, `ct_total`, `math_pct numeric(5,2)`, `ct_pct numeric(5,2)`, `combined_pct numeric(5,2)`, `per_topic jsonb`, `computed_at` | CHECK correct between 0 and total; PK makes scoring idempotent (INSERT ... ON CONFLICT DO NOTHING) |
| `attempt_reviews` | `id`, `attempt_id` FK, `reviewer_id` FK, `rubric jsonb`, `score numeric`, `comment`, `created_at` | index(`attempt_id`); open-ended question reviews, never part of `combined_pct` |

Scoring formula from DIRECTIVE section 9: Math % = correct/30, Critical Thinking % = correct/33, combined = mean of
the two. Store totals per result so a future exam version with different counts stays reportable. Results are
labelled unofficial practice performance in the UI.

`attempt_answers` is the queryable current state (DIRECTIVE: no answer blobs). `attempt_events` is the append-only log
used for idempotency, dispute handling and support. Retention for events: assumption 12 months, then delete
payloads and keep counts.

## 5. Learning and gamification

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `practice_sessions` | `id`, `user_id`, `topic_id` null, `started_at`, `ended_at`, `questions_answered`, `correct` | index(`user_id`,`started_at desc`) |
| `practice_answers` | `id`, `practice_session_id`, `question_version_id`, `selected_label`, `is_correct`, `answered_at` | index(`practice_session_id`); index(`question_version_id`) |
| `skill_mastery` | `user_id`, `skill_id`, `score numeric(5,2)`, `evidence_count`, `updated_at` | PK(`user_id`,`skill_id`); CHECK `score BETWEEN 0 AND 100` |
| `learning_goals` | `id`, `user_id`, `kind`, `target`, `due_date`, `status` | index(`user_id`) |
| `xp_events` | `id`, `user_id`, `source_type`, `source_id`, `amount`, `created_at` | unique(`source_type`,`source_id`,`user_id`) so a retried job cannot double-award; CHECK `amount <> 0` |
| `achievements` | `id`, `code`, `title`, `criteria jsonb` | unique(`code`) |
| `user_achievements` | `user_id`, `achievement_id`, `earned_at` | PK(`user_id`,`achievement_id`) |
| `streaks` | `user_id` PK, `current_days`, `longest_days`, `last_active_date date` | CHECK `current_days >= 0` |

## 6. Payments and entitlements

Provider-agnostic. No card data stored. No Kaspi API is assumed (AGENTS.md); `provider` is free text set by the adapter.

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `products` | `id`, `sku`, `title`, `price_minor bigint`, `currency`, `grants jsonb` (e.g. `{ "mock_credits": 3 }`), `active` | unique(`sku`); CHECK `price_minor >= 0` |
| `orders` | `id`, `user_id`, `product_id`, `amount_minor`, `currency`, `status`, `idempotency_key`, `created_at`, `paid_at` | unique(`user_id`,`idempotency_key`); CHECK `status IN ('pending','paid','failed','cancelled','refunded')`; index(`user_id`,`created_at desc`) |
| `payments` | `id`, `order_id`, `provider`, `provider_payment_id`, `status`, `amount_minor`, `raw_status`, `created_at` | unique(`provider`,`provider_payment_id`); index(`order_id`) |
| `payment_events` | `id`, `provider`, `provider_event_id`, `payment_id` null, `signature_valid bool`, `payload jsonb`, `received_at`, `processed_at` | unique(`provider`,`provider_event_id`) blocks duplicate callbacks; partial index(`received_at`) WHERE `processed_at IS NULL` |
| `entitlements` | `id`, `user_id`, `kind`, `exam_template_id` null, `credits_total`, `credits_used`, `valid_until`, `source_order_id` null, `granted_by` null, `reason`, `revoked_at` | CHECK `credits_used BETWEEN 0 AND credits_total`; CHECK `source_order_id IS NOT NULL OR (granted_by IS NOT NULL AND reason IS NOT NULL)` (audited manual grants); unique(`source_order_id`,`kind`) WHERE source not null |

Using a credit happens in the `startAttempt` transaction: `UPDATE entitlements SET credits_used = credits_used + 1
WHERE id = $1 AND user_id = $2 AND credits_used < credits_total AND revoked_at IS NULL RETURNING id`. Zero rows means no
access. The CHECK constraint is a second guard.

## 7. Audit

| Table | Key columns | Constraints and indexes |
|---|---|---|
| `audit_logs` | `id bigserial`, `actor_id`, `actor_role`, `action`, `target_type`, `target_id`, `reason`, `before jsonb`, `after jsonb`, `ip inet`, `created_at` | index(`target_type`,`target_id`); index(`actor_id`,`created_at desc`); app role has INSERT and SELECT only (REVOKE UPDATE, DELETE) |

## 8. Transactions and isolation

PostgreSQL default isolation is READ COMMITTED. VERIFIED: https://www.postgresql.org/docs/current/transaction-iso.html
The exam module does not need SERIALIZABLE: every attempt write first takes `SELECT ... FOR UPDATE` on the attempt row,
which serialises writers per attempt while different candidates never contend.
Row-lock semantics VERIFIED: https://www.postgresql.org/docs/current/explicit-locking.html

| Operation | Transaction contents |
|---|---|
| Start attempt | consume entitlement credit, insert attempt (`in_progress`), insert first `attempt_sections` row with `started_at = now()`, `deadline_at = now() + duration` |
| Save answers | lock attempt, check status/lease/deadline, upsert answers with `client_seq` guard, insert events |
| Advance section | lock attempt, close current section, if another section exists insert its row and set `section_break` or `in_progress`; else finalize |
| Submit / finalize | lock attempt, apply final ops if before deadline, close section, score, insert result, set `submitted`, insert outbox job |
| Payment callback | insert `payment_events` (conflict = duplicate, stop), update payment and order, grant entitlement |
| Publish exam version | validate set completeness, flip status, archive previous published version, audit log |

## 9. Volume estimate (assumption)

1,000 attempts per mock day x 64 answer rows = 64,000 `attempt_answers` rows per day; events perhaps 10x that.
Small for PostgreSQL. No partitioning planned; revisit if `attempt_events` passes tens of millions of rows.

## Decisions recommended

1. Attempts reference immutable `exam_versions`; no per-attempt question copies; triggers block edits to non-draft content.
2. `attempt_answers` (one row per question, current state) plus `attempt_events` (append-only, idempotency key).
3. Text status columns with CHECK lists instead of PostgreSQL enums.
4. Per-attempt row lock under READ COMMITTED for all exam writes; no SERIALIZABLE retries.
5. Partial unique index for one open attempt per user per exam, and for one published version per template.
6. Entitlement credits consumed by a guarded UPDATE inside the start transaction.
7. Unique `(provider, provider_event_id)` for webhook dedupe; manual grants require actor and reason.
8. Audit log is insert-only at the database permission level.

## Open questions

1. Does the provider report amounts in tiyn or whole tenge?
2. Retention periods for attempts, events, results and audit logs under Kazakhstan law, and for deleted accounts.
3. Will any exam use multi-select MCQs (breaks the one-correct partial index)?
4. Can a student retake the same exam version, and does a retake consume a new credit?
5. Should practice mode reuse `attempts` (simpler reporting) or keep `practice_sessions` separate as proposed?
6. Is per-topic analytics needed live, or is a nightly rollup table enough?
