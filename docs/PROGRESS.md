# OpenCalc engineering progress record

Record of the Claude Code takeover (2027-01-01). The takeover completed all checkpoints;
this file remains as the delivery history.

## Baseline (Hermes handover, recovered)

- Local repo `/home/spars/repos/opencalc`, origin
  `https://github.com/sparshsam/opencalc.git`, branch `main`; the remote contained only
  `eb10665 Initial commit` (LICENSE).
- Uncommitted Hermes work recovered and committed as `a906825`. No secrets found; no
  other agent writing (last Hermes write 15:29, takeover began 16:01).
- Verified baseline: 176 Vitest tests (44 engine, 81 independent reference, 9 property
  suites, 42 reducer), `tsc --noEmit` clean, 36/36 contrast pairs. (The handover's
  category table did not match the files; totals matched.)

## Checkpoint log

| #   | Deliverable                                        | Result                                                                                                   |
| --- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 0   | Recovery and protection                            | Checkpoint `a906825`; `.gitignore` added                                                                 |
| 1   | Baseline reproduced                                | 176/176 tests, tsc clean, 36/36 contrast                                                                 |
| 2   | Complete calculator UI                             | `13d9e44` — Display, keypads, memory, history, settings, App, main; UI tests                             |
| 3   | Mathematical and interaction audit                 | `a47ef73` + regression suites; see below                                                                 |
| 4   | PWA and offline infrastructure                     | `d219ef5` — manifest, icons, SW generation, verification, e2e, tooling                                   |
| 5   | Visual, accessibility and cross-browser refinement | Screenshots inspected; layout/a11y e2e; Chromium 32/32, Firefox 29 pass/3 skip; WebKit configured for CI |
| 6   | Documentation and GitHub CI                        | README, docs/, CLAUDE.md/AGENTS.md, CI workflow, Dependabot, templates, branch protection                |
| 7   | Production Vercel deployment                       | Project `opencalc` Git-linked to `main`; https://calc.kovina.org/ verified publicly                      |
| 8   | Final release and handover                         | Tag `v0.1.0`, GitHub release, clean tree, final docs                                                     |

## Audit findings fixed (checkpoint 3)

1. `1e33 + 1 − 1e33` returned `0`: exact operands whose operation needs no rounding now
   carry zero error (round-trip check); percentage scaling contributes a relative floor.
2. Negative scientific results rendered ASCII `-`; display now uses `−` while `plain`
   remains machine-readable.
3. Function keys inserted only a visual parenthesis: `sin`, `π ÷ 2` displayed
   `sin(π ÷ 2)` but evaluated `(sin π) ÷ 2`. Keys now insert a real `lparen` token; `fn`
   renders its name only. Backspace removes `(` first.
4. Scientific pad shrank and painted underneath the standard keypad.
5. Expression operator spacing collapsed in the flex expression line (`white-space: pre`).
6. Keyboard/focus: focused buttons keep native activation after Tab; after pointer use
   Enter means equals; leftover focus is released when typing calculator keys.

## Final verification snapshot (2026-01-01)

- `npm run check`: pass (format, lint, typecheck, contrast 36/36, 211 tests, build,
  194,682 gzip bytes excluding sw.js, PWA verification, offline VM simulation).
- `npm run e2e`: Chromium 32/32; Firefox 29 passed / 3 skipped (2 synthetic-clipboard
  tests; screenshots Chromium-only). WebKit runs in CI (local host libs unavailable:
  requires `sudo`).
- `npm audit`: 0 vulnerabilities.
- Production: https://calc.kovina.org/ — verified publicly in a fresh
  logged-out browser (headers, SW, manifest, calculations, offline reload, same-origin
  requests only, zero console errors); deployment commit matches `main`; preview
  deployments redirect to Vercel Authentication.
- GitHub: Actions `verify` green on PR #1 (91 e2e passed / 5 expected skips, 0 flaky);
  branch protection on `main` (required `verify` strict, enforce admins, no force
  push/deletion, no review requirement); private vulnerability reporting, Dependabot
  alerts/security updates, secret scanning and push protection enabled.
- Pending owner: physical iPhone acceptance (`docs/Release.md`) and custom domain
  `calc.kovina.org` (not configured, by instruction).

## Next action for a future agent

Read `AGENTS.md` (identical to `CLAUDE.md`), run `npm run check`, then `npm run e2e`.
Outstanding work is the owner acceptance checklist in `docs/Release.md`; any code
findings become a `v0.1.x` patch release.

---

# v0.1.1 — Kovina design compliance and refinement (2027-01-01)

## Baseline verified before changes

- Repository clean at `33cbe39830f87a3d6e9dbecb016ae548532746e6` (`main`, tag `v0.1.0`).
- `npm run check` green: 211 Vitest tests, 36 contrast checks, shell 194,756 gzip bytes
  (v0.1.0 report recorded 194,682), PWA verification; `npm run e2e` Chromium 32/32,
  Firefox 29 passed / 3 skipped. Live production v0.1.0 public 200.
- Before screenshots captured to `docs/screenshots/v0.1.0/` at 2× density.

## Standards retrieved

- Published canonical `sparshsam/kovina` `origin/main` (`39670fd`): standards **v1.2.0**.
- Local worktree branch `standards/design-experience-1.3` (`6109b79`), **unpublished**:
  draft **v1.3.0** adding `EXPERIENCE_STANDARD.md` (eight disciplines), `MOTION_INTERACTION_STANDARD.md`,
  `EXPERIENCE_GOVERNANCE.md`, `EXPERIENCE_REGRESSION_TESTING.md`, PWA §13, Accessibility §8,
  Performance §4. Not modified; not claimed as published compliance.

