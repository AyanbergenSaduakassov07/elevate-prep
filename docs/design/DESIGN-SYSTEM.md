# elevate prep design system (as built)

Code is the source of truth: `apps/web/src/styles/` and `apps/web/src/components/`.

## Fonts (SIL OFL, self-hosted through Fontsource)
- Display: **Unbounded Variable**, the closest open match to the wide headlines in the social posts (compared by rendering). It has no Kazakh Қ, so Onest is its fallback.
- Body and UI: **Onest Variable** (Cyrillic and Kazakh).
- The fonts in the original posts are UNVERIFIED.

## Logo
`brand.tsx`: `Logo` (wordmark) and `WingMark`, traced with potrace from `assets/logo-slate-on-cream.jpg`. Colour them with a text class. A vector master from the client would replace the trace.

## Colour
Use the Tailwind names, never hex: `canvas paper sunken hover selected` (surfaces), `ink heading muted` (text), `slate slate-deep` (actions), `lime lime-soft cornflower` (fills and motifs only), `line control` (borders), `ok warn bad` with `-bg`.
Cornflower and lime never carry small text on cream.

## Components (`components/ui.tsx`)
`Button LinkButton Unavailable Card CardTitle Badge SampleNote PageHeader Stat Progress EmptyState Table Field TextArea Select Check Dialog`.
Shells: `PublicShell AppShell AdminShell`. The exam workspace has none.

## Rules
- Radius at most 12px. No gradients, glassmorphism or emoji icons.
- Touch targets 44px. One primary action per view.
- Motifs (`Star Wave Swoosh`) on marketing and reward surfaces only, never in the exam or admin.
- Motion: CSS only, 150 to 320ms, off under `prefers-reduced-motion`. No entrance motion in the exam.
- Unbuilt actions use `Unavailable`. Invented data comes from one typed module and shows `SampleNote`.
- Exam facts come from `data/exam-spec.ts` only (checked against the official policy PDF).
