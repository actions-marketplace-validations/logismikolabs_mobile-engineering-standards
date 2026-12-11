// Tests for mes-check.mjs. Run: node --test templates/scripts/mes-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mes = join(here, 'mes-check.mjs');

function project({ lockfile = true, config = null, manifest = null, artifactBytes = null, baselineBytes = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mes-check-'));
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['mes-check.mjs', 'check-dependencies.mjs', 'size-report.mjs']) {
    copyFileSync(join(here, f), join(dir, 'scripts', f));
  }
  copyFileSync(join(here, '..', 'asset-factory', 'scripts', 'validate-assets.mjs'), join(dir, 'scripts', 'validate-assets.mjs'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', dependencies: { react: '19.0.0' } }));
  if (lockfile) writeFileSync(join(dir, 'package-lock.json'), '{"lockfileVersion":3,"packages":{}}');
  if (config) writeFileSync(join(dir, 'quality-gates.json'), JSON.stringify(config));
  if (manifest) writeFileSync(join(dir, 'assets-manifest.json'), JSON.stringify(manifest));
  writeFileSync(join(dir, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"></svg>');
  if (artifactBytes !== null) writeFileSync(join(dir, 'app.aab'), Buffer.alloc(artifactBytes, 0x62));
  if (baselineBytes !== null) {
    const aab = join(dir, 'app.aab');
    writeFileSync(aab, Buffer.alloc(baselineBytes, 0x61));
    spawnSync(process.execPath, [join(dir, 'scripts', 'size-report.mjs'), aab, '--baseline', '--app-id', 'fixture'], { cwd: dir, encoding: 'utf8' });
    if (artifactBytes !== null) writeFileSync(aab, Buffer.alloc(artifactBytes, 0x62));
  }
  return dir;
}
const run = (dir, extra = []) =>
  spawnSync(process.execPath, [join(dir, 'scripts', 'mes-check.mjs'), '--dir', dir, ...extra], { encoding: 'utf8' });

test('passes with deps only, reports other checks skipped', () => {
  const dir = project();
  const r = run(dir, ['--json']);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.equal(report.status, 'passed');
  assert.equal(report.checks.find((c) => c.name === 'deps').status, 'passed');
  assert.equal(report.checks.find((c) => c.name === 'size').status, 'skipped');
  assert.equal(report.checks.find((c) => c.name === 'assets').status, 'skipped');
});

test('fails when dependency policy fails (no lockfile)', () => {
  const dir = project({ lockfile: false });
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /FAIL: deps/);
});

test('validates assets when a manifest exists', () => {
  const dir = project({ manifest: { schemaVersion: 1, assets: [{ id: 'icon', file: 'icon.svg', expected: { width: 24, height: 24 } }] } });
  const r = run(dir, ['--json']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).checks.find((c) => c.name === 'assets').status, 'passed');
});

test('size gate uses threshold from quality-gates.json', () => {
  // +15% growth fails a 10% configured threshold and passes a 20% one.
  const dirA = project({ config: { size: { growthThresholdPercent: 10 } }, baselineBytes: 100000, artifactBytes: 115000 });
  assert.equal(run(dirA, ['--artifact', join(dirA, 'app.aab'), '--app-id', 'fixture']).status, 1);
  const dirB = project({ config: { size: { growthThresholdPercent: 20 } }, baselineBytes: 100000, artifactBytes: 115000 });
  assert.equal(run(dirB, ['--artifact', join(dirB, 'app.aab'), '--app-id', 'fixture']).status, 0);
});

test('store size budget from config fails the size check', () => {
  const dir = project({
    config: { size: { growthThresholdPercent: 10, maxStoreDeliveryBytes: 1000000 } },
    baselineBytes: 100000,
    artifactBytes: 100000,
  });
  const r = run(dir, ['--artifact', join(dir, 'app.aab'), '--app-id', 'fixture', '--store-size-bytes', '2000000']);
  assert.equal(r.status, 1);
});

test('skip flag disables a failing check', () => {
  const dir = project({ lockfile: false });
  const r = run(dir, ['--skip', 'deps']);
  assert.equal(r.status, 0);
});

test('secrets scan fails on a hardcoded credential', () => {
  const dir = project();
  writeFileSync(join(dir, 'src.js'), 'const apiKey = "sk-live-1234567890abcdef";\n');
  const r = run(dir, ['--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.checks.find((c) => c.name === 'secrets').status, 'failed');
});

test('secrets scan passes on clean code and ignores placeholders', () => {
  const dir = project();
  writeFileSync(join(dir, 'src.js'), 'const apiKey = process.env.API_KEY;\nconst example = "your-api-key-here";\n');
  const r = run(dir, ['--json']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).checks.find((c) => c.name === 'secrets').status, 'passed');
});

test('permissions check warns on sensitive Android permissions without failing', () => {
  const dir = project();
  writeFileSync(
    join(dir, 'AndroidManifest.xml'),
    '<manifest><uses-permission android:name="android.permission.INTERNET"/><uses-permission android:name="android.permission.CAMERA"/></manifest>',
  );
  const r = run(dir, ['--json']);
  assert.equal(r.status, 0, r.stderr);
  const perm = JSON.parse(r.stdout).checks.find((c) => c.name === 'permissions');
  assert.equal(perm.status, 'warned');
  assert.match(perm.detail, /CAMERA/);
});
