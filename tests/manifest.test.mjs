import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read } from './lib.mjs';

const plugin = () => JSON.parse(read('.claude-plugin/plugin.json'));

test('plugin.json', () => {
  const p = plugin();
  assert.equal(p.name, 'agentic-dev-team');
  assert.match(p.version, /^\d+\.\d+\.\d+$/);
  assert.equal(p.repository, 'https://github.com/UriZ/agentic-dev-team-');
  for (const k of ['agents', 'skills', 'commands']) assert.ok(!(k in p), `unexpected key ${k}`);
});

test('marketplace.json', () => {
  const m = JSON.parse(read('.claude-plugin/marketplace.json'));
  assert.equal(m.name, 'agentic-dev-team');
  assert.ok(m.owner?.name);
  assert.equal(m.plugins.length, 1);
  assert.equal(m.plugins[0].name, plugin().name);
  assert.equal(m.plugins[0].source, './');
  assert.ok(!('version' in m.plugins[0]));
});

test('no root CLAUDE.md or settings.json', () => {
  for (const f of ['CLAUDE.md', 'settings.json']) assert.ok(!fs.existsSync(path.join(ROOT, f)), f);
});

test('claude plugin validate --strict passes', (t) => {
  if (spawnSync('claude', ['--version']).error) return t.skip('claude CLI not installed');
  const r = spawnSync('claude', ['plugin', 'validate', '--strict', ROOT], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
