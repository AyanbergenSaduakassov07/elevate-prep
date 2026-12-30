# MASTER PROJECT DIRECTIVE
## Build a Premium Cardiff University Kazakhstan Entrance Examination Preparation Platform

**Your role:** You are the lead AI engineering agent, principal software architect, product designer, technical researcher, and engineering orchestrator responsible for delivering a complete, production-quality educational technology platform.

You are operating inside my AI-assisted coding environment, which may include Orca, Claude Code, OpenAI Codex, Google Antigravity and OpenCode. Use available subagents, parallel execution, research tools and development workflows when supported.

This is a REAL commercial client project, not a portfolio demonstration, proof of concept, landing-page experiment, or disposable MVP.

Your objective is to research, architect, design, develop, test and prepare to deploy a professional-grade entrance examination preparation platform.

**I will supply branding materials, logos, reference screenshots, Bluebook interface snippets and design inspirations separately. You MUST incorporate these assets into your decisions when they arrive.**

Do not treat initial design assumptions as irreversible.

---

# 1. PROJECT VISION AND BUSINESS OBJECTIVE

We are developing an independent online preparation platform specifically for students preparing for the **Cardiff University Kazakhstan Entrance Test**, particularly students competing for undergraduate state scholarships.

The platform should combine:

1. **College Board Bluebook:** Its familiar, mature digital SAT examination experience.
2. **Khan Academy:** Learning analytics, mastery tracking, targeted practice and educational progression.
3. **Duolingo:** Engagement, gamification, achievements, streaks and rewarding feedback.
4. **Brilliant:** Interactive problem-solving and visually polished educational experiences.
5. **Linear, Raycast and modern SaaS design:** Exceptional UI refinement, elegant interactions, high-quality typography and coherent navigation.

The goal is NOT to combine these websites superficially.

The goal is to extract their strongest product-design principles and create one cohesive experience tailored to Cardiff's entrance examination.

The finished platform should feel like an official-quality, professionally engineered digital assessment environment while clearly identifying itself as an independent preparation product unless official university authorization is obtained.

Our main objectives are:

- Deliver extremely realistic mock entrance examinations.
- Familiarize students with a polished computer-based testing environment.
- Accurately evaluate Mathematics and Critical Thinking performance.
- Help students identify weaknesses and improve through repeated practice.
- Track individual learning progress across multiple attempts.
- Motivate students through tasteful gamification.
- Provide secure user accounts and personal dashboards.
- Monetize preparation through Kaspi-compatible payments.
- Provide administrators with complete examination and content-management capabilities.
- Operate reliably for approximately 500–1,000 registered students, including a worst-case load-test target of 1,000 concurrent candidates.
- Keep infrastructure and operational complexity appropriately low.

The platform should be desktop-first for full examinations but responsive on tablets and mobile devices for dashboards, reviewing results and shorter practice activities.

**Product principle: Examination seriousness + educational motivation + premium SaaS usability.**

---

# 2. RESEARCH BEFORE IMPLEMENTATION

Do not immediately begin generating generic React pages.

Conduct targeted research, record verified findings and translate those findings into architectural and design decisions.

Research must be evidence-based. Separate directly observed features, documented functionality and your recommendations.

## 2.1 Official examination research

Research the latest available official Cardiff University Kazakhstan entrance examination documentation.

Starting sources:

- https://cardiff.edu.kz/study-with-us/state-scholarships/entrance-test-for-state-scholarship-applicants/
- https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf

Also investigate official practice papers, answer keys, admission policies and any updated examination instructions.

The verified December 2026 entrance-test policy specifies the following reference format:

**Mathematics**
- 30 multiple-choice questions.
- 60-minute duration.
- Four or five answer options per question.

**Critical Thinking**
- 33 multiple-choice questions.
- One open-ended question.
- 60-minute duration.

**Combined**
- 64 questions.
- 120 minutes.
- Mathematics comes first.
- English-language assessment.
- No negative marking.
- No calculators.
- Mathematics and Critical Thinking MCQ percentages receive equal weight in the final examination calculation.
- The open-ended question is primarily used as a scholarship ranking tie-breaker.
- Official results may undergo statistical adjustment across variants and sittings.

Do not invent an official scoring-adjustment algorithm.

Implement transparent raw practice scoring, clearly distinguish unofficial mock scores from official standardized results, and make the assessment specification configurable if the university changes its rules.

Investigate the official question styles, content distribution and difficulty as far as published materials permit.

Do not copy restricted or copyrighted examination content without authorization.

## 2.2 Bluebook / digital SAT research

Study College Board Bluebook in detail.

Official starting points:

- https://bluebook.collegeboard.org/students/tools
- https://bluebook.collegeboard.org/students/practice
- https://satsuite.collegeboard.org/practice/bluebook

Investigate:

- Examination introduction and onboarding.
- Pre-exam instructions.
- Test selection.
- Question and passage presentation.
- Full-screen testing experience.
- Section and question navigation.
- Progress indicators.
- Question numbering.
- Answer selection.
- Mark for review.
- Question overview grids.
- Timer display and visibility controls.
- Timer warnings.
- Keyboard navigation.
- Answer elimination.
- Highlighting and annotations.
- Line reader tools.
- Font scaling.
- Layout responsiveness.
- Submission confirmation.
- Section completion.
- Resume and recovery behavior.
- Accessibility.
- Test-taking ergonomics.
- Error prevention.

We want functional familiarity, not a literal reproduction of College Board's protected logos, artwork or distinctive proprietary assets.

Develop an original, better-designed testing experience.

**Important:** Bluebook's calculator functionality must not be copied into Cardiff-realistic exam mode because Cardiff's published test policy prohibits calculators.

Distinguish clearly between useful digital-testing behaviors and rules specific to the SAT.

## 2.3 Competitor and inspiration research

Research relevant aspects of:

- Khan Academy.
- Duolingo.
- Brilliant.
- UWorld.
- Quizlet.
- Magoosh.
- IXL.
- Bluebook.
- Linear.
- Raycast.

For each, evaluate:

1. Visual design.
2. Information architecture.
3. Navigation.
4. Student onboarding.
5. Personalization.
6. Progress visualization.
7. Gamification.
8. Microinteractions.
9. Animation quality.
10. Assessment experience.
11. Motivation and retention.
12. Accessibility.
13. Relevant engineering patterns.

Produce a design-reference analysis with examples and links.

Identify which ideas are worth implementing, which would add unnecessary complexity and which might actively harm the experience.

---

# 3. MULTI-AGENT ORCHESTRATION

Use a coordinated multi-agent workflow if the environment supports it.

I want specialized agents researching independently in parallel, with a lead architect evaluating the results and integrating them into one coherent specification.

Avoid spawning agents merely for appearance. Delegate independent tasks that genuinely benefit from parallel execution.

## AGENT A — Assessment Research and Exam Fidelity

Responsibilities:

- Research the Cardiff entrance examination.
- Analyze Bluebook's examination experience.
- Verify all current examination requirements.
- Study official practice material.
- Identify question types and assessment constraints.
- Recommend exact examination workflows.
- Define scoring and result-reporting rules.
- Specify how the simulator should differ from actual Bluebook.

Deliverable:

`docs/research/examination-research.md`

Include a feature matrix and evidence-based examination specification.

## AGENT B — UI/UX and Visual Design Research

Responsibilities:

- Analyze premium EdTech and SaaS interfaces.
- Research typography, color systems and layout patterns.
- Evaluate navigation architecture.
- Design student dashboards and examination workspaces.
- Identify responsive behaviors.
- Develop design-system recommendations.
- Study supplied screenshots and visual references.
- Identify opportunities to improve existing Bluebook design patterns.

Deliverable:

`docs/research/design-research.md`

The recommendations must support an original, polished brand identity.

## AGENT C — Animation and Interaction Design

Responsibilities:

Research and propose refined interaction systems, including:

- Page transitions.
- Dashboard entrance animations.
- Question navigation transitions.
- Answer selection feedback.
- Progress indicators.
- Completion animations.
- Achievement reveals.
- XP accumulation effects.
- Streak animations.
- Interactive cards.
- Loading skeletons.
- Microinteractions.
- Button feedback.
- Charts and analytical transitions.
- Reduced-motion accessibility.

Investigate Motion for React, native CSS animations, and lightweight alternatives.

Avoid excessive animation libraries, unnecessary WebGL and GPU-heavy effects.

Create a motion design system with duration, easing, triggers, cancellation rules and accessibility constraints.

**Important:** The examination environment must remain calm and distraction-free. Elaborate animations should principally occur in the dashboard and learning experience.

Deliverable:

`docs/research/motion-design.md`

## AGENT D — Gamification and Learning Experience

Responsibilities:

Investigate gamification patterns in successful educational applications.

Design:

- XP.
- Student levels.
- Achievements.
- Practice streaks.
- Daily and weekly learning goals.
- Subject mastery.
- Topic progression.
- Skill trees or learning paths.
- Personal records.
- Milestone celebrations.
- Practice missions.
- Progress rings.
- Achievement showcases.
- Optional leaderboards.
- Weekly performance summaries.
- Recommendations based on weaknesses.

Define mathematically coherent XP and mastery algorithms.

Reward real learning, not meaningless engagement.

Consider anti-XP-farming measures and the potential negative effects of competitive comparisons.

Never tie gamification XP directly to official examination scoring.

Deliverable:

`docs/research/gamification-system.md`

## AGENT E — Platform Architecture and Reliability

Responsibilities:

- Research the most appropriate deployment architecture.
- Design the relational database.
- Select authentication and authorization mechanisms.
- Define backend services.
- Plan session persistence.
- Define test-state recovery.
- Plan scaling for concurrent candidates.
- Review infrastructure costs.
- Research Kazakhstan data hosting and privacy requirements.
- Design security boundaries.
- Identify technical risks and mitigation strategies.
- Recommend testing and observability systems.

