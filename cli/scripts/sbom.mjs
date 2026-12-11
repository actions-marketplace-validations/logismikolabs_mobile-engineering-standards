#!/usr/bin/env node
// sbom.mjs: generate a CycloneDX SBOM (JSON, spec 1.5) from a committed npm lockfile.
//
// Usage: node sbom.mjs [--lockfile <path>] [--out <path>] [--app-name <name>] [--app-version <v>]
// Defaults: reads package-lock.json in the current directory, writes CycloneDX to stdout.
// Components cover every resolved package in the lockfile (including nested copies),
// deduplicated by name and version. License data is included when the lockfile
// carries it; integrity hashes become SHA-512 entries when present.
// No dependencies. Exit codes: 0 ok | 2 usage error | 3 IO/parse error.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opts = { lockfile: 'package-lock.json', out: null, appName: null, appVersion: null };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--lockfile') opts.lockfile = args[++i];
  else if (a === '--out') opts.out = args[++i];
  else if (a === '--app-name') opts.appName = args[++i];
  else if (a === '--app-version') opts.appVersion = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node sbom.mjs [--lockfile <path>] [--out <path>] [--app-name <name>] [--app-version <v>]');
    process.exit(0);
  } else { console.error(`Unknown option: ${a}`); process.exit(2); }
  if (args[i] === undefined) { console.error(`Missing value for ${a}`); process.exit(2); }
}

let lock;
try {
  lock = JSON.parse(readFileSync(resolve(opts.lockfile), 'utf8'));
} catch (e) {
  console.error(`Cannot read or parse lockfile ${opts.lockfile}: ${e.message}`);
  process.exit(3);
}
const packages = lock.packages && typeof lock.packages === 'object' ? lock.packages : null;
if (!packages) {
  console.error(`Unsupported lockfile format in ${opts.lockfile}: expected npm lockfileVersion 2 or 3 with a "packages" map.`);
  process.exit(3);
}

const root = packages[''] ?? {};
const components = [];
const seen = new Set();
for (const [pathKey, meta] of Object.entries(packages)) {
  if (pathKey === '') continue; // root project, referenced as metadata.component
  if (!meta || typeof meta !== 'object') continue;
  const name = meta.name || pathKey.slice(pathKey.lastIndexOf('node_modules/') + 'node_modules/'.length);
  const version = meta.version ?? null;
  const id = `${name}@${version}`;
  if (seen.has(id)) continue;
  seen.add(id);
  const comp = {
    type: 'library',
    name,
    ...(version ? { version } : {}),
    purl: `pkg:npm/${name.replace('/', '%2F')}@${version ?? ''}`,
    scope: meta.dev ? 'excluded' : 'required',
  };
  const licenses = [];
  const rawLicenses = meta.license ?? meta.licenses;
  const pushLic = (l) => {
    if (typeof l === 'string') licenses.push({ license: { name: l } });
    else if (l && typeof l === 'object' && (l.name || l.id)) licenses.push({ license: { name: l.name ?? l.id } });
  };
  if (Array.isArray(rawLicenses)) rawLicenses.forEach(pushLic);
  else if (rawLicenses) pushLic(rawLicenses);
  if (licenses.length) comp.licenses = licenses;
  if (typeof meta.integrity === 'string' && meta.integrity.startsWith('sha512-')) {
    comp.hashes = [{ alg: 'SHA-512', content: meta.integrity.slice('sha512-'.length) }];
  }
  components.push(comp);
}
components.sort((a, b) => a.name.localeCompare(b.name) || String(a.version).localeCompare(String(b.version)));

const bom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: {
    component: {
      type: 'application',
      name: opts.appName || root.name || join(process.cwd(), 'package.json'),
      ...(opts.appVersion || root.version ? { version: opts.appVersion || root.version } : {}),
    },
  },
  components,
};
const text = JSON.stringify(bom, null, 2) + '\n';
if (opts.out) {
  writeFileSync(opts.out, text);
  console.error(`SBOM written to ${opts.out} (${components.length} components)`);
} else {
  process.stdout.write(text);
}
