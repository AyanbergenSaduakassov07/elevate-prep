# Phase 3: finish and polish everything (user order, 2026-12-30 evening)

"Finish off everything, front end, back end. Full polish of the website. Add all the gamification animations borrowed from Khan Academy, Duolingo and others. Add payment: press the Kaspi button, it takes you to your own Kaspi.kz app and you pay, like in Yandex food ordering. Make the remaining decisions yourself."

Read your handoff first. Keep your own context small: delegate to subagents, Codex and free agents (never give content/private to free models).

1. Finish every open backend and frontend item until the journey in DIRECTIVE section 16 works end to end.
2. Gamification with real server data: XP gain, level-up, streak flame, achievement unlock, mastery rings, daily goal, path/skill map, results celebration. Original art and motion (no copied mascots or assets), CSS or Motion, reduced-motion support, nothing inside exam mode. Follow docs/research/motion-design.md and gamification-system.md.
3. Kaspi checkout: research first how Kaspi payment works inside apps like Yandex Go/Eats and what Kaspi offers merchants (official sources). Build the flow: one button, on phones open the Kaspi app by the officially supported link, on desktop show QR, waiting screen, server-side confirmation, entitlement, failure and timeout states. There are no merchant credentials, so it runs on the mock provider behind a KaspiProvider adapter, clearly labelled as test mode; real charging stays disabled. Invent no Kaspi endpoints or deep-link schemes; mark unknowns. Write docs/notes/kaspi-onboarding.md with what the client must obtain (merchant account, contract, API access) and whether one-tap saved-payment charging is actually offered.
4. Full polish pass on every screen at 1440px and 390px with ui-ux-pro-max and stop-slop: spacing, type, empty/loading/error states, accessibility. Then independent review, fix, repeat.

## Added by the user (later the same evening): production version
- Exactly one mock test: the client's December 2026 mock. Create no other mocks or questions. Remove the fictional demo exam, seed questions from the product, and every sample or demo data in the UI; empty states where there is no data yet.
- Production-ready: env validation, production build and start verified, error pages, security headers, rate limits, deployment notes. List what still needs real credentials (payments, email, hosting).
- Full audit and polish, checked with Playwright end to end at 1440px and 390px. Fix what you find and repeat.

## Bugs found in a live walkthrough (fix all, then re-test)
Demo data still shown: /practice and sessions (invented questions); all six admin screens (invented questions, queue, users, orders; real mock and accounts missing); pricing/checkout placeholders, "Starter practice set".
1. Admin overview banner claims no sign-in or server checks (stale). 2. "Active accounts" counts invented users. 3. Login does not redirect on success. 4. Exam refresh returns to question 1. 5. Dashboard "Next step" still says prepare the mock after finishing it. 6. Analytics puts all 33 CT questions under "General". 7. Review is 64 cards on one very long page without jump navigation; check explanations show. 8. /admin as student logs a route error. 9. Several screens have the bare title "elevate prep". 10. Empty or unfinished: achievements, mistakes, purchases, practice results, account deletion, email change.
MAIL_LOG_FILE in .env points into another session's temp folder; move it somewhere stable.

## User request: retake the mock any time
Students can restart or retake the mock whenever they want, from the dashboard, mock catalog, mock detail, results and history. Clear buttons ("Start", "Resume", "Retake", "Restart"), with a confirmation dialog for restarting an unfinished attempt (say what is discarded), pressed/loading states and tasteful animations with reduced motion. Every attempt is kept in history; restart closes the old attempt server-side (never deletes it); no double-start on double click; XP cannot be farmed by retaking. Cover with tests and Playwright.

## User request: exam onboarding, exam date, countdown
- After registration, onboarding first introduces the Cardiff University Kazakhstan entrance test (format, sections, timing, marking, rules; facts from the official policy only, no invented claims), then the student chooses their exam date: 6 February 2027 or 13 February 2027. Required, saved server-side, changeable later in the profile. Existing accounts without a date are asked once.
- Countdown to the chosen date (days, hours, minutes, seconds) on the dashboard and other useful places, never inside exam mode. Time zone Asia/Almaty. No official start time is known: count to the start of the exam date and record that as an open question. Handle "exam is today" and "date has passed". Respect reduced motion; do not announce every tick to screen readers.
- Tests and a Playwright check at 1440px and 390px.

## User request: run the full swarm (Claude only)
Split the open items into parallel lanes, one Claude worker per git worktree with its own files: (a) onboarding, exam date and countdown; (b) retake/restart; (c) gamification animations; (d) Kaspi flow; (e) demo-data removal and walkthrough bugs; (f) production readiness. You coordinate and merge one lane at a time, rerun typecheck, tests, build and e2e, and have a different agent review each lane. Do (e) before lanes that touch the same screens. Watch the 5-hour quota: checkpoint before it runs out.

## User request: Claude redoes the free agents' work
Lane (g): Claude workers take over everything the free agents did not finish or did badly. Audit the screens they built (ui-public, ui-student, ui-results, ui-practice, ui-admin, merged without independent review) and rewrite weak parts. Check that nothing planned for be-learning, be-payments or motion is still missing. Uncommitted notes sit in the exam and ui-admin worktrees; read them before discarding anything.
