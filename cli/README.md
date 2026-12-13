# mes (Mobile Engineering Standards CLI)

Package: `@logismikolabs/mes`, version 0.1.0, distributed through
GitHub Releases (see "Install from GitHub Releases" below).

MES Doctor: scan mobile apps against the
[Mobile Engineering Standards](https://logismikolabs.github.io/mobile-engineering-standards/)
(size baselines, dependency policy, asset validation, SBOM) from any
project directory. No install needed for a one-off scan:

```bash
RELEASE=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz
npx --package=$RELEASE mes doctor --dir ../my-app --artifact ../my-app/app.aab --json
```

Or install it once and use the short command everywhere:

```bash
npm install -g ./logismikolabs-mes-0.1.0.tgz
mes doctor --dir ../my-app
```

## Commands

| Command | What it does |
|---|---|
| `mes doctor [options]` | The full scan: config, dependency policy and license scan, asset validation (when a manifest exists), artifact size gate when `--artifact` is given, committed-secret scan, Android permission and iOS usage-description inventory, Gradle build hygiene, and Expo Doctor when installed. Alias: `mes check`. |
| `mes size <artifact> [--baseline\|--check] [options]` | Artifact size baselines per app/platform/type, growth gates, JSON output. `--analyze` lists the largest entries inside zip artifacts (aab/apk/ipa/zip). |
| `mes deps [options]` | Dependency policy: lockfile present, no floating or local production specs. |
| `mes assets <manifest.json>` | Validate an asset manifest (dimensions, formats, SVG safety, duplicates). |
| `mes assets-generate <spec.json> --out <dir>` | Deterministic procedural SVG/PNG generation from a spec. |
| `mes sbom [--lockfile <path>] [--out <path>]` | CycloneDX SBOM from `package-lock.json`. |
| `mes datasafety [--dir <path>] [--json]` | Draft Play Data Safety / App Privacy answers from permissions and usage descriptions declared in the project. A starting draft for human confirmation, not a declaration. |
| `mes init [--dir <path>] [--tier simple\|medium\|custom] [--artifact <path>] [--force]` | Write the project's `quality-gates.json` for a tier (refuses overwrite without `--force`); with `--artifact`, also record the first size baseline. |
| `mes skill install [--force] [--dry-run]` | Install the bundled `mobile-engineering-standards` agent skill to the global agents location (`~/.agents/skills`). See below. |
| `mes --help` / `mes --version` | Usage and version. |

## Doctor options

```
--dir <path>              Project root to scan (default: cwd)
--config <path>           Quality gates config (default: <dir>/quality-gates.json if present)
--artifact <path>         Artifact to size-check (aab/apk/ipa/bundle/zip)
--store-size-bytes <n>    Measured store delivery size for the size gate
--app-id <id>             App id for size baseline keys (monorepos)
--links                   Also run the Markdown link check when bundled
--project-check           Also run the project's npm run check
--skip <deps,assets,size,secrets,permissions,build,expo,links,project,config>
--json                    Machine-readable JSON summary
```

Budgets come from the project's `quality-gates.json` when present
(`size.growthThresholdPercent`, `size.maxStoreDeliveryBytes`); see the
standards site for the file shape. Missing optional inputs (no config,
no manifest, no artifact) report as skipped, not failures.

Exit codes: `0` all run checks passed, `1` a check failed, `2` usage
error, `3` IO or parse error.

The doctor scan also checks for committed credential patterns in source
files (private keys, cloud keys, live API keys, hardcoded secrets),
inventories Android permissions and iOS usage descriptions (sensitive
Android permissions report as warnings), warns on cleartext configs and
Gradle release builds with minification or resource shrinking disabled,
and runs Expo Doctor when the project has it installed. New projects
start with `mes init`, which writes `quality-gates.json` for the
declared tier (validates against `templates/quality-gates.schema.json`
in the standards repo) and can record a first baseline in the same step
with `--artifact`. CI can run the same scan through the reusable
action in this repo:
`uses: logismikolabs/mobile-engineering-standards/.github/actions/doctor@v0.1.0`.

## Install the agent skill with npx

The same package bundles the `mobile-engineering-standards` agent skill.
Install it to the global agents skills location (`~/.agents/skills`,
the cross-tool Agent Skills location that compatible agents read) with
one command:

```bash
npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes skill install
```

This installs `~/.agents/skills/mobile-engineering-standards/` (SKILL.md,
bundled references, and the doctor scripts). No per-harness flags: agents
that support the global agents location pick the skill up from there.
Restart or reload your agent afterwards.

Existing installs are refused unless `--force` is given; `--dry-run`
prints the plan without copying. `--target <dir>` exists only for testing
or custom setups and is not needed for normal installs.

Harnesses that import packaged skills can instead download
`mobile-engineering-standards.skill` (the same SKILL.md, references, and
scripts in one zip) from the GitHub release and import it through that
harness's skill import or upload feature.

## Install from GitHub Releases

This package is distributed through GitHub Releases. Any release
tarball URL works directly with npx:

```bash
npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes doctor
```

Or download the tarball from the release page and install it globally
with `npm install -g ./logismikolabs-mes-0.1.0.tgz`, after which
`mes doctor` works in any project directory.

## Script sources

The scripts bundled here are byte-identical copies of
`templates/scripts/` and `templates/asset-factory/scripts/` in the
standards repository, kept in sync by CI. Projects never copy them in:
run them through the `mes` commands above, locally or as a pinned CI
step from the release tarball.

Docs: https://logismikolabs.github.io/mobile-engineering-standards/
Source: https://github.com/logismikolabs/mobile-engineering-standards (folder `cli/`)
License: MIT
