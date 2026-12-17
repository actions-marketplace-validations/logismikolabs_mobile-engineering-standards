# Tooling Reference

One entry per reusable script. Each entry names the concept it serves
(linked to its home) and lists options exactly as `--help` reports them.
Scripts live in `templates/scripts/` and `templates/asset-factory/scripts/`
as sources; projects run them through the bundled `mes` CLI commands
below, never by copying files in.

## mes-check.mjs

Concept: the standards check aggregate (`ci-gates.md`). Runs the sibling
scripts below against the project and one quality gates config.

Usage: `node scripts/mes-check.mjs [--dir <path>] [--config <path>] [--artifact <path>] [--store-size-bytes <n>] [--app-id <id>] [--links] [--project-check] [--skip <list>] [--json]`

Checks: config (`quality-gates.json` parses when present; absent is
skipped), deps (`check-dependencies.mjs`; skipped for native Gradle
projects without `package.json`, where the npm policy does not apply),
assets (`validate-assets.mjs` when `assets-manifest.json` exists),
size (`size-report.mjs --check --strict` using `--threshold` and
`--max-store-bytes` from the config when an `--artifact` is supplied),
secrets (pattern scan for private keys, cloud access keys, live API
keys, and hardcoded credentials in source files; placeholder values
are ignored), permissions (Android manifest permission inventory with
sensitive permissions, cleartext traffic, debuggable builds, backup
without rules, unverified https deep links, and exported components
without a permission guard reported as warnings; the MAIN/LAUNCHER
entry point required by Android 12+ is exempt from the exported
count; iOS usage-description, arbitrary-loads, and background-mode
inventory), build (Gradle release minify/shrink flag hygiene in both
Groovy (`minifyEnabled`, `shrinkResources`) and Kotlin DSL
(`isMinifyEnabled`, `isShrinkResources`) spellings; explicit `false`
values warn), expo (`expo-doctor` when installed in the project),
links (only with `--links` and a sibling `check-links.mjs`), and
project (`npm run check` only with `--project-check`). Missing
optional inputs skip, they do not fail.
Exit codes: 0 all run checks passed, 1 any check failed, 2 usage,
3 config IO or parse error.

## mes CLI (bundled package)

The scripts above also ship as one zero-dependency CLI package
(`@logismikolabs/mes`), distributed through GitHub Releases.
Current release: v0.1.0. Run it without installing:

`npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes doctor --dir <app> --json`

| Command | What it delegates to |
|---|---|
| `mes doctor` / `mes check` | `mes-check.mjs` above, same options and exit codes |
| `mes size <artifact> [options]` | `size-report.mjs` below |
| `mes deps [options]` | `check-dependencies.mjs` below |
| `mes assets <manifest>` | `validate-assets.mjs` below |
| `mes assets-generate <spec> --out <dir>` | `generate-assets.mjs` below |
| `mes sbom [options]` | `sbom.mjs` below |
| `mes datasafety [options]` | `data-safety-draft.mjs` in this document |
| `mes skill install [--force] [--dry-run]` | Installs the bundled `mobile-engineering-standards` agent skill to the global agents location, `~/.agents/skills/mobile-engineering-standards/` |
| `mes init [--dir <path>] [--tier simple\|medium\|custom] [--artifact <path>] [--force]` | Writes the project's `quality-gates.json` for the tier (refuses overwrite without `--force`); with `--artifact`, also records the first size baseline |

The bundled scripts are byte-identical copies of the templates above
(CI diffs them). Full CLI usage: `cli/README.md` in the standards
repository.

## data-safety-draft.mjs

Concept: store privacy declarations drafted from declared permissions
(`../core/security.md`, `platforms/android.md`, `platforms/ios.md`).

Usage: `node data-safety-draft.mjs [--dir <path>] [--json]`

Scans Android manifests and Info.plists under the project and maps
each declared permission or usage description to a suggested Play Data
Safety data type / App Privacy label, with the source permission named.
Unmapped permissions are listed for manual classification; the draft
never invents collected/shared, purpose, or retention answers. Exit
codes: 0 ok, 2 usage, 3 IO or parse error.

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
| `--analyze` | List largest zip entries (aab/apk/ipa/zip) by uncompressed size with per-folder totals; included in JSON as `analysis` |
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
corrupt baseline. V1 single-entry baselines migrate automatically.

## check-dependencies.mjs

Concept: mechanical dependency policy (`dependency-audit.md`,
`../core/dependency-policy.md`).

Usage: `node check-dependencies.mjs [--manifest <path>] [--dir <path>] [--json] [--allow-no-lockfile] [--allow-copyleft]`

Fails when a production dependency uses `latest`, `*`, or a local path
specifier (`file:`, `link:`, `portal:`, `workspace:`), or when no
lockfile is present without `--allow-no-lockfile`. Reports ranged
production dependencies as a warning. Lockfile entries declaring a
license are classified: strong copyleft (GPL/AGPL) fails unless
`--allow-copyleft` records the policy decision, weak copyleft
(LGPL/MPL/EUPL) warns with a count, and both appear in the JSON report
under `licenses`. Exit codes: 0 ok, 1 violations,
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
