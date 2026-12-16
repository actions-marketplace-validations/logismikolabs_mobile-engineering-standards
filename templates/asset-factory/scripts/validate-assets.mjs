#!/usr/bin/env node
// validate-assets.mjs: validate a project asset manifest (schema v1).
//
// Usage: node validate-assets.mjs <assets-manifest.json> [--scan <dir>] [--strict-unused] [--json] [--max-total-bytes <n>]
// Checks: files exist, allowed formats, sizes, dimensions (PNG/JPEG/WebP/GIF/SVG/AVIF where
// parseable), transparency expectations, SVG safety (no scripts, handlers, or external refs),
// relative references from SVG, duplicate ids/paths/content (SHA-256), and optionally unused
// asset files under a scanned directory. No metadata in the manifest can widen these checks.
// Exit codes: 0 clean | 1 violations | 2 usage error | 3 manifest IO/parse error.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname, extname, relative } from 'node:path';

const args = process.argv.slice(2);
const opts = { json: false, strictUnused: false, scan: null, maxTotalBytes: undefined };
let manifestPath = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--strict-unused') opts.strictUnused = true;
  else if (a === '--scan') opts.scan = args[++i];
  else if (a === '--max-total-bytes') opts.maxTotalBytes = Number(args[++i]);
  else if (a === '--help' || a === '-h') {
    console.log('Usage: node validate-assets.mjs <assets-manifest.json> [--scan <dir>] [--strict-unused] [--json] [--max-total-bytes <n>]');
    process.exit(0);
  } else if (a.startsWith('-')) { console.error(`Unknown option: ${a}`); process.exit(2); }
  else if (!manifestPath) manifestPath = a;
  else { console.error(`Unexpected argument: ${a}`); process.exit(2); }
}
if (!manifestPath) { console.error('Usage: node validate-assets.mjs <assets-manifest.json> [--scan <dir>] [--strict-unused] [--json]'); process.exit(2); }
if (opts.maxTotalBytes !== undefined && (!Number.isFinite(opts.maxTotalBytes) || opts.maxTotalBytes < 0)) {
  console.error(`Invalid --max-total-bytes: ${opts.maxTotalBytes}`); process.exit(2);
}

const emit = (report) => {
  if (opts.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`validate-assets: ${report.status} (${report.assets.length} assets, ${report.totalBytes} bytes total)`);
    for (const w of report.warnings) console.log(`  warning: ${w}`);
    for (const e of report.errors) console.error(`  FAIL: ${e}`);
  }
};
const fatal = (msg) => {
  emit({ status: 'error', assets: [], totalBytes: 0, errors: [msg], warnings: [] });
  process.exit(3);
};

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (e) {
  fatal(`Cannot read or parse manifest ${manifestPath}: ${e.message}`);
}
if (!manifest || typeof manifest !== 'object' || manifest.schemaVersion !== 1 || !Array.isArray(manifest.assets)) {
  fatal(`Invalid manifest ${manifestPath}: expected { schemaVersion: 1, assets: [...] }.`);
}
const baseDir = manifest.basePath ? resolve(dirname(resolve(manifestPath)), manifest.basePath) : dirname(resolve(manifestPath));

const ALLOWED = new Set(['.svg', '.png', '.webp', '.jpg', '.jpeg', '.gif', '.avif', '.ttf', '.otf', '.woff2', '.mp3', '.ogg', '.wav', '.aac', '.m4a', '.json']);
const errors = [];
const warnings = [];
const seenIds = new Map();
const seenPaths = new Map();
const seenHashes = new Map();
let totalBytes = 0;

