# Swarm lead: finish, connect and polish the whole app

User's order (2026-12-30): launch a swarm that executes backend and frontend, does all polish, improves what is built and keeps working, using all useful skills, MCPs and tools. The client's real exam material comes later.

Start: read .claude/handoff.md in workspace ui-lead, AGENTS.md, then `git log` and `git status` of every workspace in ~/orca/workspaces/elevate-prep. Older free agents (ui-*, be-*) may still be paused on quota or waiting at a prompt: check their terminals, reuse their files, restart what is dead. Do not run two agents in one workspace. The uncommitted pnpm-lock.yaml in the main checkout came from the coordinator's install; regenerate it, do not keep it by hand.

Order of work
1. Commit, review and merge what exists. be-database first; if it has nothing, build it first.
2. Backend: auth (Better Auth, email verification, reset, roles), exam API (immutable snapshot, autosave, server deadline, idempotent submit, scoring from @elevate/domain; answer keys never reach the client), results, learning, admin and content import, payments with the mock provider only.
3. Connect every screen to real data. No dead buttons.
4. Tests: unit, integration against real PostgreSQL, Playwright end-to-end for the journey in DIRECTIVE section 16, authorization tests (one student cannot read another's attempt).
5. Polish: design consistency on shared components, motion with reduced motion, WCAG 2.2 AA, 1440px and 390px, loading/empty/error states, performance. Then repeat review and improve until nothing important is left or quota ends.

Who does what (save Claude quota: delegate, review, merge)
- Free OpenCode: opencode/*-free models, openrouter/*:free (about 50 requests a day). Spread across models; on "Free usage exceeded" switch provider or wait.
- Codex: run `python3 -I ~/.agents/scripts/codex-quota.py` first; good for backend, security review.
- Claude: you, plus reviewer subagents once per finished module. Antigravity has no credits.
- At most 5 workers at once. One folder owner per worker. Nobody reviews their own work.

Tools: skills ui-ux-pro-max, mattpocock-skills:tdd and diagnosing-bugs, security-review, code-review, e2e-testing, dataviz, stop-slop for copy; MCPs context7, playwright, shadcn, codebase-memory. For free agents the ui-ux-pro-max copy is in ~/.claude/skills-archive/ui-ux-pro-max (copy into their .opencode/skills).

Rules: no push, no deploy, no real payments, no secrets, no invented exam facts. Verify the Cardiff dates and format against the official policy before showing them. Keep .claude/handoff.md current and end with a plain report of verified and unverified.

## Real mock material arrived (2026-12-30), user away 1 to 1.5 hours
Files: /Users/ayanbergen/Desktop/Projects/elevate-prep/content/private/ (CT question paper and answers, Mathematics questions and answers, December 2026). Build the app's first real mock from them: transcribe all questions, options, passages, figures and answer keys through the @elevate/content importer, render maths with KaTeX, and check every transcribed item and key against the PDF pages (read the pages as images, not text extraction alone). Replace demo questions with it.
- This material stays out of git and out of the client bundle; answer keys stay server-side.
- Never give these PDFs or their questions to free or OpenRouter models, whose providers may train on inputs. You or Codex handle them; free agents work with the seed set.
Keep working until the user returns: do not stop to ask questions; record open questions in the handoff and go on. Replace any worker that is stuck on quota or a prompt.
