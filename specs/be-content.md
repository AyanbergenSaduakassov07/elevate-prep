# Build: be-content

Read AGENTS.md. In docs/product/DIRECTIVE.md grep headings and read only the sections you need. Read the matching parts of docs/architecture/DATABASE.md and system-architecture.md.

Task: Create @elevate/content: the schema and importer for the client's own exam material, which arrives later. Define a documented JSON format and a CSV template for questions, options, answers, explanations, passages, images and LaTeX; validate strictly with clear per-row errors; support draft to published states and versioning; CLI check command; write docs/notes/content-format.md explaining to a non-programmer how to hand over material. Use content/seed as a fixture if present.

Write only packages/content/ (plus pnpm-lock.yaml if you add a dependency). Other agents work in parallel on other folders. Check current library docs with context7 before using an API. TypeScript strict, test first, parameterized queries only, no secrets in the repo.
Done when tests and typecheck pass. Commit on your branch, never push. Write what is unverified to docs/notes/be-content.md.
