# Deployment and recovery

## Production

| Item                                          | Value                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| Live URL                                      | https://opencalc-nine.vercel.app/                                        |
| Vercel project                                | `opencalc` (`prj_pCwuopoClv01XQx0ZeIy2ItVBmxt`)                          |
| Vercel team                                   | `sparsh-sams-projects` (`team_yo1pKJ2giOUXt73HlPnKbkjb`, Hobby)          |
| Git link                                      | `github/sparshsam/opencalc`, production branch `main`                    |
| Framework                                     | Vite (install `npm ci`, build `npm run build`, output `dist`)            |
| Node runtime                                  | 26.x (Vercel default; local/CI Node ≥ 24)                                |
| Deployment protection                         | Vercel Authentication for **Preview only**; production is public         |
| Custom domain                                 | **Not configured.** `calc.kovina.org` is reserved for after owner review |
| Environment variables / functions / databases | None                                                                     |

Pushing to `main` triggers a production deployment automatically. Pull requests get
preview deployments behind Vercel Authentication (preview-only protection).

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
curl -sI https://opencalc-nine.vercel.app/            # 200, CSP + security headers
curl -s  https://opencalc-nine.vercel.app/sw.js | head -c 120   # versioned worker
curl -sI https://opencalc-nine.vercel.app/assets/<hashed>.js    # immutable cache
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
