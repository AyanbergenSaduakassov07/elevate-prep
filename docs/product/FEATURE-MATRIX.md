# Feature Matrix — elevate prep

**Related Documents:** [PRD.md](PRD.md) · [USER-JOURNEYS.md](USER-JOURNEYS.md) · [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md) · [MVP-SCOPE.md](MVP-SCOPE.md) · [ROADMAP.md](../ROADMAP.md)

Release tiers:
- **v1.0 (Required):** Mandatory for commercial launch per Directive Sections 1, 4, 14, and 16.
- **Deferred (Post-v1.0):** Mentioned as optional in the directive; intentionally deferred until after v1.0 stability is proven.
- **Cut (Excluded):** Not required by the brief or prohibited by official exam / project rules.

Exam-Mode Policy indicates whether a feature may appear inside the strict mock examination workspace (`Allowed`, `Practice-Only`, or `Quarantined / Blocked`).

---

## 1. Accounts, Authentication & Access Control

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `AUTH-01` | Public landing page, exam overview & pricing | Visitor | v1.0 | Phase 1 | Quarantined | Must display independent-brand (`elevate`) non-affiliation notice. |
| `AUTH-02` | Email registration, login, logout & password reset | Visitor / Student | v1.0 | Phase 1 | Quarantined | Session-based auth (Better Auth) with HTTP-only secure cookies. |
| `AUTH-03` | Account email / identity verification | Student | v1.0 | Phase 1 | Quarantined | Required before purchasing or starting full mock exams (Directive §16). |
| `AUTH-04` | Student profile & IANA timezone setting | Student | v1.0 | Phase 1 | Quarantined | Defaults to `Asia/Almaty`; governs daily streak rollover. |
| `AUTH-05` | Role-based access control (`STUDENT`, `CONTENT_ADMIN`, `SUPER_ADMIN`) | All | v1.0 | Phase 1 | Allowed (enforced) | Server-enforced on every loader, API route, and attempt mutation. |

---

## 2. Realistic Examination Engine & Integrity

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `EXAM-01` | Mock exam catalog, rules & instructions flow | Student | v1.0 | Phase 2 | Allowed (pre-start) | Shows 60m Math + 60m CT structure, no-calculator rule, entitlement check. |
| `EXAM-02` | Device, storage, network & viewport readiness check | Student | v1.0 | Phase 2 | Allowed (pre-start) | Desktop-first (`>=1024px`); warns on mobile screens before start. |
| `EXAM-03` | Immutable attempt snapshot creation | System | v1.0 | Phase 2 | Allowed | Locks question prompts, options, passages, durations, and keys per attempt. |
| `EXAM-04` | Explicit attempt state machine (`NOT_STARTED` -> `SCORED` + exceptions) | System | v1.0 | Phase 2 | Allowed | Includes `INTERRUPTED`, `EXPIRED_AUTO_SUBMITTED`, `INVALIDATED`. |
| `EXAM-05` | Sequential two-section enforcement (Math -> CT) | Student / System | v1.0 | Phase 2 | Allowed | Paper 1 Math (30 MCQ, 60m) locks irreversibly before Paper 2 CT (34 items, 60m). |
| `EXAM-06` | Server-authoritative countdown timer + Hide Timer toggle | Student / System | v1.0 | Phase 2 | Allowed | Immune to client clock edits; auto-shows warnings at 10m and 5m left. |
| `EXAM-07` | Mathematics layout (KaTeX equations, diagrams, tables, 4/5 options) | Student | v1.0 | Phase 2 | Allowed | Renders both 4-option (A–D) and 5-option (A–E) MCQs cleanly. |
| `EXAM-08` | Critical Thinking resizable split-panel layout | Student | v1.0 | Phase 2 | Allowed | Left: passage/chart; Right: active MCQ (1–33) or open-ended response (Q34). |
| `EXAM-09` | Local write-ahead queue + idempotent versioned autosave | System | v1.0 | Phase 2 | Allowed | Reconciles out-of-order updates; never silently drops student answers. |
| `EXAM-10` | Refresh recovery, offline resilience & multi-tab fencing | System | v1.0 | Phase 2 | Allowed | Restores exact position on reload; fences stale duplicate tabs. |
| `EXAM-11` | Pre-submit section/exam review grid & confirmation modal | Student | v1.0 | Phase 2 | Allowed | Displays answered, unanswered, and marked-for-review item counts. |
| `EXAM-12` | Deterministic raw percentage scoring & Q34 capture | System | v1.0 | Phase 2 | Allowed (post-submit) | `Math/30`, `CT/33`, equal 50/50 mean + rounded %; Q34 stored & excluded from MCQ %. |

