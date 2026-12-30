# Student screens: what is unverified

Screens: dashboard, mock catalog, mock detail, instructions, device check. Data comes from `apps/web/src/data/student-api.ts`.

- All student, mock, result, topic, streak, XP and achievement values are sample data.
- Every mock opens the same demonstration questions, including the "full" mocks, whose sample summaries say "full-length".
- Access (free, included, locked) is sample data checked only in the browser. The server must enforce it.
- The 1024px screen recommendation comes from `docs/product/PRD.md`, not from the official test policy.
- Practise and results links lead to screens owned by other work.
- Unlock actions are disabled until payments exist.
- Error and loading states have not been triggered in a browser: sample data cannot fail or lag.
- Not checked: screen reader, zoom to 200%, Safari, Firefox.
