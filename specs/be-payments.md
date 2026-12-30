# Build: be-payments

Read AGENTS.md. In docs/product/DIRECTIVE.md grep headings and read only the sections you need. Read the matching parts of docs/architecture/DATABASE.md and system-architecture.md.

Task: Create @elevate/payments: PaymentProvider interface, mock provider for development and tests, order state machine, idempotent webhook handling, entitlements. Production payments stay disabled. No invented Kaspi API.

Write only packages/payments/ (plus pnpm-lock.yaml if you add a dependency). Other agents work in parallel on other folders. Check current library docs with context7 before using an API. TypeScript strict, test first, parameterized queries only, no secrets in the repo.
Done when tests and typecheck pass. Commit on your branch, never push. Write what is unverified to docs/notes/be-payments.md.
