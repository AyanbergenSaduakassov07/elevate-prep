# Gamification System Specification

Status: proposed design for Experience Two and Three (`docs/product/DIRECTIVE.md` sections 4 and 5). All formulas are deterministic and configurable constants live in one server-side config module.

Principle: XP measures effort and habits; mastery measures evidence of understanding; mock/exam marks are separate. No formula below uses an official examination score. Competitor choices are in `docs/research/competitor-benchmark.md`.

## 1. Shared rules
- All timestamps are stored in UTC; every event also stores the student's IANA timezone and the derived `local_date`.
- Server is authoritative. Client clocks and client-calculated XP are never trusted.
- Every write is idempotent and double-entry safe (see XP event log). Retries and offline replays return the original award.
- No XP can be bought, boosted or lost. Corrections are audit-logged void events, not negative student-facing balances.
- Attempt tokens are single-use: issued when a question is served, consumed on submit; reused tokens are rejected.

## 2. XP
### 2.1 Event log and idempotency

Table `xp_events`: `id`, `user_id`, `event_type`, `ref_type`, `ref_id`, `idempotency_key`, `xp_amount`, `utc_at`, `timezone`, `local_date`, `metadata`.

`idempotency_key` is globally unique and equals `<event_type>:<ref_id>:<qualifier>`:

| event_type | qualifier | Example key |
| --- | --- | --- |
| `practice_correct_first` | local date | `practice_correct_first:q_1042:2026-12-30` |
| `practice_correct_retry` | local date | `practice_correct_retry:q_1042:2026-12-30` |
| `explanation_after_error` | local date | `explanation_after_error:q_1042:2026-12-30` |
| `review_correct` | local date | `review_correct:q_1042:2026-12-30` |
| `mini_quiz_complete` | attempt id | `mini_quiz_complete:att_77` |
| `mock_complete` | mock id + attempt kind | `mock_complete:mock_3:first` |
| `daily_mission_complete` | local date | `daily_mission_complete:2026-12-30` |
| `weekly_mission_complete` | ISO week | `weekly_mission_complete:2026-W53` |
| `mastery_level_up` | skill id + new level | `mastery_level_up:algebra:proficient` |

Insert is `INSERT ... ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`. If no row is returned, the caller reads the existing row and returns the same award. No second event is written.

`total_xp(user) = SUM(xp_amount)` over that user's non-voided events. XP is never recalculated on the client.

### 2.2 Award amounts

All item XP requires a valid attempt: response time >= 1500 ms, answer not revealed before submission, and attempt token valid.

| Behavior | XP | Limit |
| --- | --- | --- |
| Practice question correct on first attempt | 10 | Once per question per local day |
| Practice question correct on retry | 4 | Once per question per local day; only after >=1 wrong attempt in the same session |
| Explanation opened after a wrong attempt | 2 | Once per question per local day |
| Due review item answered correctly | 6 | Once per question per local day; item must be due |
| Mini-quiz completed (>=3 questions, all submitted) | 15 | Once per quiz attempt; item XP also applies |
| Mock completed (all sections submitted) | 50 first attempt, 20 per retake | Once per mock id and attempt kind |
| Daily mission completed | 20 | Once per local day |
| Weekly mission completed | 60 | Once per ISO week (Monday 00:00 local) |
| Mastery level increased | 30 per level gained | No XP for demotion; max 2 levels per local day |

### 2.3 Caps

- Daily cap: `XP_awarded = min(event_xp, max(0, 300 - xp_earned_today_local))`. The awarded amount (not the nominal amount) is stored; events after the cap store amount 0 and still record the learning event.
- Per-question lifetime cap: sum of item-level XP for one `question_id` per user is capped at 20. Practice, retry, explanation and review XP stop once the cap is reached.
- Weekly mission and mock completion count toward the daily cap; no separate weekly XP cap.
- Mastery evidence is recorded even when XP is capped. Caps stop points, never learning.

