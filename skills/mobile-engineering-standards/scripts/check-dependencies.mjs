#!/usr/bin/env node
// check-dependencies.mjs: mechanical dependency policy validation for JS/TS projects.
//
// Checks (hard failures):
//   - package.json exists and parses as JSON.
//   - A lockfile is present (package-lock.json, yarn.lock, or pnpm-lock.yaml),
//     unless --allow-no-lockfile is passed for generator/bootstrap steps.
//   - Production dependencies use no floating "latest", "*", or local paths
//     (file:, link:, portal:). Pinning and lockfiles keep builds reproducible.
// Warnings (reported, not failing):
//   - Production dependencies pinned with exact versions are fine; caret and
//     tilde ranges are reported as a count so teams can tighten deliberately.
//   - Weak-copyleft licenses (LGPL, MPL, EUPL) in the lockfile are counted.
// Hard failures additionally:
//   - Strong copyleft licenses (GPL, AGPL) in package-lock.json entries,
//     unless --allow-copyleft records the policy decision to accept them.
//
// Duplicate-functionality and size-impact review stay human gates (see
// core/dependency-policy.md); this script covers only what is mechanical.
//
// Usage: node check-dependencies.mjs [--manifest <path>] [--dir <path>] [--json] [--allow-no-lockfile] [--allow-copyleft]
// Exit codes: 0 ok | 1 policy violations | 2 usage error | 3 IO or parse error.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opts = { json: false, allowNoLockfile: false, allowCopyleft: false, manifest: null, dir: '.' };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--allow-no-lockfile') opts.allowNoLockfile = true;
  else if (a === '--allow-copyleft') opts.allowCopyleft = true;
  else if (a === '--manifest') opts.manifest = args[++i];
  else if (a === '--dir') opts.dir = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node check-dependencies.mjs [--manifest <path>] [--dir <path>] [--json] [--allow-no-lockfile] [--allow-copyleft]\nExit codes: 0 ok | 1 violations | 2 usage | 3 IO/parse');
    process.exit(0);
  } else {
    console.error(`Unknown option: ${a}`);
    process.exit(2);
  }
}

const dir = resolve(opts.dir);
const manifestPath = opts.manifest ? resolve(opts.manifest) : join(dir, 'package.json');
const errors = [];
const warnings = [];

let pkg;
try {
  pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (e) {
  const msg = `Cannot read or parse ${manifestPath}: ${e.message}`;
  if (opts.json) console.log(JSON.stringify({ tool: 'check-dependencies', status: 'error', errors: [msg] }, null, 2));
  else console.error(msg);
  process.exit(3);
}

const lockfiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'];
const foundLockfile = lockfiles.find((f) => existsSync(join(dir, f)));
if (!foundLockfile && !opts.allowNoLockfile) {
  errors.push(`No lockfile found in ${dir} (looked for ${lockfiles.join(', ')}). Commit a lockfile so CI installs deterministically (npm ci).`);
}

const floating = /^(latest|\*|x)$/i;
const localPath = /^(file:|link:|portal:|workspace:)/i;
let ranged = 0;
for (const dep of Object.keys(pkg.dependencies ?? {})) {
  const spec = String(pkg.dependencies[dep] ?? '');
  if (floating.test(spec.trim())) {
    errors.push(`Production dependency "${dep}" uses floating version "${spec}". Pin a version range and commit the lockfile.`);
  } else if (localPath.test(spec)) {
    errors.push(`Production dependency "${dep}" uses a local path specifier "${spec}". Publish it or vendor it deliberately outside production dependencies.`);
  } else if (/^[~^]/.test(spec) || spec.includes('||')) {
    ranged++;
  }
}
if (ranged > 0) {
  warnings.push(`${ranged} production dependencies use caret/tilde ranges. Acceptable with a committed lockfile; tighten to exact versions if your policy requires fully pinned installs.`);
}

// License scan over package-lock.json entries that declare a license.
// Strong copyleft (GPL/AGPL) fails unless --allow-copyleft records the
// policy decision; weak copyleft (LGPL/MPL/EUPL) is counted as a warning.
const strongCopyleft = [];
const weakCopyleft = [];
if (foundLockfile === 'package-lock.json') {
  let lock;
  try {
    lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'));
  } catch (e) {
    const msg = `Cannot read or parse package-lock.json: ${e.message}`;
    if (opts.json) console.log(JSON.stringify({ tool: 'check-dependencies', status: 'error', errors: [msg] }, null, 2));
    else console.error(msg);
    process.exit(3);
  }
  const strongRe = /(^|[^A-Za-z])(A?GPL)([^A-Za-z]|$)|GNU (Affero )?General Public License/i;
  const weakRe = /(^|[^A-Za-z])(LGPL|MPL|EUPL)([^A-Za-z]|$)|GNU Lesser General Public License|Mozilla Public License/i;
  for (const [path, meta] of Object.entries(lock.packages ?? {})) {
    const license = typeof meta?.license === 'string' ? meta.license : null;
    if (!license) continue;
    const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length) || path;
    if (strongRe.test(license)) {
      strongCopyleft.push({ name, license });
      if (!opts.allowCopyleft) {
        errors.push(`Production dependency "${name}" is under strong copyleft license "${license}". Remove it, or pass --allow-copyleft with the policy decision recorded in the project README.`);
      }
    } else if (weakRe.test(license)) {
      weakCopyleft.push({ name, license });
    }
  }
}
if (weakCopyleft.length) {
  warnings.push(`${weakCopyleft.length} lockfile entr${weakCopyleft.length === 1 ? 'y carries' : 'ies carry'} a weak-copyleft license (LGPL/MPL/EUPL). Confirm obligations per entry in the SBOM before release.`);
}

const report = {
  tool: 'check-dependencies',
  status: errors.length ? 'violations' : 'ok',
  manifest: manifestPath,
  lockfile: foundLockfile ?? null,
  rangedProductionDependencies: ranged,
  licenses: { strongCopyleft, weakCopyleftCount: weakCopyleft.length },
  errors,
  warnings,
};

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`check-dependencies: ${report.status}`);
  for (const w of warnings) console.log(`  warning: ${w}`);
  for (const e of errors) console.error(`  FAIL: ${e}`);
}
process.exit(errors.length ? 1 : 0);
