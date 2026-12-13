#!/usr/bin/env node
// size-report.mjs: artifact size baselines and growth gates.
//
// Usage:
//   node size-report.mjs <artifact> [--baseline|--check] [options]
//
// Modes:
//   (none)       Report sizes; compare against the matching baseline if one exists.
//   --baseline   Record or update the baseline for this artifact key (explicit, auditable).
//   --check      Compare against the baseline; fail when growth exceeds --threshold.
//                Without a matching baseline this is a failure (strict by definition).
//
// Options:
//   --json                     Machine-readable JSON to stdout (human text suppressed).
//   --analyze                  List largest entries inside zip artifacts (aab/apk/ipa/zip).
//   --strict                   Missing baseline is a failure even without --check.
//   --threshold <percent>      Growth percent that fails --check. Default 10.
//   --baseline-file <path>     Baseline file. Default: size-baseline.json
//   --app-id <id>              Application identifier for the baseline key. Default: "default"
//                              (or $SIZE_APP_ID). Different apps can share one baseline file.
//   --platform <p>             android | ios | cross-platform. Inferred from the artifact
//                              type when omitted; a mismatch is a validation error.
//   --artifact-type <t>        android-aab | android-apk | ios-ipa |
//                              javascript-bundle | asset-bundle. Inferred from extension.
//   --version <v>              App version recorded in the baseline entry.
//   --build-number <n>         Build number recorded in the baseline entry.
//   --commit <sha>             Git commit SHA recorded in the entry (default: $GITHUB_SHA).
//   --profile <name>           Build profile recorded in the entry (for example "production").
//   --store-size-bytes <n>     Externally measured store-delivered download size in bytes.
//   --installed-size-bytes <n> Externally measured installed size in bytes.
//   --max-artifact-bytes <n>   Hard budget for the raw artifact size; exceeding fails --check.
//   --max-store-bytes <n>      Hard budget for the store delivery size; exceeding fails --check.
//   --help                     Show this help.
//
// Baselines are independent per (appId, platform, artifactType). Recording a
// baseline for one artifact type never touches another type's entry. The raw
// artifact size is never presented as a store delivery size: store and
// installed sizes are separate, externally supplied measurements.
//
// Exit codes: 0 ok | 1 gate failure (growth, budget, missing baseline in strict
// mode) | 2 usage or validation error | 3 IO error or corrupt baseline file.
//
// Bundled in the mes CLI (mes size). No dependencies. Node >= 22.
import { statSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const HELP = `Usage: node size-report.mjs <artifact> [--baseline|--check] [options]

Artifact types (inferred from extension unless --artifact-type is given):
  .aab                  android-aab        (platform: android)
  .apk                  android-apk        (platform: android)
  .ipa                  ios-ipa            (platform: ios)
  .js .mjs .cjs .hbc .bundle .jsbundle
                        javascript-bundle  (platform: cross-platform)
  .zip                  asset-bundle       (platform: cross-platform)

Modes:
  (none)       Report sizes; compare against the matching baseline if one exists.
  --baseline   Record or update the baseline for this artifact key (explicit, auditable).
  --check      Compare against the baseline; fail when growth exceeds --threshold.
               Without a matching baseline this is a failure.

Options:
  --json                     Machine-readable JSON to stdout.
  --analyze                  List largest entries inside zip artifacts (aab/apk/ipa/zip)
                             by uncompressed size, with per-folder totals.
  --strict                   Missing baseline is a failure even without --check.
  --threshold <percent>      Growth percent that fails --check. Default 10.
  --baseline-file <path>     Baseline file. Default: size-baseline.json
  --app-id <id>              Application identifier for the baseline key. Default: "default"
                             (or $SIZE_APP_ID).
  --platform <p>             android | ios | cross-platform. Inferred when omitted;
                             a mismatch with the artifact type is a validation error.
  --artifact-type <t>        android-aab | android-apk | ios-ipa |
                             javascript-bundle | asset-bundle.
  --version <v>              App version recorded in the baseline entry.
  --build-number <n>         Build number recorded in the baseline entry.
  --commit <sha>             Git commit SHA recorded in the entry (default: $GITHUB_SHA).
  --profile <name>           Build profile recorded in the entry (for example "production").
  --store-size-bytes <n>     Externally measured store delivery size in bytes.
  --installed-size-bytes <n> Externally measured installed size in bytes.
  --max-artifact-bytes <n>   Hard budget for the raw artifact size; exceeding fails --check.
  --max-store-bytes <n>      Hard budget for the store delivery size; exceeding fails --check.
  --help                     Show this help.

Baselines are independent per (appId, platform, artifactType) in one structured
file. Raw artifact size is never presented as store delivery size.
Exit codes: 0 ok | 1 gate failure | 2 usage/validation error | 3 IO/corrupt baseline.`;

const TYPE_PLATFORM = {
  'android-aab': 'android',
  'android-apk': 'android',
  'ios-ipa': 'ios',
  'javascript-bundle': 'cross-platform',
  'asset-bundle': 'cross-platform',
};
const EXT_TYPE = {
  '.aab': 'android-aab',
  '.apk': 'android-apk',
  '.ipa': 'ios-ipa',
  '.js': 'javascript-bundle',
  '.mjs': 'javascript-bundle',
  '.cjs': 'javascript-bundle',
  '.hbc': 'javascript-bundle',
  '.bundle': 'javascript-bundle',
  '.jsbundle': 'javascript-bundle',
  '.zip': 'asset-bundle',
};
const EXIT = { OK: 0, GATE: 1, USAGE: 2, IO: 3 };

function fail(kind, message, json) {
  if (json) {
    process.stdout.write(JSON.stringify({ tool: 'size-report', status: 'error', error: message, exitCode: kind }) + '\n');
  } else {
    console.error(message);
  }
  process.exit(kind);
}

function parseArgs(argv) {
  const opts = { json: false, strict: false, mode: 'report', threshold: 10, baselineFile: 'size-baseline.json' };
  const needValue = ['--threshold', '--baseline-file', '--app-id', '--platform', '--artifact-type',
    '--version', '--build-number', '--commit', '--profile',
    '--store-size-bytes', '--installed-size-bytes', '--max-artifact-bytes', '--max-store-bytes'];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(HELP); process.exit(0); }
    else if (a === '--baseline') opts.mode = 'baseline';
    else if (a === '--check') opts.mode = 'check';
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--analyze') opts.analyze = true;
    else if (needValue.includes(a)) {
      const v = argv[++i];
      if (v === undefined) fail(EXIT.USAGE, `Missing value for ${a}`, opts.json);
      opts[a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v;
    } else if (a.startsWith('-')) {
      fail(EXIT.USAGE, `Unknown option: ${a}\n\n${HELP}`, opts.json);
    } else if (!opts.file) {
      opts.file = a;
    } else {
      fail(EXIT.USAGE, `Unexpected argument: ${a}`, opts.json);
    }
  }
  if (opts.mode === 'baseline' && argv.includes('--check')) fail(EXIT.USAGE, '--baseline and --check are mutually exclusive', opts.json);
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.file) fail(EXIT.USAGE, `Missing artifact path.\n\n${HELP}`, opts.json);

