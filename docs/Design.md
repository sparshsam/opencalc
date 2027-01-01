# Design system

OpenCalc should feel like a premium physical mathematical instrument: clean, minimal,
precise, calm, tactile and timeless. It is a distinct Kovina product — not a clone of
Apple Calculator.

This document describes how OpenCalc implements the Kovina design standards. The
authoritative standards live in the central `sparshsam/kovina` repository; the
applicable version, compliance matrix and recorded exceptions are in
[Compliance.md](Compliance.md) and the application's experience direction
[experience/direction.md](experience/direction.md). Design principles here are
ongoing maintenance requirements, not a one-time visual exercise.

## Tokens (`src/styles/tokens.css`)

- **Dark is the default surface.** The light theme is its own designed palette (warm
  paper `#f4f2ec`), not an inversion.
- **Accent:** restrained green. Dark `#37ab48` for glyphs, `#0a8a1b` for the equals key;
  light `#066a12` / `#077a15`. The value adapts per palette to hold WCAG 2.2 AA
  contrast; the single-accent discipline is unchanged.
- **Surfaces:** charcoal neutrals dark (`--bg #0e100f` brand dark, recorded adjustment
  from the true-black default); warm ivory and soft white keys light.
- **Type:** `--font-ui: "Geist"`, `--font-numeric: "Geist Mono"`, both self-hosted.
- **Spacing/radii:** keys 18 px radius, sheets 22 px, chips pill. Keys never below 48 px
  (`--key-min`), memory keys and sheet controls never below 44 px.
- **Motion:** canonical Kovina Motion & Interaction tokens, declared once (below).

### Motion tokens

`src/styles/tokens.css` is the single declaration site; component CSS references
tokens by name and contains no literal duration or easing curve
(`tests/motion.test.ts` enforces this, EXP-T3).

| Token                    | Value                           | Category           | Use                                                                     |
| ------------------------ | ------------------------------- | ------------------ | ----------------------------------------------------------------------- |
| `--motion-instant`       | 50 ms                           | Instant            | colour/background state change; collapsed duration under reduced motion |
| `--motion-press`         | 150 ms                          | Micro              | press scale, switch thumb travel                                        |
| `--motion-fast`          | 180 ms                          | Standard           | declared, not yet assigned                                              |
| `--motion-standard`      | 240 ms                          | Standard           | update-banner entrance                                                  |
| `--motion-spatial`       | 320 ms                          | Spatial            | sheet entrance (History, Settings)                                      |
| `--motion-expressive`    | 500 ms                          | Expressive         | declared, not used                                                      |
| `--motion-error`         | 360 ms                          | Expressive (fixed) | validation shake duration fixed by EXP-MD3 (recorded token adjustment)  |
| `--motion-scale-press`   | 0.97                            | —                  | every interactive control on press                                      |
| `--motion-scale-enter`   | 0.97                            | —                  | sheet and banner entrances                                              |
| `--motion-ease-enter`    | `cubic-bezier(0.16, 1, 0.3, 1)` | —                  | arriving elements                                                       |
| `--motion-ease-exit`     | `cubic-bezier(0.4, 0, 1, 1)`    | —                  | departing elements                                                      |
| `--motion-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)`    | —                  | colour/state transitions                                                |
| `--motion-ease-press`    | `ease-out`                      | —                  | tactile press and release                                               |
| `--motion-ease-linear`   | `linear`                        | —                  | step timing of the shake sequence (recorded token addition)             |

### Motion behaviour

- **Press (EXP-MD2):** every interactive control (keys, icon buttons, memory keys,
  text buttons, segments, switches, history rows/actions, banner action) compresses to
  `scale: 0.97` on `:active` with a 150 ms `ease-out` transition; pressed surface colour
  begins immediately. Nothing debounces or blocks input; math stays synchronous.
- **Entrances (EXP-MD1):** sheets and the update banner begin at `opacity: 0` +
  `scale: 0.97` and resolve to full scale/opacity with the enter easing. Nothing scales
  from zero and nothing animates at startup.
- **Validation error (EXP-MD3):** a single 360 ms horizontal shake
  (`0 → −10 → 10 → −6 → 6 → −3 → 0 px`) plays only for an explicitly rejected
  submission (equals on an invalid calculation, rejected paste). The message, error
  colour and live announcement remain with motion disabled. Incomplete typing and
  live previews never shake.
- **Theme switching (EXP-MD7):** `App` adds `.theme-switching` to `<html>` (rule:
  `transition: none !important` on all descendants) at the start of a real palette
  change and removes it after the next paint (double animation frame, generation
  guarded against rapid switches). No transitions are interpolated across themes and
  the class is never left behind. `public/theme-init.js` applies the stored/system
  theme before first paint so startup never flashes the other palette.
- **Reduced motion (EXP-MT4, Accessibility §8):** entrance animations and the shake are
  removed (`animation: none`), press scale and switch travel are removed, durations
  collapse to `--motion-instant`; pressed background colours and text/opacity states
  remain so feedback never depends on motion.
- **Technology:** CSS transitions and keyframes on `scale`, `translate` and `opacity`
  only. No animation library, no continuous loops, no permanent `will-change`.
- **Not applicable:** directional multi-step navigation, accordion/intrinsic-size
  transitions, drag/flick inertia, carousel resistance, and a custom tooltip system —
  OpenCalc has none of these interactions and none were added.

### Contrast verification

`scripts/contrast.mjs` checks **18 foreground/background pairs across four palettes**
(base dark, base light, increased-contrast dark, increased-contrast light = **72
checks**) against WCAG 2.2: ≥ 4.5:1 for text, ≥ 3:1 for large text and glyphs. It runs
as part of `npm run check`. Do not add colours without extending the list.

### Preference adaptations (Kovina Access)

