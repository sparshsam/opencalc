# Roadmap

## v0.1.0 — released (first official release)

Complete offline iPhone-first PWA: standard and scientific calculators, memory, history,
settings, 34-digit decimal engine, verified PWA shell and documentation.

Pending from v0.1.0: physical iPhone acceptance by the owner, and configuration of
`calc.kovina.org` after owner review (the Vercel project is currently served at
`https://opencalc-nine.vercel.app/`).

## v0.1.1 — design refinement (2027-01-01)

Kovina design-standards compliance and interaction refinement without redesign:
canonical motion tokens with press/entrance/validation/theme behaviour, reduced-motion
and preference adaptations, monophonic sound limiter, startup theme script (no flash),
installed-mode install-guidance rule, compliance matrix and experience record. See
`CHANGELOG.md`.

## v0.1.x — maintenance

- Fix anything found during physical iPhone acceptance of v0.1.0/v0.1.1.
- Keep dependencies patched through Dependabot (reviewed, never blind upgrades).

## v0.2.0 — candidate themes (not authorised yet)

- Custom domain `calc.kovina.org`.
- Localisation and RTL logical properties (English-only today).
- Optional history search or date grouping.
- Scientific-mode density improvements for very small screens.

## Future native platforms

The engine, reducer and platform adapters are deliberately framework-free. Native
applications reusing them could target:

- iOS (SwiftUI) — with real CoreHaptics feedback through the feedback adapter seam.
- Android (Kotlin/Compose).
- Windows, macOS and Linux desktop shells.

No native wrapper projects exist yet; they should be created only with explicit owner
authorisation and must keep the same mathematical guarantees and tests.

## Explicitly not planned

- Accounts, cloud sync, telemetry, analytics or advertising.
- Server-side calculation or AI inference.
- Paid features or subscriptions.
