# elevate prep: system architecture

Status: proposal, 2026-12-30. Scope: DIRECTIVE sections 6, 8, 9, 10, 11.
Companion files: [DATABASE.md](DATABASE.md) (tables, constraints, indexes) and
[EXAM-STATE-MACHINE.md](EXAM-STATE-MACHINE.md) (attempt lifecycle, autosave, deadlines).

Labels used in this file:
- **VERIFIED** facts carry a source URL checked on 2026-12-30 (through Context7 doc excerpts of the official docs).
- **UNVERIFIED** means not checked against a primary source; confirm before relying on it.
- Everything else is a recommendation or an assumption, and says so.

## 1. Goal and load model

Target: 500 to 1,000 registered students, with the worst case that most of them sit a mock at the
same time (DIRECTIVE section 8). The design has to survive 1,000 concurrent candidates, not just 1,000 accounts.

Assumed load at 1,000 concurrent candidates (all assumptions; the load test in section 9 replaces them):

| Operation | Assumed rate per candidate | Fleet rate |
|---|---|---|
| Start attempt (burst at a scheduled start) | 1 in a 2-minute window | ~8/s peak |
| Autosave batch (debounced, carries 1..n answer ops) | 1 per 10 to 20 s while active | 50 to 100/s |
| Heartbeat (folded into autosave when ops exist) | 1 per 30 s | ~33/s |
| Question load | Whole section snapshot fetched once at section start | burst only |
| Submit | 1 per attempt, clustered at the deadline | up to 1,000 in ~10 s |

The heaviest moment is the deadline: every candidate's last autosave plus submit or auto-finalize lands
together. All of these are short single-row or few-row transactions on indexed keys. A single PostgreSQL
instance should handle this comfortably (UNVERIFIED until measured; see section 9).

## 2. Shape: one deployable modular monolith

```mermaid
flowchart LR
  B["Browser: React 19 + IndexedDB outbox"] -->|HTTPS| P["Reverse proxy (TLS, gzip, headers)"]
  P --> A["App process: TanStack Start (SSR + server functions + server routes)"]
  A --> DB[("PostgreSQL: data + sessions + rate limits + job queue")]
  A --> S3["S3-compatible object storage (question assets, uploads)"]
  A --> M["Transactional email provider"]
  W["Worker process: same codebase, job runner entrypoint"] --> DB
  W --> M
```

Moving parts in production: reverse proxy, app process (1 to 2 replicas), worker process, PostgreSQL,
object storage, email provider. No Redis, no message broker, no separate API service.

### 2.1 Framework: TanStack Start (kept)

Reasons to keep the DIRECTIVE's preferred choice (APIs checked 2026-12-30):
- Server functions (`createServerFn` from `@tanstack/react-start`) give typed RPC from the UI with a `.validator()` step
  and a `.handler()`. VERIFIED: https://tanstack.com/start/latest/docs/framework/react/guide/server-functions
- `createMiddleware` lets one auth middleware wrap every protected server function; the docs show middleware on server
  functions and on server route handlers. VERIFIED: https://tanstack.com/start/latest/docs/framework/react/guide/middleware
- Plain HTTP endpoints (payment webhooks, health checks, the Better Auth handler) are server routes: a `server.handlers`
  object on `createFileRoute`. VERIFIED: https://tanstack.com/start/latest/docs/framework/react/guide/server-routes
- Better Auth ships a TanStack Start integration (`tanstackStartCookies` plugin from `better-auth/tanstack-start`, must be
  the last plugin in the list). VERIFIED: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/integrations/tanstack.mdx

Risks:
- Earlier TanStack Start releases used `.inputValidator(...)`; the current official docs show `.validator(...)`. Pin the
  exact version and use whatever the installed package exposes. UNVERIFIED which version the project will pin.
- TanStack Start's current release stability label is UNVERIFIED in this file; the docs pages above are live. Mitigation:
  keep domain logic in plain TypeScript modules with no framework imports, so a move to another React server framework
  touches only `routes/` and the server-function adapters.

Alternative considered: Next.js. Rejected as the default only because the DIRECTIVE prefers TanStack Start and the
exam client is mostly client-rendered after load; this is a preference, not a measured finding.

### 2.2 Redis: dropped

Each job the DIRECTIVE lists for Redis has a PostgreSQL or in-process answer at this scale:

| Need | Without Redis | Notes |
|---|---|---|
| Auth rate limiting | Better Auth `rateLimit.storage: "database"` (default is `"memory"`, which is per process) | VERIFIED options and defaults: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/options.mdx and https://www.better-auth.com/docs/concepts/rate-limit |
| App rate limiting (autosave, submit) | Per-attempt limits are enforced by the attempt row itself (sequence numbers, one lease); coarse per-IP limits at the reverse proxy | Recommendation |
| Session lookups | Better Auth `session.cookieCache` (signed cookie cache, short `maxAge`) cuts DB reads per request | VERIFIED option exists, default off: options.mdx above |
| Background jobs | PostgreSQL-backed queue (pg-boss, or a small `jobs` table polled with `FOR UPDATE SKIP LOCKED`) | `SKIP LOCKED` VERIFIED: https://www.postgresql.org/docs/current/sql-select.html ; pg-boss feature set UNVERIFIED: https://github.com/timgit/pg-boss |
| Caching published exam content | In-process LRU keyed by immutable `exam_version_id` (content never changes once published, so no invalidation) | Recommendation |

