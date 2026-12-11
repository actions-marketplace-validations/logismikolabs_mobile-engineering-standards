# SBOM Generation

A software bill of materials lists every component that ships in the app,
with versions and licenses. Generate one per production release and keep
it with the release artifacts: it is the fastest way to answer "are we
affected by CVE X" and "which licenses do we ship".

## Format choice

Use **CycloneDX** (JSON) as the default. It is the format most scanners,
registries, and store-adjacent tooling consume, and this repo ships a
dependency-free generator for npm lockfiles. SPDX is equally acceptable;
pick one per organization and stay consistent, because consumers compare
SBOMs across releases.

## Per ecosystem

| Ecosystem | Command |
|---|---|
| npm (Expo, Capacitor, web) | `node scripts/sbom.mjs --lockfile package-lock.json --out sbom.cdx.json` (from `templates/scripts/sbom.mjs`), or a full CycloneDX npm plugin when you need features beyond the lockfile |
| Android (Gradle) | CycloneDX Gradle plugin (`org.cyclonedx.bom`) producing `build/reports/bom.json` in the release build |
| iOS (SwiftPM) | `swift package generate-asset-manifest` is not an SBOM; use a scanner such as Syft against the built `.app`/IPA, or the CycloneDX Swift tooling your CI already trusts |
| Flutter | Syft against the built AAB/IPA, or `flutter pub deps --json` converted by your scanner |

Syft (anchore/syft) is the pragmatic universal fallback: one binary reads
npm, Gradle, SwiftPM, and pub projects plus finished artifacts. Adopt it
when per-ecosystem generators disagree, not by default.

## Policy

- Generate the SBOM in the production artifact workflow
  (`templates/expo/production-artifact.yml` pattern) and upload it with
  the size report as a workflow artifact, or attach it to the GitHub
  release.
- Diff SBOMs between releases in review: new components, version jumps,
  and license changes are review items, same as dependency diffs.
- Vulnerability thresholds live in `dependency-audit.md` and the project
  quality gates (`templates/quality-gates.json`). The SBOM is an input
  to scanning tools (for example `osv-scanner` or `grype` against the
  SBOM); the gate decision stays recorded in the project policy.
- License compliance: copyleft components in a shipped binary need an
  explicit decision recorded in the project README. The generator copies
  license fields from lockfiles when present; absence of license data is
  a finding to resolve with the publisher metadata or a license scanner,
  not a pass.
