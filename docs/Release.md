# Release process

OpenCalc follows semantic versioning. `v0.1.0` is the first official release.

## Pre-flight gates (all must pass)

1. Working tree clean except release metadata; on the release commit.
2. `npm ci` from the lockfile.
3. `npm run check` — Prettier, ESLint, strict TypeScript, 72 contrast checks (18 pairs
   × 4 palettes), Vitest (engine, audit, property, reference, reducer, UI, motion,
   theme-init, feedback), production build, PWA/offline verification, bundle budget.
4. `npm run e2e` — Playwright end-to-end on Chromium, Firefox and WebKit (CI installs
   all three with `--with-deps`).
5. `npm audit --audit-level=moderate` — zero known vulnerabilities.
6. GitHub Actions `verify` workflow green on the release commit.
7. Production deployment Ready and verified against the release commit
   (see [Deployment.md](Deployment.md)); production responds without authentication.

## Release steps

```bash
# 1. Final metadata
#    - package.json version (0.1.0)
#    - CHANGELOG.md entry with date and summary
#    - README live link / screenshots / version references
#    - CLAUDE.md and AGENTS.md byte-identical and current

# 2. Commit and integrate through a pull request
git push origin HEAD:feat/v0.1.0
gh pr create --fill
# wait for CI "verify" to pass, then merge the PR into main

# 3. Confirm production
#    Vercel deploys main automatically. Verify:
curl -sI https://calc.kovina.org/
#    and confirm the deployment commit SHA matches the release commit.

# 4. Tag and publish
git tag -a v0.1.0 -m "OpenCalc v0.1.0"
git push origin v0.1.0
gh release create v0.1.0 --title "OpenCalc v0.1.0" --notes-file <(sed -n ... CHANGELOG.md)
```

## Branch protection (`main`)

- Required status check: **`verify`** (strict — branch must be up to date).
- Force pushes and branch deletion blocked; administrators enforced.
- **No required pull-request review count** — intentional solo-maintainer configuration;
  adding review requirements would lock out the sole owner.
- If an authorised release operation is blocked by protection, record the configuration,
  relax only the blocking rule, complete the operation, and restore immediately. Never
  leave `main` unprotected.
- No force-push and no rewriting of published history, ever.

## Owner status at closure

- Engineering/design: the owner approved v0.1.1 from an engineering and design
  standpoint. Feature development is frozen; OpenCalc is in stable maintenance.
- Canonical production URL: **https://calc.kovina.org/** (configured during closure;
  see `docs/Deployment.md`).
- Outstanding: the physical-iPhone acceptance checks below remain with the owner.

## v0.1.1 refinement acceptance (owner, physical iPhone)

In addition to the v0.1.0 checklist, when reviewing v0.1.1 confirm:

- [ ] Keys and buttons compress smoothly on contact (0.97 scale) and release naturally;
      rapid tapping never drops input.
- [ ] Opening History/Settings shows a subtle entrance (no sliding panel or flash).
- [ ] `1 ÷ 0 =` shows the error message with one brief shake; ordinary typing and
      "2 +" do not shake. The error clears and the next calculation is correct.
- [ ] Switching theme in Settings never shows colour interpolation or leftover
      animation; startup uses the last chosen theme with no dark/light flash.
- [ ] With iPhone **Reduce Motion** enabled in Accessibility settings: sheets appear
      instantly, errors do not shake, keys still show a pressed colour, all maths works.
- [ ] Key sounds (after enabling) are short, quiet, do not overlap into noise during
      rapid input, and never play on launch.
- [ ] When opened from the Home Screen, Settings no longer shows install guidance.
- [ ] The app looks and feels like the OpenCalc you already approved (v0.1.0).

## Post-release verification

- `gh run list` / Actions: `verify` green on `main`.
- Production URL loads publicly, calculates offline, serves manifest/sw/icons with the
  expected headers, and its deployment SHA equals the `v0.1.0` tag commit.
- GitHub release published with notes; tag annotated.
- Working tree clean; `git status` empty.

## Pending owner acceptance (not a code gate)

Physical iPhone installation and on-device checks have **not** been performed by the
engineering session. Before accepting v0.1.0 the owner should verify on a real iPhone
(Safari, iOS current):

- [ ] Open `https://calc.kovina.org/` in Safari; confirm it loads without login.
- [ ] Share → Add to Home Screen; confirm the icon, title "OpenCalc" and standalone
      launch (no Safari chrome).
- [ ] Confirm layout clears the notch/Dynamic Island, home indicator and rounded corners
      in portrait and landscape.
- [ ] Confirm the standard keypad fits without scrolling; open the scientific keypad in
      portrait and confirm every function is reachable.
- [ ] Calculate `200 + 10% =` → 220, `1 ÷ 3 × 3 − 1 =` → 0, `sin(30) =` → 0.5,
      `1 ÷ 10^30 =` → 1e-30.
- [ ] Open Settings: no haptic toggle is shown (iOS has no vibration API); the note
      explains why. Enable key sounds and confirm clicks work after a tap.
- [ ] Enable aeroplane mode, force-quit and reopen the Home Screen app; confirm it
      launches and calculates offline.
- [ ] Change theme (System/Light/Dark), history on/off and number format; close the app
      completely, reopen and confirm they persisted.
- [ ] Check VoiceOver reading of the display, keypad keys, memory strip and sheets.
- [ ] Report any findings for a v0.1.x patch.

## Rollback

Promote the previous production deployment in Vercel (see Deployment.md). If a bad tag
was published, publish a new patch version — never move or delete a published tag
silently.