### 2.4 Worked example

A student on one local day:

- 10-question practice set: 7 first-try correct = 70; 2 corrected after a wrong retry = 8; 1 wrong = 0; opens the explanation on the wrong item = 2. Subtotal 80.
- 3-question mini-quiz: 3 first-try correct = 30; completion bonus = 15. Subtotal 45.
- 2 due review items cleared = 12.
- Daily mission completed = 20.

Total = 80 + 45 + 12 + 20 = 157 XP, below the 300 cap. If lifetime XP before this day was 180, new total is 337.

### 2.5 Anti-farming rules for XP
- Duplicate submissions cannot double-pay because `idempotency_key` is unique and attempt tokens are single-use.
- No XP for logging in, time spent, opening a lesson, opening an explanation without a prior error, reviewing non-due items, purchases, streak maintenance or self-reported activity.
- Repeat attempts on the same question the same day earn 0 item XP; mastery also ignores repeats inside 7 days.
- 3 consecutive submissions faster than 1500 ms pause the session with a neutral "take your time" prompt; the flagged items earn 0 XP and 0 mastery evidence until a normal-paced answer occurs.
- Mock XP depends only on completion, never on score. No XP event references an exam mark.
- Anomaly flags for admin review: >90% of answers under 2 seconds, repeated replay of the same question across days, or an implausibly high query rate. Only admin void with audit can reverse a fraudulent event.

## 3. Levels
Threshold for level L >= 1:

`T(L) = 100 * (L - 1)^2`

Inverse: `L = floor(sqrt(total_xp / 100)) + 1`

Progress within level: `(total_xp - T(L)) / (T(L+1) - T(L))`, clamped to [0,1].

| Level | Total XP needed | Title (configurable) |
| --- | --- | --- |
| 1 | 0 | Starter |
| 2 | 100 | Starter |
| 3 | 400 | Builder |
| 4 | 900 | Builder |
| 5 | 1600 | Analyst |
| 6 | 2500 | Analyst |
| 7 | 3600 | Strategist |
| 8 | 4900 | Strategist |
| 9 | 6400 | Scholar |
| 10 | 8100 | Scholar |

Worked example: total 337 XP -> `floor(sqrt(3.37)) + 1 = floor(1.836) + 1 = 2`. Progress to level 3 = `(337 - 100) / (400 - 100) = 237/300 = 79%`.

Rules: levels never decrease; total XP is lifetime earned; level-up animation is restrained and can be reduced-motion disabled. At the 300 XP daily cap, level 10 needs at least 27 active days, so level is a long-term signal, not a day-one reward.

## 4. Streaks and timezone policy

### 4.1 Timezone policy

- Profile stores one IANA timezone, e.g. `Asia/Almaty`. It is chosen at onboarding from the device value; if unavailable the product default is `Asia/Almaty` (product decision, not a claim about all students). User can change it in settings.
- Day = local calendar date in the profile timezone, 00:00:00 to 23:59:59.999. Server computes boundaries from the IANA database; DST days may be 23 or 25 hours but remain one day.
- Each event's `local_date` is computed at write time using the timezone effective then and is immutable. Never recompute history after a timezone change.
- Timezone changes are limited to once per 30 days. The new timezone applies starting at the next local day; the day of change still uses the old timezone. This prevents double-counting or skipping a day when crossing zones.
- Support corrections are admin-only, audit-logged, and never create XP.

### 4.2 Qualifying day

A student qualifies local day `d` when, using events whose `local_date = d`:

`Q(d) = (distinct_valid_questions(d) >= 3 AND learning_xp(d) >= 10) OR mocks_completed(d) >= 1`

`learning_xp` counts item XP from practice, review and mini-quiz items (not mission bonuses, not mastery level-up bonuses). A valid question is one meeting the response-time and no-reveal rules in section 2.2.

### 4.3 Streak algorithm and grace tokens

