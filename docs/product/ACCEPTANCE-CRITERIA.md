# Acceptance Criteria — elevate prep

**Related Documents:** [PRD.md](PRD.md) · [USER-JOURNEYS.md](USER-JOURNEYS.md) · [FEATURE-MATRIX.md](FEATURE-MATRIX.md) · [MVP-SCOPE.md](MVP-SCOPE.md) · [ROADMAP.md](../ROADMAP.md)

Every criterion below is directly executable as an automated test (`[Unit]`, `[Integration]`, `[E2E]`, `[Security]`, `[A11y]`, or `[Load]`). No feature meets the Definition of Done (Directive §16) until its associated criteria pass against real PostgreSQL persistence.

---

## 1. Authentication, Verification & Authorization (`AC-AUTH`)

- **`AC-AUTH-01` Account Registration & Verification Gate `[Integration, E2E]`**
  - **Given** a visitor registers with a valid email, password, and timezone (`Asia/Almaty`)
  - **When** they attempt to purchase a paid package or start a full mock exam before verifying their identity
  - **Then** the server blocks the action with `403 Forbidden` (`EMAIL_UNVERIFIED`) and prompts verification; once verified, the same request succeeds.
- **`AC-AUTH-02` Cross-Student Attempt Isolation `[Security, Integration]`**
  - **Given** Student A owns `attempt_123` (`IN_PROGRESS` or `SCORED`)
  - **When** authenticated Student B requests `GET /api/attempts/attempt_123` or `POST /api/attempts/attempt_123/answers`
  - **Then** the server returns `403` or `404` and writes zero mutations to `attempt_123`.
- **`AC-AUTH-03` Admin Route Enforcement `[Security, Integration]`**
  - **Given** an authenticated user with role `STUDENT`
  - **When** they call any `/admin/*` UI loader or admin mutation endpoint (questions, exams, orders, users)
  - **Then** the server rejects the request with `403 Forbidden` before executing business logic.
- **`AC-AUTH-04` Pre-Submission Answer-Key Confidentiality `[Security, Integration]`**
  - **Given** an exam attempt in `NOT_STARTED`, `IN_PROGRESS`, `SECTION_COMPLETED`, or `INTERRUPTED` status
  - **When** the client inspects network payloads, SSR HTML state, or API responses for that attempt
  - **Then** zero `correctOption`, `answerKey`, `explanation`, or `modelAnswer` fields are present in any payload prior to `SCORED`.

---

## 2. Payments & Entitlements (`AC-PAY`)

- **`AC-PAY-01` Idempotent Payment Confirmation & Atomic Entitlement `[Integration, E2E]`**
  - **Given** a verified student creates `order_001` (`PENDING`) for a 3-mock bundle
  - **When** the `PaymentProvider` (`MockPaymentProvider` in CI) delivers the signed `payment.succeeded` callback three times concurrently with the same provider transaction ID
  - **Then** `order_001` transitions to `PAID` once, exactly **1** `Entitlement` record (`remaining_mocks = 3`) is created, and duplicate deliveries return `200 OK` without side effects.
- **`AC-PAY-02` Failed / Unpaid Order Isolation `[Integration]`**
  - **Given** `order_002` receives a `payment.failed` or `expired` event
  - **When** the student requests `POST /api/attempts` for a paid mock exam without an active entitlement
  - **Then** the server rejects attempt creation with `403 Forbidden` (`ENTITLEMENT_REQUIRED`).
- **`AC-PAY-03` Student Purchase History `[E2E]`**
  - **Given** a student has `1` `PAID` order, `1` `FAILED` order, and `1` `REFUNDED` order
  - **When** they open Purchase History
  - **Then** all three orders appear with package name, KZT amount, date, and status, and only the paid (non-refunded) order shows active entitlement access.

---

## 3. Realistic Examination Lifecycle & Scoring (`AC-EXAM`)

- **`AC-EXAM-01` Immutable Snapshot Isolation `[Unit, Integration]`**
  - **Given** Student A starts an attempt on `Mock Exam v1` (`IN_PROGRESS`)
  - **When** a Content Admin subsequently edits Question 5's prompt, options, or correct key and publishes `Mock Exam v2`
  - **Then** Student A's active attempt continues rendering and scoring against `Mock Exam v1`'s frozen snapshot without alteration.
