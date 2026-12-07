#!/usr/bin/env node
// Bumps .claude-plugin/plugin.json's patch version unless this push already changed it.
// Writes `changed` (whether this script edited the file) and `version` (the version that
// should be tagged, bumped or not) to $GITHUB_OUTPUT.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const MANIFEST = '.claude-plugin/plugin.json';
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/** The manifest's version one commit back, or null when it did not exist / was unreadable. */
function previousVersion() {
  try {
    const prev = execFileSync('git', ['show', `HEAD~1:${MANIFEST}`], { encoding: 'utf8' });
    return JSON.parse(prev).version ?? null;
  } catch {
    return null;
  }
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const current = manifest.version;
const m = SEMVER.exec(current ?? '');
if (!m) throw new Error(`${MANIFEST}: version is not x.y.z: ${current}`);

const prev = previousVersion();
let version = current;
let changed = false;

if (prev !== null && prev === current) {
  version = `${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
  manifest.version = version;
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  changed = true;
  console.log(`bump: ${current} -> ${version}`);
} else {
  console.log(`bump: version already ${current} (was ${prev ?? 'absent'}) — leaving it alone`);
}

const out = process.env.GITHUB_OUTPUT;
if (out) fs.appendFileSync(out, `changed=${changed}\nversion=${version}\n`);
