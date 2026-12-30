# User Journeys — elevate prep

**Related Documents:** [PRD.md](PRD.md) · [FEATURE-MATRIX.md](FEATURE-MATRIX.md) · [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md) · [MVP-SCOPE.md](MVP-SCOPE.md) · [ROADMAP.md](../ROADMAP.md)

This document specifies the end-to-end user journeys required by the product directive, including state transitions, persistence guarantees, and failure-recovery paths.

---

## Journey 1 — New Student Registration, Verification & Package Purchase

**Actor:** Visitor -> Registered Student
**Goal:** Create a verified account, purchase an exam preparation package in KZT, and receive immediate exam entitlement.

1. **Discovery:** Visitor lands on the public **elevate prep** home page, sees the independent-platform disclaimer, reviews the Cardiff University Kazakhstan Entrance Test structure (Mathematics 30 MCQ / 60m + Critical Thinking 33 MCQ & 1 Open Question / 60m), and selects a preparation package.
2. **Registration:** Visitor submits email, password (or supported auth flow), display name, and preferred timezone (defaults to `Asia/Almaty`).
3. **Identity Verification:** System sends a verification code/link. Student completes verification; account status transitions `UNVERIFIED -> ACTIVE`.
4. **Package Selection & Order Creation:** Authenticated student opens `Packages / Billing`, chooses an exam package, and clicks `Proceed to Payment`. Backend creates an `Order` (`PENDING`) with an idempotency key and KZT amount.
5. **Payment Execution:**
   - *Development / QA:* `MockPaymentProvider` simulates checkout approval, decline, or delayed webhook callback.
   - *Production:* Approved Kaspi-compatible Kazakhstan merchant payment flow processes payment (`UNVERIFIED` specific PSP screen flow until merchant onboarding completes).
6. **Confirmation & Entitlement Grant:** Backend verifies payment signature/callback idempotently, transitions `Order` (`PENDING -> PAID`), writes an immutable `Entitlement` record granting access to the package's mock exams and practice bank, and redirects student to the Dashboard with unlocked exams visible.

**Failure Branches:**
- *Payment abandoned or declined:* `Order` transitions to `FAILED` or `EXPIRED`; no entitlement is granted; student sees a clear retry option without duplicate pending charges.
- *Duplicate payment webhook received:* Idempotency check detects existing `PAID` state and returns `200 OK` without creating a second entitlement.

---

## Journey 2 — Full Realistic Mock Examination (Happy Path)

**Actor:** Entitled Student
**Goal:** Complete a full two-section mock exam under realistic rules and receive accurate raw percentage scores and topic feedback.

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED: Select Mock Exam
    NOT_STARTED --> IN_PROGRESS: Pass Readiness Check & Confirm Start (Math 60m)
    IN_PROGRESS --> SECTION_COMPLETED: Submit Math or Math 60m Deadline Reached
    SECTION_COMPLETED --> IN_PROGRESS: Start Critical Thinking (CT 60m)
    IN_PROGRESS --> SUBMITTED: Final Submit or CT 60m Deadline Reached
    SUBMITTED --> SCORED: Deterministic Raw Scoring & Mastery/XP Update
    IN_PROGRESS --> INTERRUPTED: Disconnect / Tab Close (Resumable within Server Deadline)
    INTERRUPTED --> IN_PROGRESS: Reconnect & Reconcile State
    IN_PROGRESS --> EXPIRED_AUTO_SUBMITTED: Server Deadline Passed Offline
    EXPIRED_AUTO_SUBMITTED --> SCORED: Auto-Score Saved Answers
    IN_PROGRESS --> INVALIDATED: Admin Invalidation