State: `s` = current streak through yesterday, `L` = last qualifying date, `g` = grace tokens (0..2), `longest` = all-time maximum.

A nightly job at 00:05 local time (or lazy catch-up on next request) processes each elapsed day in order:

```
for each missed-or-finished day d:
  if Q(d):
    s = s + 1
    L = d
    if s % 7 == 0: g = min(2, g + 1)
  else:
    if g > 0: g = g - 1        # covered day: streak preserved, not incremented
    else: s = 0
  longest = max(longest, s)
```

Displayed streak during day D = `s + 1` if `Q(D)` is true today, otherwise `s`. A covered day does not add to the streak and does not earn XP; tokens are earned only by qualifying days (every 7th day of the current streak), capped at 2, never purchasable, and never expiring.

Worked example:
- Days 1-6 qualify: s=6, g=0.
- Day 7 qualifies: s=7, g=1.
- Day 8 missed: at day close a token is consumed; s stays 7, g=0.
- Day 9 qualifies: s=8.
- Day 10 missed with g=0: s=0, longest=8.
- Day 11 qualifies: s=1.

### 4.4 Anti-farming and wellbeing

- 3 distinct valid questions and 10 learning XP (or a whole mock) are required; a single click cannot keep a streak alive.
- No paid freeze, no repair purchase, no loss-framed push notification. Reminders are opt-in and send at most one reminder per day, never late at night in the student's timezone.
- Timezone changes are rate-limited and cannot rewrite past qualifying days.
- Streak breaks never remove XP, levels, mastery, achievements or longest-streak history.

## 5. Achievements

Achievements are evaluated server-side from the event log and mastery snapshots, awarded once per user, and idempotent on `(user_id, achievement_id)`. XP reward is 0 by default in v1 (optional configurable 20 one-time XP, still under the daily cap). Rarity labels are design labels, not population claims until measured.

| Achievement | Exact unlock condition | Rarity |
| --- | --- | --- |
| First Mock Completed | count(`mock_complete`) >= 1 | Common |
| Mathematics Explorer | >=1 valid question attempt in >=5 distinct Mathematics topics | Common |
| Critical Thinker | >=2 Critical Thinking skills with mastery M >= 80 | Rare |
| Seven-Day Streak | `longest >= 7` | Common |
| Practice Champion | >=200 distinct question ids with a valid attempt | Rare |
| Consistency Award | >=20 qualifying days in the trailing 28 local days | Rare |
| Topic Mastered | Topic weighted mastery `M_topic >= 90`, every skill in topic `M_s >= 80`, and every skill has >=3 valid attempts | Epic |
| Personal Best | >=2 completed mocks and the latest mock percentage is strictly greater than every earlier completed mock | Rare |
| Perfect Practice Set | One practice session with >=10 questions, all correct first try, no explanations opened, no retries, no repeated question id, and >=1 hard question | Rare |
| Mistake Fixer | >=25 due review items cleared successfully | Common |
| Goal Getter | >=4 weekly missions completed | Common |
| Level 10 | `total_xp >= 8100` (level >= 10) | Epic |

`M_topic = SUM_s(n_s * M_s) / SUM_s(n_s)` over skills in the topic, where `n_s` is the skill's valid attempt count. A topic with no evidence is not eligible. "Personal Best" uses mock practice percentages only; it never awards score-based XP.

Anti-farming: all counts use distinct question ids and valid attempts; repeated same-day attempts, answer-revealed attempts and fast-flagged attempts do not count. Achievements cannot be self-reported.

## 6. Mastery

### 6.1 Formula

For student `u`, skill `s`, consider all valid attempts `i` (validity in 2.2 and 6.3):

- `c_i = 1` if correct, else 0.
- Difficulty weight `w_i`: easy = 1.0, medium = 1.5, hard = 2.0.
- Recency weight `r_i = 0.5 ^ (age_days_i / 45)`, where `age_days_i` is days from attempt UTC to evaluation time (45-day half-life).
- `E = SUM(w_i * r_i)` (evidence mass), `W = SUM(w_i * r_i * c_i)` (correct evidence mass).

