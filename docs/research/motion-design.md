# Motion and interaction design research

Scope: DIRECTIVE §3 (Agent C), §4 Experience Three, §5. The dashboard and learning screens may celebrate; the exam workspace stays still. Every external claim below carries a source URL; anything we did not confirm is marked UNVERIFIED.

## 1. Option comparison

| Option | Strengths | Costs / limits | Sources |
| --- | --- | --- | --- |
| Native CSS transitions/animations | Zero JS for state changes; runs on the compositor for `transform`/`opacity`; tokens map 1:1 to CSS variables (DIRECTIVE §5 requires motion timing/easing tokens) | No exit animations when React unmounts a node (the DOM node is gone before CSS can fade it); orchestration of staggered sequences is manual | https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Animations ; compositor-thread advantage for `transform`/`opacity`: https://web.dev/articles/animations-overview |
| View Transitions API (same-document) | Browser captures old/new snapshots and animates between them, so route and list changes animate without JS choreography; `document.startViewTransition()` is Baseline Newly available since October 2025 (Chrome 111+, Safari 18+, Firefox 144+) | Snapshot-based: unsuitable for continuous state tweaks; `ready` rejects when skipped, so handle it; cross-document level 2 (`@view-transition`) is Chrome/Edge 126+ and Safari 18.2+ only, Firefox still WIP | https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition ; https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available ; https://developer.mozilla.org/en-US/blog/view-transitions-beginner-guide |
| Motion for React (`npm install motion`, formerly Framer Motion; import `motion/react`) | `AnimatePresence` gives real exit animations in React; springs, layout animations, gestures, variants; `MotionConfig` sets global transition defaults and a reduced-motion policy; MIT license (npm registry) | JS engine involved, so more main-thread work than pure CSS; only React 18.2+ (docs); bundle cost in our app UNVERIFIED until measured | https://motion.dev/docs/react ; https://motion.dev/docs/react-installation ; https://motion.dev/docs/react-animate-presence ; https://motion.dev/docs/react-motion-config ; https://www.npmjs.com/package/motion |
| React 19.3 `<ViewTransition>` | Stable in React 19.3 (Sept 2026): React calls `startViewTransition` itself; activated only by Transitions, `<Suspense>` reveals and `useDeferredValue`, never by urgent `setState` | Needs the browser View Transition API for actual animation (degrades to instant update without it); React's integration leans on transition types / `view-transition-class`, which some Safari versions handle differently | https://react.dev/blog/2026/09/09/react-19-3 ; https://nextjs.org/docs/app/guides/view-transitions |
| Lightweight CSS-only route fades | Smallest surface; enough for simple cross-fades | No exit/enter pairing, no shared-element moves | — |

