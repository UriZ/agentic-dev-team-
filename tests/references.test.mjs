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
    assert.match(c, /^MODE: hil\b/m, f);
    assert.match(c, /^JUDGES: on\b/m, f);
  }
  const names = labels.map((l) => l.name);
  for (const n of ['hil', 'yolo', 'judges-on', 'judges-off']) assert.ok(names.includes(n), n);
  const tl = read('agents/tl.md');
  for (const s of ['MODE: hil', 'JUDGES: off', 'gate skipped (judges off)', 'Direct request']) assert.ok(tl.includes(s), s);
});

test('design-doc keeps the architecture.md headings the team reads', () => {
  const d = read('skills/design-doc/SKILL.md');
  for (const h of ['## Tech Stack', '### Constraints', '## Design Principles', '### UI / visual', '## Runtime / environments', 'App URL:', 'QA pages:']) {
    assert.ok(d.includes(h), `design-doc: ${h}`);
  }
  assert.ok(d.includes('never delete or recreate the file'), 'design-doc: must not recreate a scaffolded architecture.md');
  assert.ok(d.includes('**You do not write `architecture.md`.**'), 'design-doc: the architect authors the doc');
  assert.ok(d.includes('second, fresh'), 'design-doc: reviewer is not the author');
  assert.ok(d.includes('judge gate'), 'design-doc: gate after review');
  const tlg = read('agents/tl.md');
  assert.ok(tlg.includes('judge gate on the design doc'), 'tl: design doc is gated');
  assert.ok(tlg.includes('three mandatory stops'), 'tl: hil stops include the system design');
  assert.ok(tlg.includes('Never move to step 2 on silence'), 'tl: design approval is explicit');
  assert.ok(d.includes('One question per message. Never two.'), 'design-doc: one question at a time');
  assert.doesNotMatch(d, /1-2 questions/, 'design-doc: stale multi-question rule');
  for (const h of ['## Tech Stack', '### Constraints', '## Design Principles', '### UI / visual', '## Runtime / environments']) {
    assert.ok(read('templates/architecture.md').split('\n').includes(h), `template: ${h}`);
  }
});

test('team-init asks what to build and hands off to design-doc', () => {
  const s = read('skills/team-init/SKILL.md');
  assert.ok(s.includes('What do you want to build?'), 'team-init: intro question');
  assert.ok(s.includes('agentic-dev-team:design-doc'), 'team-init: design-doc handoff');
  const tl = read('agents/tl.md');
  assert.ok(tl.includes('agentic-dev-team:design-doc'), 'tl: design-doc before breakdown');
  for (const s of ['is your **first action**', 'you ask, the architect writes', 'you never write `architecture.md`', 'cannot ask the user questions']) {
    assert.ok(tl.includes(s), `tl: ${s}`);
  }
  const order = ['1. **Design.**', '2. **Criteria.**', '3. **Breakdown.**'].map((s) => tl.indexOf(s));
  assert.ok(order.every((i) => i > 0) && order[0] < order[1] && order[1] < order[2], 'tl: design -> criteria -> breakdown order');
});

test('agents that research have web tools, and the README grants the permission', () => {
  for (const a of ['tl', 'architect', 'ui-designer']) {
    const tools = (frontmatter(read(`agents/${a}.md`)).tools ?? '').split(/,\s*/);
    for (const w of ['WebSearch', 'WebFetch']) assert.ok(tools.includes(w), `${a}: ${w}`);
  }
  const r = read('README.md');
  for (const w of ['"WebSearch"', '"WebFetch"']) assert.ok(r.includes(w), `README permissions: ${w}`);
});

test('architect has separate design-doc and spec criteria, and the gates point at them', () => {
  for (const f of ['templates/criteria.md', 'criteria.md']) {
    const c = read(f);
    for (const h of ['### Architect — system design', '### Architect — implementation spec']) {
      assert.ok(c.includes(h), `${f}: ${h}`);
    }
  }
  assert.ok(read('agents/judge.md').includes('Architect — system design'), 'judge: picks the right table');
  const tl = read('agents/tl.md');
  assert.ok(tl.includes('**Architect — system design**'), 'tl: design gate table');
  assert.ok(tl.includes('**Architect — implementation spec**'), 'tl: spec gate table');
});

test('tl proposes the next task', () => {
  const tl = read('agents/tl.md');
  assert.ok(tl.includes('## Propose the next task (MANDATORY)'), 'tl: propose-next section');
  for (const s of ['Next: #N', 'One recommendation, not a menu', 'Never start the task you proposed until the user agrees']) {
    assert.ok(tl.includes(s), `tl: ${s}`);
  }
});

test('yolo lists its stops exhaustively and the final approval agrees', () => {
  const tl = read('agents/tl.md');
  assert.ok(tl.includes('Exactly three things still stop you'), 'tl: yolo stop list');
  assert.ok(tl.includes('In `yolo`, present and move on'), 'tl: step 12 is mode-aware');
  assert.ok(tl.includes('FINAL approver in `hil`'), 'tl: issue lifecycle is mode-aware');
  assert.doesNotMatch(tl, /^12\. Present results to the approver \(see Project context\) for final approval$/m,
    'tl: unconditional final approval contradicts yolo');
});

test('the retrospective step is per agent, durable and counted', () => {
  const tl = read('agents/tl.md');
  for (const s of [
    'per agent report, not per stage',
    'Never spawn the next agent while an agent report you have not classified is outstanding',
    'Post the same text as a comment on the issue',
    'Agent reports: N received, N classified',
  ]) assert.ok(tl.includes(s), `tl: ${s}`);

  for (const f of ['criteria.md', 'templates/criteria.md']) {
    const c = read(f);
    assert.ok(c.includes('### Team Lead'), `${f}: TL table`);
    assert.ok(c.includes('Every agent report classified'), `${f}: TL criterion 1`);
  }
  assert.ok(read('agents/judge.md').includes('JUDGE_TL'), 'judge: knows which table scores the TL');
});

test('QA files every finding, not only obvious defects', () => {
  for (const a of ['qa', 'visual-qa']) {
    const t = read(`agents/${a}.md`);
    assert.ok(/File \*\*every\*\* finding as its own issue|\*\*File every finding as its own issue/.test(t), `${a}: files every finding`);
    assert.ok(t.includes('never a substitute for an issue'), `${a}: comment is not an issue`);
  }
  assert.ok(read('agents/qa.md').includes('Any skill that returns a ranked list of problems inherits this rule'), 'qa: skills inherit it');
  for (const f of ['criteria.md', 'templates/criteria.md']) {
    assert.ok(read(f).includes('Every finding filed'), `${f}: QA criterion`);
  }
});
