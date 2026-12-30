# Build: be-database

Read AGENTS.md. In docs/product/DIRECTIVE.md grep headings and read only the sections you need. Read the matching parts of docs/architecture/DATABASE.md and system-architecture.md.

Task: Implement the full Drizzle schema and version-controlled migrations from DATABASE.md (constraints, indexes, foreign keys), repository functions, and a seed script loading content/seed (if present) as clearly fictional test data. Verify migrations against a real PostgreSQL if docker is available, otherwise say it is UNKNOWN.

Write only packages/database/ (plus pnpm-lock.yaml if you add a dependency). Other agents work in parallel on other folders. Check current library docs with context7 before using an API. TypeScript strict, test first, parameterized queries only, no secrets in the repo.
Done when tests and typecheck pass. Commit on your branch, never push. Write what is unverified to docs/notes/be-database.md.
