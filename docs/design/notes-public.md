# Public and auth screens: unverified or not built

- Plan prices and contents come from `data/sample.ts` and are placeholders awaiting the client.
- Refund terms and a support channel do not exist yet; the screens say so.
- Accounts: `features/auth/client.ts` is a stub. Set `AUTH_READY` after plugging in Better Auth.
- Password length 8 to 128 assumes Better Auth defaults; the server must enforce its own.
- Verification and reset redirect parameters (`token`, `error`, `verified`) are untested against a real backend, as are the success states.
- Screen reader behaviour has not been tested with a real screen reader.
