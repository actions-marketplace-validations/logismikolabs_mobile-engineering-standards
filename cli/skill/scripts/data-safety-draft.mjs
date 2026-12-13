#!/usr/bin/env node
// data-safety-draft.mjs: draft Play Data Safety / App Privacy answers from
// the permissions and usage descriptions actually declared in the project.
//
// This is a starting draft, not a declaration: every suggested data type
// still needs its collected/shared, purpose, and retention answers from
// the project data inventory (see core/security.md). Unmapped permissions
// are listed for human confirmation instead of being guessed.
//
// Usage: node data-safety-draft.mjs [--dir <path>] [--json]
// Exit codes: 0 ok | 2 usage error | 3 IO or parse error.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opts = { dir: '.', json: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--dir') opts.dir = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node data-safety-draft.mjs [--dir <path>] [--json]');
    process.exit(0);
  } else {
    console.error(`Unknown option: ${a}`);
    process.exit(2);
  }
}
const dir = resolve(opts.dir);

function* walkFiles(rootDir) {
  const skipDirs = new Set(['node_modules', '.git', 'dist', 'build', '.expo', 'Pods']);
  const stack = [rootDir];
  let scanned = 0;
  while (stack.length && scanned < 4000) {
    const d = stack.pop();
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!skipDirs.has(e.name)) stack.push(p); }
      else if (e.isFile()) { scanned++; yield p; }
    }
  }
}

const ANDROID_MAP = [
  { re: /^android\.permissions?\.ACCESS_FINE_LOCATION$/, dataType: 'Location', detail: 'Precise location' },
  { re: /^android\.permissions?\.ACCESS_COARSE_LOCATION$/, dataType: 'Location', detail: 'Approximate location' },
  { re: /^android\.permissions?\.ACCESS_BACKGROUND_LOCATION$/, dataType: 'Location', detail: 'Background location' },
  { re: /^android\.permissions?\.CAMERA$/, dataType: 'Photos and videos', detail: 'Camera capture' },
  { re: /^android\.permissions?\.READ_MEDIA_IMAGES$|^android\.permissions?\.READ_MEDIA_VIDEO$|^android\.permissions?\.READ_EXTERNAL_STORAGE$/, dataType: 'Photos and videos', detail: 'Media library access' },
  { re: /^android\.permissions?\.ACCESS_MEDIA_LOCATION$/, dataType: 'Photos and videos', detail: 'Photo location metadata' },
  { re: /^android\.permissions?\.RECORD_AUDIO$/, dataType: 'Audio', detail: 'Voice or sound recordings' },
  { re: /^android\.permissions?\.READ_MEDIA_AUDIO$|^android\.permissions?\.WRITE_EXTERNAL_STORAGE$/, dataType: 'Audio', detail: 'Audio files and shared storage writes' },
  { re: /^android\.permissions?\.READ_CONTACTS$|^android\.permissions?\.WRITE_CONTACTS$/, dataType: 'Contacts', detail: 'Address book access' },
  { re: /^android\.permissions?\.READ_SMS$|^android\.permissions?\.RECEIVE_SMS$|^android\.permissions?\.SEND_SMS$/, dataType: 'SMS or MMS', detail: 'Text message access' },
  { re: /^android\.permissions?\.(BODY_SENSORS|BODY_SENSORS_BACKGROUND|ACTIVITY_RECOGNITION)$|^android\.permissions?\.health\./, dataType: 'Health and fitness', detail: 'Body sensor or health data' },
  { re: /^android\.permissions?\.CALL_PHONE$/, dataType: 'Phone calls', detail: 'Call initiation' },
  { re: /AD_ID$/, dataType: 'Device or other IDs', detail: 'Advertising ID' },
];

const IOS_MAP = [
  { key: /Location.*UsageDescription/, dataType: 'Location', detail: 'Precise or approximate location per usage string' },
  { key: /CameraUsageDescription/, dataType: 'Photos and videos', detail: 'Camera capture' },
  { key: /PhotoLibrary.*UsageDescription|MediaLibraryUsageDescription/, dataType: 'Photos and videos', detail: 'Photo library access' },
  { key: /MicrophoneUsageDescription/, dataType: 'Audio', detail: 'Microphone capture' },
  { key: /ContactsUsageDescription/, dataType: 'Contacts', detail: 'Address book access' },
  { key: /Health.*UsageDescription/, dataType: 'Health and fitness', detail: 'Health records access' },
  { key: /FaceIDUsageDescription/, dataType: 'Sensitive info', detail: 'Face ID authentication data' },
  { key: /UserTrackingUsageDescription/, dataType: 'Device or other IDs', detail: 'Tracking identifier (App Tracking Transparency)' },
];