Deliverable:

`docs/architecture/system-architecture.md`

## AGENT F — Payments and Monetization

Responsibilities:

- Research merchant-supported Kaspi payment integration.
- Compare approved payment alternatives in Kazakhstan.
- Define product and entitlement models.
- Design checkout and payment-confirmation flows.
- Study refund and reconciliation requirements.
- Identify merchant onboarding prerequisites.
- Assess security and compliance considerations.
- Recommend simple, maintainable monetization mechanisms.

Deliverable:

`docs/research/payments-and-business.md`

Do not invent undocumented Kaspi APIs or claim that an integration is active without credentials and verification.

## AGENT G — QA, Accessibility and Security

Responsibilities:

- Develop examination reliability test plans.
- Research applicable accessibility expectations.
- Review assessment integrity.
- Model critical failure scenarios.
- Create security and authorization test matrices.
- Plan performance/load testing.
- Review payment security.
- Validate data recovery assumptions.
- Assess deployment readiness.

Deliverable:

`docs/quality/qa-and-security-plan.md`

## Orchestration rules

The lead agent must:

1. Establish a shared project brief before delegation.
2. Give each agent an explicit scope, deliverables and constraints.
3. Delegate research tasks concurrently where possible.
4. Avoid assigning overlapping write ownership.
5. Use separate branches or worktrees if available.
6. Maintain one authoritative architecture and decision record.
7. Require evidence and justification for important technical claims.
8. Resolve contradictions between agent findings.
9. Integrate all findings into a unified product specification.
10. Continue into implementation instead of stopping at research documents.

If the environment does not support actual subagents, execute these specialist workstreams sequentially and retain the same deliverable structure.

Research outputs are inputs to engineering decisions, not substitutes for shipping software.

---

# 4. PRODUCT EXPERIENCES

The platform contains three primary product experiences.

## EXPERIENCE ONE — REALISTIC EXAMINATION

A professional Bluebook-inspired test-taking application.

This is the most important feature of the entire product.

The design must feel polished, reliable, comfortable and familiar to students who have seen the digital SAT interface.

Required flow:

1. Student logs in.
2. Student opens Mock Exams.
3. Student chooses an available examination.
4. Student sees examination details and duration.
5. Student receives instructions.
6. Student completes a device/browser readiness check.
7. Student confirms readiness.
8. Examination begins.
9. Student completes Mathematics.
10. Student finishes the Mathematics section.
11. Student transitions to Critical Thinking, according to the configured examination rules.
12. Student answers 33 MCQs and the open-ended question.
13. Student submits or reaches the time limit.
14. The system securely finalizes the attempt.
15. Student sees a completion screen.
16. Student receives results and topic-level feedback.

Do not create an artificial SAT adaptive-module system unless the product specification explicitly calls for it.

### Examination UI requirements

Implement an examination shell with:

- Compact fixed header.
- Examination name.
- Current subject.
- Current question.
- Accurate countdown timer.
- Optional hide-timer control.
- Time warnings.
- Accessible navigation.
- Question area.
- Answer choices.
- Question tools.
- Previous and Next navigation.
- Review grid.
- Submission controls.

For Critical Thinking, support reading passages with a split-panel layout.

The left area may display a reading passage, chart or source material.

The right area displays the active question and answers.

Support adjustable panel sizing where appropriate.

For Mathematics, optimize the content layout for equations, diagrams, tables and working space.

### Examination tools

Provide:

- Mark for review.
- Answer elimination.
- Text highlighting where applicable.
- Notes.
- Question navigation.
- Answered/unanswered indicators.
- Keyboard shortcuts.
- Accessible zoom and text sizing.
- Question overview modal.
- Confirmation before final submission.
- Recovery from accidental refreshes.

A digital scratchpad may be offered in practice modes, but realistic Cardiff examination mode must respect configured allowed-tool policies.

Strict exam mode must not display XP, achievements, leaderboards, distracting confetti, unnecessary animations, commercial upselling or an AI tutor.

### Examination state

Define an explicit state machine:

`NOT_STARTED → IN_PROGRESS → SECTION_COMPLETED → SUBMITTED → SCORED`

Include permitted exceptional states for interruption, timeout, recovery and administrative invalidation.

Every attempt must use an immutable snapshot of its question set and answer keys.

The server controls the authoritative deadline and final submission status.

The frontend should save user interactions locally and synchronize with the backend.

Provide protection against:

- Refresh-related data loss.
- Duplicate submission.
- Failed autosave.
- Internet disconnection.
- Multiple concurrent tabs.
- Expired sessions.
- Delayed requests.
- Out-of-order answer updates.
- Clock manipulation.
- Tampered browser requests.
- Unauthorized attempt access.

Use idempotency keys and version-aware state reconciliation.