```

### Step-by-Step Flow (16 Directive Steps)
1. **Login:** Student signs in and lands on the Student Dashboard.
2. **Open Mock Exams:** Student navigates to `Mock Exams` and sees unlocked vs. completed attempts.
3. **Select Exam:** Student selects an available mock examination (e.g., *Full Mock Exam 1*).
4. **Exam Details:** Screen displays format summary: Paper 1 Mathematics (30 MCQs, 60 min), Paper 2 Critical Thinking (33 MCQs + 1 open-ended tie-breaker prompt, 60 min), English language, **no calculator permitted**, equal 50/50 paper weighting, zero penalty for wrong answers.
5. **Instructions:** Student reads tool instructions (Mark for Review, Option Eliminator, CT Passage Highlighter & Notes, Question Navigator, Hide Timer toggle) and strict section-locking rules (cannot return to Mathematics after advancing).
6. **Device & Browser Readiness Check:** Client validates local storage availability, network reachability, server clock offset, and viewport width (`>=1024px` recommended; mobile viewports receive a strong desktop recommendation warning).
7. **Confirm Readiness:** Student checks the readiness confirmation box and clicks `Begin Examination`.
8. **Examination Begins:** Server creates an `ExamAttempt` (`IN_PROGRESS`, active section `MATHEMATICS`), freezes an immutable question/key snapshot, records `section_deadline_at = now + 60m`, and returns sanitized exam content (zero answer keys or explanations).
9. **Complete Mathematics:** Student works through 30 MCQs (4-option A–D and 5-option A–E items with KaTeX math and diagrams), eliminates distractors, flags uncertain items with `Mark for Review`, and jumps via the Question Navigator grid. Every interaction writes locally at once and autosaves to the server with revision numbers.
10. **Finish Mathematics Section:** Student opens the Section Review screen (showing answered, unanswered, and flagged counts) and confirms `Finish Mathematics` (or the 60-minute server timer expires). Attempt transitions through `SECTION_COMPLETED`, permanently locking Mathematics answers.
11. **Transition to Critical Thinking:** Server initializes `CRITICAL_THINKING` (`section_deadline_at = now + 60m`) and loads the split-panel workspace.
12. **Answer 33 MCQs & Open-Ended Q34:** Student reads passages/charts in the resizable left panel, highlights key claims, attaches brief inline notes, answers MCQs 1–33 on the right panel, and writes a structured response to Question 34 (open-ended tie-breaker question).
13. **Submit or Reach Time Limit:** Student reviews the 34-item summary modal and confirms `Submit Examination` (or server auto-submits at `section_deadline_at`).
14. **Secure Finalization:** Server validates deadline and idempotency key, locks all responses (`SUBMITTED`), runs deterministic raw scoring (`Math Correct / 30`, `CT MCQ Correct / 33`, `Combined Raw % = mean of both percentages`), updates topic mastery, logs idempotent XP/streak/achievement events, and transitions to `SCORED`.
15. **Completion Screen:** Clean confirmation screen confirms answers were recorded and transitions out of strict exam mode.
16. **Results & Topic-Level Feedback:** Student views rounded and exact raw percentages (overall, Mathematics, Critical Thinking), topic accuracy breakdown, full mistake review with step-by-step explanations, original Q34 model answer and rubric alongside their response, earned XP/achievements, and recommended next practice topics.

---

## Journey 3 — Mid-Exam Interruptions & Resilience Recovery

**Actor:** Student in an `IN_PROGRESS` exam attempt
**Goal:** Zero silent data loss across refreshes, flaky networks, multi-tab mistakes, and expired clocks.

### 3A. Accidental Page Refresh or Browser Crash
1. Student selects option `C` on Math Q14, marks Q14 for review, and accidentally triggers a hard browser reload (`Cmd+R` / `F5`) before the network response returns.
2. On reload, the exam route reads the locally persisted attempt journal (IndexedDB/localStorage) and fetches authoritative attempt metadata from the server.
3. Unsynced local revision for Q14 (`option: C, markedForReview: true, clientSeq: 42`) is reconciled against server state (`clientSeq: 41`) via idempotent sync.
4. Workspace reopens directly on Math Q14 with the remaining server countdown intact and all marks/eliminations/highlights preserved.

### 3B. Temporary Internet Disconnection
1. Student loses Wi-Fi mid-section while answering CT Q8–Q12 and typing notes.
2. Header status pill switches smoothly from `Saved` to `Offline — saving to this device` without blocking navigation or displaying alarming modal popups.
3. Student continues answering questions; local queue records ordered versioned mutations.
4. Wi-Fi reconnects 4 minutes later: client flushes queued mutations in batch with idempotency keys; header returns to `All changes saved`.
5. *If offline at final click of Submit:* UI shows `Waiting for connection to finalize submission — your answers are saved locally and timestamped`, retrying automatically. If the server deadline passes before reconnect, the server auto-finalizes the last pre-deadline saved answers and rejects post-deadline edits.

### 3C. Concurrent Second Browser Tab
1. Student opens the same active attempt in Tab B while Tab A is open.
2. Server issues a single active tab session token on load/heartbeat; Tab A detects lease supersession on its next sync/focus event, freezes inputs immediately, and presents a `This exam is open in another window — click Resume Here to take over` banner so stale tab state never overwrites newer answers.

---

## Journey 4 — Post-Exam Mistake Review, Targeted Practice & Return Loop

**Actor:** Student post-mock
**Goal:** Turn diagnostic score feedback into measurable topic improvement and daily study consistency.

1. **Inspect Weaknesses:** From the Mock Results page or Dashboard `Weakest Topics` card, student sees `Mathematics -> Quadratic Equations (33% accuracy)` and `Critical Thinking -> Assumption Identification (40% accuracy)`.
2. **Review Mistakes:** Student filters the completed mock by `Incorrect & Unanswered`, inspects their chosen distractor vs. the correct answer, reads the step-by-step explanation, and logs completion of mistake review (awards idempotent `MISTAKE_REVIEW` XP).
3. **Launch Recommended Practice:** Student clicks `Practice Quadratic Equations (10 questions)` generated by the deterministic recommendation engine.
4. **Practice Execution:** Student answers 10 targeted items (optional digital scratchpad available in practice mode), checks immediate or end-of-set explanations, and achieves 8/10.
5. **Mastery & Gamification Update:** Topic mastery indicator advances transparently; XP bar increments; daily streak increments for the current calendar day in the student's configured timezone; if a threshold is crossed (e.g., *Seven-Day Streak* or *Topic Mastered*), a restrained celebration card renders on the practice summary / dashboard.
6. **Next-Day Return:** Student logs in the next evening, sees updated readiness trend, remaining daily mission, and starts a 15-minute Critical Thinking timed mini-quiz.

---

## Journey 5 — Content Administrator: Question Authoring & Exam Publishing

**Actor:** Content Admin
**Goal:** Publish an error-free, original full mock examination without disrupting live candidates.

1. **Author Questions:** Admin logs into `/admin/questions`, creates original Mathematics MCQs with KaTeX expressions, optional diagram uploads, 4 or 5 options, single verified correct option, topic/subtopic/difficulty tags, and full explanation; creates Critical Thinking passage groups (passage + MCQs) and a Q34 open-ended prompt + model rubric.
2. **Assemble Blueprint:** Admin opens `/admin/exams/new`, attaches 30 Math MCQs (60m) and 33 CT MCQs + 1 CT open-ended question (60m), and previews both student layouts.
3. **Validation Gate:** System validates exact item counts (or explicit custom blueprint overrides), presence of one valid answer key per MCQ, non-empty explanations, and renderable KaTeX syntax. Publish button remains blocked until checks pass.
4. **Publish Version:** Admin publishes `Mock Exam v1`. Existing in-progress attempts on any older version continue unaffected against their frozen snapshots; new attempts pull `v1`.

---

## Journey 6 — Platform Administrator: Operations, Entitlements & Support

**Actor:** Platform Admin
**Goal:** Reconcile transactions, support students, and monitor platform reliability.

1. **Transaction Audit:** Admin opens `/admin/orders`, filters by `PAID` / `FAILED`, inspects webhook logs and KZT totals, and verifies automatic entitlement linkage.
2. **Support & Entitlement Adjustment:** For an approved scholarship partner or verified refund case, admin grants or revokes an entitlement on `/admin/users/:id` with a mandatory audit note.
3. **Attempt Inspection & Invalidation:** Admin reviews attempt telemetry (state transitions, sync counts, anomalies) and, if required by policy, marks a test/compromised attempt `INVALIDATED` with an audit reason.
4. **Analytics & Health Monitoring:** Admin reviews aggregate analytics (registered and active students, mock attempts, completion rates, average results, popular exams, challenging topics, sales, failed payments, error counts) and checks `/admin/health` for active concurrent exam attempts, autosave error rate, and database latency before peak pre-exam weekends.