- **`AC-EXAM-02` Two-Section Order & Irreversible Section Lock `[Unit, Integration, E2E]`**
  - **Given** a standard Cardiff mock exam attempt starts
  - **When** the exam opens, active section is `MATHEMATICS` (30 MCQs, 60-minute server deadline); when the student confirms `Finish Mathematics` (or 60 minutes elapse)
  - **Then** the state advances through `SECTION_COMPLETED` into `CRITICAL_THINKING` (33 MCQs + Q34 open-ended, new 60-minute server deadline), and any API mutation targeting a `MATHEMATICS` question ID is rejected with `409 Conflict` (`SECTION_LOCKED`).
- **`AC-EXAM-03` 4-Option and 5-Option MCQ Support `[Unit, E2E]`**
  - **Given** an exam snapshot containing both 4-option (`A–D`) and 5-option (`A–E`) MCQs
  - **When** rendered in the exam workspace and scored on submission
  - **Then** 4-option items render strictly options `A–D`, 5-option items render `A–E`, and selecting an out-of-range option index via tampered HTTP request returns `400 Bad Request`.
- **`AC-EXAM-04` Authoritative Server Deadline & Clock-Tampering Immunity `[Unit, Integration]`**
  - **Given** an active section whose server `section_deadline_at` is `14:00:00Z`
  - **When** the student sets their local OS clock back to `13:15:00Z` and submits an answer mutation at `14:05:00Z` server time
  - **Then** the server rejects the late answer mutation, auto-finalizes the section/attempt using pre-deadline saved answers (`EXPIRED_AUTO_SUBMITTED -> SCORED`), and displays the remaining time solely from server-synced delta.
- **`AC-EXAM-05` Deterministic Raw Percentage Scoring & Q34 Exclusion `[Unit, Integration]`**
  - **Given** a standard exam (30 Math MCQs, 33 CT MCQs, 1 CT open-ended Q34) where a student answers 24/30 Math correctly (3 wrong, 3 blank), 22/33 CT MCQs correctly (11 wrong), and writes a 250-word Q34 response
  - **When** the attempt transitions `SUBMITTED -> SCORED`
  - **Then** `mathRawPct = 80.00` (`24/30`), `ctRawPct = 66.67` (`22/33`), `combinedRawPct = 73.333...` (`(80 + 66.666...)/2`), `roundedPct = 73`, wrong answers incur `0` penalty, and Q34 text is persisted intact without changing numeric percentages.
- **`AC-EXAM-06` Configurable Blueprint Item Counts `[Unit]`**
  - **Given** a custom mini-mock blueprint configured with `N_math = 10` and `N_ct_mcq = 10`
  - **When** scored by `@elevate/domain`
  - **Then** percentages divide by the configured blueprint denominators (`10` and `10`) rather than hardcoded constants.
- **`AC-EXAM-07` Strict Exam-Mode UI Quarantine `[E2E]`**
  - **Given** an active strict mock exam route (`/exam/:attemptId`)
  - **When** inspected in DOM and UI across the entire attempt prior to `SCORED`
  - **Then** zero calculator controls, XP counters, streak badges, achievement toasts, leaderboards, confetti animations, upgrade prompts, or AI helper widgets render.

---

## 4. Exam Workspace Tools & Layouts (`AC-TOOL`)

- **`AC-TOOL-01` Timer Visibility & Mandatory Warning Reveal `[E2E]`**
  - **Given** a student toggles `Hide Timer` during a 60-minute section
  - **When** remaining section time crosses the `5:00` warning threshold
  - **Then** the countdown timer automatically reveals (or announces via accessible live-region toast) so time-critical awareness is preserved.
- **`AC-TOOL-02` Mark for Review, Eliminator, Highlights & Notes Persistence `[E2E]`**
  - **Given** a student eliminates options `A` and `D`, selects `B`, marks the item for review, and highlights a Critical Thinking passage span with a note
  - **When** they navigate away, reload the browser, and return to that item
  - **Then** selection `B`, eliminated states on `A` and `D`, the review flag in the Question Navigator, the passage highlight, and the note text are all restored identically.
- **`AC-TOOL-03` Critical Thinking Split-Panel Layout `[E2E]`**
  - **Given** a Critical Thinking passage question on a `>=1024px` viewport
  - **When** rendered in the exam workspace
  - **Then** the passage scrolls independently in the left pane while the question stem and options remain usable in the right pane with keyboard- and pointer-accessible panel resizing.
