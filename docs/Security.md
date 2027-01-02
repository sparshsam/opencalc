# Security, privacy and production readiness

## Threat model (proportionate)

OpenCalc is a static, client-only calculator with no accounts, no server code, no
database and no user-authored content stored anywhere but the user's own browser.
The relevant risks are: a malicious expression executing code, accidental network
exfiltration, unsafe storage handling, supply-chain compromise, and misleading privacy
claims.

## Controls in place

| Area                    | Control                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expression handling     | Custom lexer + recursive-descent parser over a data token model. **No `eval`, `new Function`, `setTimeout(string)` or HTML injection.** The bundle check in `verify.mjs` rejects `eval(`.                                       |
| Resource bounds         | 512-char expressions, 256 tokens, 64 nesting depth, 16 input digits, factorial ≤ 1000, exponent guards — malformed or hostile input fails fast.                                                                                 |
| Network                 | No fetch/XHR/WebSocket calls in application code. `connect-src 'self'` and `default-src 'self'` in CSP; no remote fonts, CDN scripts or analytics. `verify.mjs` scans built assets for remote URLs.                             |
| Content-Security-Policy | Strict `default-src 'self'` (see Deployment.md) served by `vercel.json`. No `unsafe-inline`, no `unsafe-eval`.                                                                                                                  |
| Headers                 | `Referrer-Policy: no-referrer`, restrictive `Permissions-Policy` (camera, microphone, geolocation, payment, usb denied), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`. |
| Storage                 | All reads validated field by field; corrupted values repaired; quota/blocked storage falls back to memory and is disclosed in Settings. Keys namespaced `opencalc.*.v1`. History bounded to 200 entries.                        |
| Service worker          | Fixed precache list from the build; same-origin GET only; versioned caches; only deletes `opencalc-*` caches; no user-controlled URLs fetched into cache.                                                                       |
| Dependencies            | Exact versions pinned in `package.json`, lockfile committed; `npm audit` = **0 vulnerabilities** (2026-01-01); Dependabot weekly (npm + GitHub Actions, dev deps grouped).                                                      |
| Licences                | GPL-3.0-only for OpenCalc; bundled deps are MIT/ISC/BSD/Apache-2.0/MPL-2.0/OFL-1.1; full texts in `public/licenses.txt`; Geist OFL included at `src/assets/fonts/Geist-OFL.txt`.                                                         |
| Secrets                 | None in the repository or build; `.env*` ignored; `persist-credentials: false` in CI checkout.                                                                                                                                  |
| CI supply chain         | GitHub Actions pinned by commit SHA; workflow permissions `contents: read`; concurrency cancels superseded runs.                                                                                                                |
| Vulnerability reporting | Private GitHub vulnerability reporting enabled (see `SECURITY.md`); no public vulnerability issues.                                                                                                                             |

## Privacy statement (verified against the code)

- No accounts, sign-in, telemetry, analytics, crash reporting, advertising or tracking.
- No remote calculation. The `decimal.js` engine runs locally in the bundle.
- No remote fonts: Geist and Geist Mono are self-hosted WOFF2 subsets with OFL licences.
- The only persisted data are preferences, optional history entries and a memory value in
  `localStorage` on the user's device. Nothing leaves the browser.
- The service worker handles same-origin GET requests for precached files only.

## Production-readiness review

- **Canonical origin & TLS:** production is served at `https://calc.kovina.org/` over
  HTTP/2 + TLS 1.3 with a Let's Encrypt certificate (valid 2027-01-01 → 2027-04-01,
  auto-renewed); HTTP is redirected 308 to HTTPS; HSTS is enabled. Preview deployments
  remain behind Vercel Authentication.
- **External requests:** none (verified by CSP, bundle scan and production browser run
  where every request targeted `https://calc.kovina.org`).
- **Permissions:** only Vibration and Clipboard-write where available and user-initiated;
  both are graceful when denied or absent.
- **Bundle size / performance:** 309.7 kB raw JS (97.1 kB gzip), 20.4 kB CSS (5.1 kB
  gzip), four font subsets (79 kB total), theme-init.js < 1 kB. Total shell 196,170
  gzip bytes; budget 200,000.
- **Startup/input responsiveness:** local screenshots and e2e runs complete in
  milliseconds per interaction; no animation loop or polling exists. The only timer is
  the 1.4 s "Copied" confirmation.
- **Fonts/licences:** verified; OFL text bundled.
- **Dependency upgrades:** TypeScript 7 is available but intentionally not adopted while
  typescript-eslint 8 requires TypeScript 6; no blind upgrades performed.

## Known and accepted limitations

- Vercel Hobby plan limits some organisation-level GitHub security features; secret
  scanning/push protection availability depends on the plan and repository visibility.
- `localStorage` contents are readable by any script that gets injected into the origin;
  the strict CSP (no inline scripts, self-only) is the mitigation. No sensitive data is
  stored there anyway.
- The CSP relies on Vercel applying `vercel.json` headers; on another host equivalent
  headers must be configured at the CDN/server.
- Hobby-plan Web Authentication for Preview deployments is enabled; production is public
  by design.
