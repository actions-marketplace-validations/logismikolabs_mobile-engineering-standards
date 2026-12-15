#!/usr/bin/env node
// sync-docs.mjs: copy the repository standards Markdown into the Astro
// content collection, preserving structure, with resolved internal links.
//
// Sources: core/, platforms/, stacks/, tooling/, release/, templates/README.md,
// plus the root AGENTS.md as /docs/agents/. Output: src/content/docs/** (generated,
// gitignored). Each file gets title/description frontmatter for SEO and search.
// Relative links become site paths when the target is synced, or GitHub blob
// URLs when it is not. Fenced code blocks are left untouched.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(siteRoot, '..');
const outRoot = join(siteRoot, 'src', 'content', 'docs');
const BASE = '/mobile-engineering-standards';
const REPO_BLOB = 'https://github.com/logismikolabs/mobile-engineering-standards/blob/main';

const SOURCE_DIRS = ['core', 'platforms', 'stacks', 'tooling', 'release'];
const EXTRA_FILES = [
  { from: 'AGENTS.md', slug: 'agents' },
  { from: 'templates/README.md', slug: 'templates/index' },
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

const sources = [];
for (const d of SOURCE_DIRS) {
  for (const abs of walk(join(repoRoot, d))) {
    const rel = relative(repoRoot, abs).split(/[\\/]/).join('/');
    sources.push({ abs, rel, slug: rel.replace(/\.md$/, '') });
  }
}
for (const extra of EXTRA_FILES) {
  sources.push({ abs: join(repoRoot, extra.from), rel: extra.from, slug: extra.slug });
}
const syncedByRel = new Map(sources.map((s) => [s.rel, s.slug]));

function slugTitle(slug) {
  const base = slug.split('/').pop().replace(/-/g, ' ');
  return base.replace(/\b\w/g, (c) => c.toUpperCase());
}

function describe(body) {
  const lines = body.split('\n');
  const para = [];
  let seenText = false;
  let skippingStatus = false;
  for (const line of lines) {
    const t = line.trim();
    if (!seenText && t.startsWith('#')) continue;
    // Stack files open with a Status paragraph (sometimes wrapped over
    // several lines); describe from the next paragraph.
    if (!seenText && !skippingStatus && /^Status:/i.test(t)) { skippingStatus = true; continue; }
    if (skippingStatus) { if (!t) skippingStatus = false; continue; }
    if (!t) { if (seenText) break; else continue; }
    if (t.startsWith('```') || t.startsWith('|') || t.startsWith('<')) break;
    seenText = true;
    para.push(t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_>#]/g, ''));
  }
  const text = para.join(' ').replace(/\s+/g, ' ').trim();
  if (text.length <= 158) return text;
  const cut = text.slice(0, 155);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

function rewriteLinks(body, sourceRel) {
  const sourceDir = posix.dirname(sourceRel.split(/[\\/]/).join('/'));
  let inFence = false;
  return body.split('\n').map((line) => {
    if (/^\s*```/.test(line)) { inFence = !inFence; return line; }
    if (inFence) return line;
    // Rewrite markdown links first. Bare code-span paths are linkified after,
    // skipping code spans that are already link text (preceded by `[` and
    // followed by `](`), which would otherwise corrupt nested-bracket links.
    line = line.replace(/\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (m, text, target) => {
      if (/^(https?:|mailto:)/.test(target)) return m;
      const [pathPart, anchor] = target.split('#');
      if (!pathPart) return m;
      const resolved = posix.normalize(posix.join(sourceDir, decodeURIComponent(pathPart)));
      const slug = syncedByRel.get(resolved.replace(/\.md$/, '.md')) || syncedByRel.get(resolved);
      if (slug) {
        return `[${text}](${BASE}/docs/${slug}/${anchor ? `#${anchor}` : ''})`;
      }
      const clean = resolved.replace(/^\.\//, '');
      if (clean.startsWith('..')) return m;
      return `[${text}](${REPO_BLOB}/${clean}${anchor ? `#${anchor}` : ''})`;
    });
    // Linkify bare repo path tokens in prose (`core/security.md`, `platforms/`)
    // so web readers get named links instead of file-system fragments.
    return line.replace(/(?<![\[])`([^`\s]+)`(?!\]\()/g, (m, code) => {
      if (code.endsWith('.md')) {
        const resolved = posix.normalize(posix.join(sourceDir, code));
        const slug = syncedByRel.get(resolved);
        if (slug) {
          const label = code.split('/').pop().replace(/\.md$/, '').replace(/-/g, ' ');
          return `[${label}](${BASE}/docs/${slug}/)`;
        }
        return m;
      }
      const dirMatch = code.match(/^([\w-]+)\/$/);
      if (dirMatch && SOURCE_DIRS.includes(dirMatch[1])) {
        return `[${dirMatch[1]}](${BASE}/guides/${dirMatch[1]}/)`;
      }
      return m;
    });
  }).join('\n');
}

rmSync(outRoot, { recursive: true, force: true });
mkdirSync(outRoot, { recursive: true });

let count = 0;
for (const s of sources) {
  if (!existsSync(s.abs)) continue;
  const raw = readFileSync(s.abs, 'utf8');
  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : slugTitle(s.slug);
  // [^\n] rather than .+ so the strip also works on CRLF checkouts,
  // where . excludes \r and the heading would survive into the body.
  let body = titleMatch ? raw.replace(/^#\s+[^\n]*\n/, '') : raw;
  body = rewriteLinks(body, s.rel);
  const frontmatter = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(describe(raw))}`,
    `sourcePath: ${JSON.stringify(s.rel)}`,
    '---',
    '',
  ].join('\n');
  const out = join(outRoot, `${s.slug}.md`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, frontmatter + body.replace(/^\s+/, ''));
  count++;
}
console.log(`sync-docs: wrote ${count} pages to src/content/docs`);
