# Dependency Audit

Run per release, and whenever dependency files change.

## Per ecosystem

- JavaScript/TypeScript (Expo, Capacitor): `npx depcheck` for unused
  dependencies, `npm audit` for known vulnerabilities (fix or document).
- Android (Gradle): `./gradlew dependencies` to inspect the tree and
  conflicts; `./gradlew lint` includes dependency checks.
- iOS (SwiftPM/CocoaPods): `swift package resolve` review of the package
  graph; audit binary frameworks for duplicate or oversized slices.
- Flutter: `flutter pub deps` and `dart pub outdated`; review transitive
  packages in `pubspec.lock`.

## Manual review (all stacks)

1. List every direct dependency; each must map to the documented-purpose
   rule in `core/dependency-policy.md`. Remove anything unused or
   duplicated in function.
2. Check transitive native dependencies of new packages; their binary
   footprint shows up in the size report and artifact analyzers.
3. Confirm versions pinned, lockfile committed, no floating `latest` in
   production dependencies.

Record additions and removals in the release notes. The stack check
command (`tooling/ci-gates.md`) covers typecheck, lint, and tests; run
this audit alongside it before production releases.

## Mechanical policy check (JS/TS)

`templates/scripts/check-dependencies.mjs` fails CI when a production
dependency uses a floating specifier (`latest`, `*`) or a local path, and
when no lockfile is committed. Run it in the pull request workflow next
to `npm ci` (see `templates/expo/pr-check.yml`). Duplicate functionality
and size impact remain human review items per `core/dependency-policy.md`.

## Vulnerability thresholds

Severity gates are hard blocking by default, declared once in the
project quality gates file (`templates/quality-gates.json`):

| Severity | Default gate |
|---|---|
| Critical | Zero allowed. Fix, upgrade, or remove before merge. |
| High | Zero allowed in production dependencies. A documented exception needs an owner and a review date in the project README. |
| Moderate | Warning in CI output; fix in the next scheduled dependency pass. |
| Low | Tracked in the release dependency pass. |

Commands: `npm audit --audit-level=high` (npm), OSV-Scanner or Grype
against the SBOM (see `sbom.md`), and the ecosystem advisories surfaced
by each stack's tooling. A threshold change is a policy change: it lands
in its own PR with a reason, never buried in a dependency bump.

## Lockfile integrity

- Installs in CI use the lockfile strictly (`npm ci`, Gradle wrapper with
  committed `gradle.lockfile` where the project uses dependency locking,
  `flutter pub get --enforce-lockfile`).
- Lockfile diffs are reviewed like code. A lockfile-only change that
  pulls new transitive packages gets the same purpose and size scrutiny
  as a direct dependency.
- Regenerate lockfiles deliberately (one tool version, one command per
  project) and commit the result; never hand-edit lockfiles.

## License compliance

- Extract licenses from lockfiles and SBOMs during the audit. Permissive
  licenses (MIT, Apache-2.0, BSD) are the default expectation.
- Copyleft or ambiguous licenses in anything shipped require an explicit
  recorded decision in the project README before merge.
- Missing license metadata is a finding: resolve it from publisher
  metadata or a license scanner, as in `sbom.md`.

## Update policy

- Routine patch and minor updates: weekly or per release cycle, batched,
  with the full check command and size gate as proof.
- Major framework updates (Expo SDK, React Native, Gradle, Xcode):
  follow the stack upgrade process (`stacks/expo/upgrades-and-migrations.md`
  for Expo), never drive-by bumps.
- Renovate or Dependabot are welcome once thresholds and grouping rules
  exist in the project; ungrouped daily PRs teach teams to merge blind.

## SBOM

Generate a CycloneDX SBOM per production release and store it with the
release artifacts. Commands, format rationale, and policy live in
`sbom.md` in this folder.