// --- Validate numeric options -------------------------------------------------
function numOpt(name, { integer = false, min = 0 } = {}) {
  const key = name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const raw = opts[key];
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) {
    fail(EXIT.USAGE, `Invalid value for --${name}: ${raw}`, opts.json);
  }
  return n;
}
const threshold = (() => {
  const raw = opts.threshold;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 1000) fail(EXIT.USAGE, `Invalid --threshold: ${raw} (expected 0..1000)`, opts.json);
  return n;
})();
const storeSizeBytes = numOpt('store-size-bytes', { integer: true });
const installedSizeBytes = numOpt('installed-size-bytes', { integer: true });
const maxArtifactBytes = numOpt('max-artifact-bytes', { integer: true });
const maxStoreBytes = numOpt('max-store-bytes', { integer: true });

// --- Artifact ---------------------------------------------------------------
let stat;
try {
  stat = statSync(opts.file);
} catch {
  fail(EXIT.IO, `Artifact not found: ${opts.file}`, opts.json);
}
if (!stat.isFile() || stat.size === 0) {
  fail(EXIT.USAGE, `Invalid artifact (missing, not a file, or empty): ${opts.file}`, opts.json);
}

const ext = opts.file.slice(opts.file.lastIndexOf('.')).toLowerCase();
const artifactType = opts.artifactType || EXT_TYPE[ext];
if (!artifactType || !TYPE_PLATFORM[artifactType]) {
  fail(EXIT.USAGE, `Cannot infer artifact type from "${opts.file}". Pass --artifact-type one of: ${Object.keys(TYPE_PLATFORM).join(', ')}`, opts.json);
}
const platform = opts.platform || TYPE_PLATFORM[artifactType];
if (!['android', 'ios', 'cross-platform'].includes(platform)) {
  fail(EXIT.USAGE, `Invalid --platform: ${platform} (expected android, ios, or cross-platform)`, opts.json);
}
if (TYPE_PLATFORM[artifactType] !== platform) {
  fail(EXIT.USAGE, `Platform mismatch: --platform ${platform} does not match artifact type ${artifactType} (expected ${TYPE_PLATFORM[artifactType]})`, opts.json);
}
const appId = opts.appId || process.env.SIZE_APP_ID || 'default';
const key = `${appId}|${platform}|${artifactType}`;

