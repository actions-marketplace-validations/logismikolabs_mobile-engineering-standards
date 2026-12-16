// Tests for validate-assets.mjs and generate-assets.mjs.
// Run: node --test templates/asset-factory/scripts/asset-factory.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const gen = join(here, 'generate-assets.mjs');
const val = join(here, 'validate-assets.mjs');

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'asset-factory-'));
  return {
    dir,
    run(script, args) {
      return spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
    },
    write(rel, content) {
      const p = join(dir, rel);
      // mkdir -p via recursive write using node:fs
      spawnSync(process.execPath, ['-e', `const fs=require('fs');fs.mkdirSync(require('path').dirname(${JSON.stringify(p)}),{recursive:true});fs.writeFileSync(${JSON.stringify(p)},${JSON.stringify(String(content))})`]);
      return p;
    },
    manifest(entries, extra = {}) {
      const p = join(dir, 'assets-manifest.json');
      writeFileSync(p, JSON.stringify({ schemaVersion: 1, assets: entries, ...extra }));
      return p;
    },
  };
}

function generate(s, assets) {
  const spec = join(s.dir, 'spec.json');
  writeFileSync(spec, JSON.stringify({ assets }));
  return s.run(gen, [spec, '--out', s.dir, '--manifest-out', join(s.dir, 'assets-manifest.json')]);
}

test('generator is deterministic for PNG and SVG', () => {
  const s = sandbox();
  const assets = [
    { id: 'a', type: 'png', output: 'a.png', width: 32, height: 32, shape: 'gradient' },
    { id: 'b', type: 'svg', output: 'b.svg', width: 24, height: 24, shape: 'circle', seed: 3 },
  ];
  assert.equal(generate(s, assets).status, 0);
  const png1 = readFileSync(join(s.dir, 'a.png'));
  const svg1 = readFileSync(join(s.dir, 'b.svg'));
  assert.equal(generate(s, assets).status, 0);
  assert.ok(png1.equals(readFileSync(join(s.dir, 'a.png'))));
  assert.ok(svg1.equals(readFileSync(join(s.dir, 'b.svg'))));
  assert.equal(png1.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
});

test('generated manifest validates clean', () => {
  const s = sandbox();
  generate(s, [
    { id: 'a', type: 'png', output: 'a.png', width: 16, height: 16, shape: 'checker' },
    { id: 'b', type: 'svg', output: 'b.svg', width: 24, height: 24, shape: 'bars' },
  ]);
  const r = s.run(val, [join(s.dir, 'assets-manifest.json')]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('validator catches wrong dimensions, oversize, and missing files', () => {
  const s = sandbox();
  generate(s, [{ id: 'a', type: 'png', output: 'a.png', width: 16, height: 16 }]);
  const man = s.manifest([
    { id: 'a', file: 'a.png', expected: { width: 99, height: 16 } },
    { id: 'b', file: 'a.png', maxBytes: 1 },
    { id: 'c', file: 'nope.png' },
  ]);
  const r = s.run(val, [man, '--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.ok(report.errors.some((e) => e.includes('width 16 != expected 99')));
  assert.ok(report.errors.some((e) => e.includes('exceeds maxBytes')));
  assert.ok(report.errors.some((e) => e.includes('missing')));
});

test('validator rejects unsafe SVGs (script, handler, external reference)', () => {
  const s = sandbox();
  s.write('bad.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script><rect width="10" height="10" onclick="x()"/><image href="https://example.com/x.png"/></svg>');
  const man = s.manifest([{ id: 'bad', file: 'bad.svg' }]);
  const r = s.run(val, [man, '--json']);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.ok(report.errors.some((e) => e.includes('<script>')));
  assert.ok(report.errors.some((e) => e.includes('event handler')));
  assert.ok(report.errors.some((e) => e.includes('external resource')));
});

test('validator catches duplicate content under different names', () => {
  const s = sandbox();
  generate(s, [{ id: 'a', type: 'svg', output: 'a.svg', width: 8, height: 8, shape: 'solid' }]);
  writeFileSync(join(s.dir, 'copy.svg'), readFileSync(join(s.dir, 'a.svg')));
  const man = s.manifest([{ id: 'a', file: 'a.svg' }, { id: 'copy', file: 'copy.svg' }]);
  const r = s.run(val, [man, '--json']);
  assert.equal(r.status, 1);
  assert.ok(JSON.parse(r.stdout).errors.some((e) => e.includes('duplicate content')));
});

test('unused scan warns by default and fails in strict mode', () => {
  const s = sandbox();
  generate(s, [{ id: 'a', type: 'svg', output: 'registered.svg', width: 8, height: 8 }]);
  s.write('extra.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>');
  const man = join(s.dir, 'assets-manifest.json');
  const relaxed = s.run(val, [man, '--scan', s.dir, '--json']);
  assert.equal(relaxed.status, 0);
  assert.ok(JSON.parse(relaxed.stdout).warnings.some((w) => w.includes('Unregistered')));
  const strict = s.run(val, [man, '--scan', s.dir, '--strict-unused']);
  assert.equal(strict.status, 1);
});

test('validator detects transparency on palette PNGs via tRNS', () => {
  const s = sandbox();
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
    const tb = Buffer.from(type, 'ascii');
    const cb = Buffer.alloc(4); cb.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0);
    return Buffer.concat([len, tb, data, cb]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(4, 0); ihdr.writeUInt32BE(4, 4); ihdr[8] = 8; ihdr[9] = 3;
  const raw = Buffer.alloc(4 * 5);
  for (let y = 0; y < 4; y++) raw.fill(0, y * 5, y * 5 + 5);
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    chunk('PLTE', Buffer.from([255, 0, 0])),
    chunk('tRNS', Buffer.from([128])),
    chunk('IDAT', Buffer.from([0x78, 0x9c, 0x63, 0x60, 0x60, 0x60, 0x00, 0x00, 0x02, 0x00, 0x01])),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(join(s.dir, 'palette.png'), png);
  const man = s.manifest([{ id: 'p', file: 'palette.png', transparent: true }]);
  const r = s.run(val, [man, '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).errors, []);
});

test('corrupt manifest exits 3; bad usage exits 2', () => {
  const s = sandbox();
  writeFileSync(join(s.dir, 'assets-manifest.json'), '{broken');
  assert.equal(s.run(val, [join(s.dir, 'assets-manifest.json')]).status, 3);
  assert.equal(s.run(val, []).status, 2);
  assert.equal(s.run(gen, [join(s.dir, 'missing.json'), '--out', s.dir]).status, 3);
  assert.ok(existsSync(join(s.dir, 'assets-manifest.json')));
});
