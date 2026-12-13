#!/usr/bin/env node
// generate-llms.mjs: build public/llms.txt, an LLM-oriented index of the
// documentation site, from the synced content collection. Runs after
// sync-docs.mjs in the build and dev scripts. The site base URL is read
// from astro.config.mjs so the index can never drift from the deploy URL.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsRoot = join(siteRoot, 'src', 'content', 'docs');

const configText = readFileSync(join(siteRoot, 'astro.config.mjs'), 'utf8');
const siteMatch = configText.match(/site:\s*['"]([^'"]+)['"]/);
const baseMatch = configText.match(/base:\s*['"]([^'"]+)['"]/);
const SITE = ((siteMatch ? siteMatch[1] : 'https://logismikolabs.github.io') + (baseMatch ? baseMatch[1] : '')).replace(/\/$/, '');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

function frontmatterField(text, field) {
  const m = text.match(new RegExp(`^${field}:\\s*"?([^"\\n]*)"?`, 'm'));
  return m ? m[1].trim() : '';
}

const GROUPS = [
  ['core', 'Core standards'],
  ['platforms', 'Platforms'],
  ['stacks', 'Stacks'],
  ['tooling', 'Tooling'],
  ['release', 'Release'],
  ['templates', 'Templates'],
  ['agents', 'Agent ruleset'],
];

const pages = [];
if (existsSync(docsRoot)) {
  for (const abs of walk(docsRoot)) {
    const rel = relative(docsRoot, abs).split(/[\\/]/).join('/');
    const slug = rel.replace(/\.md$/, '');
    const text = readFileSync(abs, 'utf8');
    pages.push({
      slug,
      group: slug.split('/')[0],
      title: frontmatterField(text, 'title') || slug,
      description: frontmatterField(text, 'description'),
    });
  }
}

const lines = [
  '# Mobile Engineering Standards',
  '',
  '> Measurable production standards for mobile apps on Android and iOS: universal budgets, platform rules, five stack tracks (Expo/React Native, Capacitor, native Android, native iOS, Flutter), enforceable tooling, a doctor CLI, and an installable agent skill.',
  '',
  '## Site',
  '',
  `- [Home](${SITE}/): Budgets, stack tracks, tooling, and adoption overview.`,
  `- [Overview](${SITE}/overview/): Site map, reading order, selector, and maturity labels.`,
  `- [Quick start](${SITE}/quickstart/): Install the skill, run the doctor, record a baseline.`,
  `- [Changelog](${SITE}/changelog/): Release history.`,
  '',
  '## Repository',
  '',
  `- [GitHub repository](https://github.com/logismikolabs/mobile-engineering-standards): Source, releases, and issue tracker.`,
  `- [v0.1.0 release](https://github.com/logismikolabs/mobile-engineering-standards/releases/tag/v0.1.0): mes CLI tarball and packaged agent skill zip.`,
];

for (const [key, label] of GROUPS) {
  const groupPages = pages.filter((p) => p.group === key).sort((a, b) => a.slug.localeCompare(b.slug));
  if (!groupPages.length) continue;
  lines.push('', `## ${label}`, '');
  for (const p of groupPages) {
    const url = `${SITE}/docs/${p.slug}/`;
    lines.push(p.description ? `- [${p.title}](${url}): ${p.description}` : `- [${p.title}](${url})`);
  }
}

const outPath = join(siteRoot, 'public', 'llms.txt');
writeFileSync(outPath, lines.join('\n') + '\n');
console.log(`Wrote ${outPath} (${pages.length} docs pages).`);
