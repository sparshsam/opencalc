# Platform compatibility and behaviour

## Priority order

1. **iPhone-first installable PWA** — the primary product.
2. **Responsive web app** — desktop and Android browsers with physical keyboard.
3. **Native platform boundaries** — reusable engine, reducer and adapters for future
   iOS, Android, Windows, macOS and Linux applications (no native wrappers exist yet).

## iPhone

- **Install:** Safari → Share → Add to Home Screen. `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-title`, standalone display in the manifest, 180 px and 152 px
  Apple touch icons and an Apple status-bar style are set in `index.html` and `public/`.
- **Layout:** `viewport-fit=cover` with `env(safe-area-inset-*)` padding on the app
  shell and sheets. `100dvh` tracks Safari's collapsing toolbar. `theme-color` switches
  between `#0e100f` (dark) and `#f4f2ec` (light) in step with the resolved theme.
- **No rotation required:** the scientific keypad is part of the portrait column. On
  390×844 (iPhone 14) and larger it fits without scrolling; on smaller iPhones the
  calculator column scrolls.
- **Text scaling:** `-webkit-text-size-adjust: 100%`, no user-scalable disabling.
  Keys and sheets scale with viewport units and clamp fonts.
- **Reduced motion:** `prefers-reduced-motion: reduce` removes sheet/banner entrances
  and the validation shake entirely, removes press scale and switch travel, collapses
  durations to `--motion-instant`, and keeps pressed colour feedback and all
  mathematics. `prefers-contrast: more` and `prefers-reduced-transparency: reduce`
  apply stronger palettes and opaque scrims where supported.
- **Startup theme:** `theme-init.js` applies the stored or system theme before first
  paint, so light-theme users never see a dark flash.
- **Haptics:** **iPhone Safari and installed iOS PWAs do not expose the Vibration
  API.** `detectCapabilities()` reports `vibration: false` on every iOS browser and the
  Settings sheet shows an explanatory note instead of a toggle. The tactile experience is
  immediate visual compression, surface change and (optionally) synthesised sound.
  `src/platform/feedback.ts` is the deliberate adapter seam for a future native iOS
  haptic engine (e.g. CoreHaptics).
- **Audio:** Web Audio is created lazily inside the first user gesture; audio stays off
  until enabled (Settings → Key sounds, off by default). Clicks are synthesized and
  monophonic: rapid input releases the previous voice so sounds never stack. If the OS
  silences audio or Web Audio is unavailable the calculator is unaffected.
- **Offline:** after the first load the shell is precached. iOS may evict caches under
  storage pressure; reopening online restores them. The About section offers "Clear
  cache" to reset the offline store.
- **Storage:** `localStorage` is used for settings, optional history and memory. On
  iPhone Safari private browsing or blocked cookies storage may be unavailable;
  OpenCalc falls back to memory-only and says so in Settings.

## Desktop

- Physical keyboard: digits, `.` (and `,` when configured as separator), `+ − * / ^`,
  Enter/`=` for equals, Escape for C/AC, Backspace, `(`, `)`, `%`, `!`.
- Numeric keypad key values map through the same handler.
- Tab focuses real buttons; Enter/Space activate the focused button natively. After
  pointer interaction, Enter returns to meaning "equals"; typing any calculator key
  releases leftover focus.
- Copy button copies the canonical `plain` result; Ctrl/Cmd+V paste events are accepted
  anywhere outside sheets. Expressions are validated by the lexer; invalid text shows an
  understandable error without replacing the current expression.
- The app is framed at a maximum of 448 px in a rounded card above 720 px wide.

## Android and other Chromium browsers

- Vibration feedback is offered only when `navigator.vibrate` is present.
- Installable as a PWA (manifest, maskable icon, standalone).

## Browsers verified

| Browser                    | Method                                                       | Outcome                                           |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------- |
| Chromium (Playwright 1.66) | Local end-to-end, layout, offline, screenshots               | Pass                                              |
| Firefox (Playwright 1.66)  | Local end-to-end, layout, offline                            | Pass (2 synthetic-clipboard tests not applicable) |
| WebKit (Playwright 1.66)   | Configured in CI; local host lacks required system libraries | Expected in CI                                    |
| Physical iPhone            | **Not performed**                                            | Owner acceptance pending                          |

## Storage keys and limits

| Key                    | Content                                                         | Limit       |
| ---------------------- | --------------------------------------------------------------- | ----------- |
| `opencalc.settings.v1` | Validated preferences object                                    | tiny        |
| `opencalc.history.v1`  | Array of entries `{ id, expression, result, plain, createdAt }` | 200 entries |
| `opencalc.memory.v1`   | Canonical decimal string                                        | one value   |

All reads are validated field by field; malformed JSON or fields are repaired to
defaults. Writes are guarded; a quota error disables persistence for the session
without breaking calculation.

## PWA lifecycle

1. Load → `theme-init.js` sets the palette before paint; `watchForUpdates` registers
   `/sw.js` in production only (the worker precaches 20 files including the startup
   script).
2. New worker installs: precaches the new versioned file list, then `skipWaiting()`.
3. Activate: `clients.claim()`, delete old `opencalc-*` caches.
4. Existing page receives `controllerchange`. If it was already controlled by an older
   worker, the app shows an **Update ready** banner; tapping **Reload** refreshes.
   Calculations are never interrupted automatically.
5. The first-ever install does not show a banner (no previous controller).

## Installed-application behaviour

- Install guidance is shown in Settings only while running outside standalone mode; if
  the app is already installed (`display-mode: standalone`), the row is hidden
  (`EXP-W22`).
- Theme switching suppresses transitions across the palette paint and restores them on
  the next frame; rapid switching cannot leave the app stuck without transitions.
- Error feedback (message + colour + one 360 ms shake) is identical in browser and
  installed contexts and never relies on motion alone.

## Future native platforms

`src/engine/` and `src/state/` have zero browser dependencies. `src/platform/` defines
the seams:

- `KeyValueStore` → UserDefaults / SharedPreferences / file storage
- `createFeedback` → CoreHaptics / Android HapticFeedback
- `copyText` → UIPasteboard / Clipboard API
- `watchForUpdates` → store/app update service

No empty native scaffold projects are created; the boundaries exist so they can be
adopted without refactoring the calculator core.