Add Redis later only if a load test shows PostgreSQL saturated by rate-limit or session traffic, or if the app needs
more than a few replicas with shared ephemeral state. Neither is expected at 1,000 candidates (UNVERIFIED until tested).

## 3. Modules and ownership

One codebase, one database, separate PostgreSQL schemas per module is optional; the hard rule is that a module's tables
are written only by that module's service layer. Other modules call its exported functions, never its tables.

| Module | Owns | Exposes to others |
|---|---|---|
| identity | Better Auth tables, `profiles`, roles, guardian consent | `requireSession`, `requireRole`, `getProfile` |
| content | subjects, topics, skills, questions, question versions/options/assets, exam templates, exam versions | `getPublishedExamVersion(id)` (immutable read model) |
| exam | attempts, attempt sections, attempt answers, attempt events, results, attempt reviews | `startAttempt`, `saveAnswers`, `submitAttempt`, `finalizeExpired`, `getResult` |
| learning | practice sessions, skill mastery, learning goals | `recordPracticeAnswer`, `getMastery` |
| gamification | xp events, achievements, streaks | consumes events from exam and learning via the job queue |
| payments | products, orders, payments, payment events | `PaymentProvider` interface, mock provider |
| entitlements | entitlements | `hasEntitlement(userId, productScope)`, `grant`, `revoke` |
| admin | audit logs, admin views | read-only queries over other modules plus audited commands |

Cross-module side effects (XP after a scored attempt, emails, mastery updates) go through the job queue in the same
transaction that changes state (transactional outbox), so a crash cannot leave a scored attempt with no follow-up work
queued, and the exam path never waits on gamification.

Strict exam mode never imports gamification UI (DIRECTIVE section 4). Enforce with a lint boundary rule
(tool choice UNVERIFIED: eslint-plugin-boundaries or dependency-cruiser).

## 4. Request path for exam writes

1. Browser writes the change to an IndexedDB outbox first, then sends a batch to a server function.
2. Auth middleware resolves the Better Auth session (`auth.api.getSession({ headers })`).
   VERIFIED call shape: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/integrations/tanstack.mdx
3. Zod validates the payload shape and size limits.
4. The exam service opens one transaction, locks the attempt row (`SELECT ... FOR UPDATE`), checks owner, lease token,
   status and server deadline, applies ops with per-answer sequence checks, records events, commits.
5. Response returns per-op acknowledgements plus server time and deadline; the client clears acknowledged ops.

Details and failure cases: [EXAM-STATE-MACHINE.md](EXAM-STATE-MACHINE.md).

## 5. Authorization matrix

Roles: `student`, `editor`, `admin`, `super_admin` (DIRECTIVE section 6). Implement with the Better Auth admin plugin and
custom access control: `createAccessControl` imported from `better-auth/plugins/access`, custom roles listed in
`adminRoles`, server checks via `auth.api.userHasPermission`.
VERIFIED: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/admin.mdx

Every check runs on the server in middleware or the service layer. Row ownership (own attempt, own order) is checked in
the query itself (`WHERE user_id = $session_user`), not after loading.

| Resource / action | student | editor | admin | super_admin |
|---|---|---|---|---|
| Own profile: read, update, request deletion | yes | yes | yes | yes |
| Published exam catalogue: read | yes | yes | yes | yes |
| Start attempt | own, with entitlement | preview mode only | preview mode only | preview mode only |
| Attempt: read, save, submit | own only | no | read any (support) | read any |
| Attempt: invalidate, extend time, suspend | no | no | yes, audited, reason required | yes, audited |
| Result: read | own only | no | any (support), audited | any, audited |
| Answer keys and explanations | after own submit only | yes | yes | yes |
| Questions, exam drafts: create, edit | no | yes | yes | yes |
| Move content draft to review | no | yes | yes | yes |
| Publish, unpublish, archive exam version | no | no | yes | yes |
| Users: list, search | no | no | yes (minimised fields) | yes |
| Entitlements: grant, revoke | no | no | yes, audited | yes, audited |
| Payments: view, refund where provider supports | own history | no | view; refund audited | yes |
| Roles: assign editor/admin | no | no | no | yes, audited |
| Audit log: read | no | no | yes | yes |
| Aggregate analytics | no | content stats | yes | yes |

Design choice: an editor cannot publish their own work alone; publishing needs admin. Assumption, confirm with client.

