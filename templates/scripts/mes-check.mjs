#!/usr/bin/env node
// mes-check.mjs: run the standards checks available in this project and
// report one summary. Sub-checks are the sibling scripts bundled beside
// this file; the mes CLI runs them from the release tarball.
//
// Usage: node scripts/mes-check.mjs [options]
//   --dir <path>              Project root (default: cwd)
//   --config <path>           Quality gates config (default: <dir>/quality-gates.json if present)
//   --artifact <path>         Artifact to size-check (aab/apk/ipa/bundle/zip)
//   --store-size-bytes <n>    Measured store delivery size for the artifact gate
//   --app-id <id>             App id for size baseline keys (default: from config or script default)
//   --links                   Also run the Markdown link check when check-links.mjs is a sibling
//   --project-check           Also run the project's own `npm run check` when defined
//   --skip <a,b,c>            Skip checks: deps,assets,size,secrets,permissions,build,expo,links,project,config
//   --json                    Machine-readable JSON summary to stdout
//
// Checks: config (quality-gates.json parses and declares usable budgets),
// deps (check-dependencies.mjs), assets (validate-assets.mjs when a manifest
// exists), size (size-report.mjs against baseline with config thresholds),
// secrets (pattern scan for committed credentials), permissions (Android
// manifest sensitive permissions, exported components, debuggable,
// cleartext, backup-rule and deep-link verification flags, and iOS usage
// descriptions and background modes), build (Gradle release
// minify/shrink flags), expo
// (expo-doctor when installed in the project), links (check-links.mjs when
// present and --links passed), project (npm run check when --project-check
// passed and the script exists).
// Missing optional inputs are reported as skipped, not failures.
// Exit codes: 0 all run checks passed | 1 any check failed | 2 usage | 3 IO/config parse error.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, relative, extname } from 'node:path';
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
    console.log('Usage: node scripts/mes-check.mjs [--dir <path>] [--config <path>] [--artifact <path>] [--store-size-bytes <n>] [--app-id <id>] [--links] [--project-check] [--skip deps,assets,size,secrets,permissions,build,expo,links,project,config] [--json]');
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
      if (opts.json) {
        console.log(JSON.stringify({ tool: 'mes-check', status: 'error', dir, config: configPath, checks: [{ name: 'config', status: 'failed', detail: `Cannot parse quality gates config: ${e.message}` }] }, null, 2));
      }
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
if (!skip('deps')) {
  // Native Gradle projects have no package.json; the npm dependency policy
  // does not apply (same treatment as other absent optional inputs).
  const gradleNames = ['settings.gradle', 'settings.gradle.kts', 'build.gradle', 'build.gradle.kts'];
  const isGradleProject = gradleNames.some((f) => existsSync(join(dir, f)));
  if (!existsSync(join(dir, 'package.json')) && isGradleProject) {
    checks.push({ name: 'deps', status: 'skipped', detail: 'Gradle project without package.json: npm dependency policy not applicable' });
  } else {
    checks.push({ name: 'deps', ...runScript('check-dependencies.mjs', ['--dir', dir]) });
  }
} else checks.push({ name: 'deps', status: 'skipped', detail: 'skipped by --skip' });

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