`M = clamp(100 * W / (E + 2), 0, 100)`

The constant 2 is a prior that prevents one lucky answer from reaching a high score and lets mastery fall toward 0 when evidence ages out. Evaluation is deterministic at request time; a nightly snapshot is stored for dashboards.

### 6.2 Skill level labels

| Label | Condition |
| --- | --- |
| Not started | zero valid attempts |
| Attempted | M > 0, or attempts exist, failing higher gates |
| Familiar | M >= 50 and valid attempts >= 2 |
| Proficient | M >= 80 and valid attempts >= 5 |
| Mastered | M >= 90 and valid attempts >= 8 and distinct local days >= 3 and >=1 correct hard attempt |

### 6.3 Validity and anti-farming for mastery

- A question has one primary skill mapping; secondary tags do not add evidence.
- Only the first valid attempt for a given `(user_id, question_id)` in any rolling 7 days counts. Same-day repeats never count.
- Maximum 8 valid attempts per skill per local day count; further attempts are ignored for mastery (XP likewise stops at the caps).
- Attempts faster than 1500 ms, answer-revealed attempts, retries and review-clears after a reveal are excluded.
- Wrong answers increase `E` without increasing `W`, so mastery drops; no single mistake can zero it permanently.
- Mastery is independent of XP, levels, streaks and achievements.

### 6.4 Worked examples

Example A (same day): 4 easy correct (4), 2 medium correct (3), 1 hard wrong (E+2, W+0). `E = 9`, `W = 7`, `M = 100*7/(9+2) = 63.6` -> Familiar.
Then add 3 hard correct: `E = 15`, `W = 13`, `M = 100*13/17 = 76.5` (still Familiar).
Add 2 more hard correct: `E = 19`, `W = 17`, `M = 100*17/21 = 81.0` -> Proficient (attempts 12 >= 5).
Then 1 hard wrong: `E = 21`, `W = 17`, `M = 100*17/23 = 73.9` -> back to Familiar.

Example B: one hard correct only gives `E=2`, `W=2`, `M=100*2/4=50`, but the 2-attempt gate keeps it at Attempted. Two hard corrects give `M=66.7` and Familiar.

## 7. Recommendation logic

### 7.1 Skill priority score

For each skill not excluded, compute at request time:

`R_s = 0.45 * (1 - M_s/100) + 0.25 * min(1, d_s/14) + 0.20 * min(1, q_s/5) + 0.10 * e_s`

- `M_s` = mastery 0-100.
- `d_s` = days since last valid attempt; if never attempted, `d_s = 14`.
- `q_s` = number of due mistake-review items in skill `s`.
- `e_s` = normalized exam blueprint weight in [0,1]; if no blueprint is loaded, default `e_s = 0.5` (UNVERIFIED placeholder until exam research lands).
- Eligible if `M_s < 90` or `q_s > 0` or `d_s >= 14`. Ineligible skills enter maintenance only when stale.

Rank descending by `R_s`; tie-break by lower `M_s`, then `skill_id` ascending.

Worked example:
- Algebra: M=50, d=3, q=2, e=0.25 -> `0.45*0.5 + 0.25*(3/14) + 0.20*(2/5) + 0.10*0.25 = 0.225 + 0.0536 + 0.080 + 0.025 = 0.384`.
- Geometry: M=80, d=10, q=1, e=0.15 -> `0.45*0.2 + 0.25*(10/14) + 0.20*(1/5) + 0.10*0.15 = 0.090 + 0.1786 + 0.040 + 0.015 = 0.324`.
Algebra ranks first.

### 7.2 Session builder (10 questions)

