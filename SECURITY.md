# Security policy

## Reporting a vulnerability

Please report security issues **privately** through GitHub's private vulnerability
reporting:

**https://github.com/sparshsam/opencalc/security/advisories/new**

Do not open a public issue for a vulnerability. Include the affected version, a
description, reproduction steps and any impact assessment. You can expect an initial
response within a few days.

## Scope

OpenCalc is a static, client-only calculator. Relevant areas include:

- Expression parsing and evaluation (code execution, resource exhaustion)
- Service worker and caching behaviour (cache poisoning, scope escape)
- Storage handling (data corruption, unintended data exposure)
- Content-Security-Policy and security headers on the production deployment
- Bundled dependencies and fonts

Out of scope: physical device access, denial of service from the device itself, and
issues in browsers or hosting providers outside our control.

## Supported versions

| Version               | Supported |
| --------------------- | --------- |
| 0.1.x                 | Yes       |
| < 0.1.0 (pre-release) | No        |

## How we protect the project

- No `eval`, `new Function` or dynamic code execution of user input.
- Strict CSP `default-src 'self'` and security headers configured in `vercel.json`.
- No network requests, telemetry, remote fonts or third-party scripts.
- Exact dependency pins with a committed lockfile, weekly Dependabot updates and
  `npm audit` in CI (currently zero known vulnerabilities).
- GitHub Actions pinned to commit SHAs with read-only workflow permissions.
- See [docs/Security.md](docs/Security.md) for the full production-readiness review.
