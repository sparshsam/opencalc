<p align="center">
  <img src="docs/screenshots/icon.png" alt="OpenCalc" width="76" height="76">
</p>

<h1 align="center" style="font-size: 2.75rem; font-weight: 700; letter-spacing: -0.02em; margin: 0.5rem 0 0.25rem;">
  OpenCalc
</h1>

<p align="center" style="font-size: 1.2rem; color: #666; margin: 0 0 0.5rem;">
  Mathematics, beautifully simplified.
</p>

<br>

<p align="center">
  <img src="docs/screenshots/standard-dark.png" alt="OpenCalc standard calculator in dark mode" width="300" style="border-radius: 18px;">
  &nbsp;
  <img src="docs/screenshots/standard-light.png" alt="OpenCalc standard calculator in light mode" width="300" style="border-radius: 18px;">
  &nbsp;
  <img src="docs/screenshots/scientific-dark.png" alt="OpenCalc scientific keypad in dark mode" width="300" style="border-radius: 18px;">
</p>

<p align="center" style="font-size: 0.95rem; color: #888; margin: 0.75rem 0 1.5rem;">
  Built for iPhone · Installable PWA · 100% offline · Free &amp; open source · Account-free
</p>

<br>

<p align="center">
  <a href="https://calc.kovina.org/"><img alt="Open OpenCalc" src="https://img.shields.io/badge/Open%20OpenCalc-0a8a1b?style=for-the-badge&logo=calculator&logoColor=white"></a>
  &nbsp;
  <a href="https://github.com/sparshsam/opencalc/releases/latest"><img alt="Latest Release" src="https://img.shields.io/github/v/release/sparshsam/opencalc?style=for-the-badge&color=1a1b26"></a>
  &nbsp;
  <a href="https://github.com/sparshsam/opencalc/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/sparshsam/opencalc/ci.yml?style=for-the-badge&label=verify"></a>
  &nbsp;
  <a href="LICENSE"><img alt="GPL-3.0-only Licence" src="https://img.shields.io/badge/License-GPLv3-37ab48?style=for-the-badge"></a>
</p>

---

## Gallery

| History                                             | Settings                                               | Desktop                                             |
| --------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| ![History sheet](docs/screenshots/history-dark.png) | ![Settings sheet](docs/screenshots/settings-light.png) | ![Desktop frame](docs/screenshots/desktop-dark.png) |

| Scientific · Light                                                        |
| ------------------------------------------------------------------------- |
| ![Scientific keypad in light mode](docs/screenshots/scientific-light.png) |

---

## Why OpenCalc

|                             |                                                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Honest arithmetic**       | 34-digit decimal working precision, 15-digit display rounding, contextual percentages. Never IEEE floating point: `0.1 + 0.2` is `0.3`.         |
| **Private by construction** | Every calculation runs on your device. No accounts, no telemetry, no analytics, no remote fonts, no network requests.                           |
| **Works offline**           | The complete app shell is precached by a versioned service worker. Turn on aeroplane mode — it still calculates.                                |
| **iPhone first**            | A home-screen PWA with safe-area awareness, standalone display, tactile press states and a portrait scientific pad.                             |
| **Calm instrument**         | Restrained green accent, Geist + Geist Mono typography, 44 px touch targets and a standard keypad that fits an iPhone screen without scrolling. |
| **Built to last**           | Pure, tested engine and reducer layers that know nothing about React — ready for native apps tomorrow.                                          |

---

## Features

### Standard calculator

- Addition, subtraction, multiplication, division, decimals and parentheses
- Contextual percentages (`200 + 10% = 220`, `200 × 10% = 20`)
- Sign toggling, backspace, C/AC, repeated equals
- Live result preview while typing, with adaptive result typography
- Copy result, paste expressions from the clipboard (`2 × (3 + 4)`)

### Scientific keypad (portrait, no rotation needed)

- Square, cube, powers (`xʸ`) and arbitrary roots (`ʸ√`)
- Square root, cube root, reciprocal, factorial, absolute value
- Natural and base-10 logarithms, `eˣ`, `×10ˣ` scientific entry
- `sin`, `cos`, `tan` with a second-function layer for `sin⁻¹`, `cos⁻¹`, `tan⁻¹`
- Degree / radian modes, π and e, modulo
- Scientific notation thresholds documented and tested