const entry = {
  appId,
  platform,
  artifactType,
  appVersion: opts.version ?? null,
  buildNumber: opts.buildNumber ?? null,
  gitSha: opts.commit || process.env.GITHUB_SHA || null,
  buildProfile: opts.profile ?? null,
  artifactFile: basename(opts.file),
  artifactSizeBytes: stat.size,
  storeDeliverySizeBytes: storeSizeBytes ?? null,
  installedSizeBytes: installedSizeBytes ?? null,
  sizeKind: 'raw-artifact',
  measuredAt: new Date().toISOString(),
  baselineVersion: 2,
};

// --- Baseline file ------------------------------------------------------------
const baselinePath = resolve(opts.baselineFile);
let store = { schemaVersion: 2, baselines: {} };
const warnings = [];
if (existsSync(baselinePath)) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(baselinePath, 'utf8'));
  } catch (e) {
    fail(EXIT.IO, `Corrupt baseline file ${baselinePath}: ${e.message}. Fix or remove it, then record a new baseline with --baseline.`, opts.json);
  }
  if (parsed && typeof parsed === 'object' && parsed.baselines && typeof parsed.baselines === 'object') {
    store = { schemaVersion: 2, baselines: parsed.baselines };
  } else if (parsed && Number.isFinite(parsed.bytes) && typeof parsed.file === 'string') {
    // V1 single entry: migrate under the key its file extension implies.
    const lExt = parsed.file.slice(parsed.file.lastIndexOf('.')).toLowerCase();
    const lType = EXT_TYPE[lExt];
    warnings.push('v1 baseline migrated in memory; it will be rewritten in v2 format on the next --baseline.');
    if (lType) {
      store.baselines[`default|${TYPE_PLATFORM[lType]}|${lType}`] = {
        appId: 'default', platform: TYPE_PLATFORM[lType], artifactType: lType,
        appVersion: null, buildNumber: null, gitSha: null, buildProfile: null,
        artifactFile: parsed.file, artifactSizeBytes: parsed.bytes,
        storeDeliverySizeBytes: null, installedSizeBytes: null,
        sizeKind: 'raw-artifact', measuredAt: parsed.recordedAt ?? null, baselineVersion: 1,
      };
    }
  } else {
    fail(EXIT.IO, `Corrupt baseline file ${baselinePath}: unrecognized schema. Expected { schemaVersion: 2, baselines: {...} }.`, opts.json);
  }
}

const mb = (n) => (n / (1024 * 1024)).toFixed(2) + ' MB';
const baseline = store.baselines[key] ?? null;
const deltaPercent = baseline ? ((entry.artifactSizeBytes - baseline.artifactSizeBytes) / baseline.artifactSizeBytes) * 100 : null;
const growthExceeded = deltaPercent !== null && deltaPercent > threshold;
const artifactBudgetExceeded = maxArtifactBytes !== undefined && entry.artifactSizeBytes > maxArtifactBytes;
const storeBudgetExceeded = maxStoreBytes !== undefined && storeSizeBytes !== undefined && storeSizeBytes > maxStoreBytes;
const missingBaseline = baseline === null && opts.mode !== 'baseline';

let status = 'ok';
let exitCode = EXIT.OK;
const problems = [];

if (opts.mode === 'baseline') {
  store.baselines[key] = entry;
  try {
    writeFileSync(baselinePath, JSON.stringify(store, null, 2) + '\n');
  } catch (e) {
    fail(EXIT.IO, `Could not write baseline file ${baselinePath}: ${e.message}`, opts.json);
  }
  status = 'baseline-recorded';
} else if (missingBaseline) {
  status = 'missing-baseline';
  const strict = opts.strict || opts.mode === 'check';
  if (strict) {
    exitCode = EXIT.GATE;
    problems.push(`No baseline for key ${key} in ${baselinePath}. Record one with --baseline on a known-good release artifact.`);
  } else {
    warnings.push(`No baseline for key ${key} yet. Run with --baseline to record one.`);
  }
}
if (growthExceeded) {
  status = 'growth-exceeded';
  exitCode = Math.max(exitCode, EXIT.GATE);
  problems.push(`Artifact grew ${deltaPercent.toFixed(1)}% over baseline (threshold ${threshold}%). Investigate with the artifact analyzer or update the baseline with justification in the release PR.`);
}
if (artifactBudgetExceeded) {
  status = 'budget-exceeded';
  exitCode = Math.max(exitCode, EXIT.GATE);
  problems.push(`Raw artifact size ${entry.artifactSizeBytes} bytes exceeds --max-artifact-bytes ${maxArtifactBytes}.`);
}
if (storeBudgetExceeded) {
  status = 'budget-exceeded';
  exitCode = Math.max(exitCode, EXIT.GATE);
  problems.push(`Store delivery size ${storeSizeBytes} bytes exceeds --max-store-bytes ${maxStoreBytes}.`);
}
if (opts.mode === 'baseline' && (growthExceeded || artifactBudgetExceeded || storeBudgetExceeded)) {
  // Recording a baseline over budget still records, but reports the gate state.
  exitCode = Math.max(exitCode, EXIT.GATE);
}

