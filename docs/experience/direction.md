# OpenCalc — Experience Direction

> Application: **OpenCalc by Kovina** · Version: 0.1.1 · Archetype: `installed-pwa`
> Standards basis: published Kovina standards **v1.2.0**; design & experience
> disciplines applied from the **unpublished v1.3.0 draft** (`standards/design-experience-1.3`
> at `6109b79`, not on `origin/main` as of 2027-01-01). This document records
> OpenCalc's interpretation; it never restates the standards.

## Identity and metaphor

OpenCalc is a **precision pocket instrument** — closer to a well-machined desk
calculator than to a software dashboard. Its single job is a truthful number,
computed locally, available in a second, in any light.

- **Tagline:** Mathematics, beautifully simplified.
- **First impression:** a calm dark slab with one green accent and a single
  oversized number; nothing competes with the result.
- **Never:** cards, dashboards, badges, onboarding, promotional copy, badges for
  the sake of colour, or motion that performs.

## Audience and context

Everyday arithmetic and quick scientific work on a phone, usually one-handed,
sometimes offline (aeroplane, basement, train). Desktop browser use is a secondary
adaptation of the same instrument. The person may be interrupted at any moment;
a calculation must never be lost to an automatic update.

## Personality (EXP-PER2)

| Dimension     | Choice                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------- |
| Core metaphor | Precision handheld instrument                                                               |
| Voice         | Quiet, exact, never chatty. Labels are verbs/nouns; errors say what happened and what to do |
| Density       | Generous touch targets, one column, result as hero                                          |
| Colour        | One green accent; designed dark charcoal `#0e100f` and warm paper light `#f4f2ec`           |
| Typography    | Geist (UI) + Geist Mono with tabular numerals for every value that changes                  |
| Material      | Flat surfaces with restrained elevation on keys and sheets; no glass, gloss or gradient     |
| Motion        | Tactile acknowledgement, never decoration                                                   |
| Sound         | Optional, synthesised, monophonic, off by default                                           |
| Presence      | Standalone PWA; offline after first load; updates announced, never forced                   |

## Form (Kovina Form · EXP-D1)

- Canvas-first: display → memory strip → optional scientific pad → standard
  keypad, with the evaluated result as the largest element on screen.
- The standard keypad fits an iPhone portrait viewport without scrolling (375 × 667
  and above). The scientific pad is reachable in portrait from 390 × 844 up;
  smaller screens scroll the calculator column.
- Spacing and radii come from `src/styles/tokens.css` only. The equals key is a
  full-width accent bar — a deliberate instrument signature, not a card.
- Explanatory copy is limited to settings hints, error messages and one empty-history
  sentence. No onboarding or marketing prose exists inside the shell.

## Material (Kovina Material · EXP-D3)

- Dark is the default surface; light is an independently designed palette, not an
  inversion. Both are verified by `scripts/contrast.mjs` (18 pairs × four palettes:
  base dark/light and increased-contrast dark/light = 72 checks).
- **Recorded adjustment (permitted by PWA_STANDARD):** dark mode uses the OpenCalc
  brand charcoal `#0e100f` rather than the DESIGN_PLAYBOOK true-black `#000000`
  default. Rationale: the softened charcoal carries the warm paper light palette
  as a designed pair and avoids OLED edge smear on large flat key faces; the
  PWA standard explicitly allows a per-app brand dark background. Status: owner
  accepted the appearance in v0.1.0.
- **Recorded adjustment:** the accent is `#37ab48` (dark) and `#066a12` (light)
  to hold ≥ 4.5:1 contrast on each palette; equality of hue and restraint is
  preserved while the literal value adapts for accessibility (EXP-D7.5 is
  non-waivable).
- Procedural texture is not used; surfaces are flat by design (no textures to justify).

## Motion stance (Kovina Motion · EXP-D2) — token set: full

Tokens are declared once in `src/styles/tokens.css` and referenced by name; no
component contains a literal duration or easing curve (enforced by
`tests/motion.test.ts`).

