# Experience Acceptance Record — OpenCalc

> Release: **v0.1.1** · Inspected: **2027-01-01** · Inspector: Claude Code (agent)
> Category: **installed-pwa** · Adoption level claimed: **L1 (Baseline)**
> Standards: published **v1.2.0**; disciplines from **unpublished v1.3.0 draft**
> (`standards/design-experience-1.3` @ `6109b79`) — formal v1.3.0 compliance is
> **not** claimed while that version is unpublished.

---

## 1. Verification performed

Highest tier performed for this release: **2 (browser simulation)** plus tier 1
automated verification.

| Tier                      | Performed       | Notes                                                                                                                                                                  |
| ------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Automated verification  | yes             | 236 Vitest tests, 72 contrast checks, PWA/offline verification, production build, CI `verify` workflow                                                                 |
| 2 Browser simulation      | yes             | Playwright Chromium and Firefox locally; WebKit executed by the CI `verify` workflow; viewports 320×568 → 1280×800; reduced motion, themes, offline, keyboard, pointer |
| 3 Physical-device testing | **no**          | No physical iPhone or Android device was used by the engineering session                                                                                               |
| 4 Owner acceptance        | **no (v0.1.1)** | Owner accepted v0.1.0 appearance on desktop and iPhone browser; v0.1.1 acceptance is pending                                                                           |

> Emulation is tier 2. No criterion below is recorded at tier 3 or 4.

## 2. Environment exercised

| Dimension  | Exercised                                                                                | Not exercised (and why)           |
| ---------- | ---------------------------------------------------------------------------------------- | --------------------------------- |
| Devices    | Desktop Chromium, Firefox, WebKit (CI)                                                   | Physical iPhone / Android (owner) |
| Viewports  | 320×568, 360×800, 375×667, 390×844, 393×852, 430×932, 768×1024, 844×390, 1280×800        | Real safe-area insets             |
| Themes     | dark, light, system; rapid switching; increased contrast                                 | —                                 |
| Motion     | normal, reduced (emulated `prefers-reduced-motion: reduce`)                              | —                                 |
| Text scale | Browser zoom allowed; reflow verified at 320 px width                                    | 200% zoom on device               |
| Network    | online, offline (service worker), slow module load (theme-init test)                     | Flaky mobile network              |
| Input      | pointer, touch emulation, keyboard, clipboard paste (Chromium)                           | VoiceOver/TalkBack, real touch    |
| State      | first run, returning, error, installed (emulated standalone detection), offline, updated | Installed on home screen          |

## 3. Experience direction

| Item               | Value                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------- |
| Direction document | `docs/experience/direction.md`                                                               |
| Motion token set   | full — `src/styles/tokens.css`; adjustments: `--motion-error: 360ms`, `--motion-ease-linear` |
| Sound stance       | off by default; opt-in synthesized clicks, monophonic limiter                                |

## 4. Acceptance criteria

