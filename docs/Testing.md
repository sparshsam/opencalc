# Testing and quality assurance

## Automated layers

```
npm run check   # format → lint → typecheck → contrast → vitest → build → PWA verify
npm run e2e     # Playwright against the production build (vite preview)
```

### Unit and property tests (`npm test`, Vitest 5)

| File                              |             Tests | Covers                                                                                                                                                                                                            |
| --------------------------------- | ----------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/engine.test.ts`            |                44 | Decimal arithmetic, precedence, percentages, functions, notation, errors, token streams                                                                                                                           |
| `tests/reference.test.ts`         |                81 | Independent Python 50-digit reference values + exact trigonometric landmarks + tangent poles + large magnitudes                                                                                                   |
| `tests/engine.properties.test.ts` | 9 property suites | fast-check with hundreds of generated cases: exact BigInt addition/multiplication, subtraction identity, division round-trip, precedence identities, percentage identities, display round-trip                    |
| `tests/calculator.test.ts`        |                42 | Reducer rules: entry, operators, equals/repeat, percentages, parentheses, sign, backspace/clear, scientific keys, memory, paste/insert, modes, feedback events, token rendering                                   |
| `tests/audit.test.ts`             |                22 | Takeover audit regressions: exact cancellation, noise suppression, small results, notation consistency, precision reuse, angle boundaries, domain errors, malformed input, resource bounds, keypad function scope |
| `tests/ui.test.tsx`               |                12 | jsdom + Testing Library: rendering, keypad flows, live preview, keyboard, burst key events, errors, memory, scientific mode, copy, history actions, settings/reset, capability gating, corrupt/blocked storage    |

**Total: 211 passing tests in 6 files.** (The Hermes handover baseline was 176 in the
first four files; the takeover added 22 audit and 13 UI tests.)

`node scripts/contrast.mjs` verifies **36 WCAG contrast pairs** across both themes.

### End-to-end (`npm run e2e`, Playwright 1.66)

`e2e/calculator.spec.ts` — standard calculator flows, contextual percentages, repeated
equals, parentheses, sign/backspace/C/AC, errors and recovery, adaptive preview,
memory, copy; scientific functions, angle units, second functions and scientific
notation; history reuse/restore/delete/clear; settings theme/number-format/angle/reset;
haptics toggle honesty.

`e2e/pwa.spec.ts` — keyboard and numeric-keypad input, clipboard paste (skipped where
the engine cannot construct synthetic clipboard data), persistence across reloads,
history-persistence opt-out, **offline startup and offline calculation** after the
first load with the service worker active, production metadata (manifest, icons, SW,
licences).

`e2e/layout.spec.ts` — nine viewports (320×568 → 1280×800 plus landscape) assert no
horizontal overflow, ≥ 44 px targets for every key and "fits without scrolling" where
applicable; light/dark theme application; accessible names for every control; polite
live region; native dialog focus trap and focus restoration on Escape; screenshot
capture (local Chromium only).

**Total: 64 e2e tests** across three browser projects; screenshots are skipped in CI.

### Browser matrix actually executed

| Engine   | Where                                                                                                                                                                                      | Result                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Chromium | Local (Playwright 1.66, Chromium build installed)                                                                                                                                          | **32/32 passed** including screenshots                                            |
| Firefox  | Local (Playwright Firefox 1589)                                                                                                                                                            | **29 passed, 3 skipped** (2 synthetic-paste tests; screenshots are Chromium-only) |
| WebKit   | Configured for CI — **could not launch locally**: the host lacks `libevent-2.1-7t64`, `libgstreamer-plugins-bad1.0-0`, `libavif16` and `sudo` requires a password on the authoring machine | Verified in CI (`npx playwright install --with-deps webkit`)                      |

**Mobile viewport emulation is not physical device testing.** The layout suite emulates
iPhone viewports with device-scale factors; it cannot exercise iOS safe areas, Safari's
address bar collapse, WebKit's service-worker eviction or real touch feel. Physical
iPhone acceptance is an owner step (`docs/Release.md`).

## Production PWA verification (`node scripts/verify.mjs`)

Runs automatically at the end of `npm run check`. It asserts:

- Manifest: name, scope, standalone, orientation `any`, categories, 192 + 512 maskable
  icons, valid theme/background colours.
- `index.html`: manifest link, theme-color, Apple standalone meta, `viewport-fit=cover`,
  apple-touch-icon, font preload, module script, no remote URLs.
- Service worker: version format `opencalc-v<version>-<hash>`, `skipWaiting` and
  `clients.claim`, every required file and every `.woff2`/`.js`/`.css` asset precached.
- Bundle hygiene: no CDN references, no remote CSS URLs, no `eval(`, MIT + decimal.js
  text in `licenses.txt`.
- **Simulated lifecycle in a VM**: install precaches without claiming; activate claims
  and deletes only old `opencalc-*` caches; cached shell serves `/` → `/index.html` and
  the manifest while offline; cross-origin, POST and unknown paths are not intercepted.

## Manual verification performed during the takeover (2026-01-01)

- Screenshots inspected for standard dark/light, scientific dark/light, history,
  settings and desktop (kept in `docs/screenshots/`). Two visual defects found and fixed
  during this pass: operator spacing collapsed by flex layout, and the scientific pad
  shrinking under the keypad.
- Numeric layout metrics: standard keypad fits without scrolling at 375×667, 390×844,
  393×852, 430×932, 360×800, 768×1024, 1280×800; scientific pad fits 390×844 and above.

## Live production verification (2027-01-01)

After the `v0.1.0` production deployment became Ready, a fresh unauthenticated browser
context loaded https://opencalc-nine.vercel.app/: HTTP 200 with CSP, Permissions-Policy,
Referrer-Policy, X-Frame-Options and HSTS headers applied; service worker registered and
claimed the page; `2 + 3 = 5` and `200 + 10% = 220` evaluated; with the context set
offline a reload started the app from cache and `6 × 7 = 42` still calculated; the
manifest served standalone display with 192/512 icons; every network request went to
`https://opencalc-nine.vercel.app` only; zero console errors. The deployment
(`dpl_BXdMnBBLDMV4iCM92aPpc99oAtLg`) records `githubCommitSha`
`419fb86760747b6043e68a8e815727c969c4be7d` on `main`. Preview deployments redirect
(302) to Vercel Authentication; production is public.

## What is not automated

- Physical iPhone instalment, safe-area edges, on-device performance and VoiceOver.
- Lighthouse/Web Vitals scores (no CI browser-performance gate; bundle budget is enforced
  in `scripts/shell.mjs`: currently 194,682 gzip bytes excluding `sw.js`, budget 200,000).
- RTL or localisation (English only).
