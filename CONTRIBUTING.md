# Contributing to OpenCalc

Thanks for wanting to improve OpenCalc. The product promise is small and strict: a
calm, precise, private, local-first, offline calculator. Contributions must preserve it.

## Ground rules

- **Offline, private, account-free.** No network requests, analytics, remote fonts,
  accounts, server-side computation or advertisements.
- **Honest mathematics.** Decimal arithmetic only; no JavaScript floating point for
  results. Every behaviour change in `src/engine` or `src/state` needs tests
  (regression tests for bug fixes, property tests where identities apply).
- **Accessible by default.** Controls are real buttons with names; touch targets ≥ 44 px;
  colours must pass `node scripts/contrast.mjs`; motion respects `prefers-reduced-motion`.
- **No `eval`.** Expressions are tokenised data, never executed.
- **No blind dependency upgrades.** Pin exact versions; explain any upgrade in the PR.

## Getting started

```bash
npm ci
npm run dev      # http://localhost:5173
```

## Before opening a pull request

```bash
npm run format
npm run check    # format, lint, typecheck, contrast, tests, build, PWA verify
npm run e2e      # Playwright (install browsers once: npx playwright install)
```

CI runs the same commands on Chromium, Firefox and WebKit (`verify` check). A pull
request must pass `verify` before merging.

## Where things live

| Change                                  | Location                               |
| --------------------------------------- | -------------------------------------- |
| Arithmetic, parsing, formatting         | `src/engine/` (+ `docs/Engine.md`)     |
| Key rules, history, settings validation | `src/state/`                           |
| Browser capabilities, feedback, storage | `src/platform/`                        |
| React components                        | `src/ui/`                              |
| Design tokens, layout                   | `src/styles/` (+ `docs/Design.md`)     |
| Build/PWA scripts                       | `scripts/`                             |
| Tests                                   | `tests/` (Vitest), `e2e/` (Playwright) |

Read [AGENTS.md](AGENTS.md) before substantial work — it is the engineering contract for
this repository.

## Reporting bugs and security issues

- Bugs: use the issue template with the expression, expected and actual result, and
  device/browser.
- Security: follow [SECURITY.md](SECURITY.md) — never a public issue.

## Licence

By contributing you agree your work is licensed under the repository's GPL-3.0-only licence.