Progressive `@media` blocks, ignored by engines without support, default palettes
unchanged:

- `prefers-contrast: more` — stronger text, error, accent and border values (verified by
  the contrast script across the same pairs).
- `prefers-reduced-transparency: reduce` — opaque scrim and solid `--accent-quiet` /
  `--error-quiet` tints instead of translucent ones.
- `prefers-reduced-motion: reduce` — see Motion behaviour.

## Typography and glyph strategy

Geist intentionally omits several mathematical glyphs (∛, ⁻, ʸ). OpenCalc never depends
on those code points:

| Concept              | Rendering                                                              |
| -------------------- | ---------------------------------------------------------------------- |
| Cube root            | `³√` with HTML `<sup>3</sup>√`                                         |
| Root                 | `ʸ√` rendered as `<sup>y</sup>√`                                       |
| Reciprocal / inverse | `x⁻¹` rendered as `x<sup>−1</sup>`; inverse trig as `sin<sup>−1</sup>` |
| Squares/cubes        | `x<sup>2</sup>`, `x<sup>3</sup>`                                       |

The expression renderer (`ExpressionTokens`) and key labels use real HTML superscripts;
accessible names spell out intent ("Cube root", "Inverse sine", "Reciprocal"). The
engine's plain-text rendering (`renderTokens`) uses the mathematical characters for
history strings which are re-tokenised and rendered with superscripts in the UI.

Numerals use Geist Mono with `font-variant-numeric: tabular-nums`, so digits align and
long results scale down in five steps (default → lg → md → sm → xs) instead of wrapping.

## Layout

- Single column instrument, max width 412 px on phones; at ≥ 720 px the app is framed as
  a 448 px rounded "device" card on the surface colour.
- `100dvh` with `env(safe-area-inset-*)` padding for notch, Dynamic Island and home
  indicator. `viewport-fit=cover` is set in `index.html`.
- Standard keypad: 6 rows × 4 columns with a full-width green equals bar. It fits typical
  iPhone portrait screens (375 × 667 and above) without scrolling.
- Scientific keypad: 5 columns × 4 rows placed above the standard keypad, visible in
  portrait without rotation. It fits 390 × 844 and larger; smaller screens scroll within
  the calculator column.
- Expression line uses `white-space: pre` so operator spacing is preserved; long
  expressions scroll horizontally without breaking layout.
- Memory strip: five 44 px keys; MC/MR dim when memory is empty; a green `M` chip in the
  display toolbar confirms stored memory.

## Material

- Flat surfaces with restrained elevation: keys share the `--key` family with
  differentiated function (`--key-fn`), operator (`--key-op`) and equals (`--key-accent`)
  weights; sheets sit on `--surface` with a soft single shadow; the scrim is a plain
  dim (no blur).
- No glassmorphism, gradients, gloss, texture or skeuomorphic simulation. The only
  shadow is the sheet elevation and the desktop device card.
- Dark and light palettes are designed independently (EXP-D3.3); see Compliance.md
  EXC-001/EXC-002 for the recorded charcoal and accent adjustments.

## Touch and feedback

- Every control is a real `<button>` with an accessible name; touch targets ≥ 44 px
  (measured at nine viewports in e2e).
- Press feedback begins on contact (`:active`), not release; `touch-action: manipulation`
  avoids the 300 ms tap delay; rapid input is synchronous and never lost.
- Haptics use the Vibration API only where it genuinely exists and is not iOS. iPhone
  Safari and installed iOS PWAs expose no vibration API; Settings explains this and
  shows no fake toggle (`EXP-W21`). Immediate visual press states are always present.
- `src/platform/feedback.ts` is the deliberate adapter boundary for future native iOS
  haptics.

## Sound

- Optional synthesized clicks (Web Audio, triangle oscillator, ≤ 45 ms, gain ≤ 0.045),
  **off by default**, enabled under Settings → Key sounds. No assets, no libraries, no
  network.
- `AudioContext` is created lazily inside the first audible user gesture and resumed
  there (no autoplay, no startup sound).
- Distinct semantic events (digit, operator, function, equals, result, clear, backspace,
  mode, memory, error) have consistent tones. A **monophonic limiter** releases the
  previous voice in ~12 ms so rapid input never stacks into a chord. Sound is never the
  only carrier of meaning; absent Web Audio degrades silently.

## Presence

- Installed standalone PWA: no browser chrome, no splash marketing, no tour.
- Update notifications are a quiet banner with an explicit **Reload** action; an
  unfinished calculation is never discarded automatically.
- Install guidance appears in Settings only while running outside standalone mode
  (`EXP-W22`); it is hidden entirely once installed.

## Accessibility

- Every control is a real `<button>` with an accessible name; symbols carry `aria-label`
  ("Divide", "Multiply", "Decimal point", "Toggle sign", "Parenthesis").
- Touch targets: keys ≥ 44 px (measured in e2e for every viewport); memory keys 44 px;
  icon buttons 44 px.
- Sheets use native `<dialog>` with `showModal()`: focus trap, Escape to close, inert
  background, focus restoration. The scrim closes on click.
- A polite `aria-live="status"` region announces results, errors, memory actions, mode
  changes, copies and history actions. Rapid numeric typing is intentionally not
  announced. Visible errors are rendered in the error colour plus text (and a single
  shake when motion is allowed), never colour alone.
- Focus rings use `:focus-visible` with the accent colour.
- Inputs are never disabled to hide functionality; empty-memory keys use `aria-disabled`
  and stay focusable.
- Browser zoom is never disabled (`-webkit-text-size-adjust: 100%`, no
  `user-scalable=no`); layout reflows down to 320 px equivalent (400% zoom on a
  1280 px window).
- Screen-reader and physical-device zoom behaviour is pending owner acceptance.
