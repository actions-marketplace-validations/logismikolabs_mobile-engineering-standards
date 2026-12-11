#!/usr/bin/env node
// mes-check.mjs: run the standards checks available in this project and
// report one summary. Sub-checks are the sibling scripts in this folder
// (copy templates/scripts/ into the project as scripts/).
//
// Usage: node scripts/mes-check.mjs [options]
//   --dir <path>              Project root (default: cwd)
//   --config <path>           Quality gates config (default: <dir>/quality-gates.json if present)
//   --artifact <path>         Artifact to size-check (aab/apk/ipa/bundle/zip)
//   --store-size-bytes <n>    Measured store delivery size for the artifact gate
//   --app-id <id>             App id for size baseline keys (default: from config or script default)
//   --links                   Also run the Markdown link check when check-links.mjs is a sibling
//   --project-check           Also run the project's own `npm run check` when defined
//   --skip <a,b,c>            Skip checks by name: deps,assets,size,links,project,config
//   --json                    Machine-readable JSON summary to stdout
//
// Checks: config (quality-gates.json parses and declares usable budgets),
// deps (check-dependencies.mjs), assets (validate-assets.mjs when a manifest
// exists), size (size-report.mjs against baseline with config thresholds),
// links (check-links.mjs when present and --links passed), project
// (npm run check when --project-check passed and the script exists).
// Missing optional inputs are reported as skipped, not failures.
// Exit codes: 0 all run checks passed | 1 any check failed | 2 usage | 3 IO/config parse error.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opts = { dir: '.', config: null, artifact: null, storeSizeBytes: null, appId: null, links: false, projectCheck: false, skip: new Set(), json: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--links') opts.links = true;
  else if (a === '--project-check') opts.projectCheck = true;
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node scripts/mes-check.mjs [--dir <path>] [--config <path>] [--artifact <path>] [--store-size-bytes <n>] [--app-id <id>] [--links] [--project-check] [--skip deps,assets,size,links,project,config] [--json]');
    process.exit(0);
  } else if (['--dir', '--config', '--artifact', '--store-size-bytes', '--app-id', '--skip'].includes(a)) {
    const v = args[++i];
    if (v === undefined) { console.error(`Missing value for ${a}`); process.exit(2); }
    if (a === '--dir') opts.dir = v;
    else if (a === '--config') opts.config = v;
    else if (a === '--artifact') opts.artifact = v;
    else if (a === '--store-size-bytes') opts.storeSizeBytes = v;
    else if (a === '--app-id') opts.appId = v;
    else if (a === '--skip') opts.skip = new Set(v.split(',').map((s) => s.trim()).filter(Boolean));
  } else { console.error(`Unknown option: ${a}`); process.exit(2); }
}

const dir = resolve(opts.dir);
const checks = [];
const runScript = (scriptName, scriptArgs) => {
  // Sibling first (copied project layout); fall back to the standards repo
  // layout where the asset factory scripts live in a sibling folder.
  const candidates = [join(here, scriptName), join(here, '..', 'asset-factory', 'scripts', scriptName)];
  const scriptPath = candidates.find((c) => existsSync(c));
  if (!scriptPath) return { status: 'skipped', detail: `${scriptName} not found beside mes-check.mjs` };
  const r = spawnSync(process.execPath, [scriptPath, ...scriptArgs], { cwd: dir, encoding: 'utf8' });
  return { status: r.status === 0 ? 'passed' : 'failed', exitCode: r.status, detail: (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' ') };
};
const skip = (name) => opts.skip.has(name);

// --- Config -------------------------------------------------------------------
let config = null;
const configPath = opts.config ? resolve(opts.config) : join(dir, 'quality-gates.json');
if (!skip('config')) {
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, 'utf8'));
      checks.push({ name: 'config', status: 'passed', detail: `loaded ${configPath}` });
    } catch (e) {
      console.error(`Cannot parse quality gates config ${configPath}: ${e.message}`);
      process.exit(3);
    }
  } else {
    checks.push({ name: 'config', status: 'skipped', detail: 'no quality-gates.json found (optional)' });
  }
} else {
  checks.push({ name: 'config', status: 'skipped', detail: 'skipped by --skip' });
}
const cfgSize = config && typeof config === 'object' ? (config.size ?? {}) : {};

