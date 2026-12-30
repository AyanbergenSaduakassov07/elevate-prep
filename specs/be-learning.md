# Build: be-learning

Read AGENTS.md. In docs/product/DIRECTIVE.md grep headings and read only the sections you need. Read the matching parts of docs/architecture/DATABASE.md and system-architecture.md.

Task: Create @elevate/learning: pure functions for XP, levels, streaks with timezone policy, achievements, topic mastery and recommendations, following docs/research/gamification-system.md, with idempotent reward events and anti-farming rules. No XP effect on exam scores.

Write only packages/learning/ (plus pnpm-lock.yaml if you add a dependency). Other agents work in parallel on other folders. Check current library docs with context7 before using an API. TypeScript strict, test first, parameterized queries only, no secrets in the repo.
Done when tests and typecheck pass. Commit on your branch, never push. Write what is unverified to docs/notes/be-learning.md.