**Recommended split (proposal, not a source claim):** CSS variables + CSS transitions for all micro-interactions (press, hover, focus, progress, skeletons); Motion for React for entrance/exit/stagger choreography on dashboard and learning screens; View Transitions (via React `<ViewTransition>` where the React tree owns the update) for page/route changes. Scroll-driven animations are now Baseline (Chrome 115+, Safari 26+, Firefox 159+, October 2026) but we only need them for optional reveal-on-scroll on the dashboard — progressive enhancement (https://web.dev/blog/web-platform-10-2026).

## 2. Motion token spec (CSS variables)

Duration guidance: most interface animations should run 100–500 ms; ~100 ms for simple feedback; 200–300 ms for modals/large changes; entrances slightly longer than exits; above ~400–500 ms motion starts to feel sluggish (NN/g, https://nngroup.com/articles/animation-duration/). Material 3 publishes matching duration and easing pairs (https://m3.material.io/styles/motion/easing-and-duration/applying-easing-duration ; curve values from https://github.com/material-components/material-web/blob/main/tokens/versions/latest/sass/_md-sys-motion.scss).

```css
:root {
  /* durations */
  --dur-press: 100ms;   /* NN/g: simple feedback ~100ms */
  --dur-fast: 150ms;    /* hover, focus, tooltips */
  --dur-base: 250ms;    /* cards, menus, tab content (NN/g 200–300ms) */
  --dur-slow: 400ms;    /* dashboard entrances; NN/g: max for big moves */
  --dur-celebrate: 600ms; /* achievement/XP reveals only */

  /* easing: M3 values */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);      /* on-screen movement */
  --ease-in: cubic-bezier(0.3, 0, 1, 1);            /* exits (standard accelerate) */
  --ease-out: cubic-bezier(0, 0, 0, 1);             /* entrances (standard decelerate) */
  --ease-emphasized: cubic-bezier(0.05, 0.7, 0.1, 1); /* expressive entrances */
  --ease-linear: linear;                            /* progress/color only */
  --stagger: 60ms;                                   /* between list items */

  /* space reserved for motion (layout tokens, DIRECTIVE §5) */
  --shadow-press: 0 1px 2px rgb(61 86 143 / 0.2);
}
```

Rules: opacity/colour changes use `--ease-linear` or `--ease-out`; movement into view uses `--ease-out`/`--ease-emphasized`; movement out uses `--ease-in` (NN/g recommends ease-out on entrance, ease-in on exit, https://nngroup.com/articles/animation-duration/). Only animate `transform`, `opacity` and (sparingly) `background-color`; no blur, no WebGL, no infinite decorative loops (DIRECTIVE §3 forbids GPU-heavy effects).

## 3. Trigger matrix

| Interaction | Zone | Trigger | Duration / easing | Where |
| --- | --- | --- | --- | --- |
| Button press / toggle | all | `:active`, change event | `--dur-press`, `--ease-standard` | every screen |
| Hover card lift | calm, celebrate | `:hover`, `:focus-visible` | `--dur-fast`, `--ease-out` | dashboards, catalogs |
| Route / page change | calm, celebrate | navigation completes | `--dur-base`, `--ease-out` (View Transition) | app shell |
| Route / page change | exam | navigation completes | 0 ms — instant swap | exam workspace |
| Question navigation | calm | next/prev in practice | `--dur-base`, enter `--ease-out` / exit `--ease-in` | practice, review |
| Question navigation | exam | next/prev | ≤ `--dur-fast`, opacity only — never slide | exam workspace |
| Answer selection | calm | option click | `--dur-press` scale/color, then settle `--dur-fast` | practice, review |
| Answer selection | exam | option click | instant color state, no scale | exam workspace |
| Progress bar / ring | all | data update | `--dur-base`, `--ease-linear`; instant under reduced motion | everywhere |
| Dashboard entrance | celebrate | first paint of session | `--dur-slow`, `--ease-emphasized`, `--stagger` | dashboard |
| Achievement reveal | celebrate | achievement earned (once) | `--dur-celebrate`, `--ease-emphasized` | achievements, dashboard |
| XP count-up | celebrate | XP event | `--dur-slow`, `--ease-out`, max 1 per event | dashboard |
| Streak flame / milestone | celebrate | daily goal met | `--dur-celebrate`, once per day | dashboard |
| Skeleton shimmer | all | data loading | loop `--dur-celebrate`, `--ease-linear`, pauses under reduced motion | everywhere |
| Charts | calm | data change only | `--dur-base`, `--ease-standard`; never continuous | analytics |
| Ambient / auto motion | — | — | not used; any auto motion >5 s needs a pause control (WCAG 2.2.2, https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) | — |

Celebration budget: at most one celebration sequence per user-visible event, never on exam screens, never blocking interaction (DIRECTIVE §3: exam environment calm and distraction-free; §4: dashboard alive but not childish).

## 4. Cancellation rules

1. **New event supersedes old.** Re-trigger an animation from its start; never queue two. CSS: re-add the animation class after a reflow. Motion: new `animate` target interrupts the running animation; `AnimatePresence mode="wait"` sequences enter/exit (https://motion.dev/docs/react-animate-presence).
2. **Navigation cancels pending UI motion.** If a second route change lands while a view transition runs, call `skipTransition()` — it skips only the animation, the DOM update still runs, and `finished` still fulfills (https://developer.mozilla.org/en-US/docs/Web/API/ViewTransition/skipTransition). React 19.3 `<ViewTransition>` interrupts transitions React itself started (https://react.dev/reference/react/ViewTransition).
3. **Unmount cleanup.** CSS animations die with the node. For JS-driven animations, cancel in effect cleanup: `el.getAnimations().forEach(a => a.cancel())` (Web Animations API, https://developer.mozilla.org/en-US/docs/Web/API/Element/getAnimations). Motion cancels its own on unmount (UNVERIFIED for every edge case in our app until tested).
4. **Reduced motion short-circuits everything** (see §5): durations become 0 ms or animations are removed before they start.
5. **No animation may delay an action.** Buttons commit state immediately; motion is feedback layered on top, never a gate (NN/g: animation should not feel like delay, https://nngroup.com/articles/animation-duration/).

```ts
// cancel a view transition on rapid navigation
let active: ViewTransition | undefined;
function navigate(run: () => void) {
  active?.skipTransition();
  if (document.startViewTransition) active = document.startViewTransition(run);
  else run();
}
```

## 5. Reduced motion and accessibility

- Detect with `@media (prefers-reduced-motion: reduce)`; the value is `reduce`, not `none` (https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion). Use `no-preference` when reduced motion should delete the animation entirely, `reduce` when it should only retune parameters (https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion).
- WCAG 2.3.3 (AA): motion animation triggered by interaction can be disabled unless essential (https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions). WCAG technique C39 documents the media-query approach (https://www.w3.org/WAI/WCAG22/Techniques/css/C39).
- Motion for React: set `<MotionConfig reducedMotion="user">` — transform and layout animations switch off automatically while `opacity`/`backgroundColor` continue (default is `"never"`, so we must opt in) (https://motion.dev/docs/react-motion-config). `useReducedMotion()` gives the flag for value-level decisions (https://motion.dev/docs/react-use-reduced-motion).
- Progress and status updates remain visible under reduced motion — information itself is essential; only the travel is removed.

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-press: 0ms; --dur-fast: 0ms; --dur-base: 0ms;
    --dur-slow: 0ms; --dur-celebrate: 0ms; --stagger: 0ms;
  }
  .skeleton { animation: none; }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) {
    animation-duration: 0ms !important;
  }
}
```

## 6. Exam workspace still-mode

The exam zone hard-zeros the motion tokens, so every component that reads them becomes instant without per-component guards:

```css
.zone-exam {
  --dur-press: 0ms; --dur-fast: 0ms; --dur-base: 0ms;
  --dur-slow: 0ms; --dur-celebrate: 0ms; --stagger: 0ms;
  --shadow-press: none;
}
.zone-exam .question-panel { transition: none; } /* no slide between questions */
.zone-exam :focus-visible { outline: 2px solid var(--color-slate); } /* focus still shows */
```

Allowed in exam: focus rings, instant color/selection state, progress value updates. Forbidden: entrance/exit slides, celebration, parallax, shimmer that outlives the load, route transitions. Apply the same zone class to pre-exam instructions, device readiness and pause/recovery screens (DIRECTIVE §4 screen inventory 11–15).

## 7. Code sketches (dashboard)

```tsx
// Motion: entrance stagger + global reduced-motion policy
import { MotionConfig, motion, useReducedMotion } from "motion/react";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.25 }}>
      {children}
    </MotionConfig>
  );
}

export function DashboardGrid({ cards }: { cards: Card[] }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.05, 0.7, 0.1, 1], staggerChildren: 0.06 }}
    >
      {cards.map((c) => <motion.div key={c.id} className="card" whileHover={{ y: -2 }} />)}
    </motion.div>
  );
}
```

```css
/* CSS micro-interaction: answer option in practice mode */
.option {
  transition:
    background-color var(--dur-press) var(--ease-standard),
    border-color var(--dur-press) var(--ease-standard),
    transform var(--dur-press) var(--ease-standard);
}
.option:active { transform: scale(0.98); box-shadow: var(--shadow-press); }
.option[data-state="correct"] { background: var(--color-lime); }
```

```css
/* Route change: React 19.3 <ViewTransition> styles its snapshots */
::view-transition-old(page) { animation: fade-out var(--dur-base) var(--ease-in); }
::view-transition-new(page) { animation: fade-in var(--dur-base) var(--ease-out); }
```

## 8. What we could not verify

- Bundle size and main-thread cost of `motion` inside this specific app (measure before committing to it for every screen).
- Behaviour of React `<ViewTransition>` on Safari versions that lag transition types (Next.js warns some animations differ; https://nextjs.org/docs/app/guides/view-transitions).
- How much of the exam experience must mirror Bluebook's motion behaviour — DIRECTIVE §2.2 covers exam fidelity, but no external source specifies its animation timings (UNVERIFIED).

## Decisions recommended

1. Adopt the three-layer split: CSS variables + transitions for micro-interactions, Motion for React for dashboard/learning entrance-exit choreography, View Transitions for route changes (React `<ViewTransition>` where React owns the update).
2. Adopt the token block in §2 verbatim as the motion section of the design tokens required by DIRECTIVE §5; components must read `--dur-*`/`--ease-*`, never hardcode timing.
3. Ship the `.zone-exam` still-mode override (§6) and apply it to every exam-fidelity screen; treat any motion there as a bug.
4. Set `MotionConfig reducedMotion="user"` at the app root and mirror it with the `prefers-reduced-motion` CSS block (§5); test both paths.
5. Cap celebration at one sequence per event, dashboard/learning zones only, `--dur-celebrate` ceiling of 600 ms, and cancel it on navigation.

## Open questions

1. Do we need Motion at all, or does React 19.3 `<ViewTransition>` + CSS cover the dashboard well enough with a smaller dependency surface?
2. Should cross-document view transitions (MPA) be considered if we later ship multi-page routing, or is the app permanently SPA?
3. Does the client want a user-facing "reduce motion" toggle in Profile settings that overrides the OS setting (MotionConfig allows `"always"`/`"never"` policies)?
4. Which screens count as "exam fidelity" beyond workspace, instructions, device check and pause (results screen — celebrate or stay still)?
