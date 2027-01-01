# Changelog

All notable changes to OpenCalc are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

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
  https://opencalc-nine.vercel.app/ with strict CSP and security headers.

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
