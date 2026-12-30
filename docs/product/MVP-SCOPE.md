# v1.0 Commercial Release Scope (`MVP-SCOPE.md`) — elevate prep

**Related Documents:** [PRD.md](PRD.md) · [USER-JOURNEYS.md](USER-JOURNEYS.md) · [FEATURE-MATRIX.md](FEATURE-MATRIX.md) · [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md) · [ROADMAP.md](../ROADMAP.md)

> **Terminology Note:** Per Directive opening requirements, **elevate prep** is a real commercial client product — never a disposable prototype or fake landing page. In this repository, `MVP-SCOPE.md` defines the **Minimum Commercial Release Scope (v1.0)**: the smallest complete, production-hardened system that satisfies 100% of Directive Section 16's end-to-end commercial journey without speculative bloat.

---

## 1. v1.0 Must-Ship Scope (In Scope)

Every slice below is mandatory for the first commercial release and backed by PostgreSQL persistence.

### Slice 1 — Branded Public Presence, Auth & Verification
- Public landing page and package overview in the **elevate** brand (`#9FBAF1`, `#FDFDF5`, `#3D568F`, `#EAF3B2`) with explicit Cardiff University non-affiliation disclosure.
- Email/password registration, identity verification gate, login/logout, password recovery, timezone preference (`Asia/Almaty` default), and strict server-side RBAC (`STUDENT`, `CONTENT_ADMIN`, `SUPER_ADMIN`).

### Slice 2 — Kazakhstan Payments & Entitlements
- Commercial preparation packages priced in KZT and auditable `Order` state machine (`PENDING -> PAID | FAILED | EXPIRED | REFUNDED`).
- Clean `PaymentProvider` adapter shipping with:
  1. `MockPaymentProvider` for local development, automated CI, and staging verification.
  2. Verified Kaspi-compatible merchant integration (or approved Kazakhstan PSP adapter established in `docs/research/payments-and-business.md`, subject to client merchant KYB credentials).
- Idempotent webhook/callback handling, atomic `Entitlement` issuance, and a student purchase history page showing paid, pending, failed, and refunded orders.

### Slice 3 — Realistic Two-Paper Examination Engine (Core Value)
- Pre-exam details, rules, and browser/device readiness check.
- Immutable exam snapshot per attempt and authoritative server-deadline state machine (`NOT_STARTED -> IN_PROGRESS -> SECTION_COMPLETED -> SUBMITTED -> SCORED` + `INTERRUPTED`, `EXPIRED_AUTO_SUBMITTED`, `INVALIDATED`).
- Exact Cardiff University Kazakhstan Entrance Test structure:
  - **Section 1 — Mathematics:** 30 MCQs (4-option A–D and 5-option A–E, KaTeX math, diagrams/tables), 60 minutes, irreversible section lock on completion.
  - **Section 2 — Critical Thinking:** 33 MCQs (resizable split-panel passage/chart + question) + Question 34 open-ended tie-breaker prompt, 60 minutes.
- Exam tools: Question Navigator grid, Mark for Review, Option Eliminator, CT Passage Highlighter & Notes, Hide Timer toggle with auto-reveal warnings, keyboard shortcuts, and text zoom.
- Strict exam quarantine: no calculator, no gamification UI, no upsells, no AI widgets.
- Local write-ahead persistence + versioned idempotent autosave surviving page refreshes, transient disconnects, and duplicate tab mistakes without silent answer loss.
- Deterministic raw percentage scoring (`Math/30`, `CT/33`, equal 50/50 average + rounded integer percentage; Q34 stored and excluded from numeric MCQ percentage).

### Slice 4 — Post-Exam Learning, Practice & Dashboard
- Immediate post-submission score summary, topic-by-topic accuracy report, subject overview and performance history, full mistake review with written explanations, and side-by-side Q34 original model answer / tie-breaker rubric comparison.
- Original seeded practice content (at least 1 complete 64-item mock paper + targeted practice bank across Mathematics and Critical Thinking topics).
- Topic-level untimed practice sets and timed mini-quizzes (with optional practice-only scratchpad).
- Separate per-topic mastery tracking and deterministic rule-based practice recommendations.
- Progressive-disclosure Student Dashboard showing next recommended action, mock score trend, weakest topics, active entitlements, and study consistency.