## Audit and changes

- Compliance matrix: `docs/Compliance.md` (D1–D8, prohibitions scan, N/A list, exceptions, pending tiers).
- Experience direction: `docs/experience/direction.md`; record `.kovina/experience.json` (L1);
  acceptance record `docs/experience/acceptance-2027-01.md` (unavailable device/owner tiers carry procedures).
- Motion: canonical tokens in `tokens.css`; press 0.97/150 ms on all controls; sheet/banner
  entrances 0.97/opacity 0; 360 ms validation shake only on rejected submissions (remount per pulse);
  `.theme-switching` suppression with paint-boundary removal; reduced-motion removes entrances/shake/
  scale; `prefers-contrast: more` + `prefers-reduced-transparency: reduce`; startup `theme-init.js`
  prevents flash. No literal durations in component CSS.
- Sound: monophonic limiter (~12 ms release of previous voice); lazy gesture-unlocked AudioContext preserved.
- Presence: install guidance hidden when installed (EXP-W22).
- Evidence: `scripts/capture-screenshots.mjs` (9 views, 2×), `docs/screenshots/` refreshed,
  `docs/screenshots/v0.1.0/` baseline, `scripts/capture-interactions.mjs` → `docs/media/` (4 clips).
  Pixel diff after vs baseline: standard/scientific/desktop/small/landscape/settings **0.0000%**;
  history 0.14% (timestamp text only).
- Tests added: motion 12, theme-init 3, feedback 7, UI +3, e2e motion 7. Contrast script extended
  to four palettes (72 checks).

## Final verification snapshot (pre-release)

- `npm run check` green: 236 Vitest tests in 9 files, 72 contrast checks, build + PWA verify,
  shell **196,138 gzip bytes** excluding `sw.js` (budget 200,000).
- Local e2e: Chromium 38/38; Firefox 36 passed / 2 skipped (synthetic paste). WebKit executed in CI.
- `npm audit`: 0 vulnerabilities. No dependency changes.
- Engine, precision, reducer semantics and persistence unchanged; no new dependencies.

## Release

- PR #3 (`feat/v0.1.1-design-refinement`) CI run `53214106763`: **verified green** —
  `npm run check` + Playwright Chromium/Firefox/WebKit e2e: **112 passed, 2 skipped
  (expected), 0 flaky** + `npm audit`. Earlier PR run exposed one WebKit frame-timing
  race in the new press assertion; fixed by polling while the button is held (`2af27c1`).
- PR #3 merged into `main` at **`2f64283`**; Vercel production deployment Ready for
  `2f64283` and verified live in a fresh logged-out browser: HTTP 200 with CSP/security
  headers; SW `opencalc-v0.1.1-9edb13dbccda9596`; `/theme-init.js` 200; `2 + 3 = 5`;
  `200 + 10% = 220`; computed key transition `scale, background-color` `0.15s, 0.05s`;
  error animation `result-shake` `0.36s`; offline `6 × 7 = 42`; 0 AudioContexts before
  opt-in; manifest standalone; requests same-origin only; zero console errors.
- This verification-record commit follows through a second PR; tag `v0.1.1` and the
  GitHub release are created on the resulting `main` commit (application bundle and
  service-worker hash unchanged by docs-only edits).
- Pending owner: physical iPhone acceptance for v0.1.1 (checklist in `docs/Release.md`);
  custom domain `calc.kovina.org` remains deliberately unconfigured.

---

# Closure — v0.1.2 release closure (2027-01-01)

- Owner approved v0.1.1 on engineering and design; physical-iPhone acceptance checks
  remain outstanding (`docs/Release.md`).
- **Custom domain configured:** `calc.kovina.org` added to the existing Vercel project
  `opencalc` (`verified: true`; Cloudflare DNS-only CNAME → `cname.vercel-dns.com` was
  already correct). Let's Encrypt certificate `CN=calc.kovina.org` valid
  2027-01-01 → 2027-04-01; HTTP 308 → HTTPS; HTTP/2 + TLS 1.3.
- **Domain verification (logged-out browser):** HTTP 200 with CSP/HSTS/Permissions-Policy/
  Referrer-Policy/nosniff/X-Frame-Options; SW scope `https://calc.kovina.org/`, cache
  `opencalc-v0.1.1-9edb13dbccda9596`; `2 + 3 = 5`; `200 + 10% = 220`; offline
  `6 × 7 = 42`; manifest + 192/512 icons 200; same-origin requests only; zero console
  errors. `opencalc-nine.vercel.app` remains the non-canonical Vercel default alias.
- **Standards re-check:** Kovina v1.3.0 is still unpublished on origin (origin branches
  `main`, `feat/standards-complete-app-anatomy`, `app-icons-design` all carry
  `VERSION.md` v1.2.0; local `standards/design-experience-1.3` draft remains
  unpushed). Published v1.2.0 / draft v1.3.0 distinction retained; no formal v1.3.0
  compliance claimed.
- **Application metadata:** `index.html` gains canonical + `og:url` for
  `https://calc.kovina.org/`; `scripts/verify.mjs` allows only that origin in shell
  metadata and rejects remote resources. Patch release **v0.1.2** per Kovina SemVer
  (small improvement/documentation closure).
- **Stable maintenance:** `CLAUDE.md`/`AGENTS.md` updated; feature development frozen
  until explicitly authorised. Previous tags `v0.1.0` and `v0.1.1` preserved.
- **Final state:** CI `verify` green on the closure PR and `main`; production deployment
  built from final `main` (shell 196,170 gzip bytes excluding `sw.js`, SW
  `opencalc-v0.1.2-<hash>`); branch protection and repository security re-verified;
  working tree clean; no background processes.