function pngInfo(buf) {
  if (buf.length < 33 || buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20), colorType = buf[25];
  let hasTrns = false, off = 8;
  while (off + 12 <= buf.length) {
    const len = buf.readUInt32BE(off); const type = buf.subarray(off + 4, off + 8).toString('ascii');
    if (type === 'tRNS') { hasTrns = true; break; }
    if (type === 'IDAT') break;
    off += 12 + len;
  }
  return { width, height, transparent: colorType === 4 || colorType === 6 || hasTrns };
}
function jpegInfo(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) { off++; continue; }
    const marker = buf[off + 1];
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7), transparent: false };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { off += 2; continue; }
    off += 2 + buf.readUInt16BE(off + 2);
  }
  return null;
}
function webpInfo(buf) {
  if (buf.subarray(0, 4).toString() !== 'RIFF' || buf.subarray(8, 12).toString() !== 'WEBP') return null;
  const fourcc = buf.subarray(12, 16).toString();
  if (fourcc === 'VP8X') {
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width: w, height: h, transparent: (buf[20] & 0x10) !== 0 };
  }
  if (fourcc === 'VP8L') {
    const v = buf.readUInt32LE(21);
    return { width: ((v >>> 1) & 0x3fff) + 1, height: ((v >>> 15) & 0x3fff) + 1, transparent: null };
  }
  if (fourcc === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, transparent: false };
  }
  return null;
}
function gifInfo(buf) {
  if (buf.subarray(0, 6).toString() !== 'GIF87a' && buf.subarray(0, 6).toString() !== 'GIF89a') return null;
  return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), transparent: null };
}
function avifInfo(buf) {
  const idx = buf.indexOf('ispe');
  if (idx < 0 || idx + 16 > buf.length) return null;
  return { width: buf.readUInt32BE(idx + 8), height: buf.readUInt32BE(idx + 12), transparent: null };
}
function svgInfo(text) {
  const vb = text.match(/viewBox\s*=\s*"([\d.\s,-]+)"/);
  if (vb) {
    const p = vb[1].trim().split(/[\s,]+/).map(Number);
    if (p.length === 4 && p.every(Number.isFinite)) return { width: Math.round(p[2]), height: Math.round(p[3]), transparent: null };
  }
  const w = text.match(/<svg[^>]*\bwidth\s*=\s*"([\d.]+)/);
  const h = text.match(/<svg[^>]*\bheight\s*=\s*"([\d.]+)/);
  if (w && h) return { width: Math.round(Number(w[1])), height: Math.round(Number(h[1])), transparent: null };
  return null;
}

for (const asset of manifest.assets) {
  const label = asset.id ?? '(missing id)';
  if (!asset.id || typeof asset.id !== 'string') { errors.push('Asset entry without a string id.'); continue; }
  if (seenIds.has(asset.id)) errors.push(`Duplicate asset id "${asset.id}".`);
  seenIds.set(asset.id, true);
  if (!asset.file || typeof asset.file !== 'string') { errors.push(`${label}: missing "file".`); continue; }
  const abs = resolve(baseDir, asset.file);
  if (seenPaths.has(abs)) errors.push(`${label}: file "${asset.file}" is registered more than once (also by ${seenPaths.get(abs)}).`);
  seenPaths.set(abs, asset.id);
  const okExt = ALLOWED.has(extname(asset.file).toLowerCase());
  if (!okExt) errors.push(`${label}: unsupported format "${extname(asset.file)}" (${asset.file}).`);
  if (!existsSync(abs)) { errors.push(`${label}: referenced file missing: ${asset.file}`); continue; }
  const buf = readFileSync(abs);
  totalBytes += buf.length;
  if (asset.maxBytes !== undefined && buf.length > asset.maxBytes) {
    errors.push(`${label}: ${buf.length} bytes exceeds maxBytes ${asset.maxBytes} (${asset.file}).`);
  }
  const hash = createHash('sha256').update(buf).digest('hex');
  if (seenHashes.has(hash)) errors.push(`${label}: duplicate content with ${seenHashes.get(hash)} (identical SHA-256).`);
  seenHashes.set(hash, asset.id);

  let info = null;
  const ext = extname(asset.file).toLowerCase();
  if (ext === '.png') info = pngInfo(buf);
  else if (ext === '.jpg' || ext === '.jpeg') info = jpegInfo(buf);
  else if (ext === '.webp') info = webpInfo(buf);
  else if (ext === '.gif') info = gifInfo(buf);
  else if (ext === '.avif') info = avifInfo(buf);
  else if (ext === '.svg') {
    const text = buf.toString('utf8');
    if (!/<svg[\s>]/.test(text)) errors.push(`${label}: invalid SVG, no <svg> element found.`);
    if (/<script\b/i.test(text)) errors.push(`${label}: SVG contains a <script> element.`);
    if (/\son\w+\s*=/i.test(text)) errors.push(`${label}: SVG contains an event handler attribute.`);
    if (/<foreignObject\b/i.test(text)) errors.push(`${label}: SVG contains <foreignObject>.`);
    for (const m of text.matchAll(/(?:href|src)\s*=\s*"([^"]+)"/g)) {
      const ref = m[1];
      if (/^https?:\/\//i.test(ref) || ref.startsWith('//')) errors.push(`${label}: SVG references external resource "${ref}".`);
      else if (!ref.startsWith('#') && !ref.startsWith('data:')) {
        const target = resolve(dirname(abs), decodeURIComponent(ref.split('#')[0]));
        if (!existsSync(target)) errors.push(`${label}: SVG references missing file "${ref}".`);
      }
    }
    info = svgInfo(text);
  }
  if (info && asset.expected) {
    if (asset.expected.width !== undefined && info.width !== asset.expected.width) {
      errors.push(`${label}: width ${info.width} != expected ${asset.expected.width} (${asset.file}).`);
    }
    if (asset.expected.height !== undefined && info.height !== asset.expected.height) {
      errors.push(`${label}: height ${info.height} != expected ${asset.expected.height} (${asset.file}).`);
    }
  }
  if (info && typeof asset.transparent === 'boolean' && info.transparent !== null && info.transparent !== asset.transparent) {
    errors.push(`${label}: transparency is ${info.transparent}, manifest says ${asset.transparent} (${asset.file}).`);
  }
  if (!asset.generator || !asset.generator.name) warnings.push(`${label}: no generator recorded in manifest.`);
  if (!asset.license) warnings.push(`${label}: no license recorded in manifest.`);
}

if (opts.maxTotalBytes !== undefined && totalBytes > opts.maxTotalBytes) {
  errors.push(`Total registered asset bytes ${totalBytes} exceeds --max-total-bytes ${opts.maxTotalBytes}.`);
}

if (opts.scan) {
  const scanDir = resolve(opts.scan);
  if (!existsSync(scanDir)) {
    errors.push(`Scan directory not found: ${opts.scan}`);
  } else {
    const registered = new Set(seenPaths.keys());
    const found = [];
    (function walk(d) {
      for (const name of readdirSync(d)) {
        const p = join(d, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (ALLOWED.has(extname(name).toLowerCase())) found.push(resolve(p));
      }
    })(scanDir);
    for (const f of found) {
      if (!registered.has(f)) {
        const msg = `Unregistered asset file: ${relative(process.cwd(), f)}`;
        if (opts.strictUnused) errors.push(msg); else warnings.push(msg);
      }
    }
  }
}

const report = {
  status: errors.length ? 'violations' : 'ok',
  assets: manifest.assets.map((a) => a.id ?? null),
  totalBytes,
  errors,
  warnings,
};
emit(report);
process.exit(errors.length ? 1 : 0);