---

## 3. Examination & Practice Workspace Tools

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TOOL-01` | Question Navigator popover / overview grid | Student | v1.0 | Phase 2 | Allowed | Direct jump within current active section with status badges. |
| `TOOL-02` | Mark for Review toggle | Student | v1.0 | Phase 2 | Allowed | Persisted locally and synced to attempt state. |
| `TOOL-03` | Answer Option Eliminator (A–D / A–E cross-out) | Student | v1.0 | Phase 2 | Allowed | Independent of selected answer; persisted across reloads. |
| `TOOL-04` | Passage text highlighting & inline question notes | Student | v1.0 | Phase 2 | Allowed | Enabled on Critical Thinking passages and configured questions. |
| `TOOL-05` | Keyboard navigation shortcuts & accessible text zoom | Student | v1.0 | Phase 2 | Allowed | Full keyboard exam completion (WCAG 2.2 AA). |
| `TOOL-06` | Digital on-screen scratchpad | Student | v1.0 | Phase 4 | Practice-Only | Permitted in practice sets; disabled in strict Cardiff mock mode by default. |

---

## 4. Learning, Practice & Mistake Review

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `LEARN-01` | Subject, topic, subtopic & difficulty taxonomy | System / Admin | v1.0 | Phase 3–4 | Quarantined | Separates Mathematics topics and Critical Thinking reasoning skills. |
| `LEARN-02` | Post-exam results breakdown & topic accuracy report | Student | v1.0 | Phase 2–4 | Quarantined | Unlocked only when attempt reaches `SCORED`. |
| `LEARN-03` | Mistake review with step-by-step written explanations | Student | v1.0 | Phase 4 | Quarantined | Includes Q34 open-ended response side-by-side with model answer rubric. |
| `LEARN-04` | Untimed topic practice & short practice sessions | Student | v1.0 | Phase 4 | Quarantined | Configurable by subject, topic, and difficulty. |
| `LEARN-05` | Timed mini-quizzes | Student | v1.0 | Phase 4 | Quarantined | Short 10–20 min drills for pacing practice on desktop, tablet, or mobile. |
| `LEARN-06` | Separate per-topic skill mastery calculation | System | v1.0 | Phase 4 | Quarantined | Tracked independently from mock exam raw scores. |
| `LEARN-07` | Deterministic learning recommendation engine | System | v1.0 | Phase 4 | Quarantined | Rule-based prioritization of weakest/stale topics; zero LLM dependency. |
| `LEARN-08` | Subject overview, practice history & historical performance | Student | v1.0 | Phase 4 | Quarantined | Subject-level overview with topic breakdown and longitudinal performance history. |

---

## 5. Student Dashboard, Gamification & Visual Polish

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `DASH-01` | Progressive-disclosure Student Dashboard | Student | v1.0 | Phase 4 | Quarantined | Readiness summary, next action CTA, score trend, weak topics, entitlements. |
| `GAME-01` | Idempotent XP event ledger & configurable levels | Student / System | v1.0 | Phase 6 | Quarantined | Deduplicated XP grants for mocks, practice, mistake review, and missions. |
| `GAME-02` | Timezone-aware daily learning streaks | Student / System | v1.0 | Phase 6 | Quarantined | Uses student's IANA timezone; non-punitive copy on missed days. |
| `GAME-03` | Core achievements & milestone badges | Student | v1.0 | Phase 6 | Quarantined | Distinct icons; restrained elevation/motion respecting `prefers-reduced-motion`. |
| `GAME-04` | Optional daily & weekly learning missions | Student | v1.0 | Phase 6 | Quarantined | Opt-in / non-blocking study targets (e.g., review 5 mistakes, 1 topic set). |
| `GAME-05` | Private opt-in nickname cohort leaderboards | Student | Deferred | Post-v1.0 | Quarantined | Marked optional ("evaluate") in Directive §4; deferred post-launch. |
| `GAME-06` | AI tutor & dynamically generated explanations | Student | Deferred | Post-v1.0 | Quarantined | Explicitly optional future enhancement in Directive §4; not part of v1.0. |

---

## 6. Payments, Entitlements & Administration

| ID | Feature | Role | Tier | Phase | Exam-Mode Policy | Notes & Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PAY-01` | Exam packages, KZT pricing & order lifecycle | Student / System | v1.0 | Phase 5 | Quarantined | Tracks `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`. |
| `PAY-02` | `PaymentProvider` interface + `MockPaymentProvider` | System | v1.0 | Phase 5 | Quarantined | Enables deterministic local, CI, and staging E2E checkout verification. |
| `PAY-03` | Kaspi-compatible merchant payment adapter | Student / System | v1.0 | Phase 5 | Quarantined | Uses only legitimate merchant-supported APIs/PSP flows (`UNVERIFIED` until KYB). |
| `PAY-04` | Atomic entitlements & student purchase history | Student / System | v1.0 | Phase 5 | Quarantined | Enforces package access limits and expiry dates. |
| `ADMIN-01` | Question bank CRUD (KaTeX, passages, assets, keys) | Content Admin | v1.0 | Phase 3 | Quarantined | Preview mode for Math equations and CT split passages. |
| `ADMIN-02` | Exam blueprint builder, validation & publishing | Content Admin | v1.0 | Phase 3 | Quarantined | Blocks publishing incomplete papers or items missing keys/explanations. |
| `ADMIN-03` | User management, entitlement overrides & attempt audit | Platform Admin | v1.0 | Phase 1–5 | Quarantined | Includes audited attempt invalidation and manual access grants. |
| `ADMIN-04` | Financial ledger, business analytics & platform health dashboard | Platform Admin | v1.0 | Phase 5–7 | Quarantined | Displays payment webhooks, aggregate student/attempt/result/sales metrics, active attempts, and sync error metrics without unnecessary personal data. |
| `ADMIN-05` | Student purchase history page | Student | v1.0 | Phase 5 | Quarantined | Lists completed, pending, failed, refunded orders and active entitlements. |

---

## 7. Explicitly Cut Features (Out of Scope)

| ID | Cut Item | Reason for Removal |
| :--- | :--- | :--- |
| `CUT-01` | SAT-style adaptive module routing | Forbidden by Directive §4 unless specified; Cardiff exam uses linear fixed sections. |
| `CUT-02` | Embedded calculator (Desmos / scientific) | Prohibited by official Cardiff Entrance Test Policy (§5.2). |
| `CUT-03` | Automated AI numeric grading of Q34 open-ended essay | Official score excludes Q34 from % marks; model rubric comparison suffices without fake marks. |
| `CUT-04` | Publicly identifiable student score leaderboards | Prohibited by Directive §4 privacy rules. |
| `CUT-05` | Fabricated Cardiff statistical standardization curves | Prohibited by `AGENTS.md`; live cohort standardization parameters are unpublished (`UNVERIFIED`). |
| `CUT-06` | Native mobile apps, video lectures, forums, B2B school portals | Not required by brief; increases operational complexity beyond target scope. |
