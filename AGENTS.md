# OpenCalc by Kovina · engineering handover

**Mathematics, beautifully simplified.** OpenCalc is a free, open-source, private,
local-first, offline-capable calculator for the web — iPhone home screen first. No
accounts, analytics, advertising, telemetry, remote fonts, remote calculations or paid
infrastructure. MIT licensed. Read the Kovina standards before work
(`https://github.com/sparshsam/kovina/tree/main/standards`) and verify
privacy/security/accessibility/brand/PWA/design requirements independently. **Keep this
file byte-identical to `CLAUDE.md`.**

## Current state — v0.1.1 design refinement

- **Version:** `0.1.1` (package.json, tag `v0.1.1`), GitHub release
  https://github.com/sparshsam/opencalc/releases/tag/v0.1.1. v0.1.0 release/tag at
  `33cbe39` is preserved untouched.
- **Production:** https://opencalc-nine.vercel.app/ — Vercel project `opencalc`
  (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`), team `sparsh-sams-projects`
  (`team_yo1pKJ2giOUXt73HlPnKbkjb`), Git-linked to `github/sparshsam/opencalc`,
  production branch `main`, framework Vite, install `npm ci`, build `npm run build`,
  output `dist`, Node 26.x. Vercel Authentication applies to **preview deployments
  only**; production is public. No environment variables, functions or databases.
- **Custom domain:** **not configured.** `calc.kovina.org` is reserved for after owner
  review. Do not modify DNS, Cloudflare or unrelated Vercel projects.
- **Owner acceptance:** the owner approved v0.1.0's appearance/experience in desktop and
  iPhone browsers. Physical-device checklist verification for v0.1.1 is **pending the
  owner** (`docs/Release.md`). Never report device tiers as passed from emulation.
- **History:** `a906825` recovered Hermes baseline → `a47ef73` engine audit → `13d9e44`
  UI → `d219ef5` PWA → `c78099a` docs/CI → concurrency/test fixes → PR #1 merge
  `419fb86` → PR #2 merge `33cbe39` = **v0.1.0**. v0.1.1 refinement followed in its own
  PR on `feat/v0.1.1-design-refinement`. Nothing recovered was discarded.

## Kovina design standards (v0.1.1 basis — ongoing maintenance, not one-time work)

- **Published canonical:** `sparshsam/kovina` `origin/main` (`39670fd`) = standards
  **v1.2.0**. Formal compliance is claimed only against this published baseline.
- **Unpublished draft used as design brief:** local worktree branch
  `standards/design-experience-1.3` (`6109b79`) = **v1.3.0 draft** (explicitly
  unreleased, not on origin): `EXPERIENCE_STANDARD.md` (Form, Motion, Material, Touch,
  Sound, Presence, Access, Performance + acceptance criteria EXP-A1–A22),
  `MOTION_INTERACTION_STANDARD.md`, `EXPERIENCE_GOVERNANCE.md`,
  `EXPERIENCE_REGRESSION_TESTING.md`, `PWA_STANDARD.md` §13, `ACCESSIBILITY_STANDARD.md`
  §8, `PERFORMANCE_STANDARD.md` §4. **Do not claim formal v1.3.0 compliance while it is
  unpublished**, and never modify the central standards repository.
- **Records in this repo:** `docs/Compliance.md` (compliance matrix, prohibitions scan,
  N/A list, exceptions, pending tiers), `docs/experience/direction.md` (experience
  direction, token table, palette adjustments), `docs/experience/acceptance-2027-01.md`
  (acceptance record with tier honesty), `.kovina/experience.json` (adoption level
  **L1**, not L2 — physical-device and owner tiers are unavailable).
- **Recorded exceptions:** EXC-001 brand charcoal `#0e100f` instead of true black
  (PWA_STANDARD permits per-app brand dark; owner accepted); EXC-002 accent value
  adapts per theme for WCAG AA; EXC-003 `--motion-error: 360ms` + `--motion-ease-linear`
  for EXP-MD3. New exceptions must be recorded in `docs/Compliance.md` and the direction.

## Status of functionality

**Implemented and verified by automated tests**

- Decimal engine (`src/engine/`): decimal.js 10.6.0, 34-digit working precision,
  15-digit display rounding, ROUND_HALF_UP, contextual percentages, precedence,
  right-associative powers, implicit multiplication, deg/rad, factorial (≤ 1000), roots,
  modulo, typed domain errors, scientific notation thresholds, repeated equals,
  first-order rounding-error propagation, bounded input. **Unchanged in v0.1.1.**
- Pure reducer (`src/state/calculator.ts`, 40+ rules), bounded validated history
  (200 entries), field-validated settings. Persistence architecture unchanged.
- Platform adapters (`src/platform/`): capability detection, feedback (vibration where
  genuinely supported; opt-in synthesized Web Audio clicks that are now monophonic),
  clipboard with fallback, localStorage with in-memory fallback, versioned service-worker
  watcher.
- UI (`src/ui/`): Display (adaptive result, validation pulse remount), standard keypad,
  portrait scientific pad, memory strip, History and Settings sheets (native `<dialog>`,
  install guidance hidden when standalone), App shell with synchronous calc/settings refs,
  inline SVG icons, superscript expression renderer.
- Motion/design layer (v0.1.1): canonical tokens in `src/styles/tokens.css`; 0.97 press
  scale on every control; sheet/banner entrances from 0.97 scale + opacity 0; 360 ms
  validation shake for rejected submissions only; `.theme-switching` transition
  suppression at paint boundary; startup `public/theme-init.js` (no theme flash);
  reduced-motion removal of entrances/shake/scale; `prefers-contrast: more` and
  `prefers-reduced-transparency: reduce` progressive palettes.
- PWA: manifest, generated icons, standalone meta, safe-area viewport, font preload,
  versioned service worker (`opencalc-v<version>-<hash>`) precaching 20 files including
  `/theme-init.js`, offline startup, cache cleanup, update-ready banner (never
  auto-reloads), `scripts/verify.mjs` VM-simulated lifecycle + bundle hygiene.
- Tooling: Prettier, ESLint 10 flat config + typescript-eslint + react-hooks, strict
  TypeScript 6.0.3, Vitest 5, fast-check 5, Playwright 1.66, contrast script,
  `scripts/capture-screenshots.mjs`, `scripts/capture-interactions.mjs`.

**Verified results (2027-01-01, v0.1.1 pre-release)**

- `npm run check` green: format, lint, typecheck, **72 contrast checks** (18 pair
  definitions × 4 palettes), **236 Vitest tests** in 9 files (44 engine, 81 independent
  reference, 9 property suites, 42 reducer, 22 audit, 16 UI, 12 motion, 3 theme-init,
  7 feedback), production build (**196,138 gzip bytes** excluding `sw.js`, budget
  200,000; v0.1.0 was 194,682 reported / 194,756 local), PWA verification.
- `npm run e2e` locally: **Chromium 38/38**, **Firefox 36 passed / 2 skipped**
  (synthetic clipboard paste unsupported by the engine). CI `verify` on PR #3
  (Chromium + Firefox + WebKit): **112 passed, 2 expected skips, 0 flaky**.
- Live production v0.1.1 (deployment from `2f64283`) verified in a fresh logged-out
  browser: HTTP 200 + security headers, SW `opencalc-v0.1.1-9edb13dbccda9596`,
  `/theme-init.js` 200, `2 + 3 = 5`, `200 + 10% = 220`, `0.15s/0.05s` press transition,
  `result-shake` `0.36s`, offline `6 × 7 = 42`, zero AudioContexts before opt-in,
  same-origin requests only, zero console errors.
- `npm audit`: 0 vulnerabilities. Dependency set unchanged; no animation library.
- Static screenshots pixel-identical to v0.1.0 (0.0000% changed for standard
  dark/light, scientific dark/light, desktop, small iPhone, landscape, settings; history
  differs only in timestamp text, 0.14%).
- Layout: no horizontal overflow 320×568 → 1280×800; every key ≥ 44 px; standard keypad
  fits without scrolling at 375×667+; scientific pad fits 390×844+.

**Verified only in CI (not locally)**

- WebKit: Playwright WebKit cannot launch on the authoring machine (system libraries
  require a `sudo` password). CI installs chromium/firefox/webkit with `--with-deps`
  and runs all three projects on every PR and `main` push.

**Pending owner verification**

- Physical iPhone acceptance of v0.1.1: install guidance hidden when installed, press
  feel, sheet entrance, error shake, reduced-motion behaviour, sound limiter, no theme
  flash, offline relaunch, VoiceOver. Checklist in `docs/Release.md`. These remain tier
  3/4 unavailable in `.kovina/experience.json` (L1).

**Deferred / not implemented**

- Custom domain `calc.kovina.org`; localisation/RTL (English only); native platform
  wrappers (boundaries exist, no scaffolds); Lighthouse/Web Vitals CI gate.
- Not-applicable design requirements deliberately not added as features: multi-step
  directional navigation, accordions/interpolate-size, custom tooltip system,
  drag/flick/carousel gestures, procedural texture.

## Architecture rules

- `src/engine/` has no React, DOM, browser or storage dependencies. Do not modify
  engine, precision strategy, reducer semantics or persistence without a genuine defect
  and a regression test.
- `src/state/` is pure. **Never duplicate state logic in React components.** Components
  dispatch `CalcKey`s through `press()` and react to semantic `FeedbackEvent`s.
- `src/platform/` owns every browser capability boundary.
- `src/ui/` renders; `src/styles/` is the single design system.
- Never use `eval()` or dynamic execution for user expressions; tokens are data.
- All arithmetic uses decimal.js; never JavaScript floating point for results.
- **Motion tokens:** `src/styles/tokens.css` declares `--motion-*` once; component CSS
  must reference names only (no literal ms/s or easing curves). `tests/motion.test.ts`
  enforces this and the reduced-motion branch. Runtime `:active` timing uses `scale`
  0.97 over 150 ms ease-out; entrances start at 0.97 scale + opacity 0.
- **Theme switching:** route every palette change through `applyResolvedTheme` (adds
  `.theme-switching`, sets `data-theme`/meta, removes class after next paint with a
  generation guard). `public/theme-init.js` applies the initial theme before paint; keep
  it external (`script-src 'self'`) and listed in `verify.mjs`.
- **Validation feedback:** shake only on explicit rejected submission (error event from
  equals/paste); never on incomplete typing or previews. Keep the remount pulse and the
  persistent message; reduced motion removes the animation and translate.
- **Sound:** off by default, lazy AudioContext in user gesture, synthesized only,
  monophonic limiter (previous voice released ~12 ms).

## Mathematical correctness requirements (see docs/Engine.md)

- Internal 34 significant digits, ROUND_HALF_UP; display 15 digits ROUND_HALF_UP;
  trailing zeros trimmed; `−` typographic minus in display, ASCII `-` in `plain`;
  scientific notation at exponent ≥ 21 or ≤ −7.
- Contextual percentages: `A ± B% = A ± A·B/100`; `A × B% = A·B/100`;
  `A ÷ B% = A ÷ (B/100)`; bare `B% = B/100`.
- Rounding-error propagation: exact operands whose operation needs no rounding carry
  zero error (`1e33 + 1 − 1e33 = 1`); inexact results within their bound normalise to 0
  (`1 ÷ 3 × 3 − 1 = 0`); never suppress legitimate small results (`1 ÷ 10^30 = 1e-30`,
  `sin(1e-20)` preserved). `tests/audit.test.ts` guards these.
- Function keys insert `fn` **and** a real `lparen` token so display and parse agree;
  `fn` renders its name only. `tests/audit.test.ts` guards keypad function scope.
- Reused answers/history/copies use the 15-digit rounded `plain` — explicit policy.
- Errors have stable codes (`syntax`, `division-by-zero`, `domain`, `factorial-domain`,
  `too-large`, `too-long`, `empty`) and plain-language messages.
- Bounds: 512 chars, 256 tokens, depth 64, 16 input digits, factorial ≤ 1000.
- New engine behaviour requires regression tests, property tests where identities apply,
  and documentation in `docs/Engine.md`.

## Design-system conventions (see docs/Design.md, docs/Compliance.md)

- `src/styles/tokens.css`: dark-first defaults plus designed light palette; motion
  tokens; preference palettes. Every colour pair verified by `scripts/contrast.mjs`
  (72 checks across base + increased-contrast dark/light). Add new colours to the script.
- Self-hosted Geist (UI) and Geist Mono (tabular numerals). Glyphs missing from Geist
  (∛, ⁻, ʸ) rendered with HTML superscripts and readable aria-labels.
- Touch targets ≥ 44 px; standard keypad fits typical iPhone portraits without
  scrolling; scientific pad reachable in portrait without rotation.
- Restrained motion and press states; `prefers-reduced-motion` removes entrances, shake,
  scale and travel while keeping colour feedback and all mathematics. No glassmorphism,
  gradients or Apple-clone styling. No animation library; no permanent `will-change`.
- `white-space: pre` on the expression line preserves operator spacing.
- Design evidence is scripted: `npm run screenshots`, `npm run recordings` against
  `npm run preview`; keep `docs/screenshots/v0.1.0/` as the historical baseline and
  refresh `docs/screenshots/` + `docs/media/` on visual changes.

## Platform priorities and haptic boundaries (see docs/Platform.md)

1. iPhone-first installable PWA (primary product).
2. Responsive browser app (keyboard, desktop frame).
3. Reusable engine/state/adapter boundaries for future native apps.

Haptics: Vibration API only where it genuinely exists (Android Chromium). **iPhone
Safari and installed iOS PWAs expose no vibration API — never claim native iPhone
haptics.** On iPhone feedback is immediate visual press states plus optional synthesized
clicks (Web Audio, off by default, gesture-unlocked, monophonic). Settings shows an
explanatory note instead of a toggle when vibration is unavailable.
`src/platform/feedback.ts` is the adapter seam for future native iOS haptics.

## PWA lifecycle and storage (see docs/Deployment.md, docs/Platform.md)

- `theme-init.js` runs in `<head>` before the bundle; `scripts/shell.mjs` preloads Latin
  fonts, compiles `scripts/sw.js` into `opencalc-v<version>-<hash>`, precaches every
  built file (20 in v0.1.1), enforces the 200,000 gzip-byte shell budget.
- Worker calls `skipWaiting()` on install and `clients.claim()` on activation, deletes
  only old `opencalc-*` caches. The page shows an **Update ready** banner; **never
  auto-reload** — an unfinished calculation must not be discarded.
- `localStorage` keys: `opencalc.settings.v1`, `opencalc.history.v1`,
  `opencalc.memory.v1`. Reads validated field by field; malformed data repaired; blocked
  storage falls back to memory and is disclosed in Settings. History optional and bounded
  to 200. Calculations never leave the device.
- Install guidance appears in Settings only when not running standalone (`EXP-W22`).
- `verify.mjs` proves manifest/metadata/hygiene/theme-init and executes the worker in a
  VM (install → activate → offline fetch → cache cleanup).

## Verification commands

```
npm ci                # install exactly from the lockfile (Node >= 24)
npm run format:check  # Prettier
npm run lint          # ESLint 10 flat config
npm run typecheck     # tsc --noEmit (strict)
npm run contrast      # 72 WCAG checks (18 pairs × 4 palettes)
npm test              # Vitest: engine, audit, property, reference, reducer, UI, motion, theme-init, feedback
npm run build         # tsc + vite build + shell.mjs (SW + budget)
npm run verify        # production build PWA/offline verification
npm run check         # format, lint, typecheck, contrast, test, build, verify
npm run e2e           # Playwright against the production build (3 browser projects)
npm run icons         # regenerate PWA icons
npm run screenshots   # capture docs/screenshots set (needs npm run preview on :4173)
npm run recordings    # capture docs/media interaction clips
```

Testing expectations: bug fixes get regression tests; engine behaviour in `tests/`;
UI/design behaviour in `tests/ui.test.tsx`, `tests/motion.test.ts`,
`tests/theme-init.test.ts`, `tests/feedback.test.ts`; end-to-end, offline, layout,
accessibility and motion in `e2e/`. See `docs/Testing.md` for exact counts and the
emulation-vs-device distinction.

## GitHub governance and release

- Repository `https://github.com/sparshsam/opencalc`, default branch `main`, MIT.
- CI `.github/workflows/ci.yml`, job **`verify`**: pinned checkout
  (`persist-credentials: false`), Node 24, `npm ci`, `npm run check`, Playwright browsers
  (chromium/firefox/webkit), `npm run e2e`, `npm audit --audit-level=moderate`.
  Permissions `contents: read`.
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

- Physical iPhone acceptance pending owner for v0.1.1; WebKit verified in CI only.
- Kovina v1.3.0 design standards are unpublished; adoption recorded as **L1**, not L2,
  because device and owner verification tiers are unavailable. Formal v1.3.0 compliance
  is not claimed.
- No custom domain yet (`calc.kovina.org` pending owner review).
- `(-8)^(1/3)` is a domain error by design (use `3 ʸ√ -8`); `0^0 = 1`; `mod` truncates
  toward zero; values below `1e-3200` normalise to zero.
- Reused answers are 15-digit rounded values, not full 34-digit precision.
- Scientific mode scrolls slightly on very small screens (≤ 375 × 667).
- English only; no RTL.
- Tooltips are native browser `title` hints only (no custom tooltip system).
- TypeScript pinned at 6.0.3 (typescript-eslint 8 compatibility); TypeScript 7 is
  available but not adopted without cause. No animation library is used or needed.
- No native wrappers; no Lighthouse CI gate.

## Future roadmap (see docs/Roadmap.md)

Owner acceptance and fixes (v0.1.x); then only with authorisation: custom domain,
localisation, history search, native platform wrappers reusing the engine/state/adapters.
Keep the design standards (Form, Motion, Material, Touch, Sound, Presence, Access,
Performance) as ongoing maintenance requirements in every future change.

## Five-star hotel management expectations

- **Front of house:** polished, welcoming, intuitive, consistent interface; inspect real
  screenshots and recordings before accepting visual work.
- **Engineering:** reliable architecture, mathematical accuracy, clean abstractions,
  recoverable releases.
- **Housekeeping:** no dead code, temp files, redundant assets or unused dependencies.
- **Guest safety:** privacy, accessibility, calculation integrity, predictable errors.
- **Service continuity:** offline operation, safe updates, stable deployment, documented
  recovery.
- **Management handover:** documentation accurate enough for any competent future agent.

A feature is complete only when it works reliably, has appropriate verification and is
maintainable. New work should start by reading this file, `docs/Architecture.md`,
`docs/Engine.md`, `docs/Design.md`, `docs/Compliance.md`, `docs/Testing.md` and
`docs/PROGRESS.md` (history), then running `npm run check`.
