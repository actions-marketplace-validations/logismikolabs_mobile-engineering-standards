#!/usr/bin/env node
// mes CLI: scan mobile apps against the Mobile Engineering Standards.
// Subcommands delegate to the bundled scripts in ../scripts (copies of
// templates/scripts and templates/asset-factory/scripts, kept in sync by CI).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, cpSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const scriptsDir = join(here, '..', 'scripts');

function version() {
  try {
    return JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')).version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

const HELP = `mes — Mobile Engineering Standards CLI

Usage:
  mes doctor [options]        Scan an app against the standards (default command)
  mes check [options]         Alias for doctor
  mes size <artifact> [opts]  Artifact size baselines and gates (size-report)
  mes deps [options]          Dependency policy check (lockfile, floating specs)
  mes assets <manifest>       Validate an asset manifest (asset factory)
  mes assets-generate <spec>  Generate deterministic assets from a spec
  mes sbom [options]          Generate a CycloneDX SBOM from package-lock.json
  mes skill install [opts]    Install the MES agent skill (default: ~/.agents/skills)
  mes --help                  Show this help
  mes --version               Show version

Run "npx @theawesomenayak/mes doctor" without installing, or install globally
("npm i -g @theawesomenayak/mes") and use "mes doctor" anywhere.

Doctor options (run "npx @theawesomenayak/mes doctor --help" via mes-check):
  --dir <path>              Project root to scan (default: cwd)
  --config <path>           Quality gates config (default: <dir>/quality-gates.json if present)
  --artifact <path>         Artifact to size-check (aab/apk/ipa/bundle/zip)
  --store-size-bytes <n>    Measured store delivery size for the size gate
  --app-id <id>             App id for size baseline keys (monorepos)
  --links                   Also run the Markdown link check when bundled
  --project-check           Also run the project's npm run check
  --skip <deps,assets,size,links,project,config>
  --json                    Machine-readable JSON summary

Exit codes: 0 pass | 1 check/gate failed | 2 usage | 3 IO or parse error.`;

function installSkill(args) {
  const [sub, ...rest] = args;
  if (sub !== 'install') {
    console.error(`Unknown skill subcommand: ${sub ?? '(none)'}\n\nInstall the MES agent skill:\n  mes skill install [--target <dir>] [--agents|--claude|--opencode|--project] [--force] [--dry-run]`);
    process.exit(2);
  }
  let target = null;
  let force = false;
  let dryRun = false;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--target') target = rest[++i];
    else if (a === '--agents') target = join(homedir(), '.agents', 'skills');
    else if (a === '--claude') target = join(homedir(), '.claude', 'skills');
    else if (a === '--opencode') target = join(homedir(), '.config', 'opencode', 'skills');
    else if (a === '--project') target = join(process.cwd(), '.agents', 'skills');
    else if (a === '--force') force = true;
    else if (a === '--dry-run') dryRun = true;
    else { console.error(`Unknown skill install option: ${a}`); process.exit(2); }
  }
  if (!target) target = join(homedir(), '.agents', 'skills');
  const dest = join(resolve(target), 'mobile-engineering-standards');
  const src = join(here, '..', 'skill');
  if (!existsSync(join(src, 'SKILL.md'))) {
    console.error('Bundled skill files are missing from this package install (corrupted install).');
    process.exit(3);
  }
  if (existsSync(dest) && !force) {
    console.error(`Skill already installed at ${dest}\nRe-run with --force to overwrite it.`);
    process.exit(1);
  }
  console.log(`${dryRun ? 'Would install' : 'Installing'} mobile-engineering-standards skill to ${dest}`);
  if (!dryRun) {
    mkdirSync(dest, { recursive: true });
    cpSync(src, dest, { recursive: true, force: true });
  }
  console.log(`Done. ${dryRun ? '(dry run, nothing copied)' : 'Restart or reload your agent to pick up the skill.'}`);
  process.exit(0);
}

const COMMANDS = {
  doctor: 'mes-check.mjs',
  check: 'mes-check.mjs',
  size: 'size-report.mjs',
  deps: 'check-dependencies.mjs',
  assets: 'validate-assets.mjs',
  'assets-generate': 'generate-assets.mjs',
  generate: 'generate-assets.mjs',
  sbom: 'sbom.mjs',
};

const argv = process.argv.slice(2);
const first = argv[0];

if (!first || first === '--help' || first === '-h' || first === 'help') {
  console.log(HELP);
  process.exit(0);
}
if (first === '--version' || first === '-v' || first === 'version') {
  console.log(version());
  process.exit(0);
}

if (first === 'skill') installSkill(argv.slice(1));

const scriptName = COMMANDS[first];
if (!scriptName) {
  console.error(`Unknown command: ${first}\n\n${HELP}`);
  process.exit(2);
}

const scriptPath = join(scriptsDir, scriptName);
if (!existsSync(scriptPath)) {
  console.error(`Bundled script missing: ${scriptName} (package install is corrupted; reinstall @theawesomenayak/mes)`);
  process.exit(3);
}

const result = spawnSync(process.execPath, [scriptPath, ...argv.slice(1)], {
  cwd: process.cwd(),
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