1. Due review: take up to 3 due items ordered by `due_at` ascending, then skill `R_s` descending.
2. New practice: fill up to 5 from the top 2 eligible skills, interleaving so no more than 2 consecutive items share a skill.
3. Maintenance: fill remaining slots from skills with `M_s >= 80`, ordered by `d_s` descending; if none, continue the eligible-skill list.
4. If fewer than 10 items exist, shorten the session to the available count (minimum 3).

Target difficulty for a skill from current mastery: `M < 50` -> easy; `50 <= M < 80` -> medium; `M >= 80` -> hard. If the target pool is empty, use the nearest difficulty. Within a skill pick the question with: (a) the oldest `due_at` if review, else never-served first, then (b) least recently served, then (c) lowest `question_id`. Deterministic.

### 7.3 Mistake-review schedule

When an item is answered wrong it enters the review queue with `stage = 0` and `due_at = next local 00:00`. On a correct review:

`stage = min(stage + 1, 5)`, `due_at = today + interval[stage]`

`interval = {1: 3 days, 2: 7 days, 3: 21 days, 4: 45 days, 5: 90 days}`. On a wrong review, `stage = 0` and `due_at = next local 00:00`. Only due items award review XP.

### 7.4 Missions (optional goals)

- Daily mission: complete 10 distinct valid questions today -> 20 XP, once per local day.
- Weekly mission: complete 50 distinct valid questions and 2 mini-quizzes in the ISO week -> 60 XP, once per ISO week.

### 7.5 Anti-farming and fairness

- Recommendations update only from valid attempts; fast-flagged or repeated items do not raise mastery, so students cannot unlock hard items by clicking through.
- Students cannot choose "easy only": target difficulty follows mastery, and mastered skills are only recommended for due review or after 14 stale days.
- Repeating a mastered skill grants maintenance, but item XP still respects per-question and daily caps.
- Daily mission and weekly mission cannot be completed by repeats because they count distinct question ids.
- No recommendation uses official exam score, paid tier, or public ranking.

### 7.6 Optional leaderboards (deferred)

If built later: opt-in only, default off, private cohort of 10-30 verified students, nickname only, ranked by weekly XP capped at 300/day, no identifiable scores, no demotion, and leave at any time. Deferred until pilot validation.

## Decisions recommended

1. Ship XP as a capped, idempotent effort ledger; keep it completely separate from mastery and exam marks.
2. Use `T(L) = 100*(L-1)^2` levels; never demote a level.
3. Use the shared XP cap (300/day) and per-question cap (20) as the primary anti-farming controls; log zero-XP events so learning continues.
4. Use the qualifying-day rule (3 valid questions + 10 learning XP, or a completed mock), an explicit IANA timezone, and earned non-purchasable grace tokens.
5. Use the published mastery formula `M = 100*W/(E+2)` with 45-day half-life, difficulty weights and level gates; show the calculation in-product.
6. Use the deterministic `R_s` priority score and 10-question session builder; make mistakes a spaced due queue.
7. Keep achievements status-only in v1 and leaderboards deferred.
8. Do not add AI tutors, dynamic difficulty black boxes or score predictions until the deterministic system is measured.

## Open questions

- Can the exam blueprint supply stable topic weights `e_s`? Currently UNVERIFIED; default 0.5 is a placeholder.
- Are the provisional Mathematics and Critical Thinking topic lists final? Directive calls them provisional; refine with verified papers.
- Should a 3-question mini-quiz complete count as a qualifying streak day without a completed mock? Recommendation: yes, because it has >=3 distinct questions and comprehension checks.
- What mastery threshold and evidence gates best match the actual difficulty distribution? Needs calibration against pilot data.
- Should students see grace tokens explicitly, or only receive a neutral "streak protected" state? Needs usability testing.
- What is the traffic/scale profile for nightly local-timezone jobs vs lazy catch-up? Engineering follow-up with Platform Architecture.
- Should accessibility settings include a global reduce-motion and reduce-gamification mode (hide XP/streak/achievements)? Recommendation: yes, validate with pilot.
