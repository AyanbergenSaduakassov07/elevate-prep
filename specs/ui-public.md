# Build UI: public landing, pricing, registration, login, forgot and reset password, email verification, student onboarding, help and support

Read AGENTS.md, docs/design/tokens.css, docs/design/BRANDING-ASSETS.md and look at the images in docs/design/assets. In docs/product/DIRECTIVE.md grep headings and read sections 4, 5 and 11. Use the ui-ux-pro-max skill in .opencode/skills, context7 before using a library API, shadcn for accessible primitives (no new npm dependencies without noting why), and Playwright to check your screens.

Build these screens as TanStack Start routes in apps/web with their components under apps/web/src/features/public/: public landing, pricing, registration, login, forgot and reset password, email verification, student onboarding, help and support.

Rules
- Write only apps/web/src/features/public/ and your own route files. Another agent owns the shared foundation, shared components and the exam workspace. Keep styling on the CSS variables from tokens.css so it can be unified later.
- Original, editorial, premium design in the brand palette. No purple gradients, glassmorphism, emoji icons, oversized rounded cards or generic three-card hero. Light blue and lime never carry small text on cream.
- Sample data lives in one typed file in your folder and is labelled sample. No invented testimonials, statistics or exam facts, no fake payment success. State the product is independent of Cardiff University. Unbuilt actions are visibly disabled.
- Loading, empty and error states, keyboard access, visible focus, reduced motion.

Done when: pnpm typecheck and build pass, and each screen was checked at 1440px and 390px. Commit on your branch, never push. End with a short report of what is unverified in docs/design/notes-public.md.
