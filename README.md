# elevate prep

Independent preparation platform for the Cardiff University Kazakhstan entrance test, under the client brand "elevate". Not affiliated with Cardiff University.

This repository is a pnpm monorepo:

- `apps/web` — TanStack Start, React 19, TypeScript strict, Tailwind CSS v4.
- `packages/database` — Drizzle ORM and PostgreSQL connection validated from environment variables.
- `packages/domain` — domain logic, owned by a parallel branch. It is included by the workspace glob but not created here.
- `infrastructure` — local PostgreSQL via Docker Compose.

## Requirements

- Node.js 22 or newer
- pnpm 12 (`packageManager` is pinned in `package.json`)
- Docker for the local PostgreSQL service

## Setup

```sh
cp .env.example .env
pnpm install
pnpm db:up
```

## Database

`packages/database` validates `DATABASE_URL`, `DATABASE_POOL_MAX` and `DATABASE_SSL` with Zod before creating a `pg` pool. Invalid or missing values throw `DatabaseConfigError` without echoing credentials.

```sh
pnpm --filter @elevate/database db:generate
pnpm --filter @elevate/database db:migrate
pnpm --filter @elevate/database db:studio
```

The schema currently exports an empty Drizzle schema placeholder. Add tables under `packages/database/src/schema/` and export them from `src/schema/index.ts`.

## Checks

```sh
pnpm install
pnpm typecheck
pnpm build
pnpm test
```

`pnpm dev` starts the web app on port 3000. The index route is a scaffold placeholder; feature screens are intentionally absent.
