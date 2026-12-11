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

test('legacy v1 baseline migrates and still gates', () => {
  const s = sandbox();
  const a = s.artifact('app.aab', 100000);
  writeFileSync(join(s.dir, 'size-baseline.json'), JSON.stringify({ file: 'app.aab', bytes: 100000, mb: 0.1, recordedAt: '2024-01-01T00:00:00Z' }));
  let r = s.run([a, '--check'], true);
  assert.equal(r.code, 0);
  assert.ok(r.json.warnings.some((w) => w.includes('Legacy v1')));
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