// --- Dependencies ---------------------------------------------------------------
if (!skip('deps')) checks.push({ name: 'deps', ...runScript('check-dependencies.mjs', ['--dir', dir]) });
else checks.push({ name: 'deps', status: 'skipped', detail: 'skipped by --skip' });

// --- Assets -----------------------------------------------------------------------
if (!skip('assets')) {
  const manifest = join(dir, 'assets-manifest.json');
  if (existsSync(manifest)) {
    const r = runScript('validate-assets.mjs', [manifest]);
    checks.push({ name: 'assets', ...r });
  } else {
    checks.push({ name: 'assets', status: 'skipped', detail: 'no assets-manifest.json (asset factory not adopted)' });
  }
} else checks.push({ name: 'assets', status: 'skipped', detail: 'skipped by --skip' });

// --- Size ---------------------------------------------------------------------------
if (!skip('size')) {
  if (!opts.artifact) {
    checks.push({ name: 'size', status: 'skipped', detail: 'no --artifact supplied' });
  } else if (!existsSync(resolve(opts.artifact)) && !existsSync(join(dir, opts.artifact))) {
    checks.push({ name: 'size', status: 'failed', detail: `artifact not found: ${opts.artifact}` });
  } else {
    const artifactPath = existsSync(resolve(opts.artifact)) ? resolve(opts.artifact) : join(dir, opts.artifact);
    const sizeArgs = [artifactPath, '--check', '--strict'];
    if (cfgSize.growthThresholdPercent !== undefined) sizeArgs.push('--threshold', String(cfgSize.growthThresholdPercent));
    if (opts.appId) sizeArgs.push('--app-id', opts.appId);
    if (opts.storeSizeBytes !== null) sizeArgs.push('--store-size-bytes', String(opts.storeSizeBytes));
    if (cfgSize.maxStoreDeliveryBytes !== undefined && opts.storeSizeBytes !== null) {
      sizeArgs.push('--max-store-bytes', String(cfgSize.maxStoreDeliveryBytes));
    }
    checks.push({ name: 'size', ...runScript('size-report.mjs', sizeArgs) });
  }
} else checks.push({ name: 'size', status: 'skipped', detail: 'skipped by --skip' });

// --- Links (optional, sibling script only) ------------------------------------------
if (!skip('links')) {
  if (opts.links && existsSync(join(here, 'check-links.mjs'))) {
    checks.push({ name: 'links', ...runScript('check-links.mjs', []) });
  } else {
    checks.push({ name: 'links', status: 'skipped', detail: opts.links ? 'check-links.mjs not beside mes-check.mjs' : 'pass --links to enable' });
  }
} else checks.push({ name: 'links', status: 'skipped', detail: 'skipped by --skip' });

// --- Project check command ------------------------------------------------------------
if (!skip('project')) {
  if (opts.projectCheck) {
    const pkgPath = join(dir, 'package.json');
    let hasCheck = false;
    try { hasCheck = !!(JSON.parse(readFileSync(pkgPath, 'utf8')).scripts ?? {}).check; } catch { hasCheck = false; }
    if (hasCheck) {
      const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'check'], { cwd: dir, encoding: 'utf8', shell: process.platform === 'win32' });
      checks.push({ name: 'project', status: r.status === 0 ? 'passed' : 'failed', exitCode: r.status, detail: (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' ') });
    } else {
      checks.push({ name: 'project', status: 'skipped', detail: 'no "check" script in package.json' });
    }
  } else {
    checks.push({ name: 'project', status: 'skipped', detail: 'pass --project-check to run npm run check' });
  }
} else checks.push({ name: 'project', status: 'skipped', detail: 'skipped by --skip' });

// --- Summary ----------------------------------------------------------------------------
const failed = checks.filter((c) => c.status === 'failed');
const report = {
  tool: 'mes-check',
  status: failed.length ? 'failed' : 'passed',
  dir,
  config: existsSync(configPath) ? configPath : null,
  checks,
};
if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`mes-check: ${report.status} (${dir})`);
  for (const c of checks) console.log(`  ${c.status.padEnd(8)} ${c.name.padEnd(8)} ${c.detail}`);
  if (failed.length) console.error(`FAIL: ${failed.map((c) => c.name).join(', ')}`);
}
process.exit(failed.length ? 1 : 0);
