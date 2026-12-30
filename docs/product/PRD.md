# Product Requirements Document (PRD) — elevate prep

**Product:** elevate prep (`elevate`)
**Category:** Commercial Digital Entrance Examination Simulator & Learning Platform
**Target Exam:** Cardiff University Kazakhstan Entrance Test (Undergraduate State Scholarship Applicants)
**Affiliation Notice:** Independent preparation product operated under the **elevate** brand. Not affiliated with, endorsed by, or authorized by Cardiff University.
**Related Documents:** [USER-JOURNEYS.md](USER-JOURNEYS.md) · [FEATURE-MATRIX.md](FEATURE-MATRIX.md) · [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md) · [MVP-SCOPE.md](MVP-SCOPE.md) · [ROADMAP.md](../ROADMAP.md)

---

## 1. Product Vision & Business Objectives

**elevate prep** prepares Kazakhstan undergraduate applicants competing for state scholarships at Cardiff University Kazakhstan. It combines a Bluebook-caliber digital exam interface, Khan Academy-style skill mastery and targeted practice, restrained Duolingo-inspired motivation, and modern SaaS interaction polish into a single focused product.

**Core Product Principle:** Examination seriousness + educational motivation + premium SaaS usability.

### Primary Business & Operational Goals
1. **Realistic Mock Examinations:** Accurately simulate the timing, structure, rules, and cognitive demands of the Cardiff University Kazakhstan Entrance Test inside a dependable computer-based workspace.
2. **Diagnostic Learning Loop:** Evaluate Mathematics and Critical Thinking separately and combined, expose topic-level weaknesses, and guide targeted remediation after every attempt.
3. **Sustained Engagement:** Track longitudinal progress across attempts and reward consistent daily study without childish or manipulative mechanics.
4. **Local Commercial Monetization:** Sell exam and preparation packages via Kaspi-compatible payment workflows with auditable entitlements.
5. **Operational Simplicity & Reliability:** Support 500–1,000 registered students and pass a worst-case load target of **1,000 concurrent exam candidates** on a low-complexity architecture maintainable by a small engineering team.

---

## 2. Epistemic Baseline: Verified Facts, Unverified Claims & Recommendations

Per project rules, verified facts with primary URLs are separated from open/unverified items and product recommendations.

