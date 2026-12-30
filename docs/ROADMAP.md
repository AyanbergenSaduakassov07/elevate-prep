# Execution Roadmap — elevate prep

**Related Documents:** [PRD.md](product/PRD.md) · [USER-JOURNEYS.md](product/USER-JOURNEYS.md) · [FEATURE-MATRIX.md](product/FEATURE-MATRIX.md) · [ACCEPTANCE-CRITERIA.md](product/ACCEPTANCE-CRITERIA.md) · [MVP-SCOPE.md](product/MVP-SCOPE.md)

This roadmap sequences delivery of **elevate prep** across Phases 0–7 (Directive §14). Work is structured so independent research, pure domain rules, and static UI prototypes run in parallel early, while high-risk examination reliability lands before secondary gamification and visual polish.

---

## Phase Dependency Overview

```mermaid
flowchart LR
    P0["Phase 0: Research, Domain & Design"] --> P1["Phase 1: Functional Foundation"]
    P1 --> P2["Phase 2: Examination Engine (P0)"]
    P2 --> P3["Phase 3: Content Management"]
    P2 --> P4["Phase 4: Student Learning Platform"]
    P1 --> P5["Phase 5: Kazakhstan Payments"]
    P3 --> P6["Phase 6: Gamification & Brand Polish"]
    P4 --> P6
    P5 --> P6
    P6 --> P7["Phase 7: QA, 1000-User Load & Launch"]
```

---

## Phase 0 — Research, Domain Logic & Design Foundation

**Objective:** Lock verified external facts, architecture contracts, pure domain scoring/state rules, brand tokens, and original seed content before wiring application routes.

- **Deliverables:**
  - Official Cardiff Kazakhstan Entrance Test verification & topic taxonomy (`docs/research/examination-research.md`).
  - Bluebook UX/tool interaction breakdown (`docs/research/bluebook-analysis.md`) and motion rules (`docs/research/motion-design.md`).
  - Competitor & deterministic gamification specification (`docs/research/competitor-benchmark.md`, `docs/research/gamification-system.md`).
  - Kazakhstan merchant payment & personal-data compliance study (`docs/research/payments-and-business.md`).
  - Product specification suite (`docs/product/PRD.md`, `USER-JOURNEYS.md`, `FEATURE-MATRIX.md`, `ACCEPTANCE-CRITERIA.md`, `MVP-SCOPE.md`, `docs/ROADMAP.md`).
  - System architecture, Drizzle PostgreSQL schema, exam state machine, and QA/load plans (`docs/architecture/*`, `docs/quality/*`).
  - Accessible design system tokens from `docs/design/assets/` (`docs/design/*`) and standalone static HTML/CSS/JS prototypes (`prototypes/exam/`, `prototypes/dashboard/`).
  - Pure tested domain package (`packages/domain`: raw scoring, attempt state machine, server deadline checks, conflict-free answer reconciliation, idempotent submit) and validated 64-item original practice paper (`content/seed/`).
- **Exit Gate:** Every factual claim cites a verified URL or is tagged `UNVERIFIED`; `@elevate/domain` unit tests and `content/seed` validator pass 100%; WCAG 2.2 AA token contrast ratios are measured.

---

## Phase 1 — Functional Foundation

**Objective:** Stand up the monorepo, database migrations, authentication, RBAC, and shared layout shell.

- **Deliverables:**
  - `pnpm` workspace (`apps/web` on TanStack Start + React 19 + TypeScript strict + Tailwind v4; `packages/database` on Drizzle + PostgreSQL; `packages/domain`; local `docker-compose.yml` + `.env.example`).
  - Initial Drizzle migrations for users, sessions, roles, audit logs, and health probes.
  - Better Auth integration: registration, identity/email verification gate, login/logout, password reset, student profile with IANA timezone (`Asia/Almaty` default).
  - Server-side authorization middleware enforcing `STUDENT`, `CONTENT_ADMIN`, and `SUPER_ADMIN` boundaries.
  - Public landing shell (with independent non-affiliation disclaimer), student app navigation shell, and admin layout shell using base design tokens.