Never silently discard student answers.

---

## EXPERIENCE TWO — LEARNING AND PRACTICE

This is the educational layer built around mock examinations.

Students should not simply complete a test and receive a number.

They need useful guidance.

Build:

- Subject overview.
- Topic-level practice.
- Skill categories.
- Difficulty levels.
- Short practice sessions.
- Timed mini-quizzes.
- Mistake review.
- Explanations.
- Historical performance.
- Learning recommendations.
- Skill mastery progression.

Examples of Mathematics topics:

- Arithmetic.
- Algebra.
- Equations.
- Functions.
- Graphs.
- Geometry.
- Trigonometry.
- Statistics.
- Probability.
- Sequences.

Examples of Critical Thinking skills:

- Logical reasoning.
- Inference.
- Assumption identification.
- Argument evaluation.
- Evidence interpretation.
- Reading comprehension.
- Quantitative reasoning.
- Drawing conclusions.

These are provisional categories; refine them using the actual Cardiff practice papers and verified curriculum.

Each question should map to a subject, topic, subtopic and difficulty.

Student mastery should be measured separately from examination marks.

For example, a student who repeatedly struggles with quadratic equations should be recommended relevant practice rather than a random question set.

Start with transparent, deterministic recommendation logic. Do not introduce unnecessary AI infrastructure.

AI tutoring and dynamically generated explanations are optional future enhancements, not prerequisites for the first release.

---

## EXPERIENCE THREE — STUDENT DASHBOARD AND GAMIFICATION

This experience should feel premium, motivating and personalized.

### Main dashboard

Proposed elements:

- Personalized welcome.
- Entrance preparation overview.
- Upcoming test information.
- Study activity.
- Mathematics performance.
- Critical Thinking performance.
- Recent mock results.
- Score history.
- Weekly activity.
- Topic mastery.
- Current learning streak.
- XP and student level.
- Achievements.
- Recommended practice.
- Weakest topics.
- Recent accomplishments.
- Quick action to start a mock.
- Purchased exams and remaining access.

Prioritize information hierarchy.

Do not crowd the dashboard with every metric simultaneously.

Use progressive disclosure and thoughtful grouping.

### Gamification

Implement an engagement system involving:

**XP**

Award XP for meaningful activities such as completing practice, reviewing mistakes, progressing in mastery and finishing learning goals.

Implement XP event logging to prevent duplicated rewards.

**Levels**

Use a configurable leveling formula.

Provide clear progression and attractive level-up states.

**Achievements**

Examples:

- First Mock Completed.
- Mathematics Explorer.
- Critical Thinker.
- Seven-Day Streak.
- Practice Champion.
- Consistency Award.
- Topic Mastered.
- Personal Best.
- Perfect Practice Set.

Achievements should have distinct icons and rarity tiers only when useful.

**Streaks**

Track meaningful daily learning activity.

Use a clear timezone policy based on the student's selected/local timezone.

Avoid punitive or manipulative engagement mechanics.

**Learning missions**

Offer optional daily and weekly learning goals.

**Topic mastery**

Track student understanding by skill, with transparent logic and understandable progress indicators.

**Leaderboards**

Evaluate optional private cohort leaderboards with nicknames and opt-in participation.

Do not expose identifiable student scores publicly.

### Motion and visual polish

The dashboard should feel alive, but not childish.

Use subtle hover interactions, smooth progress updates, elegant transitions, achievement animations and restrained visual rewards.

Prioritize premium educational design rather than copying cartoon-heavy gamification aesthetics.

---

# 5. VISUAL DESIGN DIRECTION

I will send detailed design references later.

Treat them as critical product inputs.

When I provide screenshots or image files:

1. Inspect each asset carefully.
2. Identify visual elements and patterns.
3. Extract color systems.
4. Identify typography.
5. Analyze spacing and layout.
6. Determine component styles.
7. Study navigation.
8. Examine information density.
9. Identify useful animations and interaction possibilities.
10. Propose how the designs can be unified.
11. Translate approved inspiration into reusable components and tokens.

Do not ignore supplied screenshots.

Do not arbitrarily override my branding with a generic purple AI SaaS aesthetic.

Until assets arrive, establish a neutral, configurable design-token system rather than hardcoding a final brand identity.

### Visual quality expectations

Target:

- Premium SaaS execution.
- Precise alignment.
- Consistent typography.
- Professional spacing.
- Elegant surfaces.
- Restrained visual effects.
- High-quality icons.
- Polished states and feedback.
- Excellent responsive behavior.
- Accessibility-conscious contrast.
- Original illustration or icon treatment.
- Cohesive light and dark themes where valuable.

Do not default to generic gradients, giant rounded cards, decorative glassmorphism or randomly placed glowing elements.

A strong layout is more important than decorative effects.

### Design tokens

Create centrally managed tokens for:

- Colors.
- Typography.
- Spacing.
- Radii.
- Elevation.
- Borders.
- Motion timing.
- Motion easing.
- Focus indicators.
- Layout dimensions.
- Responsive breakpoints.
- Semantic statuses.

