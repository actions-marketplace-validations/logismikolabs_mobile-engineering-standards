# Tooling Reference

One entry per reusable script. Each entry names the concept it serves
(linked to its home) and lists options exactly as `--help` reports them.
Scripts live in `templates/scripts/` and `templates/asset-factory/scripts/`;
copy them into a project unchanged.

## mes-check.mjs

Concept: the standards check aggregate (`ci-gates.md`). Runs the sibling
scripts below against the project and one quality gates config.

Usage: `node scripts/mes-check.mjs [--dir <path>] [--config <path>] [--artifact <path>] [--store-size-bytes <n>] [--app-id <id>] [--links] [--project-check] [--skip <list>] [--json]`

Checks: config (`quality-gates.json` parses when present; absent is
skipped), deps (`check-dependencies.mjs`), assets (`validate-assets.mjs`
when `assets-manifest.json` exists), size (`size-report.mjs --check
--strict` using `--threshold` and `--max-store-bytes` from the config
when an `--artifact` is supplied), secrets (pattern scan for private
keys, cloud access keys, live API keys, and hardcoded credentials in
source files; placeholder values are ignored), permissions (Android
manifest permission inventory with sensitive permissions reported as
warnings, iOS usage-description inventory), expo (`expo-doctor` when
installed in the project), links (only with `--links` and a sibling
`check-links.mjs`), and project (`npm run check` only with
`--project-check`). Missing optional inputs skip, they do not fail.
Exit codes: 0 all run checks passed, 1 any check failed, 2 usage,
3 config IO or parse error.

## size-report.mjs

Concept: artifact baselines and growth gates
(`bundle-analysis.md`, `../core/performance-principles.md`).

Usage: `node size-report.mjs <artifact> [--baseline|--check] [options]`

Artifact types (inferred from extension unless `--artifact-type` is given):
`.aab` android-aab, `.apk` android-apk, `.ipa` ios-ipa, `.js`/`.mjs`/
`.cjs`/`.hbc`/`.bundle`/`.jsbundle` javascript-bundle, `.zip` asset-bundle.

| Option | Meaning |
|---|---|
| `--baseline` | Record or update the baseline for this artifact key |
| `--check` | Compare against the baseline; fail over threshold or when missing |
| `--json` | Machine-readable JSON to stdout |
| `--strict` | Missing baseline fails even without `--check` |
| `--threshold <percent>` | Growth percent that fails `--check` (default 10) |
| `--baseline-file <path>` | Baseline file (default `size-baseline.json`) |
| `--app-id <id>` | Application identifier in the baseline key (default `default`, or `$SIZE_APP_ID`) |
| `--platform <p>` | `android`, `ios`, or `cross-platform`; mismatch with artifact type is an error |
| `--artifact-type <t>` | One of the five artifact types above |
| `--version <v>`, `--build-number <n>`, `--commit <sha>`, `--profile <name>` | Recorded per entry (commit defaults to `$GITHUB_SHA`) |
| `--store-size-bytes <n>`, `--installed-size-bytes <n>` | Externally measured sizes, recorded separately from raw artifact size |
| `--max-artifact-bytes <n>`, `--max-store-bytes <n>` | Hard budgets enforced in check mode |

Exit codes: 0 ok, 1 gate failure, 2 usage or validation error, 3 IO or
corrupt baseline. Legacy v1 single-entry baselines migrate automatically.

## check-dependencies.mjs

Concept: mechanical dependency policy (`dependency-audit.md`,
`../core/dependency-policy.md`).

Usage: `node check-dependencies.mjs [--manifest <path>] [--dir <path>] [--json] [--allow-no-lockfile]`

Fails when a production dependency uses `latest`, `*`, or a local path
specifier (`file:`, `link:`, `portal:`, `workspace:`), or when no
lockfile is present without `--allow-no-lockfile`. Reports ranged
production dependencies as a warning. Exit codes: 0 ok, 1 violations,
2 usage, 3 IO or parse error.

## sbom.mjs

Concept: SBOM generation (`sbom.md`).

Usage: `node sbom.mjs [--lockfile <path>] [--out <path>] [--app-name <name>] [--app-version <v>]`

Reads an npm lockfile (versions 2 or 3) and emits CycloneDX JSON
(specification 1.5) to stdout, or to `--out`. Components are deduplicated
by name and version, carry package URLs, licenses where the lockfile has
them, and SHA-512 hashes from lockfile integrity values. Exit codes:
0 ok, 2 usage, 3 IO or parse error.

## validate-assets.mjs

Concept: asset validation (`../core/asset-management.md`, `asset-pipeline.md`).

Usage: `node validate-assets.mjs <assets-manifest.json> [--scan <dir>] [--strict-unused] [--json] [--max-total-bytes <n>]`

Checks manifest shape and ids, file existence, allowed formats, sizes
against `maxBytes`, dimensions for PNG/JPEG/WebP/GIF/SVG/AVIF where
parseable, transparency expectations, SVG safety (scripts, handlers,
external references, missing relative references), duplicate content by
SHA-256, and optionally unregistered files under `--scan` (warnings, or
failures with `--strict-unused`). Exit codes: 0 clean, 1 violations,
2 usage, 3 manifest IO or parse error.

## generate-assets.mjs

Concept: deterministic asset generation (`asset-pipeline.md`).

Usage: `node generate-assets.mjs <spec.json> --out <dir> [--manifest-out <path>]`

Generates SVG or PNG outputs from a JSON spec (shapes: solid, gradient,
bars, checker, circle; optional seed). Output is byte-identical across
runs for the same spec. With `--manifest-out`, entries merge into the
manifest with generator name and version, source spec, dimensions,
sizes, and timestamp. Exit codes: 0 ok, 2 usage or validation,
3 IO or parse error.