| Token                                                                | Value            | Use in OpenCalc                                                          |
| -------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------ |
| `--motion-instant`                                                   | 50 ms            | Colour/background state changes; collapsed duration under reduced motion |
| `--motion-press`                                                     | 150 ms           | Key and button press compression, switch thumb travel                    |
| `--motion-fast`                                                      | 180 ms           | Declared for completeness (no distinct use yet)                          |
| `--motion-standard`                                                  | 240 ms           | Update-banner entrance                                                   |
| `--motion-spatial`                                                   | 320 ms           | Bottom-sheet entrance (History, Settings)                                |
| `--motion-expressive`                                                | 500 ms           | Declared; not used                                                       |
| `--motion-error`                                                     | 360 ms           | Validation shake (fixed by EXP-MD3; recorded token adjustment)           |
| `--motion-scale-press`                                               | 0.97             | Every interactive control on press                                       |
| `--motion-scale-enter`                                               | 0.97             | Sheet and banner entrances (from opacity 0, never scale 0)               |
| `--motion-ease-enter` / `-exit` / `-standard` / `-press` / `-linear` | canonical curves | Enter, exit, colour state, press, shake step timing                      |

- **Buttons:** `scale: 0.97` on `:active` with `150 ms ease-out`; pressed colour
  begins immediately to acknowledge contact. Keyboard activation keeps its own
  native button behaviour; focus rings are untouched.
- **Entrances:** sheets and the update banner start at `scale(0.97)` + `opacity: 0`.
  No startup animation delays the calculator; the display is usable immediately.
- **Validation error:** one horizontal shake (0 → −10 → 10 → −6 → 6 → −3 → 0 px,
  360 ms) only for an explicitly rejected submission (equals on an invalid
  calculation, rejected paste). Incomplete typing and live-preview states never
  shake. The error message and colour remain without motion.
- **Theme switching:** the `theme-switching` class suppresses all transitions
  while the new palette paints, removed on the paint boundary (double animation
  frame). `public/theme-init.js` applies the stored/system theme before first
  paint so no flash occurs.
- **Reduced motion:** entrances and the shake are removed (`animation: none`),
  press scale and switch travel are removed, durations collapse to
  `--motion-instant`; pressed colour states and all mathematics remain.
- **Not applicable:** multi-step directional navigation (`EXP-MD4`), accordions
  and intrinsic-size transitions (`EXP-MD5`), flicks/drags (`EXP-MD9`), carousel
  resistance (`EXP-MD10`). OpenCalc has no multi-step flow, accordion, drag or
  carousel, and none were added. Tooltip behaviour (`EXP-MD8`) is not implemented
  as a custom system; icon buttons carry `aria-label` plus a native `title` hint
  (browser-controlled), and no information is hover-only.

## Touch stance (Kovina Touch · EXP-D4)

- Every control is a real `<button>`; keys are ≥ 44 px (measured at nine viewports),
  with `touch-action: manipulation` (no 300 ms delay).
- Press feedback begins on contact (`:active`), not on release; rapid consecutive
  presses are handled synchronously through refs, never debounced or queued behind
  animation.
- Haptics: Vibration API only where it genuinely exists. **iPhone browsers expose
  no vibration API**; the Settings sheet shows an explanation instead of a toggle
  (`EXP-W21`). Visual press states and optional synthesized sound carry feedback;
  `src/platform/feedback.ts` is the seam for future native iOS haptics.
- No custom gestures are introduced; standard scrolling is the only gesture.

## Sound stance (Kovina Sound · EXP-D5) — off by default

- Synthesised locally with the Web Audio API (triangle oscillator, short envelope,
  gain ≤ 0.045). No audio assets, no libraries, no network.
- Off until the person enables **Key sounds** in Settings. The `AudioContext` is
  created lazily inside the first audible user gesture and resumed there; there is
  no autoplay and no audio on launch.
- **Monophonic limiter:** a new click quickly fades and stops the previous voice
  (12 ms release), so rapid input never stacks into a chord.