Every screen should use the same design system.

### Required screen inventory

Design and implement:

1. Public landing page.
2. Pricing and product packages.
3. Registration.
4. Login.
5. Forgot/reset password.
6. Email verification.
7. Student onboarding.
8. Main dashboard.
9. Mock examination catalog.
10. Mock examination detail page.
11. Pre-exam instructions.
12. Device readiness page.
13. Examination workspace.
14. Question navigator.
15. Examination pause/recovery states where permitted.
16. Submission confirmation.
17. Exam completion.
18. Results dashboard.
19. Detailed question review.
20. Subject analytics.
21. Topic-based practice.
22. Practice session.
23. Mistake review.
24. Achievements.
25. Progress and learning history.
26. Payment checkout.
27. Purchase history.
28. Profile and settings.
29. Help and support.
30. Administrative dashboard.
31. Question bank editor.
32. Exam builder.
33. User administration.
34. Payment administration.
35. Content review and publishing.

Use a shared component architecture rather than implementing each page independently.

---

# 6. TECHNICAL ARCHITECTURE

The system should be a maintainable, TypeScript-first modular monolith.

Avoid microservices unless actual requirements justify them.

### Preferred technology stack

**Frontend**
- React 19.
- TanStack Start.
- TypeScript with strict mode.
- Tailwind CSS v4.
- shadcn/ui and Radix primitives.
- Motion for animations.
- TanStack Query where useful.

**Backend**
- TypeScript server functions and appropriate HTTP endpoints.
- Clearly separated domain services.
- Zod validation.
- A well-maintained authentication library such as Better Auth.

**Database**
- PostgreSQL.
- Drizzle ORM.
- Version-controlled schema migrations.

**Supporting services**
- Redis when justified for queues, caching and rate limiting.
- Secure object storage.
- Background jobs for emails and noncritical processing.
- Transactional email provider compatible with deployment requirements.

**Educational components**
- KaTeX for mathematical notation.
- Tiptap for controlled rich-text authoring.
- Secure image uploads.
- Accessible charts.
- Optional canvas-based working area.

**Infrastructure**
- Docker.
- Reverse proxy.
- HTTPS.
- Deployment pipelines.
- Health checks.
- Backups.
- Monitoring.
- Centralized error reporting.

Prefer reliable, established libraries to custom implementations.

Verify actual package compatibility and current library APIs before installing dependencies.

### Repository architecture

Propose a structure similar to:

```text
/
├── apps/
│   └── web/
│       ├── src/
│       │   ├── routes/
│       │   ├── components/
│       │   ├── features/
│       │   ├── hooks/
│       │   ├── lib/
│       │   └── styles/
│       └── public/
├── packages/
│   ├── database/
│   ├── domain/
│   ├── validation/
│   ├── design-system/
│   └── shared/
├── docs/
│   ├── research/
│   ├── architecture/
│   ├── design/
│   ├── product/
│   └── quality/
├── tests/
├── scripts/
└── infrastructure/
```

This is a starting proposal, not a mandatory structure.

If a simpler architecture works better, justify it and implement that.

### Database entities

At minimum, plan for:

```text
users
profiles
sessions
roles
subjects
topics
skills
questions
question_versions
question_options
question_assets
exam_templates
exam_sections
exam_versions
exam_question_sets
attempts
attempt_answers
attempt_events
attempt_reviews
results
skill_mastery
practice_sessions
xp_events
achievements
user_achievements
streaks
learning_goals
products
orders
payments
payment_events
entitlements
audit_logs
```

Define all essential fields, indexes, foreign keys, constraints and lifecycle rules.

Use proper transactions where necessary.

Do not store answers as unstructured blobs when queryable relational data provides more reliable reporting.

Version assessment content.

Create clear ownership boundaries between authentication, examination, learning, gamification, payments and administration.

### Authentication and permissions

Support:

- Student account registration.
- Email verification.
- Secure password reset.
- Session management.
- Profile settings.
- Account deletion or retention procedures as legally applicable.
- Student role.
- Content editor role.
- Administrator role.
- Super-administrator role.

Enforce permissions on the server.

Never rely only on hiding UI elements.

Ensure that one student cannot read, modify or submit another student's examination.

---

# 7. PAYMENT SYSTEM — KAZAKHSTAN

The service will accept payments from users in Kazakhstan, preferably through Kaspi-supported merchant payment flows.

Research the current officially supported options and merchant onboarding process.

Do not assume there is an unrestricted public Kaspi checkout API.

### Required payment capabilities

- Product packages.
- Single mock purchases.
- Bundles of mock exams.
- Optional premium access.
- Prices in KZT.
- Checkout initiation.
- Order tracking.
- Server-side payment confirmation.
- Payment event reconciliation.
- Entitlement granting.
- Failed payment handling.
- Duplicate callback protection.
- Purchase history.
- Administrative refunds where supported.
- Payment audit logs.