- **`AC-TOOL-04` Navigator Answered / Unanswered / Review Counts `[E2E]`**
  - **Given** a 30-question Mathematics section where the student answers 12 items, leaves 18 blank, and marks 3 of the 12 for review
  - **When** they open the Question Navigator and section Review screen
  - **Then** item statuses match exactly, the summary displays `12 answered`, `18 unanswered`, and `3 marked for review`, and clicking a grid item jumps directly to that question within the active section only.

---

## 5. Resilience, Sync & Failure Recovery (`AC-RES`)

- **`AC-RES-01` Browser Hard-Refresh Zero Data Loss `[E2E]`**
  - **Given** a student selects an answer and triggers a hard page reload within `100ms` (before network sync completes)
  - **When** the page finishes reloading
  - **Then** the locally journaled answer reconciles to the server and appears selected on screen within `<2 seconds` with zero answer loss.
- **`AC-RES-02` Out-of-Order & Offline Answer Reconciliation `[Unit, Integration, E2E]`**
  - **Given** a student changes Q7 from `A` (`clientSeq: 10`) to `C` (`clientSeq: 11`) while on a lossy network where packet `11` arrives at the server before delayed packet `10`
  - **When** both packets are processed by the reconciliation engine
  - **Then** `C` (`clientSeq: 11`) wins deterministically, packet `10` never overwrites `11`, and going offline for 3 minutes across 8 questions queues and flushes all 8 answers cleanly upon reconnection.
- **`AC-RES-03` Idempotent Final Submission `[Unit, Integration]`**
  - **Given** a student double-clicks `Submit Examination` or retries a timed-out HTTP `POST /submit` with the same idempotency key
  - **When** processed concurrently
  - **Then** the attempt transitions to `SCORED` once, returns identical score payloads on both responses, and triggers downstream XP/mastery hooks at most once.
- **`AC-RES-04` Multi-Tab Fencing `[Integration, E2E]`**
  - **Given** an active attempt open in Tab A
  - **When** the same student opens the attempt in Tab B and claims the active tab lease
  - **Then** Tab A's autosave mutations with the superseded tab lease token are rejected (`409 STALE_TAB_LEASE`) and Tab A renders a non-destructive `Resume in this tab` lock overlay.
- **`AC-RES-05` Failed Autosave & Expired Session Recovery `[Integration, E2E]`**
  - **Given** a student with 3 unsynced local answers whose session cookie expires mid-exam and whose autosave endpoint returns a transient `503` twice before succeeding
  - **When** they complete re-authentication within the section deadline
  - **Then** the local answers remain intact, are flushed automatically after authentication, the save indicator transitions through `Saving… / Retry failed / All changes saved`, and no answer is silently discarded.

---

## 6. Learning, Dashboard, Gamification & Admin (`AC-LEARN`, `AC-GAME`, `AC-ADMIN`)

- **`AC-LEARN-01` Post-Exam Mistake Review & Q34 Rubric `[E2E]`**
  - **Given** a `SCORED` attempt with 5 incorrect MCQs and a submitted Q34 response
  - **When** the student opens Mistake Review
  - **Then** all 5 incorrect MCQs show student choice, correct key, topic tag, and written explanation, and Q34 displays the student's text alongside the original tie-breaker rubric and model answer.
- **`AC-LEARN-02` Separate Mastery & Deterministic Recommendations `[Unit, Integration]`**
  - **Given** a student with `30%` accuracy in `Algebra -> Quadratics` and `90%` accuracy in `Geometry -> Triangles`
  - **When** the recommendation engine computes next practice items twice for the unchanged profile
  - **Then** both calls return the exact same ordered recommendation list placing `Algebra -> Quadratics` ahead of `Geometry -> Triangles`, and practicing `Quadratics` updates topic mastery without mutating historical mock exam raw scores.
- **`AC-LEARN-03` Subject Overview & Learning History `[Integration, E2E]`**
  - **Given** a student has completed 2 mock attempts and 2 practice sessions across both subjects
  - **When** they open Subject Overview / Progress history
  - **Then** Mathematics and Critical Thinking each show topic-level mastery, accuracy, attempt/practice history, and scores consistent with the persisted records.
