# Changelog

All notable changes to OpenCalc are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.2] — 2027-01-01

Release closure: canonical production domain and stable-maintenance transition. No
design, mathematical, architectural or functional changes.

### Added

- **Canonical domain** `https://calc.kovina.org/` attached to the existing Vercel
  project `opencalc` (Cloudflare DNS-only CNAME → `cname.vercel-dns.com`; verified,
  Let's Encrypt certificate 2027-01-01 → 2027-04-01, HTTP 308 → HTTPS, HTTP/2 + TLS 1.3).
  Verified publicly with CSP/security headers, service worker scope
  `https://calc.kovina.org/`, cache `opencalc-v0.1.1-9edb13dbccda9596`, calculations,
  offline `6 × 7 = 42`, manifest/icons and same-origin-only requests with zero console
  errors.
- Canonical metadata in `index.html` (`rel="canonical"`, `og:url`) and a build check in
  `scripts/verify.mjs` that rejects any remote shell URL other than the canonical
  origin.

### Changed

- README, deployment, testing, security, platform, release, roadmap, compliance,
  experience and progress documentation now name `https://calc.kovina.org/` as the
  canonical production URL. `opencalc-nine.vercel.app` remains the non-canonical
  Vercel default alias.
- `CLAUDE.md` / `AGENTS.md` establish stable maintenance: feature development frozen
  until explicitly authorised; maintenance procedures, outstanding physical-iPhone
  checks and future priorities recorded.
- Re-checked Kovina standards publication: v1.3.0 is still unpublished on
  `sparshsam/kovina` origin; the published v1.2.0 / draft v1.3.0 distinction is
  retained and formal v1.3.0 compliance remains unclaimed.

### Verification

236 Vitest tests, 72 contrast checks, 0 vulnerabilities, CI `verify` across Chromium,
Firefox and WebKit, production verified on both `calc.kovina.org` and the Vercel
alias. Previous tags `v0.1.0` and `v0.1.1` are preserved.

## [0.1.1] — 2027-01-01

Kovina design-standards compliance and interaction refinement. The visual identity,
mathematical engine, precision policies, reducer semantics, persistence and feature set
of v0.1.0 are intentionally unchanged; static screenshots are pixel-identical.

### Added

- **Canonical motion token layer** in `src/styles/tokens.css` (instant/press/fast/
  standard/spatial/expressive/error durations, press/enter scales, enter/exit/standard/
  press/linear easings). Component CSS references tokens only; enforced by
  `tests/motion.test.ts`.
- **Tactile press system** — every key, icon button, memory key, text button, segment,
  switch, history row/action and banner action compresses to `scale: 0.97` over 150 ms
  ease-out with an immediate pressed surface colour.
- **Canonical entrances** — History/Settings sheets and the update banner enter from
  scale 0.97 and opacity 0 (never scale 0); no startup animation delays the calculator.
- **Validation shake (EXP-MD3)** — one 360 ms horizontal shake for explicitly rejected
  submissions (equals on an invalid calculation, rejected paste), with the error message
  and colour persisting without motion; incomplete typing and live previews never shake.
- **Transition-free theme switching** — `.theme-switching` suppresses transitions across
  the palette paint and restores them on the next frame (rapid-switch safe).
- **Startup theme script** (`public/theme-init.js`) — resolves stored/system theme before
  first paint, eliminating dark/light theme flash on launch; verified in the service worker
  precache and by a delayed-bundle browser test.
- **Reduced-motion contract** — entrances and shake removed, press scale and switch travel
  removed, durations collapsed; pressed colours, announcements and all mathematics remain.
- **Preference palettes** — `prefers-contrast: more` (verified by contrast checks) and
  `prefers-reduced-transparency: reduce` progressive adaptations.
- **Monophonic sound limiter** — the previous synthesized click is released in ~12 ms so
  rapid input never stacks into a chord; AudioContext remains lazy and gesture-unlocked,
  sound off by default.
- **Installed-mode install guidance rule (EXP-W22)** — Settings hides the install row once
  the app runs as an installed standalone PWA.
- **Regression coverage** — `tests/motion.test.ts` (12), `tests/theme-init.test.ts` (3),
  `tests/feedback.test.ts` (7), 3 new UI tests (validation pulse replay, theme-suppression
  recovery, installed guidance) and `e2e/motion.spec.ts` (7 browser tests incl. reduced
  motion, delayed-bundle startup theme and no-autoplay sound).
- **Design evidence tooling and records** — `scripts/capture-screenshots.mjs`,
  `scripts/capture-interactions.mjs`, baseline `docs/screenshots/v0.1.0/`, refreshed
  `docs/screenshots/`, recordings in `docs/media/`, `docs/Compliance.md`,
  `docs/experience/direction.md`, `docs/experience/acceptance-2027-01.md` and
  `.kovina/experience.json` (adoption level L1).

### Changed

- Contrast verification now checks 18 pair definitions across four palettes (base and
  increased-contrast dark/light) = 72 checks.
- Settings install hint adapts to the platform and is hidden when installed.
- Sheet entrance uses the spatial token with backward fill so no compositing layer
  lingers after the animation; switches animate with `translate`.

### Fixed

- Theme flash on startup when the stored/system theme differed from dark.
- Overlapping synthesized clicks during rapid input.
- Install guidance shown while already running the installed application.
- Non-canonical press scales (0.96/0.972) and slide-fade sheet entrance.

### Verification

236 Vitest tests (Chromium/Firefox local e2e: 38/36 passed, 2 engine skips; WebKit in
CI), 72 contrast checks, 0 npm vulnerabilities, shell 196,138 gzip bytes excluding
`sw.js` under the 200 kB budget. Physical iPhone acceptance and the unpublished v1.3.0
standards remain pending owner verification; formal v1.3.0 compliance is not claimed.

## [0.1.0] — 2027-01-01

First official release. Mathematics, beautifully simplified.

### Added

- **Installable offline PWA** — manifest, generated icon set, Apple touch icons,
  standalone display, versioned service worker (`opencalc-v0.1.0-<hash>`) precaching the
  complete shell, update-ready banner that never interrupts a calculation, and a
  browser-free verification script that simulates install/activate/offline fetch.
- **Standard calculator interface** — display with live preview and adaptive result
  sizing, standard keypad with full-width equals bar, memory strip (MC/MR/M+/M−/MS),
  copy result, clipboard paste.
- **Scientific keypad** available in portrait without rotation — squares, cubes, powers,
  roots, reciprocal, factorial, absolute value, ln/log, eˣ, ×10ˣ, sin/cos/tan with a
  second-function layer for inverse trigonometry, degree/radian switch, π, e, modulo.
- **History sheet** — restore expressions, reuse results, copy, delete entries, clear
  all, optional persistence.
- **Settings sheet** — System/Light/Dark appearance, honest haptic toggle (only where
  vibration exists), opt-in synthesised key sounds (off by default), angle unit, decimal
  separator, digit grouping, history persistence, clear offline cache, reset preferences,
  about and iPhone installation guidance.
- **Keyboard and accessibility** — physical keyboard and numeric keypad mapping, native
  `<dialog>` sheets with focus trap/restore, polite live-region announcements, 44 px
  targets, visible focus, reduced-motion support, accessible names for every control.
- **Design system** — dark-first tokens with a designed light palette, self-hosted Geist
  and Geist Mono, 36 verified WCAG contrast pairs, superscript rendering for glyphs
  missing from Geist.
- **Documentation** — README with screenshots, architecture, engine specification,
  design system, testing, platform compatibility, deployment, security, release process,
  roadmap, `CLAUDE.md` / `AGENTS.md`, contribution and security policies.
- **Governance** — GitHub Actions `verify` workflow (format, lint, typecheck, contrast,
  unit/property/UI tests, build, PWA verify, Playwright on three engines, audit),
  Dependabot, issue and pull-request templates, branch protection on `main`.
- **Production** — Vercel project `opencalc` Git-linked to `main` at
  https://calc.kovina.org/ with strict CSP and security headers.

### Recovered foundation (from the Hermes handover, verified and preserved)

- Decimal engine with 34-digit working precision, 15-digit display, contextual
  percentages, precedence/associativity, implicit multiplication, deg/rad, factorial,
  roots, modulo, domain errors, repeated equals and first-order rounding-error bounds.
- Pure calculator reducer (40+ rules), bounded validated history, field-validated
  settings, capability/feedback/clipboard/storage/PWA platform adapters.
- 176 baseline tests (44 engine, 81 independent reference, 9 property suites, 42
  reducer), strict TypeScript, 36 contrast pairs.

### Fixed during the takeover audit

- `1e33 + 1 − 1e33` returned `0`; exact operands whose operation needs no rounding now
  carry zero error and the result is `1`.
- Percentage scaling could claim exactness while rounding; it now contributes a relative
  error floor.
- Negative scientific results rendered with an ASCII hyphen (`-1e+21`); display now uses
  the typographic minus while `plain` stays machine-readable.
- Function keys inserted only a visual parenthesis: `sin` then `π ÷ 2` displayed
  `sin(π ÷ 2)` but evaluated `(sin π) ÷ 2`. Keys now insert a real `(` token.
- Scientific pad shrank and painted underneath the standard keypad.
- Expression operator spacing collapsed in the flex expression line.
- Keyboard: focused buttons keep native Tab-origin activation; Enter still means equals
  after pointer use; leftover focus is released when typing.

### Known limitations

- Physical iPhone acceptance is pending the owner (see `docs/Release.md`).
- `calc.kovina.org` is not configured yet.
- Negative-base fractional powers require odd roots (`3 ʸ√ -8`); `0^0 = 1`.
- Reused answers are 15-digit rounded; values below `1e-3200` normalise to zero.
- Scientific mode scrolls slightly on screens ≤ 375 × 667.
- English only; WebKit verified in CI rather than locally (host libraries missing).