## 6. Repository layout (simplified from DIRECTIVE section 6)

One package instead of a multi-package workspace: fewer build steps and no cross-package version drift. Module
boundaries are folders plus a lint rule. Split into `packages/` only when a second deployable appears.

```text
/
├── src/
│   ├── routes/                 # TanStack file routes: pages and server routes (api/auth, api/webhooks, health)
│   ├── modules/
│   │   ├── identity/           # auth.ts (Better Auth config), access-control.ts, profile service
│   │   ├── content/            # domain/, server/ (server functions), ui/
│   │   ├── exam/               # domain/ (state machine, scoring: pure TS), server/, ui/ (exam shell), client/ (outbox)
│   │   ├── learning/
│   │   ├── gamification/
│   │   ├── payments/           # provider.ts (PaymentProvider interface), providers/mock.ts
│   │   ├── entitlements/
│   │   └── admin/
│   ├── db/
│   │   ├── schema/             # one Drizzle schema file per module; index.ts re-exports
│   │   └── client.ts           # pool, transaction helper
│   ├── jobs/                   # job definitions + worker entrypoint (same image, different command)
│   ├── components/             # shadcn/ui primitives and design system
│   ├── lib/                    # shared utilities (no domain logic)
│   └── styles/
├── drizzle/                    # generated SQL migrations, committed
├── tests/                      # unit (domain), integration (real Postgres), e2e (Playwright), load (k6 or Artillery)
├── infrastructure/             # Dockerfile, compose for local, proxy config, backup scripts
└── docs/
```

## 7. Hosting and data residency

Core personal data (accounts, attempts, results, payments) stays in PostgreSQL and object storage in a Kazakhstan
location. Provider choice belongs to the hosting research task and is not made here. Which Kazakhstan law requires
local storage, and what cross-border transfer rules apply to email and error reporting, is UNVERIFIED in this file.
Keep the email provider and error tracker swappable and send them the least data possible (no answers, no results).

## 8. Security controls mapped to DIRECTIVE section 11

| Control | Mechanism |
|---|---|
| Secure sessions | Better Auth session cookies; `advanced.useSecureCookies` exists to force the `Secure` attribute (VERIFIED option: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/options.mdx); httpOnly and SameSite defaults UNVERIFIED for the pinned version, check them |
| CSRF | Server functions use POST plus same-site cookies; Better Auth checks `trustedOrigins` (VERIFIED option: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/options.mdx) |
| Email verification | `emailAndPassword.requireEmailVerification: true` with `emailVerification.sendVerificationEmail`. VERIFIED: https://github.com/better-auth/better-auth/blob/main/docs/content/docs/authentication/email-password.mdx |
| Input validation | Zod on every server function and route; size caps on autosave batches |
| Uploads | Editors only; MIME sniffing plus allow-list (PNG, JPEG, SVG sanitised or rejected); stored by content hash in object storage |
| Audit | `audit_logs` row in the same transaction as every admin command |
| Backups | PostgreSQL continuous archiving plus nightly base backup; restore drill before launch. Method: https://www.postgresql.org/docs/current/continuous-archiving.html |
| Minors | Guardian consent capture in identity module; legal requirement UNVERIFIED |

## 9. Capacity verification plan

Do not claim 1,000 concurrent candidates until measured (DIRECTIVE section 8). Run scripted scenarios at 250, 500 and
1,000 virtual candidates: start, load section, navigate, autosave, flag, submit at a shared deadline, fetch result,
mock purchase. Record p50/p95/p99 latency, error rate, PostgreSQL CPU, connections, lock waits and slow queries.

Connection budget: PostgreSQL's `max_connections` defaults to 100
(VERIFIED: https://www.postgresql.org/docs/current/runtime-config-connection.html). Use a fixed app pool
(assumption: 20 per app replica, 5 for the worker) and keep exam transactions short; no network calls inside them.

## Decisions recommended

1. TanStack Start as the single full-stack app, with framework-free domain modules to limit lock-in.
2. Drop Redis; use PostgreSQL for sessions, Better Auth rate limits (`storage: "database"`) and the job queue.
3. One package with module folders and a lint boundary rule, not a multi-package workspace.
4. Transactional outbox via the job queue for all cross-module side effects.
5. Better Auth admin plugin with custom access control for the four roles; ownership checks inside queries.
6. Admin-only publishing; editors draft and submit for review.
7. Treat the load test as a launch gate with the scenarios in section 9.

## Open questions

1. Which TanStack Start release to pin, and is its validator method `validator` or `inputValidator`?
2. pg-boss or a hand-written `jobs` table? pg-boss adds a dependency but no new service.
3. Kazakhstan hosting provider and whether managed PostgreSQL with point-in-time recovery is available there.
4. Legal basis for cross-border email and error-reporting processing; guardian-consent age threshold.
5. Will mocks run at scheduled shared start times (deadline spike) or on demand (spread load)?
6. Should editors ever publish without admin approval?
