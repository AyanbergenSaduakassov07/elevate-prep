# Competitor Benchmark: Learning and Premium Product Patterns

Research date: 2026-12-30. Scope: Khan Academy, Duolingo, Brilliant, UWorld, Quizlet, Magoosh, IXL, Linear, Raycast.
All factual claims below carry a source URL. Statements marked **Assessment** are product opinions/recommendations, not sourced facts.
Context: `docs/product/DIRECTIVE.md` sections 2.3, Experience Two and Experience Three.

## At a glance (Assessment summary)

| Product | Strongest pattern to reuse | Main thing to reject |
| --- | --- | --- |
| Khan Academy | Transparent mastery levels and skills-to-proficient progress | Legacy points/badge/avatar economy that is being replaced |
| Duolingo | One clear daily path and simple local-day streak | Leagues, timed XP boosts and purchased streak protection |
| Brilliant | Interactive problems and earned streak protection | Weekly XP league ratchet and paid-feeling streak currency |
| UWorld | Post-question analytics, explanations and spaced review | Peer percentile pressure and dense multi-tab reports |
| Quizlet | Mixed question formats and recall ratings | User-generated content model and session answer streaks |
| Magoosh | Timeline-based study schedules and practice/quiz modes | Score predictions that imply official accuracy |
| IXL | 0-100 skill score with explicit proficiency thresholds | Opaque proprietary scoring formula |
| Linear | Contextual command menu and disciplined information density | Full issue-tracker mental model |
| Raycast | Fast command bar, consistent action panel, "fast, simple, delightful" | Extension-platform sprawl and hidden-only actions |

## 1. Khan Academy

