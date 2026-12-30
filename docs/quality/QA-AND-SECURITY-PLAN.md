---
title: "elevate prep QA and Security Plan"
date: 2026-12-30
tags: [quality, security, authorization, failure-scenarios, payments]
---

# QA and Security Plan

Failure-scenario modeling, payment security review, data-recovery validation, deployment-readiness assessment, and the authorization test matrix for **elevate** (independent prep platform; not affiliated with Cardiff University). Aligned with [DIRECTIVE.md](../product/DIRECTIVE.md) Sections 9, 11, and 16. No application code exists on branch `qa`; every check is `UNKNOWN`.

## 1. Evidence Classification

### Verified Facts
- DIRECTIVE Section 11 lists required safeguards: secure authentication, server-enforced authorization, strict input validation, rate limiting, CSRF protection where applicable, secure session cookies, secrets management, security headers, restricted/validated uploads, payment verification, audit logging, database backups, recovery procedures, account/data deletion policies, and administrative activity monitoring. It also requires researching Kazakhstan personal-data obligations (storage, consent, retention, cross-border processing) and reviewing parental consent for underage users.
- DIRECTIVE Section 9 requires server authority over timing/answers/scoring, attempt ownership checks, atomic final submission, duplicate-submission prevention, secure resume tokens, and stale-write protection.
- DIRECTIVE Section 12 forbids inventing verification results, exposing payment credentials, deploying real payments without proper configuration, or fabricating university authorization.

### Assumptions & Unverified Dependencies
- **Payment provider (UNVERIFIED):** Kaspi Pay (or any acquirer) API and webhook contracts are `UNVERIFIED`; all payment tests run against a provider-agnostic sandbox adapter with signed webhooks. No real merchant credentials in the repo.
- **Kazakhstan law (UNVERIFIED):** Specific Law on Personal Data and its rules for minors' data, consent, retention, and cross-border transfer require legal review before launch; this plan records test hooks, not legal conclusions.
- **Stack (ASSUMPTION):** Auth/session mechanism (e.g., Better Auth) and hosting topology are unconfirmed; matrix rows are written against capability names, not library APIs.

### Recommendations
- Run the authorization matrix as automated integration tests against real PostgreSQL so role checks and row-level ownership are verified server-side, never inferred from UI hiding.
- Treat answer keys and exam version payloads as the highest-sensitivity assets: leak-scan them in CI on every commit.

## 2. Authorization Test Matrix

Roles: `guest`, `student`, `owner` (student who holds the attempt), `other` (different authenticated student), `admin`, `expired` (valid user, revoked/ended session or entitlement). Expected outcomes are per DIRECTIVE Sections 9–11. Every cell is `UNKNOWN`.