### 2.1 Verified Facts (Official Primary Sources)
- **Target Cohort & Timeline:** State scholarships apply to citizens of Kazakhstan applying for Cardiff University Kazakhstan's 4-year undergraduate programme with a Foundation Year (application deadline: 25 January 2027; test window: 1–12 February 2027 across multiple cities; single sitting allowed; UNT minimum score of 80 checked separately for eligibility).
  *Source:* [Cardiff University Kazakhstan — Entrance test for state scholarship applicants](https://cardiff.edu.kz/study-with-us/state-scholarships/entrance-test-for-state-scholarship-applicants/)
- **Two-Paper Structure & Mandatory Order:** Candidates sit **Mathematics first** (30 multiple-choice questions, 60 minutes) followed by **Critical Thinking** (34 questions: 33 multiple-choice questions 1–33 plus 1 open-ended question 34, 60 minutes).
  *Source:* [Cardiff University Kazakhstan Entrance Test Policy (§5, §5.1, §5.3)](https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf)
- **Option Format, Language & Allowed Tools:** Exam language is **English**. MCQs use a mixture of **4 options (A–D)** and **5 options (A–E)** with one correct answer. **Calculators, dictionaries, and external notes are prohibited.**
  *Source:* [Cardiff University Kazakhstan Entrance Test Policy (§5.1, §5.2, §10.2)](https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf)
- **Official Marking & Tie-Breaker Rules:** Each MCQ carries 1 mark with **no penalty for wrong answers**. Both papers carry **equal 50/50 weight** by converting each paper to a percentage and averaging the two percentages, communicated as a rounded percentage. Question 34 (Critical Thinking open-ended) carries no numeric mark in the final percentage score and is read only to break ties when candidates achieve equal rounded final scores.
  *Source:* [Entrance test page](https://cardiff.edu.kz/study-with-us/state-scholarships/entrance-test-for-state-scholarship-applicants/) and [Entrance Test Policy (§5.1, §6.3, §12.3, §12.6, §13.2)](https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf)
- **Official Sitting Medium vs. Product Medium:** Official sittings use printed papers and optical bubble sheets (variants 1–4) in proctored rooms ([Entrance Test Policy §5.5–5.6](https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf)).
- **Supplied Brand Palette:** Cornflower `#9FBAF1`, Cream `#FDFDF5`, Slate `#3D568F`, Lime `#EAF3B2` (`docs/design/assets/`).

### 2.2 Unverified Items (`UNVERIFIED`)
- **Official Statistical Standardization Formula (`UNVERIFIED`):** Cardiff adjusts raw percentages statistically across live variants 1–4 and sittings ([Entrance Test Policy §6.3](https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf)), but cohort equating parameters are unpublished. **Constraint:** elevate prep must never invent or claim a proprietary statistical standardization curve.
- **Exact Topic Distribution in Official Practice Papers (`UNVERIFIED` in PRD):** Official December 2026 Mathematics and Critical Thinking PDF practice papers exist on `cardiff.edu.kz`; final topic weights depend on `docs/research/examination-research.md`. Provisional taxonomy is configurable via database seed/admin.
- **Direct Kaspi Merchant Onboarding Contract & Settlement SLA (`UNVERIFIED`):** Live merchant API availability depends on client legal-entity onboarding and `docs/research/payments-and-business.md`.

### 2.3 Product & Architecture Recommendations
- **Bluebook-Inspired Digital Simulator:** Deliver the preparation experience as a computer-based Bluebook-style testing environment (per client directive) while strictly enforcing Cardiff's fixed linear structure (Math 30 MCQ / 60m -> CT 33 MCQ + 1 open-ended / 60m, no calculator, no adaptive module routing).
- **Transparent Raw Percentage Scoring:** Compute `Math Raw % = (Math Correct / 30) * 100`, `CT Raw % = (CT Correct / 33) * 100`, and `Combined Raw % = (Math Raw % + CT Raw %) / 2` (plus rounded integer percentage), with item counts configurable per blueprint and clear UI labeling as *Raw Practice Score*.
- **Open-Ended Question Handling (Q34):** Capture the student's typed response under the 60-minute Critical Thinking timer, exclude it from numeric MCQ percentage scoring, and display an original, author-written model answer and rubric for self-review after submission (never copied official content).
- **Deterministic Recommendations & Payment Abstraction:** Use transparent formula-based mastery and practice recommendations (zero LLM runtime dependency) and a `PaymentProvider` interface backed by a deterministic `MockPaymentProvider` plus verified Kazakhstan merchant provider adapter(s).

---

## 3. User Roles & Personas

| Role | Description | Key Goals | Access Boundary |
| :--- | :--- | :--- | :--- |
| **Visitor** | Prospective student or parent browsing public pages. | Understand exam format, preview elevate prep value, inspect pricing, register. | Public landing/catalog pages only. |
| **Student** | Registered Kazakhstan scholarship applicant preparing in English. | Purchase access, take realistic 120-min mocks, survive disconnects, review mistakes, raise weak-topic mastery. | Own profile, entitled exams, own attempts, practice sets, and dashboard. |
| **Content Admin** | Curriculum author / academic reviewer. | Create original Math (LaTeX/diagrams) & CT (passage/chart + Q34 rubric) questions, validate keys, publish immutable exams. | Admin question bank, asset manager, and exam builder. |
| **Platform Admin** | Operations & business owner. | Manage users, grant/revoke entitlements, audit orders/payments, inspect or invalidate problematic attempts, check system health. | Full admin console including users, finance ledger, attempts, and health metrics. |

---

## 4. Functional Requirements

### 4.1 Experience One — Realistic Examination Engine (P0, Highest Priority)
1. **Pre-Exam Readiness Flow:** Authenticate student, verify active entitlement, show exam breakdown (Mathematics 60m + Critical Thinking 60m, no calculator, rules), run browser/viewport readiness check (desktop-first `>=1024px` recommended; warn on small screens), require explicit start confirmation.
2. **Immutable Attempt Snapshot:** Starting an exam binds the attempt to an immutable snapshot of questions, option order, passages, assets, section durations, and answer keys so subsequent admin edits never mutate active or historical attempts.
3. **Exam Shell & Subject Layouts:**
   - **Header:** Compact fixed bar with exam title, active section (`Mathematics` or `Critical Thinking`), question index, authoritative countdown timer with optional **Hide Timer** toggle (auto-reveals at configurable warning thresholds, e.g., 10 min and 5 min remaining), and connection/save indicator.
   - **Mathematics Layout:** Single-column focus optimized for KaTeX/LaTeX equations, geometric SVG/image diagrams, tables, and clear A–D / A–E option cards.
   - **Critical Thinking Layout:** Resizable two-panel split screen — scrollable reading passage, argument, or data chart on the left; active MCQ (1–33) or long-form open-ended editor (Q34) on the right.
   - **Footer:** Question Navigator trigger (`Question X of N`), answered/unanswered/review status summary, and `Previous` / `Next` / `Review & Submit Section` controls.
4. **Allowed Exam Tools & Quarantine Rules:**
   - Include: **Mark for Review**, **Option Eliminator** (strike through individual choices A–E), **Passage Highlighting & Inline Notes** (CT), **Question Overview Modal/Grid**, **Keyboard Shortcuts**, and **Text Zoom / Font Scaling**.
   - Quarantine: Strictly forbid calculator widget, XP counters, streak/achievement toasts, confetti, commercial upsells, or AI hints inside the exam shell.
5. **Section Transition & Authoritative State Machine:**
   - Enforce lifecycle: `NOT_STARTED -> IN_PROGRESS -> SECTION_COMPLETED -> SUBMITTED -> SCORED`, plus controlled exceptional states (`INTERRUPTED`, `EXPIRED_AUTO_SUBMITTED`, `INVALIDATED`).
   - Completing or timing out of Mathematics locks Mathematics permanently and transitions into Critical Thinking.
   - Server owns section and attempt deadlines; client clock tampering cannot extend time.
6. **Resilience & Conflict-Free Persistence:**
   - Persist every answer selection, open-ended draft, elimination, mark-for-review flag, highlight, and note locally (IndexedDB/localStorage) immediately and sync asynchronously via versioned, idempotent API mutations.
   - Reconcile out-of-order or delayed network payloads by monotonic client revision/timestamp so student answers are **never silently discarded**.
   - Fence concurrent browser tabs (active tab lease / stale-tab lock prompt) and recover seamlessly from browser refreshes or transient disconnects.

### 4.2 Experience Two — Learning, Practice & Mistake Review
1. **Question Taxonomy:** Map every item to `Subject` (`MATHEMATICS`, `CRITICAL_THINKING`), `Topic`, `Subtopic`, and `Difficulty` (`EASY`, `MEDIUM`, `HARD`).
   - *Initial Math Topics (refinable post-research):* Arithmetic, Algebra, Equations, Functions, Graphs, Geometry, Trigonometry, Statistics, Probability, Sequences.
   - *Initial CT Skills (refinable post-research):* Logical Reasoning, Inference, Assumption Identification, Argument Evaluation, Evidence Interpretation, Reading Comprehension, Quantitative Reasoning, Drawing Conclusions.
2. **Practice Modes:** Topic-focused untimed drills, short practice sets (5–15 questions), and timed mini-quizzes. Optional digital scratchpad is permitted in practice modes only.
3. **Mistake Review & Explanations:** After submission (`SCORED`), expose step-by-step written explanations for every MCQ, show the student's chosen option vs. correct option, and display the model structure/rubric alongside the student's Q34 open-ended response.
4. **Separate Skill Mastery & Deterministic Recommendations:**
   - Compute per-topic mastery (`0–100%`) independently of raw mock exam marks using recency- and difficulty-weighted practice + mock accuracy.
   - Recommend next practice sets deterministically by ranking low-mastery, high-error, and stale/unpracticed topics first.
5. **Subject Overview & Learning History:** Provide subject-level overview, topic breakdown, practice history, and historical performance across mock attempts and practice sessions.

### 4.3 Experience Three — Student Dashboard & Gamification
1. **Progressive-Disclosure Dashboard Hierarchy:**
   - **Primary Tier (Above the Fold):** Personalized welcome, upcoming test information, primary CTA (`Resume Attempt`, `Start Mock Exam`, or `Recommended Practice`), purchased exams/remaining access, and weekly study activity summary.
   - **Performance Tier:** Latest and historical mock scores (Math %, CT %, Combined Raw %), score trend chart, weakest topics alert, and topic mastery breakdown.
   - **Engagement Tier:** Current daily streak, XP & student level progress bar, active daily/weekly learning missions, and recent achievements/accomplishments.
2. **Restrained Gamification Mechanics:**
   - **XP & Levels:** Append-only XP event log keyed by idempotent source event (`attempt_id`, `practice_session_id`, `mistake_review_id`, `mission_id`) preventing duplicate rewards; configurable level curve.
   - **Streaks:** Count days with completed meaningful study activity evaluated in the student's configured IANA timezone (default `Asia/Almaty`); non-punitive presentation when a streak resets.
   - **Achievements:** Milestone badges (e.g., *First Mock Completed*, *Mathematics Explorer*, *Critical Thinker*, *Seven-Day Streak*, *Topic Mastered*, *Personal Best*, *Perfect Practice Set*).
   - **Privacy Rule:** Never expose identifiable student scores on public leaderboards.

### 4.4 Payments, Entitlements & Administration
1. **Kazakhstan Monetization:** Offer clear exam packages (e.g., single mock pack, full scholarship bundle), create auditable orders in KZT, process payments through a clean `PaymentProvider` abstraction (`MockPaymentProvider` for local/CI/staging; verified Kaspi-compatible merchant flow in production), and grant time- or count-bounded exam entitlements atomically on verified payment confirmation.
2. **Administrative Console:**
   - **Content Management:** Author/edit original questions with KaTeX preview, passage markdown/HTML, diagrams, 4- or 5-option answer keys, explanations, and Q34 model answers; assemble and publish versioned exams.
   - **Operations & Finance:** View/search students, inspect attempt state logs, invalidate irregular attempts, review orders/webhooks/refund records, manage manual entitlement overrides with audit reasons, and review purchase history.
   - **Business Analytics & Health:** Report total registered students, active students, mock attempts, completion rates, average practice results, popular exams, most challenging topics, sales/entitlements, failed payments, and technical error counts without exposing unnecessary student data; monitor platform health indicators.

---

## 5. Non-Functional Requirements

- **Viewport & Device Strategy:** Desktop-first (`>=1024px`) and tablet-landscape (`>=768px`) for full mock exams; fully responsive down to `360px` mobile viewports for landing pages, checkout, dashboard, score/mistake review, and short topic practice.
- **Scale & Performance:** Smooth 60fps exam navigation; sub-second question transitions (preloaded attempt snapshot); backend verified under load testing up to **1,000 concurrent exam candidates** with zero lost submissions or cross-tenant leaks.
- **Accessibility (WCAG 2.2 AA):** Full keyboard operability for every exam control, visible focus rings, screen-reader landmarks/announcements for timer warnings, `prefers-reduced-motion` compliance, and verified contrast ratios (Cornflower `#9FBAF1` and Lime `#EAF3B2` restricted to surfaces/accents; Slate `#3D568F` and dark neutral ink used for text on Cream `#FDFDF5`).
- **Security & Content Integrity:** Answer keys and explanations stripped from all client payloads until attempt status reaches `SCORED`; strict server-side authorization on every route; zero copied official Cardiff or College Board copyrighted questions or artwork.

---

## 6. Explicit Non-Goals (Cut or Deferred From v1)

Anything not required by the project directive is cut or deferred to preserve engineering focus and reliability:

1. **No SAT Adaptive Module Routing:** Cardiff uses fixed linear papers; multi-stage adaptive routing is cut.
2. **No In-Exam Calculator or Formula Solver:** Prohibited by official Cardiff Entrance Test rules.
3. **No AI Tutor or LLM-Generated Explanations in v1:** Deferred as an optional future enhancement; v1 explanations are human-authored and recommendations are deterministic.
4. **No Public Identifiable Leaderboards or Social Feeds:** Cut to protect applicant privacy and keep focus on study.
5. **No Automated Numeric Scoring of Q34 Open-Ended Essay:** Official rules exclude Q34 from percentage marks; v1 provides timed capture + model rubric comparison rather than speculative AI essay grading.
6. **No Native iOS/Android Apps, Video Courses, or B2B School Multi-Tenancy:** Web platform only, focused exclusively on individual Cardiff Kazakhstan applicants.
