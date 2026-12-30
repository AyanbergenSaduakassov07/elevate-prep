# elevate prep — Branding Assets & Visual Reference Audit

Independent preparation platform for the Cardiff University Kazakhstan entrance test under the client brand **elevate** (`AGENTS.md`). Not affiliated with, endorsed by, or sponsored by Cardiff University.

---

## 1. Supplied Asset Inventory & Pixel Audit

All five files in `docs/design/assets/` were inspected visually and sampled programmatically in sRGB (`sips` + Python `Pillow` pixel histogram; WCAG 2.1 luminance per <https://www.w3.org/TR/WCAG21/#dfn-relative-luminance> and contrast per <https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio>).

| File (`docs/design/assets/`) | Format & Dimensions | Sampled Dominant Hexes | What It Illustrates | Product Role & Constraints |
| :--- | :--- | :--- | :--- | :--- |
| `palette.jpg` | JPEG, `700 × 470 px` (`31,622 B`) | Card labels: `#9FBAF1`, `#FDFDF5`, `#3D568F`, `#EAF3B2` (JPEG pixels drift ±4–8 RGB) | Canonical 4-swatch brand card ("MODERN PALETTE"): Cornflower Blue, Warm Cream, Deep Slate Blue, Light Lime Green. | Authoritative hex specification (matches `AGENTS.md`). Never eye-dropper JPEG pixels; use exact hex literals. |
| `logo-slate-on-cream.jpg` | JPEG, `1280 × 1280 px` (`26,233 B`) | Bg `#FBFBF1` (drifted from `#FDFDF5`), Mark `#435A86` (drifted from `#3D568F`) | Lowercase slanted wordmark `elevate` with symmetrical 4-feather **wing V** replacing `v`, Deep Slate on Warm Cream. | **Primary UI lockup model.** Canonical contrast `#3D568F` on `#FDFDF5` is **7.02:1** (passes WCAG 2.1 AAA, <https://www.w3.org/TR/WCAG21/#contrast-minimum>). Re-vectorize as inline SVG; do not ship opaque JPEG in headers. |
| `logo-lime-on-blue.jpg` | JPEG, `1280 × 1280 px` (`18,244 B`) | Bg `#9DBBED` (drifted from `#9FBAF1`), Mark ~`#E8F1B5` (drifted from `#EAF3B2`) | Same `ele[wing-V]ate` lockup in Light Lime Green on Cornflower Blue square canvas. | **Decorative brand splash / avatar reference only.** Canonical `#EAF3B2` on `#9FBAF1` measures **1.67:1** (exempt as logotype under WCAG SC 1.4.3, <https://www.w3.org/TR/WCAG21/#contrast-minimum>, but too low-contrast for small app navigation). |
| `social-post-cover.png` | PNG, `2160 × 2700 px` (4:5, `327,580 B`) | Exact lossless sRGB: `#EAF3B2` bg, `#FDFDF5`, `#9FBAF1`, `#3D568F` | Instagram carousel cover in Russian Cyrillic: top centered `#3D568F` logo; left-aligned uppercase heavy wide headline (`КАК ГОВОРИТЬ С / РЕБЁНКОМ ПОСЛЕ / НЕУДАЧНОГО`) + sharp `0px`-radius `#9FBAF1` slab containing `#FDFDF5` `ПРОБНИКА`; `#3D568F` subhead; `#FDFDF5` upward diagonal block arrow; `#9FBAF1` top-right 3-ray burst, bottom-left round-cap wave, paired 4-point stars; `@elevate.academy.kz` footer. | Primary reference for editorial grid (`183 px` / `8.5%` left margin), tight display leading (`100 px` cap height, `148 px` baseline pitch ≈ `1.12×`), `0px` highlight slab geometry, and brand motifs. |
| `social-post-body.png` | PNG, `2160 × 2700 px` (4:5, `343,921 B`) | Exact lossless sRGB: `#EAF3B2` bg, `#9FBAF1`, `#3D568F` | Carousel slide `2/6`: top `#9FBAF1` logo; `#3D568F` sentence-case wide display H2 (`Что на самом деле / нужно ребёнку?`); `#3D568F` humanist sans body copy with inline bold emphasis (`вы на его стороне.`); `#9FBAF1` top-right & bottom-left ribbon swooshes; paired 4-point stars; `#9FBAF1` `@elevate.academy.kz` + `#3D568F` `2/6` counter. | Primary reference for body copy rhythm (`100 px` exact baseline pitch ≈ `1.55×` line-height, `127 px` H2-to-body gap), inline bold rhetoric, slide numbering (`2/6`), and corner swoosh framing. |

> **Ownership note:** The Instagram handle `@elevate.academy.kz` is visible in `social-post-cover.png` and `social-post-body.png`; live domain/social registration and trademark status are **UNVERIFIED**.

---

## 2. Extracted Brand Motifs & Vector Rules

Every ornamental element in the social posts reduces to four geometric motifs. All motifs must be implemented as crisp inline `<svg aria-hidden="true" focusable="false">` elements using CSS color tokens — never raster PNG crops.

### 2.1 Wing V (`ele[wing-V]ate` Emblem)
- **Geometry:** Symmetrical twin-wing `V` substituting the letter `v`. Each wing rises outward at ~`45°` from a sharp central baseline vertex and comprises **four stepped feather tiers**: one long smooth leading-edge primary blade above three shorter recessed trailing barbs.
- **Wordmark typography (UNVERIFIED original font):** `ele` and `ate` are set in a slanted (~`9°` oblique) geometric-humanist lowercase sans with single-story `a`, circular `e` bowls, and a subtly hooked `t` terminal. Closest open-licensed Google Fonts guess: **Montserrat SemiBold Italic (600i)** (<https://fonts.google.com/specimen/Montserrat>, SIL OFL 1.1 <https://openfontlicense.org/>). Always render the wordmark as a unified vector path, never live HTML text around an `<img>`.
- **Standalone icon usage:** The isolated Wing V serves as the `1:1` browser favicon (`#3D568F` on `#FDFDF5` or `#EAF3B2` on `#3D568F`, **6.14:1**), student level crest, and achievement seal centerpiece. Minimum clear space: `0.5×` mark height on all sides. Minimum size: `16 × 16 px` (favicon simplified to 3 feathers if needed) / `24 × 24 px` full wordmark height.

### 2.2 Four-Point Stars (Astroid Sparkles)
- **Geometry:** Symmetric concave four-pointed diamond (`viewBox="0 0 24 24"`, path `M12 0 Q12 12 24 12 Q12 12 12 24 Q12 12 0 12 Q12 12 12 0 Z`) with needle-sharp orthogonal tips.
- **Pairing rule (from both PNGs):** Deployed in restrained **asymmetric pairs** — one Deep Slate (`#3D568F`) star and one Cornflower (`#9FBAF1`) star offset diagonally at a `1 : 1.7` to `1 : 2.3` scale ratio (e.g., `20 px` + `11 px`).
- **Permitted surfaces:** Landing hero accents, XP gain toasts, level-up banners, and achievement unlock headers. **Strictly banned** inside the exam workspace, question review stems, and admin tables.

### 2.3 Swooshes & Upward Trajectory Arrow
- **Corner Ribbon Swooshes (`social-post-body.png`):** Smooth tapering Cornflower (`#9FBAF1`) bezier ribbon arcs anchored to opposite diagonal corners (top-right and bottom-left), cropped flush at container edges. Permitted only as clipped (`overflow: hidden`) background framing on public marketing callouts or onboarding completion cards — never overlapping text or controls.
- **Upward Diagonal Block Arrow (`social-post-cover.png`):** Sharp-cornered Warm Cream (`#FDFDF5`) geometric arrow angled ~`55°` up-right. Represents score growth ("elevate"); abstract into clean `2px` angular trend vectors in marketing graphics rather than oversized background watermarks behind UI tables.

### 2.4 Sinusoidal Wave (`social-post-cover.png`)
- **Geometry:** Two-period smooth sine curve (`#9FBAF1`, uniform stroke width ~`2.5%` of motif width, `stroke-linecap: round`, `fill: none`; observed bounding box `839 × 165 px` at bottom-left of `social-post-cover.png`).
- **Product translation:** Horizontal section divider (`120 × 20 px`, `2.5px` stroke) between public landing bands, exam-completion summary flourish, and empty-state illustration baseline.

---

## 3. Reference Conflicts & Unified Product Resolution

Per `docs/product/DIRECTIVE.md` §15, social-media graphics optimize for thumb-stopping Instagram feeds, creating four direct conflicts with a high-focus academic SaaS and timed examination platform:

1. **Low-contrast highlight slab (`#FDFDF5` on `#9FBAF1` = `1.91:1`):** In `social-post-cover.png`, white/cream `ПРОБНИКА` inside the `#9FBAF1` rectangle fails WCAG 2.1 SC 1.4.3 large-text minimum (`3.0:1`, <https://www.w3.org/TR/WCAG21/#contrast-minimum>).
   - *Resolution:* Preserve the crisp `0px`-radius rectangular slab motif, but invert token pairings to **Cream `#FDFDF5` or Lime `#EAF3B2` text on Deep Slate `#3D568F` (`7.02:1` / `6.14:1`)**, or **Ink `#141D33` text on Lime `#EAF3B2` (`14.33:1`) / Cornflower `#9FBAF1` (`8.59:1`)**.
2. **Unreadable Cornflower-on-Lime branding (`#9FBAF1` on `#EAF3B2` = `1.67:1`):** `social-post-body.png` sets the top `elevate` logo and bottom `@elevate.academy.kz` handle in `#9FBAF1` on `#EAF3B2`, failing WCAG contrast.
   - *Resolution:* On `#EAF3B2` Lime surfaces, all logos, text, and interactive icons must use **Deep Slate `#3D568F` (`6.14:1`)** or **Ink `#141D33` (`14.33:1`)**.
3. **Full-bleed Lime canvas fatigue:** Both PNGs use 100% `#EAF3B2` backgrounds (`L = 0.8481` yellow-green). Across 60–120 minute mock exams or dense analytics sessions, full-bleed lime induces chromatic adaptation and eye fatigue.
   - *Resolution:* Promote **Warm Cream `#FDFDF5`** and **Paper White `#FFFFFF`** to `>= 85%` of application viewport area (`100%` of Exam Workspace canvas). Restrict `#EAF3B2` to `<= 15%` surface budget (landing hero accent slab, streak/XP header strip, active mastery callout).
4. **JPEG compression color shift & opaque backgrounds:** `logo-slate-on-cream.jpg` and `logo-lime-on-blue.jpg` cannot overlay dynamic surfaces cleanly because JPEG lossy encoding shifts `#FDFDF5` to `#FBFBF1` and `#9FBAF1` to `#9DBBED`.
   - *Resolution:* Maintain one authoritative transparent SVG component (`<ElevateLogo variant="wordmark | mark" />`) colored via `currentColor`.

---

## 4. Asset-to-Screen Mapping & Legal Guardrails

| Surface Tier | Permitted Palette Dominance | Permitted Motifs | Legal & Brand Guardrails |
| :--- | :--- | :--- | :--- |
| **Public Landing & Pricing** (`Screens 01–02`) | `75%` Cream/White, `15%` Lime editorial bands, `10%` Slate/Cornflower | Wordmark, `0px` highlight slab, 1 sinusoidal wave divider, max 1 star pair per viewport | Display explicit non-affiliation notice ("Independent preparation platform; not affiliated with Cardiff University"). |
| **Auth, Onboarding & Checkout** (`Screens 03–07, 26–27`) | `90%` Cream/White, `10%` Slate CTAs & subtle Lime step badge | Wordmark, subtle corner swoosh on onboarding completion only | No invented Kaspi bank logos/APIs (`AGENTS.md`); payment provider badges **UNVERIFIED** until merchant integration confirmed. |
| **Student Dashboard & Gamification** (`Screens 08–10, 18–21, 24–25`) | `85%` Cream/White, `10%` Slate/Cornflower-150, `5%` Lime reward chips | Wordmark, Wing-V level seal, 4-point star pair on XP/achievement cards | Premium academic polish; no cartoon mascots, confetti spam, or purple SaaS gradients. |
| **Exam Workspace & Pre-Exam Gate** (`Screens 11–17, 22–23`) | `95%` Cream `#FDFDF5` & White `#FFFFFF`, `5%` Slate controls + semantic flags | **Zero decorative motifs** (compact neutral header mark on pre-exam gate only; hidden during timed test) | No College Board / Bluebook artwork or copied exam items (`AGENTS.md`). |
| **Admin & Content Studio** (`Screens 30–35`) | `95%` White/Cream-100, `5%` Slate actions + semantic status pills | Compact Wing-V + `elevate admin` lockup only; zero decorative motifs | Strict data density and keyboard ergonomics. |

---

## Decisions recommended

- Re-create the `ele[wing-V]ate` wordmark and isolated Wing-V emblem as clean, token-driven inline SVGs (`fill="currentColor"`), retiring `logo-slate-on-cream.jpg` and `logo-lime-on-blue.jpg` from production runtime markup to eliminate JPEG hex drift.
- Invert the social poster's `#FDFDF5`-on-`#9FBAF1` (`1.91:1`) highlight slab to `#EAF3B2`-on-`#3D568F` (`6.14:1`) or `#141D33`-on-`#EAF3B2` (`14.33:1`) so the signature sharp-cornered editorial callout passes WCAG 2.1 AA/AAA in production UI.
- Enforce a strict motif budget: allow four-point stars, wave dividers, and clipped corner swooshes on marketing and gamification surfaces, and ban all decorative motifs inside the timed Exam Workspace and Admin Studio.

## Open questions

- Can the client supply the master vector file (`.svg`, `.ai`, or Figma source) for the `ele[wing-V]ate` logo so feather geometry does not rely on tracing `1280 × 1280` JPEGs (**UNVERIFIED**)?
- Are `@elevate.academy.kz` and `elevate.academy.kz` the final production social handle and web domain to link in the public landing footer (**UNVERIFIED**)?
- Does the client have brand photography or custom subject illustrations planned for Mathematics and Critical Thinking, or should the UI rely strictly on geometric brand motifs and real product UI previews (**UNVERIFIED**)?