### Motion, touch and accessibility

- Restrained motion tokens: press compression, subtle sheet/banner entrances (from 0.97 scale), one brief validation shake for rejected calculations only
- Full `prefers-reduced-motion` behaviour; `prefers-contrast: more` and `prefers-reduced-transparency: reduce` adaptations
- Every control responds on contact, ≥ 44 px targets, keyboard and screen-reader support, native dialog focus management
- Install guidance hidden once running as an installed app

### Memory and history

- `MC`, `MR`, `M+`, `M−`, `MS` with a visible stored-memory indicator
- History of finished calculations: restore the expression, reuse the result, copy, delete one, clear all
- Optional persistence (on by default, switch it off any time)

### Settings

- System, light and dark appearance
- Haptic feedback where the platform genuinely supports it; optional synthesised key sounds (off by default)
- Angle unit, decimal separator, digit grouping
- History persistence, reset preferences, clear offline cache
- About: version, source, GPL-3.0-only licence, Kovina attribution, install guidance

---

## Install on iPhone

1. Open **https://calc.kovina.org/** in Safari on your iPhone.
2. Tap **Share** → **Add to Home Screen**.
3. Open **OpenCalc** from the Home Screen — it runs standalone and offline after the first visit.

> `https://calc.kovina.org/` is the canonical production address for OpenCalc.

---

## Offline behaviour

After the first successful load, a versioned service worker (`opencalc-v<version>-<hash>`)
precaches the complete shell: HTML, JavaScript, CSS, fonts and icons. Reloading or
reopening the Home Screen app without a network still starts the calculator and
performs calculations locally. When a new version is deployed it activates in the
background; OpenCalc shows an **Update ready** banner and reloads only when you
tap **Reload**, so an unfinished calculation is never discarded.

---

## Mathematical capabilities

- **Precision:** decimal.js 10.6.0, 34 significant working digits, 15-digit display
  rounding, `ROUND_HALF_UP`, trailing zeros trimmed, scientific notation at decimal
  exponent ≥ 21 or ≤ −7.
- **Precedence:** `+ −` < `× ÷ mod` < unary sign < `^ root` (right-associative) < postfix
  (`% ! ² ³ ⁻¹`) < functions (which take a parenthesised argument inserted by the keypad).
- **Percentages:** `A + B% = A + A·B/100`, `A − B% = A − A·B/100`, `A × B% = A·B/100`,
  `A ÷ B% = A ÷ (B/100)`, bare `B% = B/100`.
- **Rounding-noise handling:** exact operands whose operation needs no rounding carry
  zero error (`1e33 + 1 − 1e33 = 1`); inexact results within their error bound normalise
  to zero (`1 ÷ 3 × 3 − 1 = 0`). Genuinely small results are never suppressed
  (`1 ÷ 10^30 = 1e-30`).
- **Reused answers:** the 15-digit rounded `plain` value is what the display shows, what
  history stores and what copying and reuse reproduce. Internal working precision stays
  34 digits until formatting.
- **Errors:** every failure has a stable code (syntax, division-by-zero, domain,
  factorial-domain, too-large, too-long, empty) and a plain-language message.
- **Bounds:** 512 characters, 256 tokens, 64 nesting levels, 16 input digits per number,
  factorial up to 1000. Expressions are tokenised and parsed as data — never `eval`ed.

Full specification and audit findings: [docs/Engine.md](docs/Engine.md).

## Kovina design standards

OpenCalc implements the Kovina design disciplines (Form, Motion, Material, Touch, Sound,
Presence, Access, Performance) as ongoing maintenance requirements. The applicable
standards version, compliance matrix, recorded exceptions and pending verification tiers
are documented in [docs/Compliance.md](docs/Compliance.md), the application's experience
direction [docs/experience/direction.md](docs/experience/direction.md) and its acceptance
record [docs/experience/acceptance-2027-01.md](docs/experience/acceptance-2027-01.md).
Published standards baseline is **v1.2.0**; the eight-discipline design standard was
applied from the unpublished **v1.3.0 draft** and formal v1.3.0 compliance is not claimed
while it is unreleased.