// --- Secrets scan -------------------------------------------------------------------
const MAX_SCAN_FILES = 20000;
function* walkFiles(rootDir) {
  const skipDirs = new Set(['node_modules', '.git', 'dist', 'build', '.expo', 'Pods']);
  const stack = [rootDir];
  let scanned = 0;
  while (stack.length && scanned < MAX_SCAN_FILES) {
    const d = stack.pop();
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!skipDirs.has(e.name)) stack.push(p); }
      else if (e.isFile()) { scanned++; yield p; }
    }
  }
  walkFiles.truncated = scanned >= MAX_SCAN_FILES;
}
walkFiles.truncated = false;
const SECRET_PATTERNS = [
  { name: 'private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'live API key', re: /\bsk-(?:live|proj)-[A-Za-z0-9_-]{8,}\b/ },
  { name: 'hardcoded credential', re: /(api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*['"][^'"\s]{8,}['"]/i },
];
const SCAN_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.xml', '.gradle', '.plist', '.kt', '.java', '.swift', '.env']);
const PLACEHOLDER = /(example|placeholder|your[-_]|xxxx|<[^>]+>|process\.env)/i;

if (!skip('secrets')) {
  const hits = [];
  for (const file of walkFiles(dir)) {
    const rel = relative(dir, file);
    const base = rel.split(/[\/]/).pop();
    if (base.endsWith('.example') || base === 'package-lock.json' || base === 'size-baseline.json') continue;
    const ext = extname(file).toLowerCase();
    const isEnv = base.startsWith('.env');
    if (!SCAN_EXT.has(ext) && !isEnv) continue;
    let text;
    try {
      if (statSync(file).size > 512 * 1024) continue;
      text = readFileSync(file, 'utf8');
    } catch { continue; }
    for (const pat of SECRET_PATTERNS) {
      const m = text.match(pat.re);
      if (m && !PLACEHOLDER.test(m[0])) {
        hits.push(`${rel}: ${pat.name}`);
        break; // one finding per file is enough for a gate
      }
    }
    if (hits.length >= 10) break;
  }
  checks.push(hits.length
    ? { name: 'secrets', status: 'failed', detail: `possible committed credentials: ${hits.join('; ')}` }
    : { name: 'secrets', status: 'passed', detail: `no credential patterns in scanned source files${walkFiles.truncated ? ` (scan truncated at ${MAX_SCAN_FILES} files)` : ''}` });
} else checks.push({ name: 'secrets', status: 'skipped', detail: 'skipped by --skip' });

// --- Permissions ----------------------------------------------------------------------
if (!skip('permissions')) {
  const SENSITIVE_ANDROID = new Set([
    'android.permission.CAMERA', 'android.permission.RECORD_AUDIO',
    'android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE',
    'android.permission.READ_MEDIA_IMAGES', 'android.permission.READ_MEDIA_VIDEO',
    'android.permission.ACCESS_MEDIA_LOCATION', 'android.permission.NEARBY_WIFI_DEVICES',
    'android.permission.READ_CONTACTS', 'android.permission.READ_SMS', 'android.permission.RECEIVE_SMS',
    'android.permission.CALL_PHONE', 'android.permission.BODY_SENSORS', 'android.permission.ACTIVITY_RECOGNITION',
    'android.permission.POST_NOTIFICATIONS', 'android.permission.SCHEDULE_EXACT_ALARM', 'android.permission.USE_EXACT_ALARM',
    'android.permission.WAKE_LOCK',
  ]);
  // Granular health permissions (android.permission.health.*) replace
  // BODY_SENSORS at the current target level; the whole family is sensitive.
  const isSensitiveAndroid = (n) => SENSITIVE_ANDROID.has(n)
    || n.startsWith('android.permission.health.')
    || n.startsWith('android.permissions.health.');
  const parts = [];
  let anyWarn = false;
  for (const file of walkFiles(dir)) {
    const rel = relative(dir, file).split(/[\/]/).join('/');
    if (file.endsWith('AndroidManifest.xml')) {
      const text = readFileSync(file, 'utf8');
      const perms = [...text.matchAll(/android:name="([^"]+)"/g)].map((m) => m[1]).filter((n) => n.startsWith('android.permission'));
      const sensitive = perms.filter(isSensitiveAndroid);
      const cleartext = /android:usesCleartextTraffic="true"/.test(text);
      const debuggable = /android:debuggable="true"/.test(text);
      // Unguarded exported components, excluding the platform-required
      // launcher entry point (MAIN/LAUNCHER intent filter), which must stay
      // exported for Android 12+ home-screen launches.
      let exportedOpen = 0;
      for (const m of text.matchAll(/<(activity|activity-alias|service|receiver)\b[^>]*>/g)) {
        const openTag = m[0];
        if (!openTag.includes('android:exported="true"') || openTag.includes('android:permission=')) continue;
        const rest = text.slice(m.index + openTag.length);
        const closeIdx = openTag.endsWith('/>') ? -1 : rest.indexOf(`</${m[1]}>`);
        const inner = closeIdx >= 0 ? rest.slice(0, closeIdx) : '';
        const isLauncher = inner.includes('android.intent.action.MAIN') && inner.includes('android.intent.category.LAUNCHER');
        if (!isLauncher) exportedOpen++;
      }
      const appTag = text.match(/<application\b[^>]*>/)?.[0] ?? '';
      const backupOpen = appTag.includes('android:allowBackup="true"')
        && !appTag.includes('android:dataExtractionRules=')
        && !appTag.includes('android:fullBackupContent=');
      const deepLinkFilters = [...text.matchAll(/<intent-filter\b[^>]*>([\s\S]*?)<\/intent-filter>/g)]
        .map((m) => m[0])
        .filter((f) => f.includes('android.intent.action.VIEW') && f.includes('android.intent.category.BROWSABLE') && /android:scheme="https"/.test(f));
      const deepLinkUnverified = deepLinkFilters.filter((f) => !f.includes('android:autoVerify="true"')).length;
      if (sensitive.length || cleartext || debuggable || exportedOpen || backupOpen || deepLinkUnverified) anyWarn = true;
      parts.push(`${rel}: ${perms.length} permissions${sensitive.length ? `, sensitive: ${sensitive.map((n) => n.replace(/^android\.permissions?\./, '')).join(', ')}` : ''}${cleartext ? ', cleartext traffic allowed' : ''}${debuggable ? ', debuggable=true' : ''}${exportedOpen ? `, ${exportedOpen} exported component(s) without a permission guard` : ''}${backupOpen ? ', allowBackup without backup rules' : ''}${deepLinkUnverified ? `, ${deepLinkUnverified} https deep-link filter(s) without autoVerify` : ''}`);
    } else if (file.endsWith('Info.plist')) {
      const text = readFileSync(file, 'utf8');
      const purposes = [...text.matchAll(/<key>([A-Za-z0-9]+UsageDescription)<\/key>/g)].map((m) => m[1]);
      const arbitraryLoads = /NSAllowsArbitraryLoads<\/key>\s*<true\/>/.test(text);
      const bgModes = [...text.matchAll(/<key>UIBackgroundModes<\/key>\s*<array>([\s\S]*?)<\/array>/g)]
        .flatMap((m) => [...m[1].matchAll(/<string>([^<]+)<\/string>/g)].map((s) => s[1]));
      if (arbitraryLoads || bgModes.length) anyWarn = true;
      parts.push(`${rel}: ${purposes.length} usage description(s)${purposes.length ? ` (${purposes.join(', ')})` : ''}${arbitraryLoads ? ', arbitrary loads allowed (NSAllowsArbitraryLoads)' : ''}${bgModes.length ? `, background modes: ${bgModes.join(', ')}` : ''}`);
    }
  }
  if (parts.length) {
    checks.push({ name: 'permissions', status: anyWarn ? 'warned' : 'passed', detail: parts.join('; ') });
  } else {
    checks.push({ name: 'permissions', status: 'skipped', detail: 'no AndroidManifest.xml or Info.plist found' });
  }
} else checks.push({ name: 'permissions', status: 'skipped', detail: 'skipped by --skip' });


// --- Build hygiene (Gradle release flags) ---------------------------------------------
if (!skip('build')) {
  const findings = [];
  let scanned = 0;
  for (const file of walkFiles(dir)) {
    const base = file.split(/[\/]/).pop();
    if (!base.endsWith('.gradle') && !base.endsWith('.gradle.kts')) continue;
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { continue; }
    // Groovy DSL uses minifyEnabled/shrinkResources; Kotlin DSL uses
    // isMinifyEnabled/isShrinkResources. Match both spellings.
    if (!/(?:isMinifyEnabled|minifyEnabled|isShrinkResources|shrinkResources)/.test(text)) continue;
    scanned++;
    const rel = relative(dir, file).split(/[\/]/).join('/');
    if (/(?:isMinifyEnabled|minifyEnabled)\s*=?\s*false/.test(text)) findings.push(`${rel}: minifyEnabled false in release build config`);
    if (/(?:isShrinkResources|shrinkResources)\s*=?\s*false/.test(text)) findings.push(`${rel}: shrinkResources false in release build config`);
  }
  if (scanned) {
    checks.push(findings.length
      ? { name: 'build', status: 'warned', detail: findings.join('; ') }
      : { name: 'build', status: 'passed', detail: `${scanned} Gradle build file(s) declare minify/shrink flags` });
  } else {
    checks.push({ name: 'build', status: 'skipped', detail: 'no Gradle build files with minify/shrink flags found' });
  }
} else checks.push({ name: 'build', status: 'skipped', detail: 'skipped by --skip' });

// --- Expo Doctor (only when installed in the project) ---------------------------------
if (!skip('expo')) {
  const binName = process.platform === 'win32' ? 'expo-doctor.cmd' : 'expo-doctor';
  const doctorBin = join(dir, 'node_modules', '.bin', binName);
  if (existsSync(doctorBin)) {
    const r = spawnSync(doctorBin, [], { cwd: dir, encoding: 'utf8', shell: process.platform === 'win32' });
    checks.push({ name: 'expo', status: r.status === 0 ? 'passed' : 'failed', exitCode: r.status, detail: (r.stdout + r.stderr).trim().split('\n').slice(-2).join(' ') });
  } else {
    checks.push({ name: 'expo', status: 'skipped', detail: 'expo-doctor not installed in this project' });
  }
} else checks.push({ name: 'expo', status: 'skipped', detail: 'skipped by --skip' });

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
