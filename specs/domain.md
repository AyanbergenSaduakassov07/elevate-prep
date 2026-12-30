Read AGENTS.md first. Then read these sections of docs/product/DIRECTIVE.md: 4 (Examination state), 9.

Task: Create packages/domain (own package.json named @elevate/domain, TypeScript strict, vitest; another agent owns the root workspace). Pure functions, test first: raw scoring (Math correct/30, CT correct/33, combined is the mean of the two percentages, open question excluded, counts configurable), attempt state machine NOT_STARTED to SCORED with timeout and invalidation, server-deadline check, version-aware answer reconciliation that never silently drops an answer, idempotent submit. Done when vitest and tsc pass.

You may write only: packages/domain/. Other agents are working in parallel on other paths. Commit your files on your branch (no push).
Done when: the files exist and any check named in the task was run and passed. Check current library docs before using an API.
Report back: 5-line summary, commit hash, exact check output, what you skipped.