---

## Privacy philosophy

OpenCalc is a local instrument, not a service.

- No accounts, sign-in, advertising, subscriptions or telemetry.
- No network requests for calculations, fonts, analytics or assets — everything is bundled.
- Settings, memory and (optional) history live in `localStorage` on your device only.
- A strict Content-Security-Policy (`default-src 'self'`) enforces this in the browser.
- If storage is blocked, the calculator still works and says so honestly.

Details: [docs/Security.md](docs/Security.md).

---

## Technical architecture

| Layer         | Location        | Responsibility                                                                                    |
| ------------- | --------------- | ------------------------------------------------------------------------------------------------- |
| Engine        | `src/engine/`   | Decimal arithmetic, lexer, parser, evaluator, formatter. No React/DOM/browser.                    |
| State         | `src/state/`    | Pure reducer for a calculator session, history and settings validation.                           |
| Platform      | `src/platform/` | Capability detection, feedback (vibration/Web Audio), clipboard, storage, service-worker watcher. |
| Interface     | `src/ui/`       | React components that only render and dispatch `CalcKey`s.                                        |
| Design system | `src/styles/`   | Dark-first tokens, designed light palette, canonical motion tokens, 72 verified contrast checks.  |

Stack: React 19, TypeScript 6.0.3 (strict), Vite 8, Vitest 5, fast-check 5, ESLint 10,
Prettier 3, Playwright 1.66. TypeScript is intentionally pinned to 6.0.3 for
typescript-eslint compatibility; no dependency upgrades without cause.

Further reading: [docs/Architecture.md](docs/Architecture.md) · [docs/Design.md](docs/Design.md) ·
[docs/Platform.md](docs/Platform.md) · [docs/Testing.md](docs/Testing.md).

---

## Development

Requires Node 24 or later and npm 11.

```bash
npm ci            # install exactly from the lockfile
npm run dev       # http://localhost:5173
npm run build     # typecheck, Vite build, service worker + budget check
npm run preview   # serve the production build on :4173
```

### Verification commands

```bash
npm run check         # prettier, eslint, tsc, contrast, vitest, build, PWA verify
npm run e2e           # Playwright: Chromium, WebKit, Firefox
npm test              # Vitest (engine, audit, property, reference, reducer, UI)
npm run contrast      # 72 WCAG contrast checks (18 pairs × 4 palettes)
npm run icons         # regenerate PWA icons from scripts/generate-icons.js
npm run verify        # production build PWA/offline verification
```

The full pipeline is also documented in [docs/Testing.md](docs/Testing.md), and release
steps in [docs/Release.md](docs/Release.md).

---

## Compatibility

| Platform                                   | Status                                                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| iPhone Safari — standalone Home Screen PWA | Primary target. Automated WebKit CI; physical-iPhone acceptance checks remain with the owner.         |
| Desktop Chromium                           | Verified locally: all end-to-end, layout, theme and offline tests pass.                               |
| Firefox                                    | Verified locally: all applicable tests pass (2 synthetic-clipboard tests skipped on the engine).      |
| WebKit                                     | Runs in CI (Linux WebKit build); host libraries for WebKit were unavailable on the authoring machine. |
| Android sized devices                      | Emulated viewports pass (360 × 800 and others).                                                       |

**Haptics honesty:** iPhone Safari and installed iOS PWAs expose no vibration API.
OpenCalc never claims otherwise: on iPhone, feedback is immediate visual press states
plus optional synthesised sounds (off by default). A real haptic toggle appears only
where `navigator.vibrate` genuinely exists. See [docs/Platform.md](docs/Platform.md).

---

## Known limitations

- **Physical iPhone acceptance checks remain pending the owner** for v0.1.2. The owner
  approved v0.1.1 from an engineering and design standpoint and previously reviewed
  v0.1.0 in desktop and iPhone browsers, subject to the remaining physical-device
  checklist (`docs/Release.md`). Automated WebKit runs in CI and layouts were verified
  by viewport emulation; tier 3/4 verification remains with the owner.
