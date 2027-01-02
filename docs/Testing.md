# Testing and quality assurance

## Automated layers

```
npm run check   # format → lint → typecheck → contrast → vitest → build → PWA verify
npm run e2e     # Playwright against the production build (vite preview)
```

### Unit, property and design-system tests (`npm test`, Vitest 5)

| File                              |             Tests | Covers                                                                                                                                                                                                                                                                                                |
| --------------------------------- | ----------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/engine.test.ts`            |                44 | Decimal arithmetic, precedence, percentages, functions, notation, errors, token streams                                                                                                                                                                                                               |
| `tests/reference.test.ts`         |                81 | Independent Python 50-digit reference values + exact trigonometric landmarks + tangent poles + large magnitudes                                                                                                                                                                                       |
| `tests/engine.properties.test.ts` | 9 property suites | fast-check with hundreds of generated cases: exact BigInt arithmetic, identities, percentage identities, display round-trip                                                                                                                                                                           |
| `tests/calculator.test.ts`        |                42 | Reducer rules: entry, operators, equals/repeat, percentages, parentheses, sign, backspace/clear, scientific keys, memory, paste/insert, modes, feedback events, token rendering                                                                                                                       |
| `tests/audit.test.ts`             |                22 | Mathematical audit regressions (exact cancellation, noise suppression, small results, notation, precision reuse, domains, bounds, keypad function scope)                                                                                                                                              |
| `tests/ui.test.tsx`               |                16 | jsdom + Testing Library: keypad flows, live preview, keyboard incl. burst events, errors and validation-pulse replay, memory, scientific mode, copy, history, settings/reset, theme-switch suppression and recovery, capability gating, installed-mode install-guidance rule, corrupt/blocked storage |
| `tests/motion.test.ts`            |                12 | Motion token audit (EXP-T3): canonical token defaults declared once, no literal durations/easing in component CSS, press/entrance/shake/theme-suppression rules, reduced-motion rules, startup theme script placement                                                                                 |
| `tests/theme-init.test.ts`        |                 3 | Startup theme script: stored light/dark, system preference, malformed/blocked/unknown fallback, meta theme-color                                                                                                                                                                                      |
| `tests/feedback.test.ts`          |                 7 | Haptic honesty (only where vibration exists), sound off by default without audio context, lazy context + resume, monophonic rapid-input limiter, silent degradation, dispose                                                                                                                          |

**Total: 236 passing tests in 9 files.** (v0.1.0 baseline: 211 in 6 files. The v0.1.1
design refinement added 12 motion, 3 theme-init, 7 feedback and 3 UI tests.)

`node scripts/contrast.mjs` verifies **18 foreground/background pair definitions across
four palettes** (base dark, base light, increased-contrast dark, increased-contrast
light) = **72 checks** against WCAG 2.2.

### End-to-end (`npm run e2e`, Playwright 1.66)

38 test cases across four spec files, executed against the production build:

- `e2e/calculator.spec.ts` (12) — standard calculator flows, contextual percentages,
  repeated equals, parentheses, sign/backspace/C/AC, errors and recovery, adaptive
  preview, memory, copy; scientific functions, angle units, second functions and
  scientific notation; history reuse/restore/delete/clear; settings
  theme/number-format/angle/reset; haptics toggle honesty.
- `e2e/pwa.spec.ts` (6) — keyboard and numeric-keypad input, clipboard paste (skipped
  where the engine cannot construct synthetic clipboard data), persistence across
  reloads, history-persistence opt-out, **offline startup and offline calculation**,
  production metadata (manifest, icons, SW, licences).
- `e2e/layout.spec.ts` (13) — nine viewports (320×568 → 1280×800 plus landscape) assert
  no horizontal overflow, ≥ 44 px targets for every key and "fits without scrolling"
  where applicable; light/dark theme application; accessible names for every control;
  polite live region; native dialog focus trap and focus restoration on Escape.
- `e2e/motion.spec.ts` (7) — press feedback begins on contact and settles at 0.97;
  rapid presses never lose input and motion never blocks math; sheet/error animation
  names and durations; **reduced motion** removes entrances, shake and press scale while
  keeping pressed colour feedback and correct math; theme switching suppresses
  transitions then restores them, survives rapid switching and reload; stored theme is
  applied by `theme-init.js` **before the app bundle loads** (delayed-bundle test);
  **sound never autoplays** and creates exactly one `AudioContext` after opting in.

### Browser matrix

| Engine                     | Where                                                                                                                   | Result                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Chromium (Playwright 1.66) | Local                                                                                                                   | **38 passed**                                                                   |
| Firefox (Playwright 1.66)  | Local                                                                                                                   | **36 passed, 2 skipped** (synthetic clipboard paste unsupported by the engine)  |
| WebKit (Playwright 1.66)   | CI `verify` workflow (`npx playwright install --with-deps webkit`); host libraries unavailable locally (require `sudo`) | Executed on every pull request and `main` push; see Actions for the release run |

**Mobile viewport emulation is not physical device testing.** The layout suite emulates
iPhone viewports; it cannot exercise iOS safe areas, Safari chrome collapse, WebKit
service-worker eviction or real touch. Physical iPhone acceptance is an owner step
(`docs/Release.md`). Nothing in this repository claims tier 3/4 verification.

## Design evidence artefacts

- `scripts/capture-screenshots.mjs [outDir] [baseURL]` — deterministic capture of nine
  views (standard dark/light, scientific dark/light, history, settings, desktop, small
  iPhone, landscape) at 2× density from a fresh context. `docs/screenshots/` holds the
  current release; `docs/screenshots/v0.1.0/` is the previous baseline.
- `scripts/capture-interactions.mjs [outDir] [baseURL]` — short WebM recordings in
  `docs/media/`: keypad and sheets, theme switching, validation feedback, reduced
  motion.
- Pixel comparison of the v0.1.0 and v0.1.1 captures: standard dark/light, scientific
  dark/light, desktop, small iPhone, landscape and settings are **0.0000% changed**;
  history differs only in the rendered timestamp text (0.14% of pixels). The static
  design identity is unchanged.
- `tests/motion.test.ts` and `e2e/motion.spec.ts` are the deterministic replacement for
  subjective "does motion feel right" claims; the recordings remain review artefacts.

## Production PWA verification (`node scripts/verify.mjs`)

Runs automatically at the end of `npm run check`. It asserts:

- Manifest: name, scope, standalone, orientation `any`, categories, 192 + 512 maskable
  icons, valid theme/background colours.
- `index.html`: manifest link, theme-color, Apple standalone meta, `viewport-fit=cover`,
  apple-touch-icon, font preload, module script, startup `theme-init.js` in `<head>`,
  no remote URLs.
- `theme-init.js`: resolves stored and system theme, stays local.
- Service worker: version format `opencalc-v<version>-<hash>`, `skipWaiting` and
  `clients.claim`, every required file (including `/theme-init.js`) and every
  `.woff2`/`.js`/`.css` asset precached (20 files).
- Bundle hygiene: no CDN references, no remote CSS URLs, no `eval(`, GPL-3.0-only +
  dependency MIT + decimal.js text in `licenses.txt`.
- **Simulated lifecycle in a VM**: install precaches without claiming; activate claims
  and deletes only old `opencalc-*` caches; cached shell serves `/` → `/index.html` and
  the manifest while offline; cross-origin, POST and unknown paths are not intercepted.

## Live production verification

Verified for **v0.1.0** after deployment (2027-01-01): fresh unauthenticated browser
loaded the production URL with HTTP 200, CSP/security headers, service worker claimed,
`2 + 3 = 5`, `200 + 10% = 220`, offline reload `6 × 7 = 42`, manifest standalone with
192/512 icons, all requests same-origin, zero console errors; preview deployments
redirected (302) to Vercel Authentication.

Verified for **v0.1.1** after PR #3 merged (2027-01-01, production deployment built
from `2f64283`): HTTP 200 with CSP/security headers; service worker
`opencalc-v0.1.1-9edb13dbccda9596` controlling the page; `/theme-init.js` served 200;
`2 + 3 = 5` and `200 + 10% = 220`; key transition computed as `scale, background-color`
over `0.15s, 0.05s`; validation error animation `result-shake` `0.36s`; offline reload
`6 × 7 = 42`; zero `AudioContext` instances before opting into sound; manifest standalone
with 192/512 icons; all requests same-origin; zero console errors.

## Manual verification performed for v0.1.1 (2026-01-01, local)

- Screenshots inspected before and after for all nine views; static views pixel-identical
  to v0.1.0 (see pixel comparison above).
- Interaction recordings reviewed against the expected sequences (keypad/sheets, theme
  switching, error shake, reduced motion).
- Layout metrics unchanged: standard keypad fits without scrolling at 375×667 and above;
  scientific pad fits 390×844 and above; every key ≥ 44 px at all nine viewports.
- Chromium and Firefox end-to-end suites pass (tier 2); WebKit runs in CI.

### Closure domain verification (2027-01-01)

After `calc.kovina.org` was attached to the existing Vercel project (Cloudflare DNS-only
CNAME → `cname.vercel-dns.com`), a fresh logged-out browser verified the canonical URL:
HTTPS HTTP/2 200 with CSP, HSTS, Permissions-Policy, Referrer-Policy, nosniff and
X-Frame-Options; HTTP 308 → HTTPS; Let's Encrypt certificate `CN=calc.kovina.org`
(2027-01-01 → 2027-04-01); service worker scope `https://calc.kovina.org/`, script
`https://calc.kovina.org/sw.js`, cache `opencalc-v0.1.1-9edb13dbccda9596`; initial theme
resolved by `theme-init.js`; `2 + 3 = 5`; `200 + 10% = 220`; offline reload
`6 × 7 = 42`; manifest standalone with `/192.png` and `/512.png` returning 200; every
request to `https://calc.kovina.org`; zero console errors. `opencalc-nine.vercel.app`
continues to serve the same project as the non-canonical Vercel default alias.

## What is not automated

- Physical iPhone instalment, safe-area edges, on-device performance, VoiceOver.
- Lighthouse/Web Vitals scores (no CI browser-performance gate; bundle budget is enforced
  in `scripts/shell.mjs`: current build **196,170 gzip bytes** excluding `sw.js`, budget
  200,000).
- RTL or localisation (English only).
- Real touch-hardware latency (runtime `:active` timing is asserted in emulation only).
