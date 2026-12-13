// Tests for size-report.mjs. Run with: node --test templates/scripts/size-report.test.mjs
// Uses only Node built-ins; each test runs the CLI in a fresh temp directory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'size-report.mjs');

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'size-report-test-'));
  return {
    dir,
    artifact(name, bytes) {
      const p = join(dir, name);
      writeFileSync(p, Buffer.alloc(bytes, 0x61));
      return p;
    },
    run(args, useJson = false) {
      const finalArgs = useJson ? [...args, '--json'] : args;
      const r = spawnSync(process.execPath, [script, ...finalArgs], { cwd: dir, encoding: 'utf8' });
      let json = null;
      if (useJson && r.stdout.trim()) {
        try { json = JSON.parse(r.stdout); } catch { /* assertions will catch */ }
      }
      return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
    },
    baseline() {
      const p = join(dir, 'size-baseline.json');
      return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
    },
  };
}

test('first baseline creation records a structured v2 entry', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  const r = s.run([a, '--baseline', '--version', '1.2.0', '--build-number', '42', '--profile', 'production'], true);
  assert.equal(r.code, 0);
  assert.equal(r.json.status, 'baseline-recorded');
  const b = s.baseline();
  assert.equal(b.schemaVersion, 2);
  const e = b.baselines['default|android|android-aab'];
  assert.ok(e);
  assert.equal(e.artifactSizeBytes, 100000);
  assert.equal(e.appVersion, '1.2.0');
  assert.equal(e.buildNumber, '42');
  assert.equal(e.buildProfile, 'production');
  assert.equal(e.sizeKind, 'raw-artifact');
  assert.equal(e.baselineVersion, 2);
});

test('comparison below threshold passes; growth above threshold fails', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  s.run([a, '--baseline']);
  s.artifact('app.aab', 105000);
  let r = s.run([a, '--check'], true);
  assert.equal(r.code, 0);
  assert.equal(r.json.gates.growthExceeded, false);
  s.artifact('app.aab', 120000);
  r = s.run([a, '--check'], true);
  assert.equal(r.code, 1);
  assert.equal(r.json.status, 'growth-exceeded');
  assert.ok(r.json.deltaPercent > 10);
});

test('negative growth (shrink) passes', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  s.run([a, '--baseline']);
  s.artifact('app.aab', 80000);
  const r = s.run([a, '--check'], true);
  assert.equal(r.code, 0);
  assert.ok(r.json.deltaPercent < 0);
});

test('configurable threshold overrides the default 10 percent', () => {
  const s = sandbox();
  const a = s.artifact('app.ipa', 100000);
  s.run([a, '--baseline']);
  s.artifact('app.ipa', 115000); // +15%
  assert.equal(s.run([a, '--check']).code, 1);
  assert.equal(s.run([a, '--check', '--threshold', '20']).code, 0);
});

test('different artifact types keep independent baselines', () => {
  const s = sandbox();
  const aab = s.artifact('app.aab', 100000);
  const ipa = s.artifact('app.ipa', 200000);
  const apk = s.artifact('app.apk', 150000);
  const js = s.artifact('main.jsbundle', 30000);
  s.run([aab, '--baseline']);
  s.run([ipa, '--baseline']);
  s.run([apk, '--baseline']);
  s.run([js, '--baseline']);
  const b = s.baseline();
  assert.deepEqual(Object.keys(b.baselines).sort(), [
    'default|android|android-aab',
    'default|android|android-apk',
    'default|cross-platform|javascript-bundle',
    'default|ios|ios-ipa',
  ]);
  // Growing the IPA must not disturb the AAB entry.
  s.artifact('app.ipa', 500000);
  assert.equal(s.run([ipa, '--check']).code, 1);
  assert.equal(s.run([aab, '--check']).code, 0);
});

test('missing baseline: check mode fails, report mode warns, strict fails', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 1000);
  assert.equal(s.run([a, '--check']).code, 1);
  const report = s.run([a], true);
  assert.equal(report.code, 0);
  assert.equal(report.json.status, 'missing-baseline');
  assert.equal(s.run([a, '--strict']).code, 1);
});

test('invalid baseline JSON exits 3 with a clear message', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 1000);
  writeFileSync(join(s.dir, 'size-baseline.json'), '{not json');
  const r = s.run([a, '--check']);
  assert.equal(r.code, 3);
  assert.match(r.stderr + r.stdout, /Corrupt baseline file/);
});

test('invalid artifacts are validation errors (exit 2)', () => {
  const s = sandbox();
  assert.equal(s.run([join(s.dir, 'missing.aab'), '--check']).code, 3); // IO error: file not found
  const empty = s.artifact('empty.aab', 0);
  assert.equal(s.run([empty, '--check']).code, 2);
  const weird = s.artifact('data.bin', 100);
  assert.equal(s.run([weird, '--check']).code, 2);
  // Unknown extension is fine when the type is declared explicitly.
  assert.equal(s.run([weird, '--check', '--artifact-type', 'asset-bundle']).code, 1); // missing baseline
});

