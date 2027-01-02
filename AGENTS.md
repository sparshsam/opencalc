# OpenCalc by Kovina · stable maintenance handover

**Mathematics, beautifully simplified.** OpenCalc is a free, open-source, private,
local-first, offline-capable calculator for the web — iPhone home screen first. No
accounts, analytics, advertising, telemetry, remote fonts, remote calculations or paid
infrastructure. GPL-3.0-only licensed. Read the Kovina standards before work
(`https://github.com/sparshsam/kovina/tree/main/standards`) and verify
privacy/security/accessibility/brand/PWA/design requirements independently. **Keep this
file byte-identical to `CLAUDE.md`.**

## Project status — stable maintenance, feature development frozen

OpenCalc is **released and in stable maintenance**. The owner approved v0.1.1 from an
engineering and design standpoint on 2027-01-01. **Feature development is frozen until
explicitly authorised by the owner.** Permitted work without further authorisation:
release-closure housekeeping, genuine defect fixes, accessibility/security corrections,
dependency patches (reviewed, never blind), documentation accuracy, and completion of
the owner's physical-iPhone acceptance checks. New features, redesigns and speculative
refinements are out of scope until the owner asks.

- **Current release:** `0.1.2` — release closure (canonical domain + maintenance
  transition; no design, engine or functional changes). Package version 0.1.2.
- **Canonical production URL:** **https://calc.kovina.org/** (Vercel project
  `opencalc`; Cloudflare DNS-only CNAME → `cname.vercel-dns.com`; Let's Encrypt
  certificate auto-renewed by Vercel). `opencalc-nine.vercel.app` remains the
  non-canonical Vercel default alias. The canonical origin is declared in
  `index.html` (`rel="canonical"`, `og:url`), README and docs; `scripts/verify.mjs`
  rejects any remote shell URL other than this origin.
- **Owner acceptance:** v0.1.1 engineering and design approved; **physical-iPhone
  acceptance checks remain outstanding** (checklist in `docs/Release.md`). v0.1.0 was
  reviewed by the owner in desktop and iPhone browsers. Never report tier 3/4
  device/owner verification as passed from emulation.
