#!/usr/bin/env node
// Verifies every relative link and image reference in the repo's Markdown
// resolves to an existing file (and heading anchor where given). No dependencies.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';

const root = process.cwd();
const mdFiles = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    // Generated Astro content (site sync output) is not committed; skip it.
    if (join(dir, name) === join(root, 'site', 'src', 'content', 'docs')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (extname(name) === '.md') mdFiles.push(p);
  }
})(root);

const slug = (h) => h.trim().toLowerCase()
  .replace(/<[^>]+>/g, '')
  .replace(/[`*_~]/g, '')
  .replace(/[^\p{L}\p{N} _-]/gu, '')
  .replace(/\s+/g, '-');

const headingsOf = (file) => new Set(
  readFileSync(file, 'utf8').split('\n')
    .filter((l) => /^#{1,6}\s/.test(l))
    .map((l) => slug(l.replace(/^#{1,6}\s*/, '')))
);

const failures = [];
for (const file of mdFiles) {
  const text = readFileSync(file, 'utf8');
  const refs = [
    ...[...text.matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const ref of refs) {
    if (/^(https?:|mailto:|#)/.test(ref)) continue;
    const [pathPart, anchor] = ref.split('#');
    const target = pathPart ? resolve(dirname(file), decodeURIComponent(pathPart)) : file;
    const rel = target.replace(root, '').replace(/^\//, '');
    if (!existsSync(target)) {
      failures.push(`${file.replace(root, '')}: missing ${ref}`);
    } else if (anchor && statSync(target).isFile() && extname(target) === '.md') {
      if (!headingsOf(target).has(anchor.toLowerCase())) {
        failures.push(`${file.replace(root, '')}: bad anchor ${ref} (in ${rel})`);
      }
    }
  }
}

if (failures.length) {
  console.error(`Link check FAILED (${failures.length}):`);
  for (const f of failures) console.error(' ', f);
  process.exit(1);
}
console.log(`Link check OK (${mdFiles.length} Markdown files scanned)`);