Use a provider-agnostic payment abstraction.

Define a `PaymentProvider` interface and a secure entitlement system.

Implement a mock payment provider for local development and automated tests.

Production payments must remain disabled until real merchant credentials, provider documentation, legal approval and integration testing are available.

Never simulate successful payment by trusting a frontend redirect.

Never expose secret keys in the browser.

Do not collect or store payment card details ourselves.

---

# 8. CLOUD, HOSTING AND PERFORMANCE

The target customer base is approximately 500–1,000 users.

However, investigate the possibility that a high percentage of them attempt examinations at the same time.

Design for reliable concurrent use, not merely a large total registration count.

### Hosting research

Evaluate Kazakhstan-based infrastructure, taking local data residency and applicable personal-data requirements into consideration.

Compare appropriate providers based on:

- Deployment simplicity.
- Price.
- Reliability.
- Database support.
- Backup capabilities.
- Network performance.
- Technical support.
- Security.
- Scalability.
- Operational burden.

Keep core personal-data storage in compliant locations.

Review cross-border processing, analytics, email and backup arrangements.

### Performance goals

Use these as preliminary engineering targets, subject to realistic testing:

- Fast initial page loading.
- Responsive question navigation.
- No noticeable input lag.
- Reliable answer persistence.
- Efficient database queries.
- Accessible rendering of complex questions.
- Stable examination state during connectivity issues.
- Fast user progress queries.
- Protection from accidental duplicate operations.

Run load tests at 250, 500 and 1,000 concurrent simulated students.

Test realistic scenarios:

- Starting an examination.
- Loading questions.
- Navigating between questions.
- Autosaving answers.
- Marking questions for review.
- Submitting exams.
- Retrieving scores.
- Processing purchases.

Record observed latency, error rates, database utilization and bottlenecks.

Do not claim a concurrency capacity merely because the server starts successfully.

---

# 9. EXAMINATION RELIABILITY AND DATA INTEGRITY

This deserves special engineering attention.

Losing an examination attempt would be a critical product failure.

Implement:

- Local answer persistence.
- Server-side autosave.
- Save-state indicators.
- Retry behavior.
- Server-authoritative examination deadlines.
- Consistent question ordering.
- Versioned question sets.
- Secure resume tokens.
- Attempt ownership checks.
- Atomic final submission.
- Duplicate submission prevention.
- Reliable scoring.
- Recovery from network interruptions.
- Consistent finalization when time expires.
- Protection against stale writes.

The server must be the ultimate authority for timing, submitted answers and score calculation.

Use a well-defined conflict-reconciliation policy.

Do not promise complete offline operation without building and testing the necessary mechanisms.

### Scoring

For the Cardiff-like mock mode:

- Mathematics raw percentage = correct Mathematics MCQs / 30.
- Critical Thinking raw percentage = correct Critical Thinking MCQs / 33.
- Combined raw practice percentage = average of these two percentages.

Keep the open-ended question separately available for qualitative evaluation or rubric-based review.

Do not count it in the numerical final result unless the selected mock mode explicitly requires another scoring specification.

Clearly label every result as unofficial practice performance.

Do not invent official normalized scores or scholarship rankings.

---

# 10. ADMINISTRATIVE PLATFORM

The system must be maintainable by nontechnical administrators.

Create a secure admin panel that supports the complete content lifecycle.

### Content management

Admins should be able to:

- Create questions.
- Edit questions.
- Attach diagrams.
- Write mathematical expressions.
- Upload images.
- Set correct answers.
- Add explanations.
- Define topics.
- Assign difficulty.
- Create question variants.
- Preview content.
- Create mock examinations.
- Set time limits.
- Specify allowed tools.
- Reorder questions.
- Publish and unpublish exams.
- Archive old content.

Use a rich content model that supports mathematical notation and structured question assets.

Do not let a published examination be silently modified for active attempts.

Implement draft, review, published and archived states.

### User administration

Admins should be able to:

- View registered users.
- Search and filter users.
- See aggregate usage statistics.
- Inspect payment entitlements.
- Troubleshoot failed attempts.
- Grant access under an audited administrative policy.
- Review support issues.

### Analytics

Provide useful business-level information:

- Total registered students.
- Active students.
- Mock exams attempted.
- Completion rates.
- Average practice results.
- Popular examinations.
- Most challenging topics.
- Sales and entitlements.
- Failed payments.
- Technical error counts.

Do not expose private student information unnecessarily.

---

# 11. SECURITY, PRIVACY AND ACCESSIBILITY

This application processes educational performance and personal information, potentially belonging to minors.

Treat security and privacy as first-class architecture concerns.

Research applicable Kazakhstan legal obligations, including personal-data storage, consent, retention and cross-border processing.

Implement appropriate safeguards:

