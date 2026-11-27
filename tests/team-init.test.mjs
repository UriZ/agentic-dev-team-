import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read, frontmatter } from './lib.mjs';
import { scaffold } from '../scripts/team-init.mjs';

const NAMES = ['BACKLOG.md', 'SESSION_LOG.md', 'architecture.md', 'criteria.md', 'team-overrides.md'];
const tmps = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'adt-')); tmps.push(d); return d; };
after(() => tmps.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

test('templates/ has exactly the five files', () => {
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'templates')).sort(), NAMES);
});

test('scaffold creates all, then is idempotent', () => {
  const d = tmp();
  assert.deepEqual(scaffold(d), { created: NAMES, skipped: [] });
  for (const n of NAMES) assert.equal(fs.readFileSync(path.join(d, n), 'utf8'), read(`templates/${n}`));
  fs.writeFileSync(path.join(d, 'criteria.md'), 'edited');
  assert.deepEqual(scaffold(d), { created: [], skipped: NAMES });
  assert.equal(fs.readFileSync(path.join(d, 'criteria.md'), 'utf8'), 'edited');
});

test('scaffold never overwrites an existing file', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'BACKLOG.md'), 'custom');
  const r = scaffold(d);
  assert.deepEqual(r.skipped, ['BACKLOG.md']);
  assert.equal(r.created.length, 4);
  assert.equal(fs.readFileSync(path.join(d, 'BACKLOG.md'), 'utf8'), 'custom');
});

test('CLI', () => {
  const script = path.join(ROOT, 'scripts/team-init.mjs');
  const d = tmp();
  const ok = spawnSync(process.execPath, [script, d], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout.split('\n').filter((l) => l.startsWith('create ')).length, 5);
  assert.match(ok.stdout, /team-init: 5 created, 0 skipped/);
  const bad = spawnSync(process.execPath, [script, path.join(d, 'missing')], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Target is not a directory/);
});

test('team-init skill', () => {
  const t = read('skills/team-init/SKILL.md');
  const fm = frontmatter(t);
  assert.equal(fm.name, 'team-init');
  assert.equal(fm['disable-model-invocation'], 'true');
  const body = t.split('\n---\n').slice(1).join('\n---\n');
  assert.ok(body.includes('scripts/team-init.mjs') && body.includes('team-init.mjs" --labels'));
});

test('--labels prints labels.json', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/team-init.mjs'), '--labels'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), JSON.parse(read('scripts/labels.json')));
});

test('no skill allowed-tools entry reads CLAUDE_PLUGIN_ROOT via cat/Read', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'skills'))) {
    const tools = frontmatter(read(`skills/${f}/SKILL.md`))['allowed-tools'] ?? '';
    assert.doesNotMatch(tools, /(cat|Read)\b[^,]*CLAUDE_PLUGIN_ROOT/, f);
  }
});

test('scaffold never writes through symlinks', () => {
  const d = tmp();
  const outside = path.join(tmp(), 'outside.md');
  fs.writeFileSync(outside, 'keep');
  fs.symlinkSync(path.join(d, 'nowhere.md'), path.join(d, 'BACKLOG.md')); // dangling
  fs.symlinkSync(outside, path.join(d, 'criteria.md'));
  const r = scaffold(d);
  assert.deepEqual(r.skipped, ['BACKLOG.md', 'criteria.md']);
  assert.equal(fs.readFileSync(outside, 'utf8'), 'keep');
  assert.equal(fs.existsSync(path.join(d, 'nowhere.md')), false);
});