test('platform mismatch is a validation error', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 1000);
  const r = s.run([a, '--check', '--platform', 'ios']);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /Platform mismatch/);
});

test('platform mismatch via baseline key: ipa check misses aab-only baseline', () => {
  const s = sandbox();
  const aab = s.artifact('app.aab', 1000);
  const ipa = s.artifact('app.ipa', 1000);
  s.run([aab, '--baseline']);
  const r = s.run([ipa, '--check'], true);
  assert.equal(r.code, 1);
  assert.equal(r.json.baselineKey, 'default|ios|ios-ipa');
});

test('multiple applications share one baseline file without collisions', () => {
  const s = sandbox();
  const a = s.artifact('one.aab', 100000);
  const b = s.artifact('two.aab', 90000);
  s.run([a, '--baseline', '--app-id', 'app-one']);
  s.run([b, '--baseline', '--app-id', 'app-two']);
  const store = s.baseline();
  assert.ok(store.baselines['app-one|android|android-aab']);
  assert.ok(store.baselines['app-two|android|android-aab']);
  s.artifact('one.aab', 200000);
  assert.equal(s.run([a, '--check', '--app-id', 'app-one']).code, 1);
  assert.equal(s.run([b, '--check', '--app-id', 'app-two']).code, 0);
});

test('v1 baseline migrates and still gates', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  writeFileSync(join(s.dir, 'size-baseline.json'), JSON.stringify({ file: 'app.aab', bytes: 100000, mb: 0.1, recordedAt: '2024-01-01T00:00:00Z' }));
  let r = s.run([a, '--check'], true);
  assert.equal(r.code, 0);
  assert.ok(r.json.warnings.some((w) => w.includes('v1 baseline migrated')));
  s.artifact('app.aab', 130000);
  r = s.run([a, '--check']);
  assert.equal(r.code, 1);
});

test('store delivery size is recorded separately and can be budgeted', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  let r = s.run([a, '--baseline', '--store-size-bytes', '12000000', '--installed-size-bytes', '25000000'], true);
  assert.equal(r.code, 0);
  const e = r.json.artifact; // on baseline mode, report.artifact is the new entry
  assert.equal(e.artifactSizeBytes, 100000);
  assert.equal(e.storeDeliverySizeBytes, 12000000);
  assert.equal(e.installedSizeBytes, 25000000);
  r = s.run([a, '--check', '--store-size-bytes', '12000000', '--max-store-bytes', '11000000'], true);
  assert.equal(r.code, 1);
  assert.equal(r.json.gates.storeBudgetExceeded, true);
});

test('max artifact budget fails even without growth', () => {
  const s = sandbox();
  const a = s.artifact('app.apk', 5000);
  s.run([a, '--baseline']);
  const r = s.run([a, '--check', '--max-artifact-bytes', '4000']);
  assert.equal(r.code, 1);
});

test('usage errors exit 2; help exits 0', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 1000);
  assert.equal(s.run([a, '--bogus']).code, 2);
  assert.equal(s.run([a, '--threshold', 'abc']).code, 2);
  assert.equal(s.run(['--help']).code, 0);
});

// Minimal stored-entry zip writer for --analyze fixtures (central directory only matters).
function zipBuffer(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt32LE(0, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, nameBuf]));
    offset += 30 + nameBuf.length + data.length;
  }
  const centralDir = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralDir, eocd]);
}

test('--analyze lists largest zip entries and folder totals', () => {
  const s = sandbox();
  const p = join(s.dir, 'app.aab');
  writeFileSync(p, zipBuffer([
    { name: 'dex/classes.dex', data: Buffer.alloc(5000, 1) },
    { name: 'assets/big.png', data: Buffer.alloc(3000, 2) },
    { name: 'assets/small.png', data: Buffer.alloc(100, 3) },
    { name: 'lib/arm64.so', data: Buffer.alloc(9000, 4) },
  ]));
  const r = s.run([p, '--analyze'], true);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.json.analysis.entries, 4);
  assert.equal(r.json.analysis.totalUncompressedBytes, 17100);
  assert.equal(r.json.analysis.topEntries[0].name, 'lib/arm64.so');
  assert.deepEqual(r.json.analysis.groups.map((g) => g.group), ['lib', 'dex', 'assets']);
  assert.equal(r.json.analysis.groups.find((g) => g.group === 'assets').bytes, 3100);
});

test('--analyze on a non-zip artifact reports no breakdown instead of failing', () => {
  const s = sandbox();
  const a = s.artifact('bundle.js', 1000);
  const r = s.run([a, '--analyze'], true);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.json.analysis.note, /not a zip container/);
});