- Secure authentication.
- Server-enforced authorization.
- Strict input validation.
- Rate limiting.
- CSRF protection where applicable.
- Secure session cookies.
- Secrets management.
- Security headers.
- Restricted upload types.
- Upload validation.
- Payment verification.
- Audit logging.
- Database backups.
- Recovery procedures.
- Account and data deletion policies.
- Administrative activity monitoring.

Review the need for parent or legal-guardian consent for underage users.

Do not use university branding in a manner that misrepresents official affiliation.

Accessibility should target WCAG 2.2 AA where practical.

Support:

- Keyboard navigation.
- Focus indicators.
- Screen-reader labels.
- Semantic controls.
- Adequate color contrast.
- Reduced-motion preferences.
- Scalable typography.
- Accessible timers and warnings.
- Clear error states.

Accessibility is especially important for a timed assessment interface.

---

# 12. DEVELOPMENT PRINCIPLES

The engineering team must follow these rules:

1. Do not create a superficial landing page and call the platform complete.
2. Do not implement fake buttons or dead navigation.
3. Do not use hardcoded student profiles as production data.
4. Do not build the entire application in one giant component.
5. Do not overengineer the infrastructure.
6. Do not introduce AI services where deterministic logic is sufficient.
7. Do not ignore error handling.
8. Do not introduce unnecessary dependencies.
9. Do not silently disable TypeScript or linting rules.
10. Do not expose payment credentials.
11. Do not skip database constraints.
12. Do not skip tests for critical exam behavior.
13. Do not invent verification results.
14. Do not deploy real payment functionality without proper configuration.
15. Do not override supplied branding without justification.

Use professional, maintainable software engineering practices.

Favor correct, complete vertical slices over a large collection of half-working pages.

Every implemented feature should have meaningful loading, empty, error and success states.

Use real database-backed functionality wherever the feature is declared complete.

---

# 13. DOCUMENTATION TO PRODUCE

Create the following documentation in the repository:

```text
docs/
├── product/
│   ├── PRD.md
│   ├── USER-JOURNEYS.md
│   ├── FEATURE-MATRIX.md
│   ├── ACCEPTANCE-CRITERIA.md
│   └── MVP-SCOPE.md
│
├── research/
│   ├── examination-research.md
│   ├── bluebook-analysis.md
│   ├── design-research.md
│   ├── motion-design.md
│   ├── gamification-system.md
│   ├── competitor-benchmark.md
│   └── payments-and-business.md
│
├── architecture/
│   ├── system-architecture.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── AUTHENTICATION.md
│   ├── EXAM-STATE-MACHINE.md
│   ├── PAYMENTS.md
│   ├── DEPLOYMENT.md
│   └── SECURITY.md
│
├── design/
│   ├── DESIGN-SYSTEM.md
│   ├── SCREEN-INVENTORY.md
│   ├── COMPONENT-LIBRARY.md
│   ├── INTERACTION-SPEC.md
│   └── BRANDING-ASSETS.md
│
├── quality/
│   ├── TEST-PLAN.md
│   ├── LOAD-TESTING.md
│   ├── ACCESSIBILITY.md
│   └── QA-AND-SECURITY-PLAN.md
│
├── ROADMAP.md
└── DECISIONS.md
```

Also create:

- `README.md`
- `.env.example`
- Database migrations.
- Seed scripts with clearly fictional test data.
- Setup instructions.
- Local development scripts.
- Testing commands.
- Deployment instructions.

Documentation must describe the actual application, not an imaginary future implementation.

---

# 14. EXECUTION ROADMAP

Execute the project through controlled phases.

## Phase 0 — Research and decisions

- Inspect the repository.
- Research official exam requirements.
- Research Bluebook.
- Research competitors.
- Research payments.
- Evaluate architecture.
- Produce concise findings.
- Resolve important technical decisions.
- Establish the initial design system.

## Phase 1 — Functional foundation

- Repository setup.
- Database and migrations.
- Authentication.
- Authorization.
- Student account management.
- Admin foundation.
- Core navigation.
- Shared UI system.

## Phase 2 — Examination engine

Implement the full examination lifecycle:

- Exam selection.
- Pre-exam instructions.
- Question rendering.
- Navigation.
- Timers.
- Autosave.
- Question tools.
- Section transitions.
- Submission.
- Scoring.
- Results.
- Recovery.

This phase has the highest functional priority.

## Phase 3 — Content management

- Question editor.
- Mathematics rendering.
- Question assets.
- Exam builder.
- Exam publishing.
- Answer keys.
- Administrative review.

## Phase 4 — Student learning platform

- Dashboard.
- Performance history.
- Subject breakdown.
- Topic mastery.
- Recommendations.
- Targeted practice.
- Mistake review.

## Phase 5 — Payments

- Products.
- Orders.
- Payment abstraction.
- Mock payment provider.
- Merchant integration when legitimately available.
- Entitlements.
- Purchase history.
- Administrative financial records.

## Phase 6 — Gamification and design refinement

