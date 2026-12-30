---
title: "elevate prep Test Plan"
date: 2026-12-30
tags: [quality, testing, reliability, scoring, e2e]
---

# Test Plan

Independent quality engineering test plan for **elevate**, a preparation platform for the Cardiff University Kazakhstan entrance test (not affiliated with Cardiff University). Application code is not yet present on branch `qa`; every unexecuted check is marked `UNKNOWN`.

## 1. Evidence Classification

### Verified Facts
- Project specification ([DIRECTIVE.md](../product/DIRECTIVE.md), Section 9) defines Cardiff-like mock scoring as:
  - Mathematics raw percentage = `correct_math_mcqs / 30`
  - Critical Thinking raw percentage = `correct_ct_mcqs / 33`
  - Combined raw practice percentage = `(math_raw_pct + ct_raw_pct) / 2`
  - Open-ended response remains separate for qualitative or rubric review and excluded from the numerical final score unless a mock mode explicitly defines another rule.
- Project specification ([DIRECTIVE.md](../product/DIRECTIVE.md), Section 9) mandates server authority over timing, submitted answers, and score calculation, plus local persistence, autosave, save-state indicators, retry, versioned question sets, secure resume tokens, attempt ownership checks, atomic final submission, duplicate prevention, and stale-write protection.
- Playwright supports browser-level offline emulation (`browserContext.setOffline(true)`), route fault injection (`page.route()`), and full reload testing ([Playwright Network Docs](https://playwright.dev/docs/network), [Playwright Writing Tests](https://playwright.dev/docs/writing-tests)).

### Assumptions & Unverified Dependencies
- **Candidate stack (ASSUMPTION):** TanStack Start, TypeScript, PostgreSQL, Drizzle ORM, and Better Auth are the preferred kickoff candidates; final stack selection remains unconfirmed until architecture decisions merge.
- **Payment provider API (UNVERIFIED):** Public self-serve Kaspi Pay webhook and checkout API contracts are `UNVERIFIED` until official merchant acquirer documentation is supplied. Tests must use a provider-agnostic payment adapter and signed webhook contract without inventing Kaspi endpoints.
- **Official Cardiff normalization/cutoffs (UNVERIFIED):** Official Cardiff scoring weights beyond raw practice percentages are `UNVERIFIED`; tests assert that no normalized scores or scholarship rankings are fabricated.

### Recommendations
- Adopt **Vitest** for unit and database-backed integration tests, **Playwright** (`@playwright/test` + `@axe-core/playwright`) for E2E and accessibility gates, and **Grafana k6** for concurrency verification.
- Run integration tests against a real disposable PostgreSQL instance (Testcontainers or CI service container) so row locks, unique constraints, and serializable/atomic state transitions execute under real SQL semantics.

## 2. Test Layers & Execution Ledger

| Layer | Scope | Recommended Runner | Target Gate | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| Unit (`tests/unit/`) | Scoring math, revision conflict reducer, timer math, RBAC guards, disclaimer formatters | `vitest run` | 100% pass, 100% branch coverage on scoring & state machine | `UNKNOWN` |
| Integration (`tests/integration/`) | Autosave idempotency, stale-write rejection, atomic submit, webhook idempotency, version pinning | `vitest run --project integration` | 100% pass against real PostgreSQL | `UNKNOWN` |
| End-to-End (`tests/e2e/`) | Section 16 student + admin journeys, offline/reload recovery, multi-tab contention | `npx playwright test` | 100% pass on Chromium, WebKit, Mobile Safari | `UNKNOWN` |
| Accessibility (`tests/a11y/`) | WCAG 2.2 AA automated + keyboard/focus checks (see [ACCESSIBILITY.md](ACCESSIBILITY.md)) | `npx playwright test tests/a11y` | 0 WCAG 2.2 A/AA violations | `UNKNOWN` |
| Load (`tests/load/`) | 250 / 500 / 1000 candidate cohorts (see [LOAD-TESTING.md](LOAD-TESTING.md)) | `k6 run` | All latency & zero-data-loss thresholds met | `UNKNOWN` |
| Security (`tests/security/`) | BOLA/IDOR matrix, answer-key leak scan, headers (see [QA-AND-SECURITY-PLAN.md](QA-AND-SECURITY-PLAN.md)) | `vitest` + `playwright` | 100% authorization matrix cells match | `UNKNOWN` |

## 3. Examination Reliability & Data Integrity Cases

| ID | Requirement ([DIRECTIVE.md](../product/DIRECTIVE.md) Sec. 9) | Test Procedure | Expected Assertion | Status |
| :--- | :--- | :--- | :--- | :--- |
| `REL-01` | Local answer persistence | Select option B on Q12 while network routes are aborted (`page.route('**/api/**', r => r.abort())`), then run `page.reload()`. | Browser restores option B from IndexedDB/local draft store and displays `Unsaved / Offline` state. | `UNKNOWN` |
| `REL-02` | Server autosave & save-state UI | Answer Q1-Q5 under 150ms artificial latency, drop network for 10s, then restore connectivity. | UI transitions `Saving` -> `Offline (retrying)` -> `Saved`; DB holds all 5 answers. | `UNKNOWN` |
| `REL-03` | Retry without duplicate effects | Return `HTTP 503` twice on `PATCH /api/attempts/:id/answers` before returning `200 OK`. | Client retries with exponential backoff + jitter and identical `Idempotency-Key`; server records one write. | `UNKNOWN` |
| `REL-04` | Server-authoritative deadline | Shift client system clock backward by 45 minutes via Playwright clock API and send answer update 5s after server `expires_at + grace_ms`. | Server rejects write with `409 AttemptExpired`; score reflects only answers committed before deadline. | `UNKNOWN` |
| `REL-05` | Deterministic order & versioned sets | Start attempt on Exam `v1`; admin edits Q4 and publishes Exam `v2` before student finishes; student reloads page. | Attempt remains bound to `exam_version = 1` with identical item order and unmodified Q4 stem/key. | `UNKNOWN` |
| `REL-06` | Secure resume token & ownership | Replay User A's `attemptId` and `resumeToken` using User B's authenticated session cookie. | Server returns `403 Forbidden`, mutates zero rows, and emits an audit log event. | `UNKNOWN` |
| `REL-07` | Conflict reconciliation & stale writes | Send revision `rev=4` (Option C) and delay arrival; send `rev=5` (Option A) which commits first; release delayed `rev=4`. | DB conditional update (`WHERE question_rev < 4`) rejects stale `rev=4`; Option A persists. | `UNKNOWN` |
| `REL-08` | Atomic final submit & dedup | Fire two concurrent `POST /api/attempts/:id/submit` requests (`Promise.all`) at timer expiry (`00:00`). | Exactly one transaction transitions `in_progress -> submitted` and awards XP once; second returns committed summary. | `UNKNOWN` |
| `REL-09` | Server expiry sweep finalization | Start attempt, save 20 answers, close browser, advance server test clock past `expires_at + grace_ms`, run finalizer worker. | Attempt status becomes `submitted_timeout` with exact score for the 20 saved answers. | `UNKNOWN` |
| `REL-10` | Honest offline boundary | Keep client offline past `expires_at`. | UI warns before expiry that server connection is required to finalize; post-expiry reconnect shows server-finalized state without claiming offline answers post-deadline were accepted. | `UNKNOWN` |

## 4. Scoring Fidelity & Non-Invention Suite

Unit and integration tests must verify the Cardiff-like mock calculator against exact rational boundaries without floating-point drift:

| Case ID | Math Correct (`/30`) | CT Correct (`/33`) | Open-Ended State | Expected Output | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SCR-01` | `0` (`0.00%`) | `0` (`0.00%`) | Blank | Combined `0.00%`; open-ended flagged `unanswered`, excluded from numeric percentage. | `UNKNOWN` |
| `SCR-02` | `30` (`100.00%`) | `33` (`100.00%`) | Submitted text | Combined `100.00%`; open-ended routed to qualitative rubric view only. | `UNKNOWN` |
| `SCR-03` | `21` (`70.00%`) | `22` (`66.67%`) | Submitted text | Math `70.00%`, CT `66.67%`, Combined `(0.70 + 22/33) / 2 = 68.33%` (rounded at display layer only). | `UNKNOWN` |
| `SCR-04` | `15` + `5` skipped + `10` wrong | `11` + `22` skipped | Draft saved | Skipped (`null`) items score `0` points without `NaN` or negative penalty; Math `50.00%`, CT `33.33%`, Combined `41.67%`. | `UNKNOWN` |
| `SCR-05` | Any valid attempt | Any valid attempt | Any | Result payload and rendered DOM contain unofficial-practice disclaimer and zero invented normalized scores, percentiles, or scholarship predictions. | `UNKNOWN` |

## 5. End-to-End Acceptance Journeys ([DIRECTIVE.md](../product/DIRECTIVE.md) Sec. 16)

1. **`E2E-STU-01` Full Student Lifecycle (`UNKNOWN`):**
   - Register new student account -> complete email/OTP identity verification -> browse published mock catalog -> complete sandbox payment through test payment adapter -> assert entitlement row exists -> launch full mock (30 Math + 33 CT + 1 open-ended) -> toggle question flag, option eliminator, and scratchpad/reference modal -> trigger hard browser refresh at Q18 -> verify Q1-Q18 answers and server timer survive -> submit exam -> verify Math, CT, and Combined percentages + unofficial disclaimer -> open mistake review and topic breakdown -> verify exact XP and single achievement unlock -> sign out, sign back in, and resume targeted topic practice.
2. **`E2E-ADM-01` Administrator Lifecycle (`UNKNOWN`):**
   - Sign in as admin -> create draft exam with original practice items -> preview exam -> publish `v1` -> inspect user list and entitlement history -> verify payment transaction audit trail -> check health/metrics endpoint.
3. **`E2E-GUARD-01` Content & Brand Compliance Scan (`UNKNOWN`):**
   - Automated static + DOM check asserting zero copied exam items, zero College Board/Bluebook trademarked assets, zero `"affiliated with Cardiff University"` strings, and zero committed `.env` secrets or real student PII in fixtures.

## 6. Test Data & Fixture Rules

- Author 100% synthetic practice fixtures (`tests/fixtures/synthetic-exam-v1.json`) with deterministic arithmetic and logic stems created solely for testing.
- Generate synthetic users with `@example.test` addresses and fake IIN/phone placeholders; never copy production dumps or real minor student records into CI or developer environments.
- Seed scripts must be deterministic and idempotent so Playwright and k6 workers can reset isolated test tenants between runs.

## 7. CI Merge Gates (Recommended)

1. Static checks: TypeScript `tsc --noEmit`, linter, secret scan, and brand/disclaimer assertion (`UNKNOWN`).
2. Unit + PostgreSQL integration suite (`REL-01`..`REL-10`, `SCR-01`..`SCR-05`, authz matrix) (`UNKNOWN`).
3. Playwright critical-path E2E (`E2E-STU-01`, `E2E-ADM-01`) + `@axe-core/playwright` WCAG 2.2 AA scan (`UNKNOWN`).
4. Pre-release staging gate: 250-candidate k6 regression run on every release candidate; 500 and 1000-candidate runs before cohort exam windows (`UNKNOWN`).

Related: [QA-AND-SECURITY-PLAN.md](QA-AND-SECURITY-PLAN.md), [LOAD-TESTING.md](LOAD-TESTING.md), [ACCESSIBILITY.md](ACCESSIBILITY.md), [DIRECTIVE.md](../product/DIRECTIVE.md)
