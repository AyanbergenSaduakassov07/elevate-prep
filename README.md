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

## Run locally

```sh
cp .env.example .env          # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm install
pnpm db:up
pnpm --filter @elevate/database build
pnpm db:migrate
pnpm db:seed                                        # the mock-checkout product; also archives demo content an earlier build seeded
pnpm import:mock /absolute/path/to/mock.json --paid # elevate-content/1 file (or set MOCK_PATH); --free or --paid is required
pnpm dev                                            # http://localhost:3000
```

The only mock is the client's December 2026 mock, and it is paid: publish it with `pnpm import:mock /absolute/path/to/mock.json --paid` (re-importing the same file only changes free or paid). One test-mode purchase unlocks it with unlimited retakes.

No email is sent: verification and reset links are printed in the server log (and, under `pnpm dev`, appended to
`apps/web/.data/mail.jsonl`).

### Staff accounts

Register the account in the app, then run on the server (reads `DATABASE_URL` from `.env`):

```sh
pnpm make:admin you@example.com                    # everything, including users and payments
pnpm make:admin editor@example.com content_admin   # content screens only
pnpm make:admin you@example.com student            # take the role away
```

The change is recorded in `audit_logs`.

A paid mock is unlocked by one purchase, with unlimited retakes; credits granted by hand cover one attempt each.
it is a test payment and no money moves. Practice questions come only from `practice` templates, never from mocks.

Private material belongs outside the repository; `content/private/` is ignored.

## Database

`packages/database` validates `DATABASE_URL`, `DATABASE_POOL_MAX` and `DATABASE_SSL` with Zod before creating a `pg`
pool. The schema, migrations and repositories are described in `docs/notes/be-database.md`.

## Checks

```sh
pnpm typecheck
pnpm test            # needs `pnpm db:up`; creates and removes its own databases
pnpm build
pnpm e2e             # first time: pnpm --filter @elevate/web exec playwright install chromium
pnpm start           # production server on PORT (3000); needs ALLOW_LOG_MAIL=true locally. See docs/deploy.md
```

Not built yet: a real payment provider, real email, a sweeper for abandoned attempts (they are scored the next time their
owner opens the app), and, in the admin area, image upload, role changes and account suspension.

## Status

See [docs/STATUS.md](docs/STATUS.md) for what works, what is unverified and the known issues.

Independent preparation platform; not affiliated with Cardiff University. No licence is granted: all rights reserved.
