---
title: "elevate prep Accessibility Plan (WCAG 2.2 AA)"
date: 2026-12-30
tags: [quality, accessibility, wcag, a11y, timed-test]
---

# Accessibility Plan — WCAG 2.2 AA for a Timed Test

Accessibility target for **elevate** (independent prep platform, not affiliated with Cardiff University). [DIRECTIVE.md](../product/DIRECTIVE.md) Section 11 sets WCAG 2.2 AA where practical and singles out the timed assessment interface. No application code exists on branch `qa`, so every check below is `UNKNOWN`.

## 1. Evidence Classification

### Verified Facts
- DIRECTIVE Section 11 requires: keyboard navigation, focus indicators, screen-reader labels, semantic controls, adequate color contrast, reduced-motion preferences, scalable typography, accessible timers and warnings, and clear error states — "especially important for a timed assessment interface."
- `@axe-core/playwright` exposes `new AxeBuilder({ page }).withTags([...]).analyze()`; axe-core ships `wcag2a`, `wcag2aa`, `wcag22aa` and `wcag22a` tags (verified in [@axe-core/playwright README](https://github.com/dequelabs/axe-core-npm/blob/develop/packages/playwright/README.md)).
- Playwright provides `page.clock.install()` / `setFixedTime()` for deterministic timer UI testing and browser-level reduced-motion emulation via `page.emulateMedia({ reducedMotion: 'reduce' })` ([Playwright Clock docs](https://playwright.dev/docs/clock)).

### Assumptions & Unverified Dependencies
- **Screen-reader matrix (ASSUMPTION):** NVDA + Firefox on Windows and VoiceOver + Safari on macOS/iOS are the manual test targets; device-lab availability is `UNVERIFIED`.
- **MathML rendering (UNVERIFIED):** How KaTeX/MathJax output is announced by screen readers depends on the rendering library chosen by the architecture workstream.

### Recommendations
- Treat axe automation as a floor, not a ceiling: keyboard-only and screen-reader passes are mandatory release gates because automated tools miss focus order during live timer updates.
- Freeze and rehearse the exam timer UI with `page.clock` so timing states (warning, expiry, submission) are testable without waiting real minutes.

## 2. WCAG 2.2 AA Checklist for the Timed Exam

Status of every row is `UNKNOWN` until executed against a running build.

| ID | SC | Criterion | Exam-Specific Test Procedure | Status |
| :--- | :--- | :--- | :--- | :--- |
| `A11Y-01` | 1.1.1 | Non-text content | Alt text (or `aria-label`) on every question diagram, icon-only tool button (flag, eliminators, scratchpad). | `UNKNOWN` |
| `A11Y-02` | 1.3.1 | Info and relationships | Question stem, options, and explanations use real headings/list/radio-group semantics; no clickable `<div>` options. | `UNKNOWN` |
| `A11Y-03` | 1.4.3 | Contrast (4.5:1) | Automated contrast pass on cream `#FDFDF5` background with slate `#3D568F` text and cornflower/lime accents, including timer digits and disabled states. | `UNKNOWN` |
| `A11Y-04` | 1.4.4 | Resize text | Browser zoom to 200%: no loss of answer controls or timer readout. | `UNKNOWN` |
| `A11Y-05` | 1.4.10 | Reflow | 320 CSS px viewport (400% zoom): single-column exam, no horizontal scroll of the question card. | `UNKNOWN` |
| `A11Y-06` | 1.4.11 | Non-text contrast | Focus ring, selected-option border, and timer progress ring meet 3:1 against adjacent colors. | `UNKNOWN` |
| `A11Y-07` | 1.4.12 | Text spacing | Override line-height/letter-spacing/paragraph spacing: no clipped timer or button text. | `UNKNOWN` |
| `A11Y-08` | 1.4.13 | Content on hover | Tooltips (formula reference, word bank) dismissible, hoverable, persistent. | `UNKNOWN` |
| `A11Y-09` | 2.1.1 | Keyboard | Entire mock exam completable with keyboard only, including tools, palette navigation, and submit confirmation. | `UNKNOWN` |
| `A11Y-10` | 2.1.2 | No keyboard trap | Scratchpad and math-tool modals trap focus only while open and close with Escape, returning focus to the invoker. | `UNKNOWN` |
| `A11Y-11` | 2.2.1 | Timing adjustable | Student with `extended_time` entitlement gets server-enforced multiplier; WCAG allowance (or documented exam-authenticity exemption with an equivalent alternative) recorded per session mode. | `UNKNOWN` |
| `A11Y-12` | 2.2.2 | Pause, stop, hide | Non-essential animation (streak celebration, confetti) can be paused; essential timer never pauses but is announced, not animated-only. | `UNKNOWN` |
| `A11Y-13` | 2.3.1 | Three flashes | Achievement/purchase animations contain no more than three flashes per second. | `UNKNOWN` |
| `A11Y-14` | 2.4.3 | Focus order | Tab order follows visual order: header timer -> question -> options -> tools -> nav; focus moves to first changed item after pagination. | `UNKNOWN` |
| `A11Y-15` | 2.4.4 | Link purpose | "Review mistakes", "Flag for review" links understandable out of context. | `UNKNOWN` |
| `A11Y-16` | 2.4.6 | Headings and labels | Each screen has one descriptive H1; every input has a programmatic label ("Question 12, option B"). | `UNKNOWN` |
| `A11Y-17` | 2.4.7 | Focus visible | Custom focus indicator ≥ 2px visible on every interactive control, including selected MCQ options. | `UNKNOWN` |
| `A11Y-18` | 2.4.11 | Focus not obscured (AA) | Sticky header (timer bar) never hides the focused element when tabbing to the bottom of the page. | `UNKNOWN` |
| `A11Y-19` | 2.5.8 | Target size (AA) | Option rows and icon-only tool buttons ≥ 24×24 CSS px, or have sufficient spacing per exception. | `UNKNOWN` |
| `A11Y-20` | 3.1.1 | Language of page | `lang` attribute set; Kazakh/Russian strings carry correct `lang` where mixed. | `UNKNOWN` |
| `A11Y-21` | 3.2.2 | On input | Changing an answer does not unexpectedly change context (no auto-advance unless the student opts into it). | `UNKNOWN` |
| `A11Y-22` | 3.2.6 | Consistent help | Support/help entry point in the same relative location across exam, practice, and dashboard. | `UNKNOWN` |
| `A11Y-23` | 3.3.1 | Error identification | Autosave failure and expired-attempt errors are text, announced, and name the failed action. | `UNKNOWN` |
| `A11Y-24` | 3.3.2 | Labels or instructions | Question instructions ("Select one answer") and save-state indicator ("Saved at 14:03") programmatically exposed. | `UNKNOWN` |
| `A11Y-25` | 3.3.3 | Error suggestion | Form errors (weak password, invalid payment fields) suggest a correction without re-entering unrelated data. | `UNKNOWN` |
| `A11Y-26` | 3.3.7 | Redundant entry | Checkout and registration only re-ask information already supplied in the same flow. | `UNKNOWN` |
| `A11Y-27` | 3.3.8 | Accessible authentication (AA) | No cognitive function test alone (image puzzle CAPTCHA) gates login; password managers and paste supported. | `UNKNOWN` |
| `A11Y-28` | 4.1.2 | Name, role, value | Custom MCQ option widget exposes `role="radio"` + `aria-checked`, timer exposes `aria-live` progress without per-second chatter. | `UNKNOWN` |
| `A11Y-29` | 4.1.3 | Status messages | Save-state (`Saving`/`Saved`/`Offline`) announced via `aria-live="polite"`; expiry warning `role="alert"` once. | `UNKNOWN` |

## 3. Timed-Test Accessibility Behaviors

| ID | Behavior | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| `TIME-A11Y-01` | Timer announcements | Screen reader announces minutes remaining at 15/10/5/1 minutes and at 60/10/5 seconds; no per-second announcements. | `UNKNOWN` |
| `TIME-A11Y-02` | Expiry transition | At expiry the page announces "Time is up — your answers were submitted" via `role="alert"`, moves focus to the result heading, and does not trap the student on a dead form. | `UNKNOWN` |
| `TIME-A11Y-03` | Reduced motion | With `prefers-reduced-motion: reduce`, countdown pulse and page transitions are static; exam remains fully operable. | `UNKNOWN` |
| `TIME-A11Y-04` | Color-only signals | "Unsaved" state uses icon + text, not amber color alone; correct/incorrect review states use icons and labels. | `UNKNOWN` |
| `TIME-A11Y-05` | Keyboard + clock | Under `page.clock` fast-forward, focus order and live regions still behave; no focus loss when the warning banner appears. | `UNKNOWN` |

## 4. Execution Commands

```sh
# Automated WCAG 2.2 A/AA gate (once the app exists)
npx playwright test tests/a11y            # AxeBuilder withTags(['wcag2a','wcag2aa','wcag22aa'])
# Manual passes: keyboard-only full mock, NVDA/Firefox, VoiceOver/Safari,
# 200% and 400% zoom, Windows High Contrast, prefers-reduced-motion
```

Current environment check: no application or Playwright config exists on branch `qa`, so **all of the above ran nothing — status `UNKNOWN`**.

## 5. CI Gate

1. Axe scan of auth, catalog, exam runner, timer states, results, checkout, admin: 0 violations at tags `wcag2a`, `wcag2aa`, `wcag22aa` — `UNKNOWN`.
2. Keyboard-only smoke of `E2E-STU-01` (see [TEST-PLAN.md](TEST-PLAN.md)) — `UNKNOWN`.
3. Manual screen-reader release checklist signed before each cohort exam window — `UNKNOWN`.

Related: [TEST-PLAN.md](TEST-PLAN.md), [QA-AND-SECURITY-PLAN.md](QA-AND-SECURITY-PLAN.md), [LOAD-TESTING.md](LOAD-TESTING.md), [DIRECTIVE.md](../product/DIRECTIVE.md)
