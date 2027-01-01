# OpenCalc architecture

OpenCalc is a single-page calculator with four hard boundaries. Each boundary can be
tested and reused without the layers above it.

```
┌──────────────────────────────────────────────────────────────┐
│  src/ui/            React views: Display, Keypad, sheets     │
│  ── renders state, dispatches CalcKey, never computes math ──│
├──────────────────────────────────────────────────────────────┤
│  src/state/         Pure reducer, history, settings          │
│  ── press(state, key, context) → { state, events } ──────────│
├──────────────────────────────────────────────────────────────┤
│  src/engine/        decimal → lexer → parser → evaluate      │
│  ── no React, DOM, browser or storage dependencies ──────────│
├──────────────────────────────────────────────────────────────┤
│  src/platform/      capability, feedback, clipboard, storage │
│  ── every browser API lives behind an adapter here ──────────│
└──────────────────────────────────────────────────────────────┘
```

## Engine (`src/engine/`)

| File          | Role                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| `decimal.ts`  | decimal.js configuration: 34-digit precision, ROUND_HALF_UP, notation thresholds |
| `errors.ts`   | Stable `CalcError` codes and user-facing messages                                |
| `tokens.ts`   | Shared editable token model, limits, text rendering                              |
| `lexer.ts`    | Text → tokens for pasted expressions; implicit multiplication                    |
| `parser.ts`   | Recursive-descent parser with explicit grammar and depth limits                  |
| `evaluate.ts` | Decimal evaluation, functions, percentages, error bounds, repeated equals        |
| `format.ts`   | 15-digit display rounding, grouping, separators, scientific notation             |
| `index.ts`    | Public surface (`calculateTokens`, `calculateText`, `repeatOperation`, …)        |

The engine is deliberately platform-neutral. A future Swift/Kotlin/Rust UI can port or
bind it without untangling DOM code. See [Engine.md](Engine.md).

## State (`src/state/`)

- **`calculator.ts`** — `CalcState` + `press(state, key, context)` pure reducer. Key
  kinds: digit, decimal, operator, function, constant, postfix, sequence, paren, negate,
  backspace, clear, equals, memory, insert, paste, setMode, toggleAngle, toggleInverse.
  Each transition returns semantic `FeedbackEvent`s (`digit`, `operator`, `function`,
  `equals`, `result`, `clear`, `backspace`, `mode`, `memory`, `error`). React never
  duplicates this logic.
- **`history.ts`** — bounded (200) validated entries: display expression, display
  result, canonical `plain` result for reuse/copy, timestamp.
- **`settings.ts`** — seven preferences validated field by field on read; invalid
  values fall back to defaults and mark the record repaired.

## Platform (`src/platform/`)

| Adapter           | Behaviour                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `capabilities.ts` | Honest detection: vibration (iOS excluded), Web Audio, clipboard, standalone, iOS, service worker, touch |
| `feedback.ts`     | Semantic events → vibration (only if supported) + synthesised Web Audio clicks (opt-in). No assets       |
| `clipboard.ts`    | `navigator.clipboard.writeText` with legacy `execCommand` fallback                                       |
| `storage.ts`      | `KeyValueStore` interface; localStorage with in-memory fallback; JSON helpers that never throw           |
| `pwa.ts`          | Registers `/sw.js` in production, watches `controllerchange`, clears OpenCalc caches                     |

## Interface (`src/ui/`)

| Component           | Notes                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `App.tsx`           | Owns state, persistence effects, theme, feedback, keyboard, paste, update banner, sheets  |
| `Display.tsx`       | Chips (DEG/RAD, 2nd, M), copy button, structured expression, adaptive result, error state |
| `Keypad.tsx`        | Standard 4-column keypad with a full-width equals key                                     |
| `ScientificPad.tsx` | 20-key, 5-column scientific pad; `2nd` swaps inverse trig and `×10ˣ`                      |
| `MemoryRow.tsx`     | MC / MR / M+ / M− / MS with `aria-disabled` when empty                                    |
| `HistoryPanel.tsx`  | Restore expression, reuse result, copy, delete, clear                                     |
| `SettingsPanel.tsx` | Appearance, feedback, mathematics, number format, history & storage, about                |
| `Sheet.tsx`         | Native `<dialog>` bottom sheet: focus trap, Escape, scrim click, focus restore            |
| `icons.tsx`         | Inline SVG icon family and `ExpressionTokens` (HTML superscripts)                         |

## Data flow

1. User taps a key (or presses a key, pastes text).
2. `App.dispatch(key)` calls `press(calc, key, { format: { angleUnit, grouping, decimalSeparator } })`.
3. `App` stores the new `CalcState`, emits each `FeedbackEvent` to the feedback adapter,
   records a history entry on successful `equals`, and updates an `aria-live` announcement.
4. `Display` shows the evaluated result, a live muted preview, or the error message.
5. Effects persist settings, history (if enabled) and memory to `localStorage`.

## Design decisions

- **Display and parse agree.** A function key inserts `fn` **and** a real `lparen`
  token, so `sin(π ÷ 2)` is parsed as `sin(π ÷ 2)`, not `(sin π) ÷ 2`. `fn` renders its
  name only; the parenthesis is the token. Backspace therefore removes the `(` first.
- **Rendering never evaluates.** `ExpressionTokens` renders the token data structure.
  There is no `eval`, `new Function` or HTML injection path from user input.
- **Storage is best-effort.** Blocked or corrupt storage degrades to an in-memory store
  and the Settings sheet tells the user; the calculator keeps working.
- **Updates never interrupt.** The service worker activates a new shell in the
  background; the open page keeps working and shows a Reload banner.
- **Keyboard modality is explicit.** Tab-focused buttons keep native Enter/Space
  activation; focus left by pointer clicks (including after a dialog closes) yields to
  the global keypad (Enter = equals). Typing a calculator key releases leftover focus.
- **Motion is a token layer.** `src/styles/tokens.css` declares the canonical Kovina
  motion tokens; `tests/motion.test.ts` fails the build if component CSS contains a
  literal duration/easing. The reducer and engine never depend on animation state.
- **Theme changes are transition-free at paint.** `applyResolvedTheme` adds
  `.theme-switching`, updates the palette and removes the class after the next paint
  (generation-guarded for rapid switching). `theme-init.js` prevents a startup flash.
- **Sound is monophonic.** `ClickSynth` keeps one active voice and releases the
  previous in ~12 ms, so rapid input cannot stack oscillators.
- **Design evidence is scripted.** `scripts/capture-screenshots.mjs` and
  `scripts/capture-interactions.mjs` produce the reviewed screenshots and recordings
  deterministically from the production build.

## Native readiness

`src/engine/`, `src/state/` and the `src/platform/` interfaces contain no browser
assumptions beyond the adapters themselves. A native shell would:

1. Reuse the engine and reducer unchanged (or port them with the same tests).
2. Implement `KeyValueStore`, clipboard, feedback and update-watcher adapters against
   native APIs. `feedback.ts` is the intended boundary for real iOS haptics.
3. Render with native controls using `tokens.css` values as the design source.

No native wrapper projects are scaffolded yet.