| # | Actor | Action / Resource | Expected Server Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| `AUTHZ-01` | `guest` | `POST /api/exams/:id/attempts` | `401 Unauthorized`; no attempt row created. | `UNKNOWN` |
| `AUTHZ-02` | `student` (no entitlement) | `POST /api/exams/:id/attempts` on paid mock | `402/403`; no attempt; audit event. | `UNKNOWN` |
| `AUTHZ-03` | `owner` | `PATCH /api/attempts/:id/answers` during window | `200`; row updated with monotonic `clientRevision`. | `UNKNOWN` |
| `AUTHZ-04` | `other` | `PATCH /api/attempts/:id/answers` using victim `attemptId` | `403`; zero rows mutated; audit event (BOLA/IDOR). | `UNKNOWN` |
| `AUTHZ-05` | `other` | `GET /api/attempts/:id` (read answers/state) | `403`; response body leaks no answer data. | `UNKNOWN` |
| `AUTHZ-06` | `other` | `POST /api/attempts/:id/submit` | `403`; victim attempt unchanged; no score/XP written. | `UNKNOWN` |
| `AUTHZ-07` | `owner` | `POST /api/attempts/:id/submit` twice concurrently | Exactly one `submitted` transition and one XP ledger row; second call returns the committed summary. | `UNKNOWN` |
| `AUTHZ-08` | `owner` | `POST /api/attempts/:id/submit` after `expires_at` + grace | `409 AttemptExpired`; only pre-deadline saved answers scored. | `UNKNOWN` |
| `AUTHZ-09` | `other` | Replay stolen `resumeToken` + `attemptId` | `403`; token single-use/bound to session as designed; audit event. | `UNKNOWN` |
| `AUTHZ-10` | `student` | `GET /api/admin/exams` and any `/api/admin/*` route | `403`; identical for direct API calls with valid student cookie (no UI-only check). | `UNKNOWN` |
| `AUTHZ-11` | `admin` | `POST /api/admin/exams/:id/publish` | `200`; draft -> published transition recorded with actor id. | `UNKNOWN` |
| `AUTHZ-12` | `admin` (read-only role) | `DELETE /api/admin/users/:id` | `403`; mutation requires elevated role. | `UNKNOWN` |
| `AUTHZ-13` | `student` | `GET /api/admin/users` | `403`; response does not enumerate user PII. | `UNKNOWN` |
| `AUTHZ-14` | `student` | `GET /api/exams/:id/questions?includeAnswers=true` (or equivalent payload probe) | Answer key never serialized; keys absent from bundle, source maps, and cached responses. | `UNKNOWN` |
| `AUTHZ-15` | `guest` | `POST /api/webhooks/payment` (unsigned/forged body) | `401/400`; signature verification rejects; no entitlement granted. | `UNKNOWN` |
| `AUTHZ-16` | attacker | Replayed valid webhook (same event id) twice | Second delivery is a no-op; exactly one entitlement row (webhook idempotency). | `UNKNOWN` |
| `AUTHZ-17` | `student` | `GET /api/users/:otherId/profile` or billing rows | `403` or minimal public projection; no cross-user PII. | `UNKNOWN` |
| `AUTHZ-18` | `expired` (revoked session / cancelled entitlement) | `PATCH /api/attempts/:id/answers` | `401/403`; in-flight attempt handled per documented grace policy; audit event. | `UNKNOWN` |
| `AUTHZ-19` | `student` | `POST /api/uploads` with `.svg`/`.html`/double-extension file | `400`; content-type sniffing + extension allowlist reject; no file stored. | `UNKNOWN` |
| `AUTHZ-20` | `guest` | Auth endpoints (login, OTP request, password reset) at > configured rate | `429` with `Retry-After`; identical responses for user-enumeration probing. | `UNKNOWN` |
| `AUTHZ-21` | forged cross-site form | State-changing request without CSRF token / with cross-origin cookie | Rejected per session design (SameSite=Lax/Strict + token where applicable). | `UNKNOWN` |
| `AUTHZ-22` | `student` | `POST /api/account/delete` (or GDPR-style request) | Entitlements and personal rows tombstoned per documented policy; exam results retained only as required; deletion audited. | `UNKNOWN` |

## 3. Critical Failure Scenarios

