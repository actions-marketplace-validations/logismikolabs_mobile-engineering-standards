# @theawesomenayak/mes

MES Doctor: scan mobile apps against the
[Mobile Engineering Standards](https://theawesomenayak.github.io/mobile-engineering-standards/)
(size baselines, dependency policy, asset validation, SBOM) from any
project directory. No install needed for a one-off scan:

```bash
npx @theawesomenayak/mes doctor --dir ../my-app --artifact ../my-app/app.aab --json
```

Or install it once and use the short command everywhere:

```bash
npm install -g @theawesomenayak/mes
mes doctor --dir ../my-app
```

## Commands

| Command | What it does |
|---|---|
| `mes doctor [options]` | The full scan: config, dependency policy, asset validation (when a manifest exists), and the artifact size gate when `--artifact` is given. Alias: `mes check`. |
| `mes size <artifact> [--baseline\|--check] [options]` | Artifact size baselines per app/platform/type, growth gates, JSON output. |
| `mes deps [options]` | Dependency policy: lockfile present, no floating or local production specs. |
| `mes assets <manifest.json>` | Validate an asset manifest (dimensions, formats, SVG safety, duplicates). |
| `mes assets-generate <spec.json> --out <dir>` | Deterministic procedural SVG/PNG generation from a spec. |
| `mes sbom [--lockfile <path>] [--out <path>]` | CycloneDX SBOM from `package-lock.json`. |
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
--skip <deps,assets,size,links,project,config>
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
Android permissions report as warnings), and runs Expo Doctor when the
project has it installed.

## Install the agent skill with npx

The same package bundles the `mobile-engineering-standards` agent skill.
Install it into your agent's skills directory with one command:

```bash
npx --package=https://github.com/theawesomenayak/mobile-engineering-standards/releases/download/v1.2.0/theawesomenayak-mes-1.1.0.tgz mes skill install
```

Destination flags: `--agents` (default, `~/.agents/skills`), `--claude`
(`~/.claude/skills`), `--opencode` (`~/.config/opencode/skills`),
`--project` (`./.agents/skills` in the current project), or an explicit
`--target <dir>`. Existing installs are refused unless `--force` is given;
`--dry-run` prints the plan without copying. Restart or reload your agent
afterwards to pick the skill up.

## Install from GitHub Releases

Releases ship the same tarball as the npm package. Without npm
publishing, any release tarball URL works directly with npx:

```bash
npx --package=https://github.com/theawesomenayak/mobile-engineering-standards/releases/download/v1.2.0/theawesomenayak-mes-1.1.0.tgz mes doctor
```

Or download the tarball from the release page and install it globally
with `npm install -g ./theawesomenayak-mes-1.1.0.tgz`, after which
`mes doctor` works in any project directory.

## As a dev dependency

Projects that adopt the standards can also copy `templates/scripts/`
from the standards repository into `scripts/` and call the same scripts
directly. This package simply bundles those exact scripts behind one
binary, kept in sync by the standards repo CI.

Docs: https://theawesomenayak.github.io/mobile-engineering-standards/
Source: https://github.com/theawesomenayak/mobile-engineering-standards (folder `cli/`)
License: MIT