### Slice 5 — Restrained Gamification
- Append-only idempotent XP event ledger, configurable student leveling curve, timezone-aware daily streaks, core milestone achievements, and optional daily/weekly study missions — rendered on dashboard and learning screens only.

### Slice 6 — Administrative Console & Operational Readiness
- Content Admin: Question CRUD (KaTeX + passage + image assets + answer keys + explanations), Exam Blueprint Builder, pre-publish validation gate, and versioned publishing.
- Platform Admin: User search, manual entitlement grant/revoke with audit reason, attempt inspection/invalidation, financial order ledger, aggregate business analytics (registered/active students, attempts, completion rates, average results, popular exams, challenging topics, sales, failed payments, error counts), and platform health indicators.
- Verified quality gates: unit, integration, and Playwright E2E coverage, WCAG 2.2 AA timed-exam compliance, authorization matrix tests, and **1,000 concurrent candidate** load verification.

---

## 2. Lean Production Simplifications in v1.0

To keep infrastructure and operational complexity low for a small team serving 500–1,000 students:

| Area | v1.0 Production Choice | Why This Is Sufficient |
| :--- | :--- | :--- |
| **Deployment Topology** | Single modular monolith (TanStack Start + PostgreSQL + Drizzle) | Eliminates microservice network hops, distributed transaction bugs, and DevOps overhead at 1,000-user scale. |
| **Recommendations** | Deterministic formula (mastery + recency + error count) | Predictable, instant, zero inference bill, and directly explainable to students. |
| **Q34 Open-Ended Evaluation** | Timed writing capture + original model answer & self-check rubric | Matches official Cardiff rules where Q34 carries 0 numeric percentage marks and acts strictly as a tie-breaker, without copying official content. |
| **Score Reporting** | Exact & rounded Raw Percentage (`(Math % + CT %) / 2`) | Honest and transparent; avoids fabricating Cardiff's confidential cohort-equating parameters. |
| **Content Authoring** | Structured Markdown + KaTeX + uploaded SVG/PNG assets | Fast, reliable authoring for academic editors without building a complex WYSIWYG vector editor. |

---

## 3. Deferred to Post-v1.0 (v1.1+)

These items are explicitly optional in the directive and excluded from the critical path of the initial launch:

1. **Opt-In Nickname Private Cohort Leaderboards:** Marked "evaluate optional" in Directive §4; defer until real student cohorts exist.
2. **AI Tutor & Dynamically Generated Explanations:** Marked optional future enhancement in Directive §4; v1 ships human-authored explanations and deterministic recommendations only.

---

## 4. Permanently Cut (Out of Scope)

Cut completely because the brief either forbids or does not require them:
- Artificial SAT multi-module adaptive routing.
- In-exam calculator.
- Public identifiable student leaderboards, social feeds, or discussion forums.
- Copied Cardiff / SAT / Bluebook exam questions or copyrighted UI artwork.
- Unofficial / scraped Kaspi automation or invented statistical score-standardization curves.
- Native iOS / Android mobile apps or B2B school administration portals.

---

## 5. v1.0 Go-Live Exit Gates (Definition of Done)

v1.0 cannot launch to real students until every gate passes:

- [ ] Complete Directive §16 journey passes end-to-end in Playwright against real PostgreSQL persistence (Register -> Verify -> Purchase -> Receive Entitlement -> Start Mock -> Use Tools -> Survive Hard Refresh -> Submit -> View Raw Score, Mistakes & Topic Breakdown -> Earn Idempotent XP & Achievement -> Return to Practice).
- [ ] Admin journey passes end-to-end (Author Math & CT items -> Validate & Publish Exam -> Manage User & Audited Entitlement -> Review Orders, Analytics & Health).
- [ ] Zero answer keys or explanations leak in pre-`SCORED` network responses.
- [ ] Authorization matrix passes 100% (`STUDENT` blocked from admin and peer attempts).
- [ ] Load test passes at **250, 500, and 1,000 concurrent candidates** with zero lost/corrupted submissions.
- [ ] WCAG 2.2 AA contrast, keyboard-only exam completion, and `prefers-reduced-motion` checks pass.
