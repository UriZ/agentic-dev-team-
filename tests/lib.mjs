import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

export function listFiles(relDir) {
  const out = [];
  const walk = (rel) => {
    for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      const r = path.posix.join(rel, e.name);
      if (e.isDirectory()) walk(r);
      else out.push(r);
    }
  };
  walk(relDir);
  return out;
}

/** Parse `key: value` lines between the first two `---` lines. List values (`- x`) are ignored. */
export function frontmatter(text) {
  const lines = text.split('\n');
  if (lines[0].trim() !== '---') return {};
  const end = lines.indexOf('---', 1);
  const fm = {};
  for (const line of lines.slice(1, end)) {
    const m = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (m) fm[m[1]] = m[2].trim();
  }
  return fm;
}

const mdIn = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.md')).sort();

export const agentFiles = () => mdIn('agents').map((f) => `agents/${f}`);
export const agentNames = () => agentFiles().map((f) => frontmatter(read(f)).name);
export const skillNames = () =>
  fs.readdirSync(path.join(ROOT, 'skills'), { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(ROOT, 'skills', e.name, 'SKILL.md')))
    .map((e) => e.name);
export const shippedMarkdown = () => [
  ...agentFiles(),
  ...skillNames().map((s) => `skills/${s}/SKILL.md`),
  ...mdIn('shared').map((f) => `shared/${f}`),
];
export const shippedFiles = () => ['agents', 'skills', 'shared', 'scripts', 'templates'].flatMap(listFiles);
