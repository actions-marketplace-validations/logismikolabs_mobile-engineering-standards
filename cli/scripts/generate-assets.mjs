#!/usr/bin/env node
// generate-assets.mjs: deterministic procedural asset generation from a JSON spec.
//
// Usage: node generate-assets.mjs <spec.json> --out <dir> [--manifest-out <path>]
// Spec: { "assets": [ { "id", "type": "svg"|"png", "output": "icons/home.svg",
//                        "width": 24, "height": 24, "background": "#0f172a",
//                        "foreground": "#2dd4bf", "shape": "solid|gradient|bars|checker|circle",
//                        "seed": 42 } ] }
// Output files are byte-identical across runs for the same spec and tool version.
// With --manifest-out, entries are merged into that manifest (schema v1) with generator
// metadata, dimensions, sizes, and license carried from each spec entry ("license" field).
// This tool is for placeholders, test art, icons, and simple procedural game assets.
// It never becomes a production app dependency.
// Exit codes: 0 ok | 2 usage/validation error | 3 IO/parse error.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, resolve, dirname, basename } from 'node:path';

const args = process.argv.slice(2);
let specPath = null, outDir = null, manifestOut = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--out') outDir = args[++i];
  else if (a === '--manifest-out') manifestOut = args[++i];
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node generate-assets.mjs <spec.json> --out <dir> [--manifest-out <path>]');
    process.exit(0);
  } else if (a.startsWith('-')) { console.error(`Unknown option: ${a}`); process.exit(2); }
  else if (!specPath) specPath = a;
  else { console.error(`Unexpected argument: ${a}`); process.exit(2); }
}
if (!specPath || !outDir) { console.error('Usage: node generate-assets.mjs <spec.json> --out <dir> [--manifest-out <path>]'); process.exit(2); }

let spec;
try { spec = JSON.parse(readFileSync(specPath, 'utf8')); }
catch (e) { console.error(`Cannot read or parse spec ${specPath}: ${e.message}`); process.exit(3); }
if (!spec || !Array.isArray(spec.assets)) { console.error('Invalid spec: expected { assets: [...] }.'); process.exit(2); }

const hex = (s) => /^#[0-9a-fA-F]{6}$/.test(s ?? '');
const rgb = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
function rng(seed) {
  let state = (seed >>> 0) || 1;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
}

// --- Minimal deterministic PNG encoder (RGBA, filter none, zlib deflate) ---
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const typed = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([typed, data])));
  return Buffer.concat([len, typed, data, crc]);
}
function encodePng(pixels, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    pixels.copy(raw, row + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function rasterize({ width: w, height: h, background, foreground, shape, seed }) {
  const bg = rgb(background), fg = rgb(foreground);
  const rand = rng(seed ?? 1);
  const circles = Array.from({ length: 5 }, () => ({ x: rand() * w, y: rand() * h, r: (0.05 + rand() * 0.2) * Math.min(w, h) }));
  const bars = [];
  { let x = 0; while (x < w) { const bw = 2 + Math.floor(rand() * Math.max(2, w / 8)); bars.push([x, x + bw]); x += bw + 2; } }
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c = bg;
      if (shape === 'gradient') {
        const t = w + h === 0 ? 0 : (x + y) / (w + h);
        c = bg.map((v, i) => Math.round(v + (fg[i] - v) * t));
      } else if (shape === 'checker') {
        const cell = Math.max(4, Math.floor(Math.min(w, h) / 8));
        if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) c = fg;
      } else if (shape === 'bars') {
        if (bars.some(([a, b]) => x >= a && x < b)) c = fg;
      } else if (shape === 'circle') {
        if (circles.some((ci) => (x - ci.x) ** 2 + (y - ci.y) ** 2 <= ci.r * ci.r)) c = fg;
      }
      const o = (y * w + x) * 4;
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
    }
  }
  return px;
}