- **Exit Gate:** Clean `pnpm install`, typecheck, build, and migration run from scratch; auth & RBAC integration tests (`AC-AUTH-01` through `AC-AUTH-03`) pass.

---

## Phase 2 — Examination Engine (Highest Functional Priority)

**Objective:** Deliver the complete, crash-resilient two-paper mock examination lifecycle end-to-end against PostgreSQL.

- **Deliverables:**
  - Mock exam catalog, rules/instructions views, and browser/device readiness check.
  - Attempt creation with immutable exam/question/answer-key snapshotting (`AC-EXAM-01`) and strict stripping of keys/explanations before `SCORED` (`AC-AUTH-04`).
  - Authoritative state machine (`NOT_STARTED -> IN_PROGRESS -> SECTION_COMPLETED -> SUBMITTED -> SCORED` + timeout, interruption, and invalidation paths).
  - Exam workspace UI: fixed compact header, server-synced countdown timer with Hide Timer toggle and 10m/5m warnings, Mathematics single-pane KaTeX/diagram view, Critical Thinking resizable split-panel passage/question view (MCQs 1–33 + Q34 open-ended editor), Question Navigator overview grid, and strict quarantine of non-exam UI (`AC-EXAM-07`).
  - Exam tools: Mark for Review, Option Eliminator (4- and 5-option items), CT passage text highlighting & inline notes, keyboard shortcuts, and accessible zoom.
  - Offline-first IndexedDB/localStorage write-ahead queue + idempotent, revision-ordered autosave endpoint, refresh recovery, multi-tab lease fencing, and irreversible Mathematics -> Critical Thinking section transition.
  - Submission confirmation, deterministic raw percentage scoring (`@elevate/domain`), completion screen, and baseline results view.
- **Exit Gate:** Full 64-item mock attempt completes end-to-end in automated integration + Playwright E2E tests including mid-exam hard refresh, simulated offline reconnect, out-of-order sync packets, clock-skew rejection, and duplicate tab fencing (`AC-EXAM-*`, `AC-TOOL-*`, `AC-RES-*`).

---

## Phase 3 — Content Management & Exam Publishing

**Objective:** Give Content Admins self-service tooling to author original questions, manage diagrams/passages, validate blueprints, and publish immutable exam versions.

- **Deliverables:**
  - Admin Question Bank CRUD: subject/topic/subtopic/difficulty metadata, KaTeX live preview, passage & chart asset attachments, 4- or 5-option configuration, answer key, written explanation, and Q34 open-ended model rubric editor.
  - Exam Blueprint Builder: section configuration (default 30 Math / 60m + 33 CT MCQ & 1 open / 60m, counts configurable), student-view preview, and pre-publish validation gate (`AC-ADMIN-01`).
  - Seed loader importing `content/seed/` fictional/original practice sets cleanly into PostgreSQL.
- **Exit Gate:** Admin authors items, validates, and publishes a new exam version via UI; active attempts on prior versions remain isolated on their original snapshots.

---

## Phase 4 — Student Learning Platform

**Objective:** Turn raw exam scores into actionable diagnostic learning, mistake remediation, and targeted topic mastery.

- **Deliverables:**
  - Progressive-disclosure Student Dashboard: readiness hero & next-action CTA, score history trend (Math %, CT %, Combined Raw %), weakest topics panel, and active entitlements summary.
  - Rich Mistake Review: filterable question review (`Incorrect`, `Unanswered`, `Marked`), step-by-step explanations, and Q34 student text vs. model tie-breaker rubric view (`AC-LEARN-01`).
  - Separate topic skill-mastery engine and deterministic rule-based recommendation engine (`AC-LEARN-02`).
  - Topic-level untimed practice sessions and timed mini-quizzes (with practice-only optional scratchpad) responsive across desktop, tablet, and mobile.
- **Exit Gate:** Completing a mock or practice set updates topic mastery and deterministic recommendations accurately without mutating historical mock raw scores.

---

## Phase 5 — Kazakhstan Payments & Entitlements

**Objective:** Monetize exam packages cleanly with auditable KZT orders, provider abstraction, and atomic access entitlements.

