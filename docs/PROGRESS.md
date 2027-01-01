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
| 7   | Production Vercel deployment                       | Project `opencalc` Git-linked to `main`; https://opencalc-nine.vercel.app/ verified publicly             |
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
- Production: https://opencalc-nine.vercel.app/ — verified publicly in a fresh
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