| ID      | Criterion                           | Result         | Tier | Evidence / procedure                                                                             |
| ------- | ----------------------------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------ |
| EXP-A1  | Installed iPhone PWA testing        | unavailable    | 2    | Procedure: install from Safari on physical iPhone, launch, exercise                              |
| EXP-A2  | Mobile Safari testing               | unavailable    | 2    | Procedure: exercise production URL in iPhone Safari                                              |
| EXP-A3  | Desktop browser testing             | pass           | 2    | e2e suites on Chromium + Firefox; WebKit in CI                                                   |
| EXP-A4  | Touch responsiveness                | unavailable    | 2    | Tier-2 press/rapid-input tests pass; procedure: press-and-hold and rapid taps on physical iPhone |
| EXP-A5  | Animation interruption and reversal | pass           | 2    | e2e/motion.spec.ts; animation never blocks input                                                 |
| EXP-A6  | Keyboard navigation                 | pass           | 2    | e2e/layout.spec.ts focus/dialog tests; tests/ui.test.tsx burst keyboard                          |
| EXP-A7  | Screen-reader accessibility         | unavailable    | 2    | Names/live-region automated; procedure: VoiceOver flow on physical iPhone                        |
| EXP-A8  | Reduced-motion behaviour            | pass           | 2    | e2e/motion.spec.ts reduced-motion suite; tests/motion.test.ts audit                              |
| EXP-A9  | Light and dark appearance           | pass           | 2    | e2e/layout.spec.ts themes; 72 contrast checks; screenshot pairs                                  |
| EXP-A10 | Safe-area handling                  | unavailable    | 2    | Procedure: verify notch/home indicator/rounded corners on device                                 |
| EXP-A11 | Virtual keyboard behaviour          | not applicable | 1    | No text inputs in OpenCalc                                                                       |
| EXP-A12 | Offline launch                      | unavailable    | 2    | Tier-2 offline e2e + worker VM simulation pass; procedure: aeroplane mode relaunch on device     |
| EXP-A13 | State restoration                   | unavailable    | 2    | Tier-2 reload persistence passes; procedure: full app close and relaunch                         |
| EXP-A14 | Service worker updates              | pass           | 2    | Non-disruptive banner; verify.mjs lifecycle simulation                                           |
| EXP-A15 | Rendering performance               | unavailable    | 1    | Bundle budget measured (196,138 B gzip); procedure: on-device latency/frame check                |
| EXP-A16 | Battery efficiency                  | unavailable    | 1    | No loops/polling/timers by inspection; procedure: idle battery check on device                   |
| EXP-A17 | Visual consistency                  | pass           | 2    | Nine-viewport layout suite; static screenshots pixel-identical to v0.1.0                         |
| EXP-A18 | Typography and numerical stability  | pass           | 2    | Tabular Geist Mono, adaptive result sizing, UI tests                                             |
| EXP-A19 | Gesture conflicts                   | not applicable | 2    | No drag/swipe/carousel gestures; standard scrolling only                                         |
| EXP-A20 | Platform compatibility              | unavailable    | 2    | Chromium/Firefox tier 2; WebKit CI; no real-hardware matrix                                      |
| EXP-A21 | Generic aesthetic review            | unavailable    | 3    | Internal EXP-X scan clean; procedure: owner review of v0.1.1                                     |
| EXP-A22 | Real-device owner acceptance        | unavailable    | 3    | Procedure: owner checklist in `docs/Release.md`                                                  |

### Unavailable criteria — owner testing procedures

- **A1/A2/A10/A12/A13** — On a physical iPhone: open https://calc.kovina.org/ in Safari; verify layout clears notch/Dynamic Island/home indicator in portrait and landscape; Share → Add to Home Screen; launch standalone; enable aeroplane mode, force-quit and reopen; calculate `200 + 10% = 220`; change theme and format, close fully, relaunch and confirm persistence. Record device + iOS version.
- **A4** — Press and hold a key: compression must begin on contact; tap adjacent keys rapidly: no missed taps; Enter repeatedly must not double-fire.
- **A7** — With VoiceOver: complete a calculation and confirm the result announcement; open and close History and Settings; verify every key has a spoken name; confirm no chatter during rapid digit entry.
- **A15/A16** — With DevTools or Xcode Instruments: measure tap-to-display latency (< 100 ms), confirm no long tasks, leave installed app idle 10 minutes and check battery impact.
- **A20** — Install and exercise on physical iPhone Safari and one Android Chromium device.
- **A21/A22** — Owner uses the v0.1.1 production deployment on desktop and physical iPhone; confirms the identity is preserved and accepts the release.

## 5. Deterministic methods (EXP-T1–T11)

