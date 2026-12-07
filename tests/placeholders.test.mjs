import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, shippedFiles } from './lib.mjs';

const hits = (files, re) =>
  files.flatMap((f) => read(f).split('\n').map((l, i) => (re.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));

test('no {{placeholders}} in shipped files', () => {
  assert.deepEqual(hits(shippedFiles(), /\{\{[^}]*\}\}/), []);
});

test('no old placeholder names in shipped markdown', () => {
  const re = /WORKING_DIRECTORY|GITHUB_REPO|GITHUB_USERNAME|TECH_STACK_CONSTRAINTS|DESIGN_PRINCIPLES|APP_URL|PROJECT_QUALITY_BAR/;
  assert.deepEqual(hits(shippedFiles().filter((f) => f.endsWith('.md')), re), []);
});

test('architecture template has the sections QA and agents read; no team-config anywhere', () => {
  const t = read('templates/architecture.md');
  for (const h of ['## Tech Stack', '### Constraints', '## Design Principles', '### UI / visual', '## Runtime / environments'])
    assert.ok(t.split('\n').includes(h), h);
  for (const p of ['App URL:', 'QA pages:']) assert.equal(t.split('\n').filter((l) => l.startsWith(p)).length, 1, p);
  assert.deepEqual(hits([...shippedFiles(), 'README.md', '.claude/CLAUDE.md'], /team-config/), []);
});