// --- Entry analysis for zip containers (aab/apk/ipa/zip) ------------------------------
// Reads only the central directory: entry names and uncompressed sizes,
// never decompressed content. Works for stored and deflated entries.
function analyzeZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return { note: 'zip central directory not found', entries: 0, totalUncompressedBytes: 0, groups: [], topEntries: [] };
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) break;
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    entries.push({
      name: buf.toString('utf8', off + 46, off + 46 + nameLen),
      bytes: buf.readUInt32LE(off + 24),
      compressedBytes: buf.readUInt32LE(off + 20),
    });
    off += 46 + nameLen + extraLen + commentLen;
  }
  const groupsMap = new Map();
  for (const e of entries) {
    const group = e.name.includes('/') ? e.name.split('/')[0] : '(root)';
    groupsMap.set(group, (groupsMap.get(group) ?? 0) + e.bytes);
  }
  return {
    entries: entries.length,
    totalUncompressedBytes: entries.reduce((s, e) => s + e.bytes, 0),
    groups: [...groupsMap.entries()].map(([group, bytes]) => ({ group, bytes })).sort((a, b) => b.bytes - a.bytes),
    topEntries: [...entries].sort((a, b) => b.bytes - a.bytes).slice(0, 20),
  };
}

let analysis = null;
if (opts.analyze) {
  try {
    const buf = readFileSync(opts.file);
    analysis = buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50
      ? analyzeZip(buf)
      : { note: 'not a zip container; no entry breakdown available', entries: 0, totalUncompressedBytes: 0, groups: [], topEntries: [] };
  } catch {
    analysis = { note: 'could not read artifact for analysis', entries: 0, totalUncompressedBytes: 0, groups: [], topEntries: [] };
  }
}

const report = {
  tool: 'size-report',
  status,
  exitCode,
  artifact: entry,
  baseline: baseline ? { ...baseline, key } : null,
  baselineKey: key,
  thresholdPercent: threshold,
  deltaPercent: deltaPercent === null ? null : Number(deltaPercent.toFixed(2)),
  gates: { growthExceeded, artifactBudgetExceeded, storeBudgetExceeded, missingBaseline },
  baselineFile: baselinePath,
  warnings,
  problems,
};
if (opts.analyze) report.analysis = analysis;

if (opts.json) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} else {
  console.log(`${entry.artifactFile} [${key}]`);
  console.log(`  raw artifact size:        ${mb(entry.artifactSizeBytes)} (${entry.artifactSizeBytes} bytes)`);
  if (storeSizeBytes !== undefined) console.log(`  store delivery size:      ${mb(storeSizeBytes)} (${storeSizeBytes} bytes, externally measured)`);
  if (installedSizeBytes !== undefined) console.log(`  installed size:           ${mb(installedSizeBytes)} (${installedSizeBytes} bytes, externally measured)`);
  if (baseline) {
    console.log(`  baseline raw size:        ${mb(baseline.artifactSizeBytes)} (measured ${baseline.measuredAt ?? 'unknown'})`);
    console.log(`  delta vs baseline:        ${deltaPercent >= 0 ? '+' : ''}${deltaPercent.toFixed(1)}% (threshold ${threshold}%)`);
  }
  if (analysis && analysis.topEntries?.length) {
    console.log('  largest entries (uncompressed):');
    for (const e of analysis.topEntries.slice(0, 10)) console.log(`    ${mb(e.bytes).padStart(10)}  ${e.name}`);
    console.log('  by top-level folder:');
    for (const g of analysis.groups.slice(0, 6)) console.log(`    ${mb(g.bytes).padStart(10)}  ${g.group}/`);
  } else if (analysis?.note) {
    console.log(`  analyze: ${analysis.note}`);
  }
  for (const w of warnings) console.log(`  warning: ${w}`);
  for (const p of problems) console.error(`  FAIL: ${p}`);
  if (status === 'baseline-recorded') console.log(`  baseline recorded for ${key}. Commit ${basename(baselinePath)} with the release PR explaining any increase.`);
  else if (status === 'ok') console.log('  status: ok');
}
process.exit(exitCode);
