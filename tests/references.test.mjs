import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, agentFiles, agentNames, skillNames, shippedMarkdown, frontmatter } from './lib.mjs';

const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
const labels = JSON.parse(read('scripts/labels.json'));

test('agent frontmatter', () => {
  for (const f of agentFiles()) {
    const fm = frontmatter(read(f));
    assert.equal(fm.name, f.replace(/^agents\/|\.md$/g, ''), f);
    assert.ok(fm.description, f);
    for (const k of ['permissionMode', 'hooks', 'mcpServers', 'initialPrompt']) assert.ok(!(k in fm), `${f}: ${k}`);
  }
});

test('every agentic-dev-team:<x> reference names an agent or skill', () => {
  const known = new Set([...agentNames(), ...skillNames()]);
  for (const f of [...shippedMarkdown(), 'README.md']) {
    for (const m of read(f).matchAll(/agentic-dev-team:([a-z][a-z0-9-]*)/g)) assert.ok(known.has(m[1]), `${f}: ${m[0]}`);
  }
});

test('no un-namespaced subagent_type, @agent- or /skill invocations', () => {
  for (const f of shippedMarkdown()) {
    const t = read(f);
    assert.doesNotMatch(t, /subagent_type="[^":]*"/, `${f}: subagent_type`);
    assert.doesNotMatch(t, /@agent-[^:\s]*(\s|$)/, `${f}: @agent-`);
    for (const s of skillNames()) assert.doesNotMatch(t, new RegExp(`(?<![\\w:./-])/${s}\\b`), `${f}: bare /${s}`);
  }
});

test('every agent embeds the shared preamble verbatim', () => {
  const pre = read('shared/agent-preamble.md').trim();
  for (const f of agentFiles()) assert.ok(read(f).includes(pre), f);
});

test('tl.md names every agent, team-overrides.md and the repo', () => {
  const tl = read('agents/tl.md');
  for (const n of agentNames().filter((n) => n !== 'tl')) assert.ok(tl.includes(`agentic-dev-team:${n}`), n);
  assert.ok(tl.includes('team-overrides.md'));
  assert.ok(tl.includes(plugin.repository.replace('https://github.com/', '')));
});

test('labels.json is valid and consistent with tl.md', () => {
  const names = labels.map((l) => l.name);
  assert.equal(new Set(names).size, names.length);
  for (const l of labels) assert.match(l.color, /^[0-9a-fA-F]{6}$/);
  assert.ok(names.includes('wontfix'));
  const tl = read('agents/tl.md');
  for (const n of names) assert.ok(tl.includes(n), n);
  for (const f of [...shippedMarkdown(), 'README.md']) assert.ok(!read(f).includes("won't fix"), f);
});

test('team-overrides template and approver rule', () => {
  const t = read('templates/team-overrides.md');
  for (const h of ['All agents', ...agentNames()]) assert.ok(t.split('\n').includes(`## ${h}`), h);
  assert.ok(t.includes('Approver: <github-username>'));
  assert.ok(!t.split('\n').some((l) => /^Approver:\s*([A-Za-z0-9-]+)$/.test(l.trim())));
  assert.ok(read('shared/agent-preamble.md').includes('Approver: <github-username>'));
});

test('pipeline configuration: MODE and JUDGES', () => {
  for (const f of ['templates/criteria.md', 'criteria.md']) {
    const c = read(f);
    assert.match(c, /^MODE: yolo\b/m, f);
    assert.match(c, /^JUDGES: on\b/m, f);
  }
  const names = labels.map((l) => l.name);
  for (const n of ['hil', 'yolo', 'judges-on', 'judges-off']) assert.ok(names.includes(n), n);
  const tl = read('agents/tl.md');
  for (const s of ['MODE: hil', 'JUDGES: off', 'gate skipped (judges off)', 'Direct request']) assert.ok(tl.includes(s), s);
});