- Distinct semantic events (digit, operator, function, equals, result, clear,
  backspace, mode, memory, error) have consistent tones. Sound is never the only
  carrier of meaning. Silent degradation when Web Audio is unavailable or blocked.

## Presence stance (Kovina Presence · EXP-D6)

- Installed standalone PWA (`display: standalone`), safe-area aware, own navigation
  (no browser chrome), immediate launch to the calculator, no splash or tour.
- Offline after first load via a versioned service worker (`opencalc-v<version>-<hash>`).
  Updates announce themselves with a quiet banner and reload only on the person's
  action — never mid-calculation.
- Settings, memory and optional history persist locally; blocked or corrupt storage
  degrades to memory-only with an honest note.
- Install guidance appears only when **not** running standalone (`EXP-W22`).
- Known platform limitations: no iPhone PWA haptics, no background execution, iOS
  may evict caches under storage pressure; all documented in `docs/Platform.md`.

## Access stance (Kovina Access · EXP-D7)

- WCAG 2.2 AA target: accessible names on every control, native `<dialog>` focus
  trap and restoration, visible `:focus-visible` rings, polite live-region
  announcements that never chatter during rapid entry, non-colour error text,
  44 px targets, browser zoom never disabled, `prefers-reduced-motion` honoured,
  `prefers-contrast: more` and `prefers-reduced-transparency: reduce` palette
  adaptations. Screen-reader and zoom verification on a physical iPhone is pending
  the owner.

## Performance stance (Kovina Performance · EXP-D8)

- Static shell, no backend, no polling, no continuous animation loop, no background
  work while hidden. Interaction response is synchronous in the main thread.
- Compressed shell budget: **200,000 bytes** (enforced in `scripts/shell.mjs`);
  current build 196,138 bytes excluding `sw.js`. No animation library is added;
  all motion is CSS on `scale`, `translate` and `opacity`.
- Fonts are preloaded for the first paint; the `theme-init.js` startup script is
  under 1 kB.

## Documented exceptions and pending items

| Item                                                                           | Type                                                                 | Status                                                                                        |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Brand dark `#0e100f` instead of true black                                     | Adjustment (PWA standard permits per-app brand dark)                 | Owner-accepted in v0.1.0                                                                      |
| Accent value differs per theme for contrast                                    | Adjustment (accessibility non-waivable)                              | Verified by contrast script                                                                   |
| `--motion-error: 360ms` and `--motion-ease-linear`                             | Token additions for EXP-MD3                                          | Recorded in `tokens.css`                                                                      |
| Tooltips (`EXP-MD8`)                                                           | Not applicable — no custom tooltip system; native `title` hints only | Recorded                                                                                      |
| Physical-device tiers (A1, A2, A4, A7, A10, A12, A13, A15, A16, A20, A21, A22) | Pending verification                                                 | Procedures in `docs/experience/acceptance-2027-01.md`; owner checklist in `docs/Release.md`   |
| Formal v1.3.0 compliance                                                       | Pending publication                                                  | v1.3.0 standards are an unreleased local draft; only published v1.2.0 can be formally claimed |

## Closure status (v0.1.2)

- Canonical production domain: **https://calc.kovina.org/** (configured during closure;
  see `docs/Deployment.md`).
- Owner approved v0.1.1 on engineering and design; physical-iPhone acceptance checks
  remain pending.
- Kovina v1.3.0 design standards remain unpublished (re-checked 2027-01-01); the v1.2.0
  published baseline and draft v1.3.0 distinction is retained.
- Repository is in **stable maintenance**: feature development is frozen until
  explicitly authorised. Design disciplines remain ongoing maintenance requirements for
  any authorised change.

## Maintenance expectation

These principles are ongoing maintenance requirements, not a one-time exercise.
Every future change should keep `tests/motion.test.ts`, `tests/feedback.test.ts`,
`tests/theme-init.test.ts`, `scripts/contrast.mjs` and the e2e `motion.spec.ts`
green, update this direction document when the personality or a token changes,
and record any new exception under EXPERIENCE_GOVERNANCE.
