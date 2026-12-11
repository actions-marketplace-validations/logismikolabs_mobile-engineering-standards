// Tests for sbom.mjs. Run: node --test templates/scripts/sbom.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'sbom.mjs');

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'sbom-test-'));
  const lock = {
    lockfileVersion: 3,
    packages: {
      '': { name: 'my-app', version: '1.2.3' },
      'node_modules/react': { version: '19.1.0', license: 'MIT', integrity: 'sha512-abcDEF==' },
      'node_modules/@scope/pkg': { version: '2.0.0', licenses: [{ name: 'Apache-2.0' }] },
      'node_modules/react/node_modules/scheduler': { version: '0.6.0' },
      'node_modules/react-copy/node_modules/scheduler': { version: '0.6.0' }, // duplicate name+version: deduped
      'node_modules/jest': { version: '29.0.0', dev: true },
    },
  };
  const p = join(dir, 'package-lock.json');
  writeFileSync(p, JSON.stringify(lock));
  return p;
}

test('generates CycloneDX with root metadata and deduped components', () => {
  const lock = fixture();
  const r = spawnSync(process.execPath, [script, '--lockfile', lock], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const bom = JSON.parse(r.stdout);
  assert.equal(bom.bomFormat, 'CycloneDX');
  assert.equal(bom.specVersion, '1.5');
  assert.equal(bom.metadata.component.name, 'my-app');
  assert.equal(bom.metadata.component.version, '1.2.3');
  const names = bom.components.map((c) => `${c.name}@${c.version}`);
  assert.deepEqual(names, ['@scope/pkg@2.0.0', 'jest@29.0.0', 'react@19.1.0', 'scheduler@0.6.0']);
  const react = bom.components.find((c) => c.name === 'react');
  assert.equal(react.purl, 'pkg:npm/react@19.1.0');
  assert.deepEqual(react.licenses, [{ license: { name: 'MIT' } }]);
  assert.equal(react.hashes[0].alg, 'SHA-512');
  assert.equal(react.hashes[0].content, 'abcDEF==');
  const jest = bom.components.find((c) => c.name === 'jest');
  assert.equal(jest.scope, 'excluded'); // dev-only in the lockfile
});

test('invalid lockfile exits 3', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sbom-test-'));
  const bad = join(dir, 'package-lock.json');
  writeFileSync(bad, '{"hello":"world"}');
  const r = spawnSync(process.execPath, [script, '--lockfile', bad], { encoding: 'utf8' });
  assert.equal(r.status, 3);
});
