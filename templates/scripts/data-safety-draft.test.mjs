// Tests for data-safety-draft.mjs. Run: node --test templates/scripts/data-safety-draft.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'data-safety-draft.mjs');
const run = (dir) => spawnSync(process.execPath, [script, '--dir', dir, '--json'], { encoding: 'utf8' });

test('maps Android permissions and iOS usage descriptions to draft data types', () => {
  const dir = mkdtempSync(join(tmpdir(), 'data-safety-'));
  writeFileSync(join(dir, 'AndroidManifest.xml'),
    '<manifest><uses-permission android:name="android.permission.INTERNET"/><uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/><uses-permission android:name="android.permission.CAMERA"/><uses-permission android:name="android.permission.health.READ_HEART_RATE"/><uses-permission android:name="android.permission.SOME_FUTURE_PERMISSION"/></manifest>');
  writeFileSync(join(dir, 'Info.plist'),
    '<plist><dict><key>NSLocationWhenInUseUsageDescription</key><string>nearby</string><key>NSUserTrackingUsageDescription</key><string>ads</string></dict></plist>');
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  const types = report.android.suggestedDataTypes.map((d) => d.dataType);
  assert.ok(types.includes('Location'));
  assert.ok(types.includes('Photos and videos'));
  assert.ok(types.includes('Health and fitness'));
  assert.ok(report.android.unmapped.includes('android.permission.SOME_FUTURE_PERMISSION'));
  assert.ok(!report.android.unmapped.includes('android.permission.INTERNET'));
  const labels = report.ios.suggestedPrivacyLabels.map((d) => d.dataType);
  assert.ok(labels.includes('Location'));
  assert.ok(labels.includes('Device or other IDs'));
  assert.ok(report.notes.some((n) => n.includes('manual Data Safety classification')));
});

test('empty project drafts nothing and says why', () => {
  const dir = mkdtempSync(join(tmpdir(), 'data-safety-'));
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.equal(report.android.suggestedDataTypes.length, 0);
  assert.ok(report.notes.some((n) => n.includes('nothing to draft from')));
});