- XP.
- Levels.
- Achievements.
- Streaks.
- Missions.
- Progress animations.
- Microinteractions.
- Branding integration.
- Detailed UI refinement.

Build fundamental styling earlier, but defer expensive visual polish until the functional foundation is reliable and the supplied brand assets have been analyzed.

## Phase 7 — Quality assurance

- Unit tests.
- Integration tests.
- End-to-end tests.
- Payment tests.
- Accessibility review.
- Browser tests.
- Security review.
- Load testing.
- Recovery testing.
- Production readiness checklist.

Do not expose real users to an unreliable examination system.

---

# 15. DESIGN INPUT HANDLING — VERY IMPORTANT

I will provide screenshots and design snippets in later messages.

These may include:

- Cardiff logos.
- Cardiff color references.
- Brand symbols.
- Bluebook screenshots.
- Dashboard inspiration.
- Question navigation references.
- Animation references.
- Illustrations.
- Typography samples.
- UI component references.
- Page-layout screenshots.

When I send any of them:

1. Add them to a design-reference inventory.
2. Identify what each image illustrates.
3. Extract design principles and useful patterns.
4. Map each image to the relevant application screen.
5. Identify conflicts between references.
6. Recommend a unified visual direction.
7. Update the design tokens.
8. Modify the relevant components.
9. Preserve established application functionality.
10. Provide a concise account of what changed.

Do not require me to restate the entire project brief each time I send an image.

Treat each new asset as an incremental design input.

If an image represents an example rather than an exact visual requirement, interpret its useful design principles.

If an image represents the brand identity, preserve its legitimate visual characteristics subject to usage authorization.

Do not treat the first screenshot as the final design of the entire application.

---

# 16. SUCCESS CRITERIA

The finished product must demonstrate the following end-to-end user journey:

A new student visits the platform, registers an account, verifies their identity, views available mock exams, purchases an examination package using an approved payment method, receives the correct access entitlement, starts a complete mock test, answers questions, uses examination tools, survives an accidental page refresh without losing answers, submits the test, receives the correct score, reviews mistakes, sees topic-level performance, earns the appropriate XP and achievements, and returns later to continue preparing.

Administrators must be able to create and publish exams, manage users, review transactions and monitor platform health.

This journey must work with actual backend persistence.

The UI must be polished and coherent.

The app must behave reliably under tested load.

The system must remain maintainable by a small engineering team.

### Definition of done

A feature is not complete until:

- Its core workflow works.
- Backend persistence works where required.
- Permissions are enforced.
- Important failure states are handled.
- Tests cover critical behavior.
- Accessibility is considered.
- It follows the shared design system.
- Its implementation is documented where necessary.

Do not use visual appearance as a substitute for functional completeness.

---

# 17. YOUR FIRST ACTIONS

Begin by performing the following actions in order.

**FIRST:** Inspect the existing repository and development environment, if one is available.

**SECOND:** Establish the shared project brief and architectural constraints.

**THIRD:** Launch the independent research agents in parallel when supported.

**FOURTH:** Produce a consolidated research synthesis, comparing Bluebook, Khan Academy, Duolingo, Brilliant and the requirements of the Cardiff entrance examination.

**FIFTH:** Finalize the initial technical architecture, technology decisions, data model and execution roadmap.

**SIXTH:** Create the project documentation and initial repository structure.

**SEVENTH:** Begin implementing a functioning vertical slice of the application: authentication, an exam with persistent answers, timed submission, scoring and result retrieval.

**EIGHTH:** Expand into content management, payments, learning analytics and gamification.

**NINTH:** Incorporate my incoming design assets and refine the visual experience accordingly.

**TENTH:** Continuously test and improve the project until it meets the specified acceptance criteria.

Keep an explicit distinction between:

- Verified requirements.
- Design assumptions.
- Architectural decisions.
- Implemented functionality.
- Tested functionality.
- Blockers requiring external access or credentials.

Use the available development tools autonomously for normal coding, research and testing.

Do not wait for the final branding assets before implementing backend architecture and core examination functionality. Keep those pieces visually configurable.

Do not fabricate merchant credentials, licensed content or confirmed university authorization.

At each meaningful milestone, report completed deliverables, important design decisions, actual test results and remaining work.

## FINAL PRODUCT EXPECTATION

I want the result to look and behave like a premium digital examination platform developed by an experienced product team.

Not a typical hastily generated AI website.

Not an ordinary quiz application.

Not a generic learning-management system.

We are creating a specialized, visually exceptional, technically reliable **Cardiff University Kazakhstan Entrance Examination Preparation Platform**.

The examination environment should take its functional inspiration from Bluebook.

The learning experience should adopt the strengths of Khan Academy.

The motivation system should selectively adopt the best mechanics of Duolingo.

The overall interface should demonstrate the visual discipline of a professional modern SaaS product.

**Research deeply. Design coherently. Architect efficiently. Delegate intelligently. Implement completely. Test rigorously.**

Start execution now.
