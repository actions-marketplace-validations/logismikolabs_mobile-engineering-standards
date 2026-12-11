# Templates

Copy the folder for your stack, then adapt. Shared pieces first:

| Template | Where it goes |
|---|---|
| `scripts/mes-check.mjs` | Copy to `scripts/`. Aggregator: config, deps, assets, size (with `quality-gates.json` thresholds), optional links and project check. |
| `scripts/size-report.mjs` | Copy to `scripts/` in the project. Independent baselines per artifact type, platform, and app id; `--json` reports for CI. Works for `.aab`, `.apk`, `.ipa`, JavaScript bundles, and asset bundles. |
| `scripts/check-dependencies.mjs` | Copy to `scripts/`. Mechanical dependency policy gate (lockfile present, no floating or local production specs). |
| `scripts/sbom.mjs` | Copy to `scripts/`. CycloneDX SBOM generation from `package-lock.json`. |
| `quality-gates.json` | Copy to the project root as the declared budgets file; adjust every number. |
| `asset-factory/` | Copy to `tools/asset-factory/`. Asset manifest schema, validator, deterministic generator, examples. Never ships in the app. |
| `expo-starter/` | Overlay on a fresh Expo app. See its README for the adoption sequence. |

## Per-stack workflows and starters

| Template | Where it goes |
|---|---|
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

Paths before the multi-stack restructure (`templates/tsconfig.strict.json`,
`templates/eas.profiles.json`, `templates/pull_request_template.md`,
`templates/github-actions/check.yml`) moved under `templates/expo/`.
Each script template ships with Node built-in tests next to it; run them
with `node --test` before adopting.