const android = { manifests: [], permissions: [], suggestedDataTypes: [], unmapped: [] };
const ios = { plists: [], usageDescriptions: [], suggestedPrivacyLabels: [], unmapped: [] };
const notes = [];

for (const file of walkFiles(dir)) {
  const rel = relative(dir, file).split(/[\\/]/).join('/');
  if (file.endsWith('AndroidManifest.xml')) {
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { continue; }
    android.manifests.push(rel);
    const perms = [...new Set([...text.matchAll(/android:name="([^"]+)"/g)]
      .map((m) => m[1])
      .filter((n) => n.startsWith('android.permission') || n.includes('AD_ID')))];
    android.permissions.push(...perms);
  } else if (file.endsWith('Info.plist')) {
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { continue; }
    ios.plists.push(rel);
    ios.usageDescriptions.push(...[...text.matchAll(/<key>([A-Za-z0-9]+UsageDescription)<\/key>/g)].map((m) => m[1]));
  }
}

const androidByType = new Map();
for (const perm of [...new Set(android.permissions)]) {
  const hit = ANDROID_MAP.find((m) => m.re.test(perm));
  if (hit) {
    if (!androidByType.has(hit.dataType)) androidByType.set(hit.dataType, { dataType: hit.dataType, details: new Set(), basedOn: [] });
    const row = androidByType.get(hit.dataType);
    row.details.add(hit.detail);
    row.basedOn.push(perm);
  } else if (perm !== 'android.permission.INTERNET') {
    android.unmapped.push(perm);
  }
}
android.suggestedDataTypes = [...androidByType.values()].map((r) => ({ dataType: r.dataType, details: [...r.details], basedOn: r.basedOn }));
android.permissions = [...new Set(android.permissions)];

const iosByType = new Map();
for (const key of [...new Set(ios.usageDescriptions)]) {
  const hit = IOS_MAP.find((m) => m.key.test(key));
  if (hit) {
    if (!iosByType.has(hit.dataType)) iosByType.set(hit.dataType, { dataType: hit.dataType, details: new Set(), basedOn: [] });
    const row = iosByType.get(hit.dataType);
    row.details.add(hit.detail);
    row.basedOn.push(key);
  } else {
    ios.unmapped.push(key);
  }
}
ios.suggestedPrivacyLabels = [...iosByType.values()].map((r) => ({ dataType: r.dataType, details: [...r.details], basedOn: r.basedOn }));
ios.usageDescriptions = [...new Set(ios.usageDescriptions)];

if (!android.manifests.length && !ios.plists.length) {
  notes.push(`No AndroidManifest.xml or Info.plist found under ${dir}; nothing to draft from.`);
}
if (android.unmapped.length) {
  notes.push(`${android.unmapped.length} Android permission(s) have no suggested data type and need a manual Data Safety classification: ${android.unmapped.join(', ')}.`);
}
if (ios.unmapped.length) {
  notes.push(`${ios.unmapped.length} iOS usage description(s) have no suggested privacy label and need manual classification: ${ios.unmapped.join(', ')}.`);
}
notes.push('Confirm collected vs shared, purpose, and retention for every suggested type from the project data inventory before submitting to either store.');

const report = { tool: 'data-safety-draft', dir, android, ios, notes };

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`data-safety-draft: ${dir}`);
  console.log(`  android manifests: ${android.manifests.length ? android.manifests.join(', ') : 'none'}`);
  for (const row of android.suggestedDataTypes) console.log(`  android ${row.dataType}: ${row.details.join('; ')} (from ${row.basedOn.join(', ')})`);
  console.log(`  ios plists: ${ios.plists.length ? ios.plists.join(', ') : 'none'}`);
  for (const row of ios.suggestedPrivacyLabels) console.log(`  ios ${row.dataType}: ${row.details.join('; ')} (from ${row.basedOn.join(', ')})`);
  for (const n of notes) console.log(`  note: ${n}`);
}
process.exit(0);
