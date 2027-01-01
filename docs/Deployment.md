# Deployment and recovery

## Production

| Item                                          | Value                                                            |
| --------------------------------------------- | ---------------------------------------------------------------- |
| Canonical production URL                      | **https://calc.kovina.org/**                                     |
| Vercel project                                | `opencalc` (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`)                  |
| Vercel team                                   | `sparsh-sams-projects` (`team_yo1pKJ2giOUXt73HlPnKbkjb`, Hobby)  |
| Git link                                      | `github/sparshsam/opencalc`, production branch `main`            |
| Framework                                     | Vite (install `npm ci`, build `npm run build`, output `dist`)    |
| Node runtime                                  | 26.x (Vercel default; local/CI Node ≥ 24)                        |
| Deployment protection                         | Vercel Authentication for **Preview only**; production is public |
| Canonical custom domain                       | **https://calc.kovina.org/** (configured 2027-01-01; see below)  |
| Environment variables / functions / databases | None                                                             |

Pushing to `main` triggers a production deployment automatically. Pull requests get
preview deployments behind Vercel Authentication (preview-only protection).

### Canonical custom domain (`calc.kovina.org`)

- Cloudflare DNS: **DNS-only CNAME** `calc.kovina.org` → `cname.vercel-dns.com`
  (no proxy, TTL 300). This is the exact target Vercel requires for a subdomain on
  Vercel DNS; no A/AAAA/TXT change was needed.
- Attached to the existing `opencalc` Vercel project (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`)
  on 2027-01-01; `verified: true` immediately (no verification challenge).
- TLS: Let's Encrypt certificate `CN=calc.kovina.org`, valid 2027-01-01 → 2027-04-01,
  auto-renewed by Vercel. HTTP/2 + TLS 1.3; `http://` returns `308` to
  `https://calc.kovina.org/`.
- Production is public on the custom domain without Vercel Authentication (preview
  deployments remain protected).
- `opencalc-nine.vercel.app` (and the other Vercel aliases) continue to resolve as the
  project's default Vercel URL, but **`https://calc.kovina.org/` is the canonical
  origin**: it is declared in `index.html` (`rel="canonical"`, `og:url`), the README,
  the manifest and the documentation. `scripts/verify.mjs` rejects any remote URL in
  the shell other than this canonical origin.
- Verified after attachment (logged-out fresh browser): HTTP 200 with CSP, HSTS,
  Permissions-Policy, Referrer-Policy, nosniff and X-Frame-Options; service worker
  scope `https://calc.kovina.org/`, script `https://calc.kovina.org/sw.js`, cache
  `opencalc-v0.1.1-9edb13dbccda9596`; `2 + 3 = 5`; `200 + 10% = 220`; offline reload
  `6 × 7 = 42`; manifest standalone with 192/512 icons (200); every request to
  `https://calc.kovina.org`; zero console errors.
- To re-add on a rebuilt project: `vercel domains add calc.kovina.org` (or add via the
  Vercel dashboard) and point the CNAME at `cname.vercel-dns.com`.

## Build pipeline

`npm run build` = `prebuild (licenses.mjs)` → `tsc --noEmit` → `vite build` →
`scripts/shell.mjs`:

1. `vite build` emits hashed JS/CSS/fonts and copies `public/` (icons, manifest, robots,
   licences, `icon.svg`, `theme-init.js`).
2. `shell.mjs` preloads the two Latin Geist faces in `dist/index.html`.
3. `shell.mjs` hashes `scripts/sw.js` plus every built file into
   `opencalc-v<version>-<16 hex>` and writes `dist/sw.js` precaching all of them
   (v0.1.1: 20 files including `/theme-init.js`).
4. The gzip shell budget is enforced at **200,000 bytes** (v0.1.1 build: 196,138 bytes
   excluding `sw.js`; v0.1.0 was 194,682 reported / 194,756 local; over budget fails
   the build).

## Headers (`vercel.json`)

Applied to every response:

- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self';
img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self';
worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none';
form-action 'none'`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Cross-Origin-Opener-Policy: same-origin`
- `/assets/*`: `Cache-Control: public, max-age=31536000, immutable`
- `/sw.js`: `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /`

## Verification after deploying

```bash
curl -sI https://calc.kovina.org/            # 200, CSP + security headers
curl -s  https://calc.kovina.org/sw.js | head -c 120   # versioned worker
curl -sI https://calc.kovina.org/assets/<hashed>.js    # immutable cache
```

Then in a browser: load the production URL logged out, verify calculations, manifest,
installed service worker, offline reload, and that the deployment corresponds to the
release commit (`vercel inspect` / deployment metadata). No Vercel Authentication
prompt may appear on production.

## Rollback

Vercel keeps every production deployment. To roll back:

- Dashboard → Deployments → choose the previous Ready production deployment → **Promote
  to Production**, or
- `vercel promote <deployment-url> --yes` from the linked directory.

After a rollback, reload the site twice: the first load installs the rolled-back
service-worker version; old caches are deleted on activation. Because the service worker
precaches a hashed file list, a stale cache can never mix assets from different builds.

## Recovery

- Source is on GitHub (`main`, tags). `git clone https://github.com/sparshsam/opencalc.git`
  reproduces any release (`git checkout v0.1.0`).
- No runtime secrets, environment variables or databases exist to restore.
- If the Vercel project is lost, re-import the GitHub repository with framework Vite,
  build `npm run build`, output `dist`, production branch `main`; `vercel.json` in the
  repo restores headers and build settings automatically.
- Local checklist and exact commands: [Release.md](Release.md).
