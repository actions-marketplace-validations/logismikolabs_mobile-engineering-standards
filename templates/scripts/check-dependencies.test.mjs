// Tests for check-dependencies.mjs. Run: node --test templates/scripts/check-dependencies.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-dependencies.mjs');

function project(pkg, { lockfile = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'check-deps-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
  if (lockfile) writeFileSync(join(dir, 'package-lock.json'), '{"lockfileVersion":3,"packages":{}}');
  return dir;
}
const run = (dir, extra = []) => spawnSync(process.execPath, [script, '--dir', dir, ...extra], { encoding: 'utf8' });

test('passes with pinned deps and a lockfile', () => {
  const dir = project({ dependencies: { react: '19.1.0', 'expo-router': '~6.0.0' } });
  const r = run(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('fails on floating production versions', () => {
  const dir = project({ dependencies: { react: 'latest', lodash: '*' } });
  const r = run(dir, ['--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.errors.length, 2);
});

test('fails on local path production dependencies', () => {
  const dir = project({ dependencies: { 'my-lib': 'file:../my-lib' } });
  assert.equal(run(dir).status, 1);
});

test('fails without a lockfile unless explicitly allowed', () => {
  const dir = project({ dependencies: { react: '19.1.0' } }, { lockfile: false });
  assert.equal(run(dir).status, 1);
  assert.equal(run(dir, ['--allow-no-lockfile']).status, 0);
});

test('devDependencies may float; they do not fail the gate', () => {
  const dir = project({ dependencies: { react: '19.1.0' }, devDependencies: { jest: '*' } });
  assert.equal(run(dir).status, 0);
});

test('unparseable manifest exits 3', () => {
  const dir = mkdtempSync(join(tmpdir(), 'check-deps-'));
  writeFileSync(join(dir, 'package.json'), '{broken');
  assert.equal(run(dir).status, 3);
});

function projectWithLockfile(pkg, packages) {
  const dir = mkdtempSync(join(tmpdir(), 'check-deps-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
  writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }));
  return dir;
}

test('fails on strong copyleft license in lockfile unless allowed', () => {
  const dir = projectWithLockfile(
    { dependencies: { 'gpl-lib': '1.0.0' } },
    { 'node_modules/gpl-lib': { version: '1.0.0', license: 'GPL-3.0-only' } },
  );
  const r = run(dir, ['--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.ok(report.errors.some((e) => e.includes('strong copyleft')));
  assert.equal(report.licenses.strongCopyleft.length, 1);
  assert.equal(run(dir, ['--allow-copyleft']).status, 0);
});

test('permissive licenses pass and weak copyleft warns without failing', () => {
  const dir = projectWithLockfile(
    { dependencies: { 'mit-lib': '1.0.0' } },
    {
      'node_modules/mit-lib': { version: '1.0.0', license: 'MIT' },
      'node_modules/lgpl-lib': { version: '2.0.0', license: 'LGPL-2.1-only' },
    },
  );
  const r = run(dir, ['--json']);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.equal(report.licenses.weakCopyleftCount, 1);
  assert.ok(report.warnings.some((w) => w.includes('weak-copyleft')));
});
