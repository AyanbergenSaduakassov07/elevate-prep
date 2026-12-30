Read AGENTS.md first. Then read these sections of docs/product/DIRECTIVE.md: 6, 8, 9, 10, 11.

Task: Design a modular monolith for 1,000 concurrent candidates: TanStack Start (or justify otherwise), PostgreSQL, Drizzle, Better Auth. Check current library docs before naming APIs. Cover tables with constraints and indexes, the attempt state machine, autosave, idempotency, stale-write rejection, server deadline, finalization on expiry, authorization matrix, and a repository layout. Prefer the fewest moving parts; justify Redis or drop it.

You may write only: docs/architecture/system-architecture.md, docs/architecture/DATABASE.md, docs/architecture/EXAM-STATE-MACHINE.md. Commit those files on your branch (no push).
Done when: the files exist, every factual claim has a source URL or is marked UNVERIFIED, each file ends with "Decisions recommended" and "Open questions", and each file is under 300 lines.
Report back: 5-line summary, commit hash, what you could not verify.
