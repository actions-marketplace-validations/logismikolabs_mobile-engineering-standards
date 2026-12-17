# CI Gates

Local checks are the source of truth; CI calls the same commands so a
green local run means a green pipeline. Each stack defines one check
command in its project `package.json`, `Makefile`, or workflow:

| Stack | Check command (examples) |
|---|---|
| Expo / React Native | `npm run check`: tsc, lint, tests, Expo Doctor |
| Capacitor | `npm run check`: typecheck, lint, tests, bundle budget, `cap doctor` |
| Native Android | `./gradlew lint test` plus Macrobenchmark smoke |
| Native iOS | `xcodebuild test` plus SwiftLint |
| Flutter | `flutter analyze` plus `flutter test` |

Mirror the workflow template for your stack from `templates/<stack>/`
(`templates/expo/check.yml` is the worked example) in your own
`.github/workflows/`: the gates matter, the exact file does not.

## Blocking gates (merge rejected on failure)

- Typecheck, lint, or analysis errors; failing tests; doctor failures
  where a doctor exists (Expo Doctor, `cap doctor`, `flutter doctor`)
- Lockfile not committed or out of sync (npm, Gradle, SwiftPM, pub)
- Production size regression over 10% against the project's stored
  baseline, when a release artifact is produced in CI
- Capacitor only: web bundle over the declared budget

## Review gates (human, via PR template)

- Any new or changed dependency: purpose plus JS, native, or Dart size
  impact stated (`core/dependency-policy.md`)
- Any new permission, background mode, native module, or plugin
- Any asset over roughly 500 KB added without a compression note

## The mes-check aggregator

`templates/scripts/mes-check.mjs` runs the mechanical checks above from
one command and reads thresholds from the project's declared
`quality-gates.json` (see `templates/quality-gates.json`): config
parsing, dependency policy (including strong-copyleft license scan),
asset validation when a manifest exists, the
artifact size gate (`--artifact` plus optional `--store-size-bytes`)
using the configured growth threshold and store delivery ceiling, a
committed-secret pattern scan, an Android permission and iOS
usage-description inventory (sensitive Android permissions warn by name),
Gradle release build hygiene (explicit minify/shrink `false` values
warn), and Expo Doctor when the project has it installed. Missing optional
inputs report as skipped, never as passed. Run it through the `mes`
CLI distributed as a GitHub release tarball (current release v0.1.0),
locally and as a pinned CI step:
`npx --package=<release tarball URL> mes doctor --dir <app> --json`.
Options and exit codes: `tooling/reference.md`.

The CLI also bundles the `mobile-engineering-standards` agent skill;
`mes skill install` installs it to the global agents location
(`~/.agents/skills/mobile-engineering-standards/`). See `cli/README.md`
in the standards repository. The Expo starter wires the same aggregator
script as `npm run check:standards` for its own app.

## Visual and performance regression gates

PR workflows should carry two optional gates beyond the compile-level
checks. Both are project-owned thresholds, so the templates name the
commands and the project owns the numbers:

- **Screenshot regression:** one golden screenshot per critical flow
  per stack tool (Maestro screenshots on Expo/Capacitor, Paparazzi or
  Robolectric screenshots on Android, point-free snapshot tests on
  iOS, golden tests in Flutter). Fail on pixel diff beyond the
  project's declared tolerance; update goldens only in a PR that
  explains the visual change. Goldens run at fixed locale, font
  scale, and theme settings, or they flake.
- **Startup regression:** a Macrobenchmark (Android) or signpost
  timing (iOS) job on a pinned emulator class that fails when median
  cold start regresses more than 10% against the recorded baseline,
  the same growth rule as artifact size. Emulator numbers gate
  regressions between releases; they never certify the 2.5 s budget,
  which only reference hardware can do.

## Size reporting in CI

Run `templates/scripts/size-report.mjs` against the produced artifact
(`.aab`, `.apk`, `.ipa`, JavaScript bundle, or asset bundle) with
`--check --strict --json`. Baselines are independent per artifact type,
platform, and application id inside one `size-baseline.json`, so Android
and iOS gates never overwrite each other. Upload the JSON report as a
workflow artifact (`actions/upload-artifact`) so the numbers behind a
failure are inspectable after the run. Exit codes: 0 ok, 1 gate failure,
2 validation error, 3 IO or corrupt baseline. Commit updated baselines
only with a release PR that explains the growth. Store delivery size
cannot be measured in CI; record it at release time per
`core/performance-principles.md` and `platforms/`, and pass it to the
tool with `--store-size-bytes` when budgeting it.

## Two workflow shapes

Keep pull requests cheap and production builds deliberate:

- **Pull request validation** (`templates/expo/pr-check.yml` and the
  per-stack `check.yml` templates): install from the committed lockfile
  (`npm ci`, Gradle wrapper, `flutter pub get --enforce-lockfile`),
  typecheck, lint, unit tests, doctor checks, dependency policy
  validation, JSON and config validation, asset validation, and
  Markdown link checks where the project has docs. No production
  artifacts, no signing credentials, least-privilege permissions
  (`permissions: contents: read`).
- **Production artifact validation**
  (`templates/expo/production-artifact.yml`): runs on release branches,
  tags, or manual dispatch under a protected GitHub environment. It
  builds the production AAB (and the IPA on a macOS runner when iOS is in
  scope and signing is configured). It then runs the size gate with JSON
  output,
  uploads reports as workflow artifacts, and fails the job when budgets
  are exceeded. Signing secrets live in the environment, never in
  pull-request workflows.

Pin every third-party action to a full commit SHA with a version
comment (for example `actions/checkout@<sha> # v7`), and keep validation
credentials separate from publishing credentials.