- Negative-base fractional powers such as `(-8)^(1/3)` report a domain error; use
  `3 ʸ√ -8` → `−2` (documented policy).
- `0^0 = 1` by convention.
- Reused answers are the 15-digit displayed value, not the 34-digit internal value.
- Extremely tiny magnitudes below `1e-3200` are treated as zero by the rounding floor.
- Scientific mode scrolls slightly on very small screens (≤ 375 × 667) — the standard
  calculator fits without scrolling on typical iPhones.
- No RTL/localised interface yet (English only).
- WebKit is exercised in CI only; local WebKit could not launch without host libraries
  requiring `sudo` on the authoring machine.
- Kovina design standards v1.3.0 are an unpublished draft; compliance is recorded against
  the published v1.2.0 baseline plus the draft disciplines as applied by the owner brief.

---

## Roadmap

- Complete the remaining physical-iPhone acceptance checks for v0.1.1/v0.1.2 (motion, theme switching, reduced motion, sound, installed guidance, safe areas, VoiceOver, offline relaunch); address any findings with a v0.1.x patch. OpenCalc is in **stable maintenance with feature development frozen** until explicitly authorised.
- Optional: localisation and RTL logical properties.
- Native wrappers (iOS, Android, Windows, macOS, Linux) reusing `src/engine`,
  `src/state` and the platform adapter boundary — no scaffold projects exist yet.

See [docs/Roadmap.md](docs/Roadmap.md).

---

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and
[AGENTS.md](AGENTS.md) first; every change must keep the calculator offline, private,
accessible and mathematically honest. Security reports go through
[SECURITY.md](SECURITY.md), never public issues.

---

## Licence

This project is licensed under the [GNU General Public License v3.0 only](https://www.gnu.org/licenses/gpl-3.0.html) (GPL-3.0-only). See [LICENSE](LICENSE), [NOTICE](NOTICE), and [TRADEMARKS.md](TRADEMARKS.md).

Copyright © 2027 Sparsh Sam.

Kovina, the Kovina wordmark, application icons, and official visual identities are trademarks and brand assets of Sparsh Sam, All Rights Reserved, and are not licensed under GPL-3.0-only. See [TRADEMARKS.md](TRADEMARKS.md).

Bundled third-party licences are in
[public/licenses.txt](public/licenses.txt) (including Geist / Geist Mono under the SIL
Open Font License).

---

<p align="center">
  <strong>Part of the Kovina Open Collection</strong><br>
  <em>Personal software. Forged to last.</em><br>
  <a href="https://github.com/sparshsam/openreader">OpenReader</a> · <a href="https://github.com/sparshsam/opensnap">OpenSnap</a> · <a href="https://github.com/sparshsam/opencalc">OpenCalc</a> · <a href="https://github.com/sparshsam/OpenConvert">OpenConvert</a> · <a href="https://github.com/sparshsam/opentime">OpenTime</a> · <a href="https://github.com/sparshsam/openresume">OpenResume</a><br>
  <a href="https://github.com/sparshsam/opendoodle">OpenDoodle</a> · <a href="https://github.com/sparshsam/openpalette">OpenPalette</a> · <a href="https://github.com/sparshsam/OpenTone">OpenTone</a> · <a href="https://github.com/sparshsam/openvibes">OpenVibes</a> · <a href="https://github.com/sparshsam/openjournal">OpenJournal</a> · <a href="https://github.com/sparshsam/openledger">OpenLedger</a><br>
  <a href="https://github.com/sparshsam/opensprout">OpenSprout</a> · <a href="https://github.com/sparshsam/opensend">OpenSend</a> · <a href="https://github.com/sparshsam/openmessage">OpenMessage</a> · <a href="https://github.com/sparshsam/openproof">OpenProof</a> · <a href="https://github.com/sparshsam/openscrabble">OpenScrabble</a> · <a href="https://github.com/sparshsam/openstudio">OpenStudio</a><br>
  <a href="https://kovina.org">Website</a> · <a href="https://github.com/sparshsam/kovina">Open Collection</a> · <a href="https://github.com/sparshsam/kovina/tree/main/standards">Standards</a><br>
  <em>Free. Open source. Built to last.</em>
</p>
