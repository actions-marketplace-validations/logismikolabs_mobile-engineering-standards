// Tests for the mes CLI router. Run: node --test cli/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'mes.js');
const run = (args, cwd, env) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd, env: env ? { ...process.env, ...env } : process.env });

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'mes-cli-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', dependencies: { react: '19.0.0' } }));
  writeFileSync(join(dir, 'package-lock.json'), '{"lockfileVersion":3,"packages":{}}');
  return dir;
}

test('--help and --version exit 0 and describe doctor', () => {
  const help = run(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /mes doctor/);
  const v = run(['--version']);
  assert.equal(v.status, 0);
  assert.match(v.stdout.trim(), /^\d+\.\d+\.\d+/);
});

test('unknown command exits 2', () => {
  assert.equal(run(['frobnicate']).status, 2);
});

test('doctor --json scans a fixture project', () => {
  const dir = fixture();
  const r = run(['doctor', '--dir', dir, '--json']);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(r.stdout);
  assert.equal(report.status, 'passed');
  assert.equal(report.checks.find((c) => c.name === 'deps').status, 'passed');
});

test('size subcommand delegates to size-report (help exits 0)', () => {
  const r = run(['size', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage: node size-report/);
});

test('deps subcommand fails without a lockfile', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mes-cli-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '1.0.0', dependencies: { react: 'latest' } }));
  const r = run(['deps', '--dir', dir]);
  assert.equal(r.status, 1);
});

test('skill install copies SKILL.md and references, refuses overwrite without --force', () => {
  const target = mkdtempSync(join(tmpdir(), 'mes-skill-'));
  const dry = run(['skill', 'install', '--target', target, '--dry-run']);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(existsSync(join(target, 'mobile-engineering-standards', 'SKILL.md')), false);

  const r = run(['skill', 'install', '--target', target]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(join(target, 'mobile-engineering-standards', 'SKILL.md'), 'utf8'), /name: mobile-engineering-standards/);
  assert.equal(existsSync(join(target, 'mobile-engineering-standards', 'scripts', 'mes-check.mjs')), true);
  assert.equal(existsSync(join(target, 'mobile-engineering-standards', 'evals')), false);

  const again = run(['skill', 'install', '--target', target]);
  assert.equal(again.status, 1);
  const forced = run(['skill', 'install', '--target', target, '--force']);
  assert.equal(forced.status, 0, forced.stderr);
});

test('skill install defaults to the global agents location (~/.agents/skills)', () => {
  const home = mkdtempSync(join(tmpdir(), 'mes-cli-home-'));
  // os.homedir() reads USERPROFILE on Windows and HOME elsewhere.
  const env = { USERPROFILE: home, HOME: home };
  const r = run(['skill', 'install'], undefined, env);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\.agents[/\\]skills[/\\]mobile-engineering-standards/);
  assert.equal(existsSync(join(home, '.agents', 'skills', 'mobile-engineering-standards', 'SKILL.md')), true);
});

test('skill install rejects unknown flags (no per-harness destinations)', () => {
  assert.equal(run(['skill', 'install', '--bogus']).status, 2);
});

test('init writes quality-gates.json for the tier and refuses overwrite without --force', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mes-init-'));
  const r = run(['init', '--dir', dir, '--tier', 'medium']);
  assert.equal(r.status, 0, r.stderr);
  const config = JSON.parse(readFileSync(join(dir, 'quality-gates.json'), 'utf8'));
  assert.equal(config.size.tier, 'medium');
  assert.equal(config.size.maxStoreDeliveryBytes, 26214400);
  assert.equal(config.startup.coldStartSecondsOnReferenceDevice, 2.5);

  const again = run(['init', '--dir', dir]);
  assert.equal(again.status, 1);

  const forced = run(['init', '--dir', dir, '--force']);
  assert.equal(forced.status, 0, forced.stderr);
  assert.equal(JSON.parse(readFileSync(join(dir, 'quality-gates.json'), 'utf8')).size.tier, 'simple');
});

test('init rejects an unknown tier with exit 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mes-init-'));
  assert.equal(run(['init', '--dir', dir, '--tier', 'XXL']).status, 2);
});
