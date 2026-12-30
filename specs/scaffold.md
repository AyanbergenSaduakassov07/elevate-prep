Read AGENTS.md first. Then read these sections of docs/product/DIRECTIVE.md: 6, 12.

Task: Scaffold a pnpm monorepo: apps/web with TanStack Start, React 19, TypeScript strict, Tailwind v4; packages/database with Drizzle and PostgreSQL connection validated from env; docker-compose for PostgreSQL. packages/domain belongs to another agent: include it in the workspace but do not create it. No feature screens. Done when pnpm install, typecheck and build pass.

You may write only: package.json, pnpm-workspace.yaml, pnpm-lock.yaml, tsconfig.base.json, apps/web/, packages/database/, infrastructure/, .env.example, README.md, .gitignore. Other agents are working in parallel on other paths. Commit your files on your branch (no push).
Done when: the files exist and any check named in the task was run and passed. Check current library docs before using an API.
Report back: 5-line summary, commit hash, exact check output, what you skipped.
