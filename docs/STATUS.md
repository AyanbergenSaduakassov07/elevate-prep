# Status (2026-12-30)

## Works
Registration and sign-in, exam intro, required exam date with countdown, the timed exam, results and review,
restart and retake, gamification, test-mode Kaspi checkout, admin screens, production headers and rate limit.
Setup: `README.md`. Deployment: `docs/deploy.md`.

Checked on the merged code: typecheck, build, tests (web 120, domain 44, content 67, database), e2e 22/22.

## Fix before any real deployment
- `PAYMENTS_PROVIDER=mock` is accepted in production: any verified student could unlock the paid mock for free.
  Leave it unset on a real host, or make `parseEnv` refuse it.
- The unlock is not tied to one mock: a second paid mock would be free for existing buyers.

## Open review findings (low)
- Kaspi: two tabs can pay two orders; a stale checkout tab says "try again"; old 3-attempt test orders are not migrated;
  a logged-out phone loses the `?order=` link at sign-in.
- Restart can spend a hand-granted credit without asking when the old attempt has no live entitlement
  (check: the fix was in progress and is not re-reviewed).
- A banned user can still call the auth endpoints with an old cookie; static files carry no security headers.

## Not verified
Lanes C (gamification), F (production readiness) and the final merge had no independent review.
The planned full screen audit at 1440px and 390px was not done. No real host, mail server or phone was tried.

## Needs the client
Price (24,900 KZT is unconfirmed), Kaspi merchant access (`docs/notes/kaspi-onboarding.md`), email and hosting,
explanations for the mock questions, right to serve the published mock papers, and the 13 February 2027 date,
which is outside the published 1-12 February window.

The mock itself is not in this repository. Import it from a local file (see `README.md`).
