# Deployment notes

Nothing has been deployed yet. The build and start commands below were run locally; the hosting advice is a recommendation.

## Requirements

- Node.js 22.18 or newer (the start script is TypeScript, run directly), pnpm 12.
- PostgreSQL. `DATABASE_SSL=true` for a managed database.
- A host that runs one long-lived Node process (VM or container). Rate limits and sessions live in PostgreSQL,
  so more than one instance can share a database.
- A TLS-terminating reverse proxy in front. The app serves plain HTTP on `PORT` (default 3000), on all interfaces:
  firewall that port so only the proxy reaches it.

## Release

```sh
pnpm install --frozen-lockfile
pnpm build          # packages first, then apps/web/dist
pnpm db:migrate
pnpm db:seed        # first release only; fictional demo content, so skip it if the demo exam must not appear
pnpm start          # node apps/web/scripts/start.ts
```

Keep dev dependencies installed: `db:migrate` uses `drizzle-kit`.

`pnpm start` reads the repository-root `.env` if it exists; variables already set in the shell win. A missing or
invalid setting stops the start and names the variable (never its value).

## Settings

| Variable | Production value |
|---|---|
| `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_POOL_MAX` | the managed database |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32`, kept in the host's secret store; changing it signs everyone out |
| `BETTER_AUTH_URL` | the public `https://` address (required; also turns on HSTS) |
| `TRUSTED_IP_HEADER` or `TRUSTED_PROXIES` | what your proxy sets; without it all visitors share one bucket per auth endpoint |
| `ALLOW_LOG_MAIL` | `true` only for a closed demo (see below) |
| `PAYMENTS_PROVIDER` | `mock` only for a demo; unset means nothing can be bought |

## What the server does

- Security headers on pages, server functions and API routes, with a per-request CSP nonce
  (`apps/web/src/server/security-headers.ts`). `style-src` allows inline styles for KaTeX and React. Static files are
  served without these headers; add them at the proxy if a scan requires it. A new third-party script, font, image
  host or API needs its origin added to the policy.
- Rate limits: auth endpoints per address and per email (`server/auth.ts`); POST server functions 300 per account
  per minute (`server/session.ts`).
- No compression or cache headers: configure both at the proxy (`/assets/*` file names are content-hashed and can be
  cached for a year).

## Before real students use it

There is **no real email sender**. With `ALLOW_LOG_MAIL=true`, verification and password-reset links are written to
the server log (and to `MAIL_LOG_FILE` if set), and anyone who reads them can sign in as that user. There is also no
real payment provider. Both need code, not only credentials.

Also not covered: database backups, error monitoring, a health-check endpoint, and a sweeper for abandoned attempts.

## Credentials and decisions still needed from the client

| Area | Needed |
|---|---|
| Payments | Which provider, a signed merchant agreement, its merchant ID, API keys or certificates, webhook secret, test environment. Kaspi: access and documentation must come from Kaspi; no API is assumed here. |
| Email | Sending service account and API key or SMTP login, sender address, DNS access for SPF, DKIM and DMARC. |
| Hosting | Hosting account, domain and DNS access, TLS (usually from the host), managed PostgreSQL with backups, a secret store. |
| Legal | Where personal data of students in Kazakhstan may be stored (UNVERIFIED: get legal advice before choosing a region). |