- **Preserved release history (never rewrite or delete tags):**
  - `v0.1.0` → `33cbe39` (PR #2; app merge PR #1 `419fb86`) — first release.
  - `v0.1.1` → `7a1c24f` (PR #4; app merge PR #3 `2f64283`) — design refinement.
  - `v0.1.2` → release-closure merge commit on `main`.
- **Standards status (re-checked at closure, 2027-01-01):** published canonical is
  **v1.2.0** (`sparshsam/kovina` `origin/main` `39670fd`; origin branches `main`,
  `feat/standards-complete-app-anatomy`, `app-icons-design` all carry v1.2.0). The
  eight-discipline design standard (**v1.3.0**) is still an **unpublished local draft**
  (`standards/design-experience-1.3` @ `6109b79`, not on origin). OpenCalc applies its
  requirements as the design brief the owner confirmed, but **formal v1.3.0 compliance
  is not claimed** while unpublished. Never modify the central standards repository.
- **Adoption record:** `.kovina/experience.json` — adoption level **L1** (not L2;
  device/owner tiers unavailable), craft 4★ each discipline, exceptions EXC-001–003.
  Compliance matrix: `docs/Compliance.md`; direction: `docs/experience/direction.md`;
  acceptance record: `docs/experience/acceptance-2027-01.md`.

## Maintenance procedures

1. Start with `git status`, `npm run check`, and `npm run e2e` on the current `main`.
2. Work on a branch; make meaningful commits; open a pull request (PR-only workflow).
3. CI `verify` must be green (format, lint, typecheck, 72 contrast checks, 236 Vitest
   tests, build + PWA verification, Playwright Chromium/Firefox/WebKit, `npm audit`).
4. Merge only after green CI; Vercel deploys `main` to production automatically.
5. Verify production on **https://calc.kovina.org/** (headers, SW version, calculations,
   offline reload, manifest, zero console errors) and that the deployment commit matches
   `main`.
6. Update `CHANGELOG.md`, `package.json` version (SemVer: PATCH for fixes/small
   improvements/docs), tag annotated `vX.Y.Z`, publish GitHub release. Never force-push,
   rewrite published history or move/delete a published tag.
7. Keep `CLAUDE.md` byte-identical to `AGENTS.md`, and keep `docs/PROGRESS.md` current.
8. Rollback: promote the previous production deployment in Vercel
   (`docs/Deployment.md`). No secrets, environment variables or databases exist.

Dependency patches come through Dependabot; review, run the full pipeline, and never
upgrade TypeScript past 6.0.3 without resolving typescript-eslint compatibility (no
blind upgrades). No animation library is needed — motion is CSS tokens only.

## Outstanding owner checks (not engineering gaps)

Physical iPhone (Safari, current iOS) checklist in `docs/Release.md`: installation from
Safari → Add to Home Screen on https://calc.kovina.org/; safe areas/notch/Dynamic
Island/home indicator in portrait and landscape; standard keypad fits without scrolling
and scientific pad reachable in portrait; press feel and rapid tapping; sheet entrance;
`1 ÷ 0 =` single brief shake then recovery; theme switching with no interpolation or
startup flash; iPhone Reduce Motion behaviour (instant sheets, no shake, pressed colour
still shown, maths works); key sounds off by default, quiet, monophonic, no autoplay;
no install guidance when launched from the Home Screen; offline relaunch after
aeroplane mode + force-quit; state persistence across full app close; VoiceOver on the
primary flow. Report findings as a `v0.1.x` patch.

## Future development priorities (only when explicitly authorised)

1. Fix findings from the owner's physical-iPhone acceptance checks.
2. Keep dependencies patched and accessibility/security corrections current.
3. When Kovina v1.3.0 is published, reconcile `docs/Compliance.md`,
   `.kovina/experience.json` and the acceptance record against the final text and
   release a patch.
4. Then, only with owner authorisation: localisation and RTL, optional history search,
   on-device performance measurement/Lighthouse gate, and native wrappers (iOS,
   Android, Windows, macOS, Linux) reusing `src/engine/`, `src/state/` and the
   `src/platform/` adapters. No native scaffolds exist.
   Anything else requires a new owner-scoped milestone.

## Architecture and correctness rules (unchanged, durable)

- `src/engine/` has no React, DOM, browser or storage dependencies. **Do not modify the
  engine, precision strategy, reducer semantics or persistence without a genuine defect
  and regression tests.** v0.1.1/v0.1.2 changed none of them.
- Precision: decimal.js 10.6.0, 34-digit working precision, 15-digit display,
  ROUND_HALF_UP, scientific notation at exponent ≥ 21 or ≤ −7, contextual percentages
  (`A ± B% = A ± A·B/100`, `A × B% = A·B/100`, `A ÷ B% = A ÷ (B/100)`, bare `B% = B/100`).
- Rounding-error propagation: exact operands whose operation needs no rounding carry zero
  error (`1e33 + 1 − 1e33 = 1`); inexact results within their bound normalise to 0
  (`1 ÷ 3 × 3 − 1 = 0`); never suppress legitimate small results (`1 ÷ 10^30 = 1e-30`,
  `sin(1e-20)` preserved). `tests/audit.test.ts` guards these.
- Function keys insert `fn` **and** a real `lparen` token so display and parse agree;
  `fn` renders its name only. `tests/audit.test.ts` guards keypad function scope.
- Reused answers/history/copies use the 15-digit rounded `plain` — explicit policy.
- Errors have stable codes (`syntax`, `division-by-zero`, `domain`, `factorial-domain`,
  `too-large`, `too-long`, `empty`) and plain-language messages. Never use `eval()` or
  dynamic execution for user expressions; tokens are data.
- Bounds: 512 chars, 256 tokens, depth 64, 16 input digits, factorial ≤ 1000.
  Known policy limits: `(-8)^(1/3)` domain error (use `3 ʸ√ -8`), `0^0 = 1`, `mod`
  truncates toward zero, values below `1e-3200` normalise to zero.
- `src/state/` is pure. **Never duplicate state logic in React components.** Components
  dispatch `CalcKey`s through `press()` and react to semantic `FeedbackEvent`s.
- `src/platform/` owns every browser capability boundary. `src/ui/` renders only;
  `src/styles/` is the single design system. App keeps synchronous refs for calc/settings
  so rapid key bursts never read stale state.
- Never duplicate state logic or motion values in components: the design disciplines
  (Form, Motion, Material, Touch, Sound, Presence, Access, Performance) are ongoing
  maintenance requirements — see `docs/Design.md` and `docs/Compliance.md`.

## Design, motion, sound and access invariants (v0.1.1 — keep green)

- Motion tokens declared once in `src/styles/tokens.css`; **no literal durations or
  easing curves in component CSS** (`tests/motion.test.ts` enforces, EXP-T3). Press
  scale 0.97 over 150 ms ease-out on every control; entrances from scale 0.97 + opacity
  0; single 360 ms validation shake (`0/−10/10/−6/6/−3/0`) only on rejected submissions
  (equals on invalid calculation, rejected paste) via a remount pulse; never on
  incomplete typing or previews.
- Theme changes go through `applyResolvedTheme`: add `.theme-switching`, set
  `data-theme`/meta, remove the class after the next paint (generation-guarded).
  `public/theme-init.js` applies stored/system theme before first paint (external script
  for `script-src 'self'`; precached and checked by `scripts/verify.mjs`).
- Reduced motion removes entrances, shake, press scale and switch travel; pressed colour
  states and all mathematics remain. `prefers-contrast: more` and
  `prefers-reduced-transparency: reduce` palettes are verified by the contrast script
  (18 pairs × 4 palettes = 72 checks; base dark/light + increased contrast dark/light).
- Recorded exceptions: EXC-001 brand charcoal `#0e100f` instead of true black (allowed by
  PWA_STANDARD per-app brand dark; owner accepted); EXC-002 accent adapts per palette for
  AA; EXC-003 `--motion-error: 360ms` + `--motion-ease-linear`. Record any new exception
  in `docs/Compliance.md` and `docs/experience/direction.md`.
- Sound: off by default, synthesized locally, lazy `AudioContext` inside the user
  gesture, monophonic limiter (~12 ms release previous voice). Never autoplay; never
  sole carrier of meaning.
- Haptics: Vibration API only where genuinely present (Android Chromium). **iPhone Safari
  and installed iOS PWAs expose no vibration API — never claim native iPhone haptics.**
  Settings shows an explanation, not a fake toggle. `src/platform/feedback.ts` is the
  seam for future native iOS haptics.
- Presence: install guidance hidden when running standalone (EXP-W22). Updates are a
  quiet banner with explicit Reload; never auto-reload mid-calculation.
- Accessibility: real buttons with names, ≥ 44 px targets, native `<dialog>` focus
  trap/restore, polite `aria-live` announcements (never chattering during rapid entry),
  non-colour error text, zoom never disabled, reflows at 320 px equivalent.
- Not applicable, deliberately not added: multi-step directional navigation, accordions/
  `interpolate-size`, custom tooltip system (native `title` hints only), drag/flick/
  carousel gestures, procedural texture.

## PWA, storage and verification

- `scripts/shell.mjs` preloads Latin fonts, compiles `scripts/sw.js` into
  `opencalc-v<version>-<hash>`, precaches every built file (including `/theme-init.js`),
  enforces the **200,000 gzip-byte** shell budget (v0.1.1/v0.1.2: ~196 kB excluding
  `sw.js`).
- Worker: `skipWaiting()` on install, `clients.claim()` on activation, deletes only old
  `opencalc-*` caches. Cache-first for the precached shell; same-origin GET only.
- `localStorage` keys: `opencalc.settings.v1`, `opencalc.history.v1`,
  `opencalc.memory.v1`; validated field by field; malformed data repaired; blocked
  storage falls back to memory and is disclosed in Settings; history optional, max 200
  entries. Calculations never leave the device.
- Verification commands:

```
npm ci                # install exactly from lockfile (Node >= 24)
npm run check         # prettier, eslint, tsc, 72 contrast checks, 236 vitest, build, PWA verify
npm run e2e           # Playwright production build: Chromium, Firefox, WebKit
npm run verify        # PWA shell, canonical metadata, offline VM lifecycle
npm run icons         # regenerate PWA icons
npm run screenshots   # docs/screenshots set (needs npm run preview on :4173)
npm run recordings    # docs/media interaction clips
```

Local e2e baseline: Chromium 38/38; Firefox 36 passed / 2 skipped (synthetic paste);
CI runs Chromium + Firefox + WebKit (`verify` was 112 passed / 2 expected skips /
0 flaky at v0.1.1). Static screenshots are pixel-identical to v0.1.0
(`docs/screenshots/v0.1.0/` baseline; `docs/screenshots/` current).

## GitHub, deployment and security

- Repository `https://github.com/sparshsam/opencalc`, default branch `main`, GPL-3.0-only.
- CI `.github/workflows/ci.yml`, job **`verify`**: pinned checkout
  (`persist-credentials: false`), Node 24, `npm ci`, `npm run check`, Playwright browser
  install, `npm run e2e`, `npm audit --audit-level=moderate`; permissions
  `contents: read`.
- Branch protection on `main` (verified at closure): required status check **`verify`**
  (strict), enforce-admins, no force pushes/deletions, required conversation resolution,
  **no review count** (solo maintainer — do not lock the owner out). Do not leave `main`
  unprotected; if an authorised operation needs relaxation, record it, relax only the
  blocking rule, complete the operation, restore immediately.
- Repository security enabled: private vulnerability reporting, Dependabot alerts +
  security updates, secret scanning + push protection, Actions default permissions
  read-only (GitHub plan limits: non-provider secret-scanning patterns/validity checks
  unavailable).
- Vercel: project `opencalc` (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`), team
  `sparsh-sams-projects` (`team_yo1pKJ2giOUXt73HlPnKbkjb`), Git-linked to
  `github/sparshsam/opencalc`, production branch `main`, framework Vite, `npm ci`,
  `npm run build`, output `dist`, Node 26.x. Vercel Authentication applies to **preview
  deployments only**; production (including `calc.kovina.org`) is public. No env vars,
  functions or databases. Headers (CSP, HSTS, Permissions-Policy, Referrer-Policy,
  nosniff, X-Frame-Options) come from `vercel.json`. Do not modify DNS, Cloudflare or
  unrelated Vercel projects.

## Five-star hotel management expectations

Quiet, polished front of house; accurate engineering; housekeeping with no dead code or
temp files; guest safety through privacy, accessibility and calculation integrity;
service continuity through offline operation, safe updates, stable deployment and
documented recovery; honest handover documentation. A feature is complete only when it
works reliably, has appropriate verification and is maintainable. Start any future
session by reading this file, `docs/PROGRESS.md` (history), `docs/Compliance.md`,
`docs/Deployment.md` and `docs/Release.md`, then running `npm run check`.
