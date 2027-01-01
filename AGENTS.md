# OpenCalc by Kovina · engineering handover

**Mathematics, beautifully simplified.** OpenCalc is a free, open-source, private,
local-first, offline-capable calculator for the web — iPhone home screen first. No
accounts, analytics, advertising, telemetry, remote fonts, remote calculations or paid
infrastructure. MIT licensed. Read the Kovina standards before work
(`https://github.com/sparshsam/kovina/tree/main/standards`) and verify
privacy/security/accessibility/brand/PWA requirements independently. **Keep this file
byte-identical to `CLAUDE.md`.**

## Current state — v0.1.0 release

- **Version:** `0.1.0` (package.json, tag `v0.1.0`), GitHub release
  https://github.com/sparshsam/opencalc/releases/tag/v0.1.0.
- **Production:** https://opencalc-nine.vercel.app/ — Vercel project `opencalc`
  (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`), team `sparsh-sams-projects`
  (`team_yo1pKJ2giOUXt73HlPnKbkjb`), Git-linked to `github/sparshsam/opencalc`,
  production branch `main`, framework Vite, install `npm ci`, build `npm run build`,
  output `dist`, Node 26.x. Vercel Authentication applies to **preview deployments
  only**; production is public. No environment variables, functions or databases.
- **Custom domain:** **not configured.** `calc.kovina.org` is reserved for after owner
  review. Do not modify DNS, Cloudflare or unrelated Vercel projects.
- **Owner acceptance:** physical iPhone testing has **not** been performed by the
  engineering session. It is a pending owner check (checklist in `docs/Release.md`).
- **Recovered Hermes work** is preserved in history: `a906825` (checkpoint),
  `a47ef73` (engine audit fixes), `13d9e44` (UI), `d219ef5` (PWA infrastructure), followed
  by documentation/governance commits. Nothing recovered was discarded.

## Status of functionality

**Implemented and verified by automated tests**

- Decimal engine (`src/engine/`): decimal.js 10.6.0, 34-digit working precision,
  15-digit display rounding, ROUND_HALF_UP, contextual percentages, precedence,
  right-associative powers, implicit multiplication, deg/rad, factorial (≤ 1000), roots,
  modulo, typed domain errors, scientific notation thresholds, repeated equals,
  first-order rounding-error propagation, bounded input.
- Pure reducer (`src/state/calculator.ts`, 40+ rules), bounded validated history
  (200 entries), field-validated settings.
- Platform adapters (`src/platform/`): capability detection, feedback (vibration where
  genuinely supported; opt-in synthesised Web Audio clicks), clipboard with fallback,
  localStorage with in-memory fallback, versioned service-worker watcher.
- Complete UI (`src/ui/`): Display, standard keypad, scientific pad (portrait), memory
  strip, History and Settings sheets (native `<dialog>`), App shell, inline SVG icons,
  superscript expression renderer.
- PWA: manifest, generated icons (192/512/Apple/favicon/ICO/Windows tile), standalone
  meta, safe-area viewport, font preload, versioned service worker
  (`opencalc-v<version>-<hash>`) precaching 19 files, offline startup, cache cleanup,
  update-ready banner (never auto-reloads), `scripts/verify.mjs` VM-simulated lifecycle.
- Tooling: Prettier, ESLint 10 flat config + typescript-eslint + react-hooks, strict
  TypeScript 6.0.3, Vitest 5, fast-check 5, Playwright 1.66, contrast script.

**Verified results (2026-01-01)**

- `npm run check` green: format, lint, typecheck, contrast 36/36, **211 Vitest tests**
  (44 engine, 81 independent reference, 9 property suites, 42 reducer, 22 audit,
  13 UI), production build (194,682 gzip bytes excluding `sw.js`, budget 200,000),
  PWA verification.
- `npm run e2e`: Chromium **32/32**, Firefox **29 passed / 3 skipped** (2 synthetic
  clipboard-paste tests unsupported by the engine; screenshots are Chromium-only).
- `npm audit`: 0 vulnerabilities. Dependency licences: MIT/ISC/BSD/Apache-2.0/MPL-2.0/
  OFL-1.1; bundled texts in `public/licenses.txt`.
- Layout measured in e2e: no horizontal overflow 320×568 → 1280×800; every key ≥ 44 px;
  standard keypad fits without scrolling at 375×667 and above; scientific pad fits
  390×844 and above (smaller screens scroll).

**Verified only in CI (not locally)**

- WebKit: Playwright WebKit could not launch on the authoring machine (missing system
  libraries requiring a `sudo` password). The CI workflow installs
  chromium/firefox/webkit with `--with-deps` and runs all three.

**Pending owner verification**

- Physical iPhone: installation from Safari, safe areas/notch/Dynamic Island, real touch
  feel, VoiceOver, offline after force-quit, theme persistence. See `docs/Release.md`.

**Deferred / not implemented**

- Custom domain `calc.kovina.org`.
- Localisation / RTL (English only).
- Native platform wrappers (iOS, Android, Windows, macOS, Linux) — boundaries exist,
  no scaffold projects were created.
- Lighthouse/Web Vitals CI gate.

## Architecture rules

- `src/engine/` has no React, DOM, browser or storage dependencies.
- `src/state/` is pure. **Never duplicate state logic in React components.** Components
  dispatch `CalcKey`s through `press()` and react to the semantic `FeedbackEvent`s.
- `src/platform/` owns every browser capability boundary.
- `src/ui/` renders only. `src/styles/` is the single design system.
- Never use `eval()` or dynamic execution for user expressions; tokens are data.
- All arithmetic uses decimal.js; never JavaScript floating point for results.

## Mathematical correctness requirements (see docs/Engine.md)

- Internal 34 significant digits, ROUND_HALF_UP; display 15 digits ROUND_HALF_UP;
  trailing zeros trimmed; `−` typographic minus in display, ASCII `-` in `plain`;
  scientific notation at exponent ≥ 21 or ≤ −7.
- Contextual percentages: `A ± B% = A ± A·B/100`; `A × B% = A·B/100`;
  `A ÷ B% = A ÷ (B/100)`; bare `B% = B/100`.
- Rounding-error propagation: exact operands whose operation needs no rounding carry
  zero error (`1e33 + 1 − 1e33 = 1`); inexact results within their bound normalise to 0
  (`1 ÷ 3 × 3 − 1 = 0`); never suppress legitimate small results (`1 ÷ 10^30 = 1e-30`,
  `sin(1e-20)` preserved). Do not regress these — `tests/audit.test.ts` guards them.
- Function keys insert `fn` **and** a real `lparen` token so display and parse agree;
  `fn` renders its name only. `tests/audit.test.ts` guards keypad function scope.
- Reused answers/history/copies use the 15-digit rounded `plain` — explicit policy.
- Errors have stable codes (`syntax`, `division-by-zero`, `domain`, `factorial-domain`,
  `too-large`, `too-long`, `empty`) and plain messages.
- Bounds: 512 chars, 256 tokens, depth 64, 16 input digits, factorial ≤ 1000.
- New engine behaviour requires regression tests, property tests where identities apply,
  and documentation in `docs/Engine.md`.

## Design-system conventions (see docs/Design.md)

- `src/styles/tokens.css`: dark-first defaults plus a designed light palette. Every pair
  is verified by `scripts/contrast.mjs` (36 pairs, ≥ 4.5:1 text / ≥ 3:1 large). Add new
  colours to the script.
- Self-hosted Geist (UI) and Geist Mono (tabular numerals). Glyphs missing from Geist
  (∛, ⁻, ʸ) are rendered with HTML superscripts and readable aria-labels.
- Touch targets ≥ 44 px. Standard keypad fits typical iPhone portraits without
  scrolling; scientific pad is reachable in portrait without rotation.
- Restrained motion and press states; reduced-motion removes transforms. No
  glassmorphism, gradients or Apple-clone styling.
- `white-space: pre` on the expression line preserves operator spacing.

## Platform priorities and haptic boundaries (see docs/Platform.md)

1. iPhone-first installable PWA (primary product).
2. Responsive browser app (keyboard, desktop frame).
3. Reusable engine/state/adapter boundaries for future native apps.

Haptics: Vibration API only where it genuinely exists (Android Chromium). **iPhone
Safari and installed iOS PWAs expose no vibration API — never claim native iPhone
haptics.** On iPhone the feedback is immediate visual press states plus optional
synthesised clicks (Web Audio, off by default, created in the user gesture). Settings
shows an explanatory note instead of a toggle when vibration is unavailable.
`src/platform/feedback.ts` is the adapter seam for future native iOS haptics.

## PWA lifecycle and storage (see docs/Deployment.md, docs/Platform.md)

- `scripts/shell.mjs` post-processes `dist/`: preloads the Latin fonts, compiles
  `scripts/sw.js` into `opencalc-v<version>-<hash>`, precaches every built file, enforces
  the 200,000 gzip-byte shell budget.
- The worker calls `skipWaiting()` on install and `clients.claim()` on activation, and
  deletes only old `opencalc-*` caches. The page listens for `controllerchange` and shows
  an **Update ready** banner; **never auto-reload** — an unfinished calculation must not
  be discarded.
- `localStorage` keys: `opencalc.settings.v1`, `opencalc.history.v1`,
  `opencalc.memory.v1`. Reads validated field by field; malformed data repaired; blocked
  storage falls back to memory and is disclosed in Settings. History optional and bounded
  to 200. Calculations never leave the device.
- `verify.mjs` proves manifest/metadata/hygiene and executes the worker in a VM
  (install → activate → offline fetch → cache cleanup).

## Verification commands

```
npm ci                # install exactly from the lockfile (Node >= 24)
npm run format:check  # Prettier
npm run lint          # ESLint 10 flat config
npm run typecheck     # tsc --noEmit (strict)
npm run contrast      # 36 WCAG contrast pairs
npm test              # Vitest: engine, audit, property, reference, reducer, UI
npm run build         # tsc + vite build + shell.mjs (SW + budget)
npm run verify        # production build PWA/offline verification
npm run check         # format, lint, typecheck, contrast, test, build, verify
npm run e2e           # Playwright against the production build
npm run icons         # regenerate PWA icons
```

Testing expectations: bug fixes get regression tests; engine behaviour gets tests in
`tests/`; UI interaction in `tests/ui.test.tsx`; end-to-end, offline, layout and
accessibility in `e2e/`. See `docs/Testing.md` for the exact browser matrix and the
distinction between emulation and physical-device testing.

## GitHub governance and release

- Repository `https://github.com/sparshsam/opencalc`, default branch `main`, MIT.
- CI `.github/workflows/ci.yml`, job **`verify`**: checkout (pinned SHA,
  `persist-credentials: false`), Node 24, `npm ci`, `npm run check`, Playwright browser
  install, `npm run e2e`, `npm audit --audit-level=moderate`. Permissions `contents: read`.
- Branch protection on `main`: required status check **`verify`** (strict), force
  pushes/deletions blocked, administrators enforced, **no required review count**
  (solo-maintainer configuration — do not add review requirements that lock out the
  owner). Do not leave `main` unprotected; if an authorised release needs relaxation,
  record it, relax only the blocking rule, complete the operation, restore immediately.
- Releases: update `CHANGELOG.md`, merge via PR with green CI, verify production
  corresponds to the release commit, create annotated tag `vX.Y.Z`, publish GitHub
  release. Never force-push or rewrite published history. Full checklist:
  `docs/Release.md`.
- Rollback: promote the previous production deployment in Vercel; see
  `docs/Deployment.md`.
- Repository security (verified 2027-01-01): private vulnerability reporting enabled,
  Dependabot alerts and security updates enabled, secret scanning and push protection
  enabled, Actions default workflow permissions read-only. GitHub plan restrictions:
  non-provider secret-scanning patterns and validity checks are not available.

## Known limitations and technical debt

- Physical iPhone acceptance pending owner; WebKit verified in CI only.
- No custom domain yet (`calc.kovina.org` pending owner review).
- `(-8)^(1/3)` is a domain error by design (use `3 ʸ√ -8`); `0^0 = 1`; `mod` truncates
  toward zero; values below `1e-3200` normalise to zero.
- Reused answers are 15-digit rounded values, not full 34-digit precision.
- Scientific mode scrolls slightly on very small screens (≤ 375 × 667).
- English only; no RTL.
- TypeScript pinned at 6.0.3 (typescript-eslint 8 compatibility); TypeScript 7 is
  available but not adopted without cause.
- No native wrappers; no Lighthouse CI gate.
- Vercel CLI installed locally is old (54.6.1); upgrading is recommended but not
  required for deployment.

## Future roadmap (see docs/Roadmap.md)

Owner acceptance and fixes (v0.1.x); then only with authorisation: custom domain,
localisation, history search, native platform wrappers reusing the engine/state/adapters.

## Five-star hotel management expectations

- **Front of house:** polished, welcoming, intuitive, consistent interface; inspect real
  screenshots before accepting visual work.
- **Engineering:** reliable architecture, mathematical accuracy, clean abstractions,
  recoverable releases.
- **Housekeeping:** no dead code, temp files, redundant assets or unused dependencies.
- **Guest safety:** privacy, accessibility, calculation integrity, predictable errors.
- **Service continuity:** offline operation, safe updates, stable deployment, documented
  recovery.
- **Management handover:** documentation accurate enough for any competent future agent.

A feature is complete only when it works reliably, has appropriate verification and is
maintainable. New work should start by reading this file, `docs/Architecture.md`,
`docs/Engine.md`, `docs/Design.md`, `docs/Testing.md` and `docs/PROGRESS.md` (history),
then running `npm run check`.