**Evidence**
- Mastery levels are Attempted, Familiar, Proficient and Mastered; Familiar is 70-99% on an exercise, Proficient is 100% on an exercise, and Mastered requires Proficient then correct answers on a mixed-skill assessment (https://support.khanacademy.org/hc/en-us/articles/5548760867853--How-do-Khan-Academy-s-Mastery-levels-work).
- Each skill is worth 100 mastery points: 50 at Familiar, 80 at Proficient, 100 at Mastered (https://support.khanacademy.org/hc/en-us/articles/360007253831-What-is-self-paced-Mastery).
- Mastery percentage counts only skills at Proficient or Mastered (https://support.khanacademy.org/hc/en-us/articles/48411237993357-How-is-my-mastery-percentage-calculated).
- Energy points "measure effort" and "are not a measure of mastery or ability"; badges use five rarity tiers (https://support.khanacademy.org/hc/en-us/articles/202487710-What-are-energy-points-badges-and-avatars).
- Reimagined Khan Academy replaces Energy Points with Gems and removes Levels, Avatars and Badges (https://support.khanacademy.org/hc/en-us/articles/46056261189773-What-s-changing-for-students-on-the-reimagined-Khan-Academy).
- Reimagined progress is shown through weekly missions, mastery totals and unit missions measured as skills to Proficient (https://support.khanacademy.org/hc/en-us/articles/47078681852045-Where-can-I-view-my-skill-progress-in-Khan-Academy-Reimagined).

**Take (Assessment)**
- Separate mastery from effort points exactly as Khan does; our XP is effort, mastery is evidence.
- Show a compact skill map with named levels and a single "skills to Proficient" headline.
- Require mixed-skill checks before the top mastery label so mastery transfers beyond a drill.

**Skip (Assessment)**
- Do not build a second badge/avatar economy; Khan itself is removing those layers.
- Do not copy the full course/class hierarchy for a two-section entrance test.

**Avoid (Assessment)**
- Avoid multiple competing progress counters on one screen.
- Avoid demotion that surprises students; explain why a level dropped.

## 2. Duolingo

**Evidence**
- A streak is the number of days in a row a learner completes a lesson (https://www.duolingo.com/help/what-is-a-streak).
- Leagues run from Bronze to Diamond; top XP earners are promoted and lower earners demoted; leagues end Sunday afternoon/evening based on the device timezone (https://www.duolingo.com/help/leaderboards-and-league).
- XP comes from lessons, timed challenges, placement tests and stories (https://duolingotest.zendesk.com/hc/en-us/articles/204905880-What-is-XP); path levels typically award 10-30 XP (https://duolingotest.zendesk.com/hc/en-us/articles/6448984613773-Guide-to-understanding-Duolingo-s-learning-path).
- The time zone is tracked by the device and the app syncs to device date/time settings (https://duolingotest.zendesk.com/hc/en-us/articles/4403172029325-How-do-I-protect-my-streak-while-traveling-to-another-time-zone).
- Duolingo replaced hearts with Energy: mistakes and exercises consume energy, and Duolingo says data shows the change helps more learners complete lessons (https://www.theverge.com/news/665315/duolingo-hearts-energy-system; https://blog.duolingo.com/duolingo-energy).
- Learners can opt out of leaderboards in settings (https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo).

**Take (Assessment)**
- Use one obvious daily action ("start today's practice") rather than a dashboard of choices.
- Define a streak by qualifying learning days, and use the student's own timezone.
- Keep leaderboards opt-in and invisible by default.

**Skip (Assessment)**
- Skip promotion/demotion leagues, timed XP boosts and speed challenges.
- Skip hearts/energy gating; our product is paid preparation, not attention monetization.

**Avoid (Assessment)**
- Avoid paid streak freezes/repairs and loss-framed notifications.
- Avoid a global XP race that rewards volume over understanding.

## 3. Brilliant

**Evidence**
- Brilliant describes courses as interactive explorations with puzzles and small steps, not collections of problems or classroom-style tests (https://help.brilliant.org/en/articles/4110609-how-do-brilliant-s-courses-work).
- Many problems are interactive: learners type expressions, drag pieces and manipulate objects on screen (http://brilliant.org/help/features/how-do-i-use-interactives-on-brilliant).
- A streak requires completing 3 problems or a full concept in a day; a missed day resets to 0 unless a Streak Charge or eligible automatic save applies (https://brilliant.org/help/features/what-is-a-streak).
- Streak Charges are earned through eligible activity, never expire, cap at two, are applied automatically, and keep the streak but do not extend it (https://brilliant.org/help/features/what-is-a-streak-charge).
- XP comes from completing concepts, solving problems and engaging with topic content; weekly XP resets and drives leagues (https://brilliant.org/help/features/what-is-xp).
- Learning Paths provide ordered topics, end-of-concept skill checks and unit checks (https://brilliant.org/help/features/what-are-learning-paths).
- Premium includes unlimited ad-free access and the Koji tutor (https://brilliant.org/help/using-brilliant/how-do-i-get-started-on-brilliant).

**Take (Assessment)**
- Adopt a meaningful daily threshold like "3 problems or one concept", not a single click.
- Adopt earned, automatic, non-purchasable grace protection with a small cap.
- Use interactive question types where the content supports them, plus immediate targeted feedback.
- Use learning paths with a concept check and a cumulative unit check.

**Skip (Assessment)**
- Skip weekly XP-reset league promotion.
- Skip the AI tutor in v1; the directive asks for deterministic logic first.
- Skip streak charges as a visible currency if a simpler grace-token model is enough.

**Avoid (Assessment)**
- Avoid multiple streak-protection currencies.
- Avoid notification pressure that frames a missed day as failure.

## 4. UWorld

**Evidence**
- UWorld QBank analytics show percentile rank, average time per question, reports by subject/system/topic and graphs by date/test (https://medical.uworld.com/usmle/features).
- Flashcards use spaced repetition; learners rate recall (Again/Good/Easy) and intervals adapt (https://medical.uworld.com/usmle/features/flashcards).
- New cards show Again in under 1 minute, Good in under 10 minutes, Easy in 4 days; established cards show Again under 10 minutes, Hard under 30 minutes, Good in 1 day, Easy in 4 days (https://www.uworld.com/assets/TestInterface/data/tutorial/Medical-Flashcard-Features-Glossary-Manual.pdf).
- UWorld offers a study planner built from availability and goals (https://medical.uworld.com/usmle/usmle-step-1).

**Take (Assessment)**
- Put time-per-question and topic breakdowns beside performance, not in a separate report.
- Make mistake review a first-class spaced queue.
- Use full explanations for every item, including why distractors are wrong.

**Skip (Assessment)**
- Skip peer percentile comparison in the student-facing default view.
- Skip complex self-authored deck management for v1.

**Avoid (Assessment)**
- Avoid dense three-tab analytics that hide the next action.
- Avoid relying only on self-rated recall; combine with actual correctness.

## 5. Quizlet

**Evidence**
- Learn creates a personalized study path based on goals and familiarity; Learn is a Plus feature with limited free rounds (https://help.quizlet.com/hc/en-us/articles/360030986971-Studying-with-Learn; https://help.quizlet.com/hc/en-us/articles/360030841732-Studying-on-Quizlet).
- Learn uses multiple choice, true/false and written formats and adapts using past study behavior (https://quizlet.com/features/learn).
- Spaced repetition on the website lets learners rate recall Repeat/Hard/Okay/Easy; Repeat returns in minutes, Okay typically about a day, Easy four or more days (https://help.quizlet.com/hc/en-us/articles/48324742264077-Studying-with-Spaced-Repetition).
- Answer Streaks reward consecutive correct answers with a visible session streak (https://help.quizlet.com/hc/en-us/articles/40011154960653-Studying-with-Answer-Streaks).
- Study paths are available on Quizlet Plus (https://help.quizlet.com/hc/en-us/articles/360048314692-Setting-up-a-study-path).

**Take (Assessment)**
- Mix question formats within a practice session.
- Use simple recall ratings to schedule review.
- Re-ask missed items within the same session before ending it.

**Skip (Assessment)**
- Skip user-generated content; our item quality must be controlled and syllabus-mapped.
- Skip session answer streaks as a headline metric; they reward speed and can distract from reasoning.

**Avoid (Assessment)**
- Avoid gating core adaptive practice behind a paywall in a paid prep product.
- Avoid black-box claims about "AI" or "learning science" without a stated rule.

## 6. Magoosh

**Evidence**
- Magoosh publishes study schedules from about 20 minutes a day to six months, including a "Streaks" plan at about 20 minutes a day, five days a week (https://magoosh.com/sat/sat-study-schedules).
- Practice sessions filter by subject, question pool, number and time; practice mode shows explanations after each question while quiz mode hides them until the end; questions can be flagged (https://schools.magoosh.com/resource_hub/students-get-started?hsLang=en).
- The dashboard shows practice test results with estimated scores, subject breakdowns and pacing (https://schools.magoosh.com/schools-blog/introduction-to-the-magoosh-student-platform).
- The score predictor compares program performance with historical student data to return a predicted range (https://gre.magoosh.com/).
- Plans advertise a video explanation for every question (https://gre.magoosh.com/plans?sa=X).

**Take (Assessment)**
- Offer a small set of timeline-based study plans with daily tasks.
- Provide practice mode (immediate feedback) and quiz mode (feedback at end).
- Allow flagging for later review.

**Skip (Assessment)**
- Skip predicted official scores until the real scoring rules are verified; our test's public scoring detail is UNVERIFIED.
- Skip multi-exam product sprawl.

**Avoid (Assessment)**
- Avoid presenting an estimate as a likely official result.
- Avoid video-only explanations; text-first explanations are cheaper to scan and translate.

## 7. IXL

**Evidence**
- SmartScore starts at 0 and moves up or down; it is not a percent-correct score and incorporates questions completed, difficulty, recent answers and consistency (https://www.ixl.com/help-center/article/1272663/how_does_the_smartscore_work; https://pro.ixl.com/practice/smartscore).
- IXL states 80 is proficient, 90 is excellent and 100 is mastery; from 90-100 the Challenge Zone gives 1-2 point gains and 3-8 point penalties, and mastery can require up to 10 correct in a row (https://www.ixl.com/materials/SmartScore_Guide.pdf).
- IXL says a student can always reach 100 after mistakes and that questions adapt in difficulty after right/wrong answers (https://blog.ixl.com/2020/11/11/ixl-smartscore-the-key-to-mastery-based-learning).

**Take (Assessment)**
- Use a 0-100 skill scale with named thresholds that students can understand.
- Add a high-mastery "challenge zone" where easier gains shrink and errors matter more.
- Never make one mistake permanently cap the score.

**Skip (Assessment)**
- Skip a proprietary black-box formula; our mastery rule must be published in-product.
- Skip broad diagnostic testing across every topic for v1.

**Avoid (Assessment)**
- Avoid a score that drops sharply without explaining which attempts caused it.
- Avoid confusing a mastery score with an examination mark.

## 8. Linear

**Evidence**
- Linear calls its command menu "one of the core components" and groups commands by current context; the contextual menu opens near the invoked element (https://linear.app/changelog/2019-12-18-new-command-menu; https://linear.app/changelog/2019-10-07-contextual-command-menu).
- Its 2024 UI refresh redefined hierarchy, balance and density to reduce visual noise and clutter (https://linear.app/changelog/2024-03-20-new-linear-ui).
- Navigation uses a command menu (`Cmd/Ctrl K`), keyboard shortcuts and a sidebar with Inbox, My Issues, Workspace and Favorites (https://linear.app/enablement/guide/navigating-linear).
- Contextual menus expose actions and teach keyboard shortcuts (https://linear.app/blog/invisible-details).

**Take (Assessment)**
- Add a `Cmd/Ctrl K` command palette: jump to topic, start practice, review mistakes, open mock.
- Use keyboard shortcuts in practice and exam flows, with visible hints.
- Enforce density discipline: one primary action per view, quiet secondary chrome.
- Use contextual actions beside the item they affect.

**Skip (Assessment)**
- Skip cycles, projects, triage and team views; students do not need a project tracker.
- Skip deep customization of views.

**Avoid (Assessment)**
- Avoid making the palette the only way to reach core actions.
- Avoid copying Linear's dark, high-density aesthetic into a student product.

## 9. Raycast

**Evidence**
- Raycast states three design principles: fast, simple and delightful (https://www.raycast.com/blog/a-fresh-look-and-feel).
- Its command bar searches apps, files, clipboard history, snippets and extensions from one keyboard-first window (https://raycast.com/faq).
- The action panel opens with `Cmd K`, and an extension is one or more commands sharing a consistent action panel (https://www.raycast.com/blog/how-raycast-api-extensions-work; https://manual.raycast.com/extensions).
- Extensions are discoverable and installable from an in-app and web Store (https://developers.raycast.com/basics/install-an-extension).

**Take (Assessment)**
- Use one consistent action row/panel pattern across practice, review and mock results.
- Make speed a feature: instant navigation, optimistic UI and no blocking spinners.
- Use restrained motion and clear focus states; test against "fast, simple, delightful".

**Skip (Assessment)**
- Skip an extension marketplace and third-party plugin API.
- Skip AI commands in v1.

**Avoid (Assessment)**
- Avoid feature sprawl that buries the daily practice action.
- Avoid cleverness that slows first-time users.

## Cross-product conclusions (Assessment)

- Mastery transparency: Khan Academy and IXL show that named levels and clear thresholds motivate; IXL also shows the cost of an unexplained proprietary score. We should publish our formula.
- Streaks: Duolingo and Brilliant both anchor a day to the learner's local clock; both also show the dark-pattern risk (purchased freezes, loss framing). We should use a server-side IANA timezone and non-purchasable earned grace.
- XP: Khan separates effort points from mastery; Brilliant ties XP to effort/time. We keep XP as capped effort only and never tie it to mock or official scores.
- Analytics: UWorld's topic/time breakdown and mistake review are the strongest fit for Experience Two.
- Product craft: Linear and Raycast supply the interaction quality bar (command palette, keyboard shortcuts, density, action panel), not the domain model.
- Reject list: global public leaderboards, league promotion/demotion, hearts/energy gating, paid streak repair, XP boosts, score predictions presented as official, AI tutors in v1, black-box mastery.

## Decisions recommended

1. Adopt Khan-style named mastery levels backed by the transparent formula in `docs/research/gamification-system.md`.
2. Adopt UWorld-style post-session analytics (topic, difficulty, time per question) and a due mistake-review queue.
3. Adopt Magoosh-style small set of timeline study plans, with practice and quiz modes.
4. Adopt Linear/Raycast-style `Cmd/Ctrl K` palette, visible shortcuts and one consistent action panel; keep core actions visible without it.
5. Keep leaderboards out of v1; if added later, make them opt-in, nickname-only, private-cohort and default-off.
6. Exclude hearts/energy, purchasable streak protection, XP boosts, league tables and official-score predictions.
7. Use Brilliant's "3 problems or one concept" style threshold for a qualifying streak day, with earned grace tokens only.
8. Use Duolingo's device-timezone lesson only as a warning: we should store an explicit IANA timezone rather than trust the device clock.

## Open questions

- What are the verified section weights, item counts and scoring rules for the Cardiff Kazakhstan test? Currently UNVERIFIED; needed before setting exam-weight inputs.
- Should mocks count toward a streak as a qualifying day, or only question practice? Recommendation: a completed mock qualifies.
- Should the student or guardian be able to change timezone, and how often? Recommendation: profile setting, one change per 30 days.
- Do students mostly use shared devices where device timezone is unreliable? UNVERIFIED.
- Should achievements grant XP at all, or remain status-only? Recommendation: status-only in v1.
- Is a private cohort leaderboard wanted by pilot schools/students? UNVERIFIED; validate before building.
- What accessibility settings are needed for streak, XP and achievement motion/audio? Needs pilot research.
