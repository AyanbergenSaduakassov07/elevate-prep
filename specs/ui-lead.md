# UI lead: build the whole UI of elevate prep

You are the lead for the UI build. The user asked: build the whole UI, using remaining Claude quota together with DeepSeek, GLM and other models.

Read: AGENTS.md, .claude/handoff.md, docs/design/tokens.css, docs/design/BRANDING-ASSETS.md, docs/design/assets (look at every image), prototypes/, docs/research/bluebook-analysis.md, docs/research/motion-design.md. In docs/product/DIRECTIVE.md grep the headings and read sections 4, 5 and 15 (screen inventory).

Facts
- Verified on 2026-12-30 on main: pnpm typecheck and build pass, packages/domain 44 tests pass. Run `pnpm approve` only if a build needs it.
- Antigravity (all Gemini models, Helium included) is out of credits. Do not dispatch to it.
- The design worker stopped early: there is no DESIGN-SYSTEM.md, fonts are not chosen, and there is no vector logo. These are yours: pick open-licensed fonts with Cyrillic closest to the posts, trace the logo and wing V to SVG, compare by rendering. Do not ask the user for design files.
- The prototypes are partial drafts from interrupted or weaker agents. Improve on them; do not copy them blindly. The user wants the real Bluebook layout (research it on the web) restyled in the elevate palette, premium, not generic AI styling.
- research documents are unreviewed; verify exam facts against the official Cardiff policy PDF before showing them in UI.

Plan
1. Foundation first, yourself: tokens in apps/web, fonts, logo, shared components, app shell, routing, design-system doc. Commit.
2. Then split screens into non-overlapping feature folders and dispatch Orca workers, each in its own worktree based on your foundation commit (`orca skills get orchestration` first): Codex (run python3 -I ~/.agents/scripts/codex-quota.py first) and free OpenCode models (opencode/deepseek-v4.1-flash-free, openrouter/z-ai/glm-5.3:free with about 50 requests a day, opencode/mimo-v2.6-flash-free). Keep the exam workspace for yourself or Codex.
3. Screens: all 35 in the directive's inventory, exam workspace first, then dashboard, landing, mocks, results, practice, admin. Sample data goes behind one typed data module and is labelled sample. No fake payment success, no invented testimonials, state the product is independent of Cardiff University. No dead buttons: unbuilt actions are visibly disabled.
4. Review each branch before merging (never let an author review their own work), then check in a real browser at 1440px and 390px, plus keyboard and reduced motion.
5. Leftover older branches: product is merged; exam, qa and seed may still get commits from free workers in ~/orca/workspaces/elevate-prep; merge them if complete, and have seed questions finished if not.

Merge your work into branch main in /Users/ayanbergen/Desktop/Projects/elevate-prep when checks pass (no other agent writes to that checkout). No push. Keep .claude/handoff.md current. Report to the user what is verified and what is not.