function renderSvg({ width: w, height: h, background, foreground, shape, seed }) {
  const rand = rng(seed ?? 1);
  let body = '';
  if (shape === 'bars') {
    let x = 0;
    while (x < w) { const bw = Math.max(2, Math.round(2 + rand() * Math.max(2, w / 8))); body += `<rect x="${x}" y="0" width="${bw}" height="${h}" fill="${foreground}"/>`; x += bw + 2; }
  } else if (shape === 'circle') {
    for (let i = 0; i < 5; i++) {
      const cx = Math.round(rand() * w), cy = Math.round(rand() * h), r = Math.round((0.05 + rand() * 0.2) * Math.min(w, h));
      body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${foreground}"/>`;
    }
  } else if (shape === 'checker') {
    const cell = Math.max(4, Math.floor(Math.min(w, h) / 8));
    for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
      if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) body += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${foreground}"/>`;
    }
  }
  const defs = shape === 'gradient'
    ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${background}"/><stop offset="1" stop-color="${foreground}"/></linearGradient></defs>`
    : '';
  const bgFill = shape === 'gradient' ? 'url(#g)' : background;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<rect width="${w}" height="${h}" fill="${bgFill}"/>${body}</svg>\n`;
}

const SHAPES = ['solid', 'gradient', 'bars', 'checker', 'circle'];
const entries = [];
for (const a of spec.assets) {
  const fail = (m) => { console.error(`Asset ${a.id ?? '(no id)'}: ${m}`); process.exit(2); };
  if (!a.id || !a.output) fail('each asset needs "id" and "output".');
  if (!['svg', 'png'].includes(a.type)) fail(`type must be "svg" or "png", got "${a.type}".`);
  const w = Number(a.width), h = Number(a.height);
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 4096 || h > 4096) fail(`width/height must be integers in 1..4096, got ${a.width}x${a.height}.`);
  const background = a.background ?? '#0f172a';
  const foreground = a.foreground ?? '#2dd4bf';
  if (!hex(background) || !hex(foreground)) fail('background and foreground must be #rrggbb colors.');
  const shape = a.shape ?? 'solid';
  if (!SHAPES.includes(shape)) fail(`shape must be one of ${SHAPES.join(', ')}, got "${shape}".`);
  const extOk = a.type === 'svg' ? /\.svg$/i.test(a.output) : /\.png$/i.test(a.output);
  if (!extOk) fail(`output "${a.output}" does not match type "${a.type}".`);

  const buf = a.type === 'svg'
    ? Buffer.from(renderSvg({ width: w, height: h, background, foreground, shape, seed: a.seed }), 'utf8')
    : encodePng(rasterize({ width: w, height: h, background, foreground, shape, seed: a.seed }), w, h);
  const outPath = join(resolve(outDir), a.output);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, buf);
  entries.push({
    id: a.id,
    file: a.output,
    category: a.category ?? 'generated',
    generator: { name: 'asset-factory/generate-assets.mjs', version: '1.0.0', source: basename(resolve(specPath)) },
    license: a.license ?? 'Project original',
    maxBytes: a.maxBytes ?? buf.length * 2,
    expected: { width: w, height: h },
    generatedAt: new Date().toISOString(),
    outputBytes: buf.length,
  });
  console.log(`generated ${a.output} (${buf.length} bytes, ${w}x${h}, ${a.type})`);
}

if (manifestOut) {
  let manifest = { schemaVersion: 1, assets: [] };
  if (existsSync(manifestOut)) {
    try { manifest = JSON.parse(readFileSync(manifestOut, 'utf8')); } catch (e) { console.error(`Cannot parse existing manifest ${manifestOut}: ${e.message}`); process.exit(3); }
    if (!Array.isArray(manifest.assets)) manifest.assets = [];
  }
  const byId = new Map(manifest.assets.map((e) => [e.id, e]));
  for (const e of entries) byId.set(e.id, e);
  manifest.assets = [...byId.values()].sort((x, y) => String(x.id).localeCompare(String(y.id)));
  writeFileSync(manifestOut, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`manifest updated: ${manifestOut} (${manifest.assets.length} entries)`);
}