- **Deliverables:**
  - Package catalog, KZT checkout flow, and `Order` persistence (`PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`).
  - `PaymentProvider` interface + deterministic `MockPaymentProvider` for local/CI/staging testability.
  - Verified Kaspi-compatible merchant payment integration (implementing only legitimate merchant-supported mechanisms confirmed in Phase 0 research and client KYB onboarding).
  - Idempotent webhook processor, atomic `Entitlement` issuance/consumption, student purchase history, and Platform Admin financial order ledger + manual audited entitlement overrides + aggregate business analytics (students, attempts, completion, average results, popular exams, challenging topics, sales, failed payments, error counts) and health indicators.
- **Exit Gate:** Payment unit, integration, and replay/concurrency webhook tests (`AC-PAY-01`, `AC-PAY-02`) pass with zero duplicate entitlements or unauthorized exam starts.

---

## Phase 6 — Gamification & Brand Design Refinement

**Objective:** Layer motivating progression and elevate brand polish onto the dashboard and learning flows while keeping the exam workspace calm and distraction-free.

- **Deliverables:**
  - Append-only idempotent XP event ledger, configurable student levels, timezone-accurate daily streaks (`AC-GAME-01`), core milestone achievements, and optional daily/weekly study missions.
  - Full integration of supplied **elevate** brand assets from `docs/design/assets/` on marketing, dashboard, and learning completion states.
  - Restrained microinteractions and progress transitions honoring `prefers-reduced-motion`, strictly quarantined outside active exam routes.
- **Exit Gate:** Duplicate event replay grants zero extra XP; timezone rollover tests pass around UTC/Almaty midnight boundaries; exam routes remain 100% free of gamification elements.

---

## Phase 7 — Quality Assurance, Load Verification & Production Readiness

**Objective:** Prove reliability, security, accessibility, and 1,000-candidate concurrency before opening to real scholarship applicants.

- **Deliverables:**
  - Full automated test pyramid: domain unit suite, database/API integration suite, and Playwright E2E full commercial journey (`Directive §16`).
  - Security & authorization matrix audit (cross-student IDOR checks, pre-`SCORED` payload inspection, webhook signature verification, rate limiting, secret hygiene).
  - WCAG 2.2 AA accessibility audit for timed assessment (keyboard-only exam run, screen-reader timer warnings, zoom/reflow, measured palette contrast).
  - Staged load tests at **250, 500, and 1,000 concurrent exam candidates** (`AC-NFR-01`) plus fault-injection recovery tests (mid-submit disconnects, DB pool saturation, tab collisions).
  - Deployment runbook, backup/restore verification, monitoring alerts, and production launch checklist.
- **Exit Gate:** All acceptance criteria in [ACCEPTANCE-CRITERIA.md](product/ACCEPTANCE-CRITERIA.md) and release gates in [MVP-SCOPE.md](product/MVP-SCOPE.md) pass with documented evidence.

---

## Top Delivery Risks & Mitigations

| Risk | Impact | Mitigation Built Into Roadmap |
| :--- | :--- | :--- |
| **Mid-exam answer loss on flaky connections or simultaneous Final Submit spike** | Critical trust failure | Phase 2 builds local IndexedDB write-ahead + revisioned idempotent autosave first; Phase 7 validates 1,000-user thundering-herd submit via `k6`. |
| **Kaspi merchant KYB / contract approval lead time** | Blocks live KZT collection | Phase 5 isolates payments behind `PaymentProvider` + `MockPaymentProvider` so engineering, QA, and staging never block on external bank paperwork. |
| **Brand light blue (`#9FBAF1`) & lime (`#EAF3B2`) failing text contrast on cream (`#FDFDF5`)** | Fails WCAG 2.2 AA & fatigues eyes in 120m tests | Phase 0 locks accessible dark slate (`#3D568F`) / neutral ink tokens for text and restricts cornflower/lime to decorative surfaces and badges. |
| **Admin content edits corrupting in-progress exams** | Invalidates student scores | Phase 2 freezes immutable JSON/relational exam snapshots at attempt start (`AC-EXAM-01`). |
