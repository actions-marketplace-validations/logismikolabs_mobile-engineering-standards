# Templates

Reference implementations, not an adoption requirement. Using the
standards never involves copying these files: the doctor scripts ship
bundled in the `mes` CLI and the agent skill (run them with `npx` from
the release tarball). The workflow and config templates below show the
gates to mirror in your own project files when you wire CI. Shared
pieces first:

| Template | How it is used |
|---|---|
| `scripts/mes-check.mjs` | Source of `mes doctor`. Aggregator: config, deps (including license scan), assets, size (with `quality-gates.json` thresholds), secrets scan, permission inventory, Gradle build hygiene, Expo Doctor when installed, optional links and project check. |
| `scripts/size-report.mjs` | Source of `mes size`. Independent baselines per artifact type, platform, and app id; `--json` reports for CI. Works for `.aab`, `.apk`, `.ipa`, JavaScript bundles, and asset bundles. |
| `scripts/check-dependencies.mjs` | Source of `mes deps`. Mechanical dependency policy gate (lockfile present, no floating or local production specs). |
| `scripts/sbom.mjs` | Source of `mes sbom`. CycloneDX SBOM generation from `package-lock.json`. |
| `scripts/data-safety-draft.mjs` | Source of `mes datasafety`. Drafts store privacy answers from declared permissions and usage descriptions. |
| `quality-gates.json` | The declared budgets file shape, written into a project by `mes init`. A project that wants custom thresholds keeps its own `quality-gates.json` at its root, with every number adjusted; the doctor reads it when present. |
| `quality-gates.schema.json`, `size-baseline.schema.json` | JSON Schemas for the two project-owned config files, for editor validation and CI config checks. |
| `asset-factory/` | Source of `mes assets` and `mes assets-generate`. Asset manifest schema, validator, deterministic generator, examples. Never ships in the app. |
| `expo-starter/` | Reference Expo app. See its README for the adoption sequence. Optional scaffolding aid, not part of using the standards. |

## Per-stack workflows and starters

| Template | Mirrored as |
|---|---|
| `doctor-pr-comment.yml` | `.github/workflows/doctor-pr-comment.yml` (doctor summary as a PR comment) |
| `expo/check.yml` | `.github/workflows/check.yml` (minimal variant) |
| `expo/pr-check.yml` | `.github/workflows/pr-check.yml` (full pull request gates) |
| `expo/production-artifact.yml` | `.github/workflows/production-artifact.yml` (release builds, size gates, protected environment) |
| `expo/tsconfig.strict.json` | Merge into the project `tsconfig.json` |
| `expo/eas.profiles.json` | Project root as `eas.json` |
| `expo/pull_request_template.md` | `.github/pull_request_template.md` |
| `capacitor/check.yml`, `capacitor/package-scripts.json` | Workflow, and merge scripts into `package.json` |
| `ios/check.yml` | `.github/workflows/check.yml` (macOS runner) |
| `ios/PrivacyInfo.xcprivacy` | Into the app target, then complete the declarations |
| `android/check.yml` | `.github/workflows/check.yml` |
| `flutter/check.yml` | `.github/workflows/check.yml` |

Workflow templates pin third-party actions to commit SHAs and use
least-privilege `permissions: contents: read`. Production workflows run
in a protected `production` environment so signing credentials never
reach pull request builds. Details: `../tooling/ci-gates.md`.

Each script template ships with Node built-in tests next to it; the
bundled CLI copies are covered by the same suites in CI.
