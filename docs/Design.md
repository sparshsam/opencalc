# Design system

OpenCalc should feel like a premium physical mathematical instrument: clean, minimal,
precise, calm, tactile and timeless. It is a distinct Kovina product — not a clone of
Apple Calculator.

## Tokens (`src/styles/tokens.css`)

- **Dark is the default surface.** The light theme is its own designed palette (warm
  paper `#f4f2ec`), not an inversion.
- **Accent:** restrained green. Dark `#37ab48` for glyphs, `#0a8a1b` for the equals key;
  light `#066a12` / `#077a15`.
- **Surfaces:** charcoal neutrals dark; warm ivory and soft white keys light.
- **Type:** `--font-ui: "Geist"`, `--font-numeric: "Geist Mono"`, both self-hosted.
- **Spacing/radii:** keys 18 px radius, sheets 22 px, chips pill. Keys never below 48 px
  (`--key-min`), memory keys and sheet controls never below 44 px.

### Contrast verification

`scripts/contrast.mjs` parses both token blocks and checks **36 foreground/background
pairs** against WCAG 2.2: ≥ 4.5:1 for text, ≥ 3:1 for large text and glyphs. It runs as
part of `npm run check`. Do not add colours without extending this list.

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

## Motion and tactile response

- Press states: 90 ms scale/colour transitions on keys and icon buttons.
- Sheets slide in over 200 ms.
- `prefers-reduced-motion: reduce` removes transforms and animations.
- No decorative animation, glassmorphism, gradients or glow.
- Haptics/sound are semantic (`FeedbackEvent`), implemented in `src/platform/feedback.ts`:
  • Vibration only where `navigator.vibrate` genuinely exists (iOS excluded).
  • Optional synthesised clicks (Web Audio, triangle wave, short envelope, gain ≤ .045),
  **off by default**, created inside the user gesture.
  • Immediate visual compression remains the primary feedback everywhere.

## Accessibility

- Every control is a real `<button>` with an accessible name; symbols carry `aria-label`
  ("Divide", "Multiply", "Decimal point", "Toggle sign", "Parenthesis").
- Touch targets: keys ≥ 44 px (measured in e2e for every viewport); memory keys 44 px;
  icon buttons 44 px.
- Sheets use native `<dialog>` with `showModal()`: focus trap, Escape to close, inert
  background, focus restoration. The scrim closes on click.
- A polite `aria-live="status"` region announces results, errors, memory actions, mode
  changes, copies and history actions. Rapid numeric typing is intentionally not
  announced. Visible errors are also rendered in the result area in the error colour
  plus text, never colour alone.
- Focus rings use `:focus-visible` with the accent colour.
- Inputs are never disabled to hide functionality; empty-memory keys use `aria-disabled`
  and stay focusable.
- Browser zoom is never disabled (`-webkit-text-size-adjust: 100%`, no `user-scalable=no`).
- Screen-reader and zoom behaviour on a physical iPhone is pending owner acceptance.