- **`AC-GAME-01` Idempotent XP Ledger & Timezone Streak Policy `[Unit, Integration]`**
  - **Given** a student configured with timezone `Asia/Almaty` (`UTC+5`) completes a practice set at `2027-01-10T23:30:00+05:00` (`18:30Z`) and another at `2027-01-11T00:30:00+05:00` (`19:30Z` on `2027-01-10` UTC)
  - **When** XP and streak evaluators process both completions (and replay the second event)
  - **Then** the streak increments to **2 consecutive local calendar days**, and replaying the completion event awards `0` duplicate XP.
- **`AC-GAME-02` Achievement Grant & Exam-Mode Quarantine `[Integration, E2E]`**
  - **Given** a student completes their first mock exam and earns the `First Mock Completed` milestone
  - **When** the attempt reaches `SCORED` and the student replays the scoring/event write, then later opens the exam workspace for a new attempt
  - **Then** the achievement is granted exactly once with its distinct icon on dashboard/achievements, and no achievement toast, XP counter, or celebration animation appears inside the active exam workspace.
- **`AC-ADMIN-01` Content Validation Before Publish `[Integration, E2E]`**
  - **Given** a draft exam missing 1 Mathematics question, missing an MCQ answer key, or containing broken KaTeX syntax
  - **When** a Content Admin clicks `Publish Exam`
  - **Then** publishing fails with explicit validation errors pointing to the offending item(s), and the exam remains unpublished.
- **`AC-ADMIN-02` User Management & Audited Entitlement Override `[Integration, E2E]`**
  - **Given** a Platform Admin searches for a student by email and grants a manual entitlement with a reason
  - **When** they save the grant and later revoke it with a second reason
  - **Then** both changes are persisted with actor, timestamp, and reason in `audit_logs`, the student's entitlement state updates immediately, and Student role accounts cannot perform the same mutation.
- **`AC-ADMIN-03` Transaction Review, Analytics & Health Dashboard `[Integration, E2E]`**
  - **Given** persisted orders, payments, attempts, and results exist
  - **When** a Platform Admin opens the admin finance/analytics/health views
  - **Then** they see order totals and webhook status, aggregate counts (registered/active students, attempts, completion rate, average results, popular exams, challenging topics, sales, failed payments, error counts), and live health indicators without exposing unnecessary private student data.

---

## 7. Load, Accessibility & Compliance (`AC-NFR`)

- **`AC-NFR-01` 1,000 Concurrent Candidates Load Target `[Load]`**
  - **Given** a scripted load test (`k6` or equivalent) ramping through **250, 500, and 1,000 concurrent virtual candidates** starting attempts, loading questions, navigating between questions, autosaving answers every 15–30 seconds, marking items for review, submitting, retrieving scores, and processing purchases
  - **When** executed against the target production-equivalent topology
  - **Then** `0` answers are dropped or misattributed across users, `0` duplicate score/XP/entitlement records occur, autosave and navigation `p95 < 500ms`, and submission and score retrieval `p99 < 2,000ms` with `<0.5%` non-4xx transient errors (all cleanly recovered by client retry).
- **`AC-NFR-02` WCAG 2.2 AA Contrast, Keyboard & Reduced Motion `[A11y, E2E]`**
  - **Given** the landing page, dashboard, and exam workspace
  - **When** audited with automated axe checks and keyboard-only Playwright runs (`prefers-reduced-motion: reduce` toggled on)
  - **Then** zero critical/serious WCAG 2.2 AA contrast violations occur (Cornflower `#9FBAF1` and Lime `#EAF3B2` never render small text on Cream `#FDFDF5`), a student can complete and submit an entire exam using keyboard alone, and decorative celebration animations disable under reduced motion.
- **`AC-NFR-03` Brand Non-Affiliation Disclosure `[E2E]`**
  - **Given** public marketing pages, checkout, and exam instructions
  - **When** rendered
  - **Then** clear copy states that **elevate** is an independent preparation platform and not affiliated with Cardiff University.
- **`AC-NFR-04` End-to-End Section 16 Commercial Journey `[E2E]`**
  - **Given** a new visitor on a clean database and the `MockPaymentProvider` in CI
  - **When** they register, verify their identity, view mock exams, purchase a package, receive the entitlement, start a complete mock, answer questions with exam tools, survive an accidental page refresh without losing answers, submit, receive the correct score and topic feedback, review mistakes, earn XP and achievements, and return later to continue preparing
  - **Then** every step succeeds against real PostgreSQL persistence and the final historical record matches the original answers, score, mastery, XP, achievements, and purchase entitlement.