| ID | Failure Scenario | Simulated By | Expected Behavior | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FAIL-01` | Network drop mid-exam (answers unsent) | Playwright `setOffline(true)` / aborted routes | Local draft persists; UI shows Offline/Saving states; on reconnect autosave replays with same idempotency key; zero lost acknowledged writes. | `UNKNOWN` |
| `FAIL-02` | Browser refresh at any question | `page.reload()` mid-attempt | Timer (server-derived), answers, flags, and tool state restore; no attempt restart. | `UNKNOWN` |
| `FAIL-03` | Duplicate concurrent final submit | Two parallel `POST .../submit` | One atomic transition; one XP grant; second caller gets committed result. | `UNKNOWN` |
| `FAIL-04` | Stale write races (older revision arrives late) | Delayed out-of-order `PATCH` with lower `clientRevision` | Conditional update rejects stale write; newer answer persists. | `UNKNOWN` |
| `FAIL-05` | Server clock / client clock skew | Client `page.clock` shifted ±45 min | Server deadline authoritative; skewed client never extends or shortens grading window. | `UNKNOWN` |
| `FAIL-06` | Postgres primary failover / restart during exam | Staging DB restart under load (see `LOAD-CHAOS`) | In-flight requests retry; no lost committed answers; attempt finalization recovers after reconnect. | `UNKNOWN` |
| `FAIL-07` | Payment webhook delayed / lost | Sandbox adapter holds webhook, then replays | Entitlement arrives late but exactly once; student sees pending state, never double-charged access. | `UNKNOWN` |
| `FAIL-08` | Payment succeeds, entitlement write fails | Fault injection after provider capture | Compensating retry/repair job grants entitlement; transaction row reconciles; audit trail complete. | `UNKNOWN` |
| `FAIL-09` | Exam published mid-attempt (content edit) | Admin publishes `v2` while student on `v1` | Active attempt stays pinned to `v1` version; order and items unchanged. | `UNKNOWN` |
| `FAIL-10` | Answer key exfiltration attempt | Bundle/source-map/network inspection + API probing (mirrors `AUTHZ-14`) | No correct-answer field in any student-visible response or built asset. | `UNKNOWN` |
| `FAIL-11` | Secrets in repo / logs | CI secret scan + log grep for keys/tokens | Zero committed secrets; webhook signing keys and DB URLs only from environment. | `UNKNOWN` |
| `FAIL-12` | Oversized / malicious upload | Upload 50 MB file, SVG with script, zip bomb | Size limit, MIME/extension allowlist, and store outside executable path; rejected with clear error. | `UNKNOWN` |
| `FAIL-13` | Session fixation / cookie tampering | Attacker sets forged session cookie; victim logs in | Session id rotated at login; forged cookie rejected; `Secure`, `HttpOnly`, `SameSite` flags verified. | `UNKNOWN` |
| `FAIL-14` | Rate-limit bypass on scoring/submit | Burst submit attempts from one IP and distributed IPs | Per-IP and per-account limits return `429`; legitimate cohort traffic unaffected (whitelisted load IPs per [LOAD-TESTING.md](LOAD-TESTING.md)). | `UNKNOWN` |
| `FAIL-15` | Backup & restore gap | Scheduled restore drill of latest backup into scratch DB | Recovery Point Objective met per documented policy; restored attempts match pre-failure scores. (RPO/RTO values: `UNVERIFIED` until ops policy exists.) | `UNKNOWN` |
| `FAIL-16` | Admin account takeover impact | Forced admin password reset / MFA-less session theft drill | Administrative activity monitoring flags the session; privileged actions are attributable and reversible per audit log. | `UNKNOWN` |
| `FAIL-17` | Partial deploy (old API, new client) | Rolling deploy with version skew during exam window | Versioned API contract rejects incompatible calls gracefully; no corrupt writes; rollback documented. | `UNKNOWN` |
| `FAIL-18` | Eligibility/disclaimer drift | Content scan of result pages and marketing strings | Results labeled unofficial practice; no fabricated normalized scores, percentiles, rankings, or false university affiliation. | `UNKNOWN` |

## 4. Security & Privacy Control Checks

| Control (DIRECTIVE §11) | Check | Status |
| :--- | :--- | :--- |
| Secure authentication | Password hashing parameters, OTP expiry, reset-token single use, no credentials in URLs. | `UNKNOWN` |
| Server-enforced authorization | Full matrix in §2 executed as integration tests; UI hiding never the only control. | `UNKNOWN` |
| Strict input validation | Schema validation on every write route; malformed payloads rejected with `400`, no partial writes. | `UNKNOWN` |
| Rate limiting | Login, OTP, submit, upload, and webhook endpoints return `429` under abuse; limits tested per `AUTHZ-20/14`. | `UNKNOWN` |
| CSRF + secure cookies | Flag audit (`Secure`/`HttpOnly`/`SameSite`), token rotation, cross-site request rejection (`AUTHZ-21`). | `UNKNOWN` |
| Secrets management | No secrets in git history; CI secret scan; runtime config from environment only (`FAIL-11`). | `UNKNOWN` |
| Security headers | CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Frame-Options verified on all responses. | `UNKNOWN` |
| Upload validation | `AUTHZ-19` + `FAIL-12` pass; stored files non-executable, access-controlled. | `UNKNOWN` |
| Payment verification | Signature check, amount/currency match, idempotent entitlement grant (`AUTHZ-15/16`, `FAIL-07/08`); sandbox only until real credentials are provisioned properly. | `UNKNOWN` |
| Audit logging | Login, publish, entitlement grant, admin user actions, answer-key access, and account deletion each produce immutable audit rows with actor + timestamp. | `UNKNOWN` |
| Backups & recovery | `FAIL-15` restore drill documented with measured RPO/RTO. | `UNKNOWN` |
| Account/data deletion | `AUTHZ-22` executed; retention exceptions recorded, not assumed. | `UNKNOWN` |
| Admin monitoring | Alerting on admin-role actions and failed auth bursts configured. | `UNKNOWN` |
| Kazakhstan data obligations | Legal review of storage/consent/retention/cross-border rules + guardian consent for minors tracked as an open external dependency (`UNVERIFIED`). | `UNKNOWN` |

## 5. Deployment Readiness Gate

Release requires: §2 matrix 100% pass, §3 critical scenarios (`FAIL-01`..`FAIL-10`, `FAIL-13`, `FAIL-18`) pass, §4 controls verified, security-header and secret scans green, backup restore drill recorded, and the end-to-end Section 16 journey green with real backend persistence. Current status of every gate: **`UNKNOWN`** (no application on branch `qa`).

Related: [TEST-PLAN.md](TEST-PLAN.md), [LOAD-TESTING.md](LOAD-TESTING.md), [ACCESSIBILITY.md](ACCESSIBILITY.md), [DIRECTIVE.md](../product/DIRECTIVE.md)