| ID      | Method                                  | Result  | Evidence                                                                                                                |
| ------- | --------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| EXP-T1  | Documentation integrity                 | pass    | Links reviewed; `CLAUDE.md` byte-identical to `AGENTS.md`; counts match tooling                                         |
| EXP-T2  | Behavioural test suite                  | pass    | Rapid presses, animation not blocking math, error replay, theme suppression recovery, reduced motion, sound no-autoplay |
| EXP-T3  | Motion token audit                      | pass    | `tests/motion.test.ts` — canonical token defaults, zero literals in component CSS, reduced-motion branch                |
| EXP-T4  | Target and focus check                  | pass    | 44 px targets at nine viewports; keyboard parity; focus visible; e2e layout                                             |
| EXP-T5  | Prohibited pattern scan                 | pass    | See `docs/Compliance.md` — no EXP-X1–X24 violation found                                                                |
| EXP-T6  | Copy audit                              | pass    | Empty history, errors, hints and confirmations written; no raw codes                                                    |
| EXP-T7  | Installed-application audit             | partial | Browser tier 1–2 pass (standalone, offline, updates, no install guidance when standalone); device tier pending          |
| EXP-T8  | Theme, breakpoint and numerical capture | pass    | `scripts/capture-screenshots.mjs`; baseline `docs/screenshots/v0.1.0/`; pixel comparison                                |
| EXP-T9  | Assistive pass                          | partial | Automated keyboard/reduced-motion/contrast/zoom-reflow checks pass; screen-reader device pass pending                   |
| EXP-T10 | Performance and battery measurement     | partial | Bundle/perf budget tier 1 pass; on-device measurement pending                                                           |
| EXP-T11 | Acceptance record and tier audit        | pass    | This record + `.kovina/experience.json`; unavailable items carry procedures                                             |

## 6. Craft ratings (observed)

| Discipline     | Rating | Basis                                                                                        |
| -------------- | ------ | -------------------------------------------------------------------------------------------- |
| D1 Form        | 4★     | One purpose per screen; result-as-hero; consistent rhythm; typography-led                    |
| D2 Motion      | 4★     | Canonical tokens enforced; entrances, presses, shake, theme suppression, reduced motion      |
| D3 Material    | 4★     | Designed dark/light palettes; one accent; restrained surfaces; measured contrast             |
| D4 Touch       | 4★     | Contact feedback, 44 px targets, synchronous rapid input, honest haptics                     |
| D5 Sound       | 4★     | Off by default, synthesized, gesture-unlocked, monophonic, silent degradation                |
| D6 Presence    | 4★     | Standalone, offline, state restoration, non-disruptive updates, installed-guidance rule      |
| D7 Access      | 4★     | WCAG AA automated checks; reduced motion/contrast/transparency; device screen-reader pending |
| D8 Performance | 4★     | 196,138 B gzip under 200 kB budget; no loops/polling; CSS-only motion                        |

No discipline is rated 5★ (no exemplar artefact claim). Legal/social criteria (A1, A2,
A4, A7, A10, A12, A13, A15, A16, A20, A21, A22) at device/owner tiers are unavailable.

## 7. Post-merge production verification (tier 2)

After PR #3 merged (`2f64283`), a fresh logged-out browser verified the live v0.1.1
deployment at https://calc.kovina.org/: HTTP 200 with CSP and security headers;
service worker `opencalc-v0.1.1-9edb13dbccda9596` controlling the page; `/theme-init.js`
served 200; `2 + 3 = 5` and `200 + 10% = 220`; key transition `scale, background-color`
over `0.15s, 0.05s`; validation error animation `result-shake` `0.36s`; offline reload
`6 × 7 = 42`; zero `AudioContext` instances before enabling sound; standalone manifest
with 192/512 icons; all requests same-origin; zero console errors. CI `verify` on PR #3
(Chrome, Firefox, WebKit) reported 112 passed, 2 expected skips, 0 flaky.

## 8. Closure note (v0.1.2, 2027-01-01)

Owner reviewed v0.1.1 and approved it from an engineering and design standpoint,
subject to remaining physical-iPhone acceptance checks (criteria A1, A2, A4, A7, A10,
A12, A13, A15, A16, A20, A21, A22 remain unavailable at tiers 3–4 with procedures
above). Canonical production domain `https://calc.kovina.org/` was configured and
verified during closure. Kovina v1.3.0 remained unpublished on re-check; adoption
stays **L1** and the published v1.2.0 / draft v1.3.0 distinction is retained.

## 9. Adoption level

**L1 (Baseline)** — non-waivable requirements pass; every applicable criterion is
verified at its achievable tier or recorded unavailable with a reproducer; no
discipline below 2★. **L2 (Accepted) is not claimed**: it requires every applicable
criterion to pass at its minimum tier, including the physical-device and owner
tiers listed above.
