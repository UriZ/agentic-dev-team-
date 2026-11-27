#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEMPLATES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates');

/** Copy each template into targetDir without overwriting. Returns { created, skipped } name lists. */
export function scaffold(targetDir, templatesDir = TEMPLATES_DIR) {
  if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
    throw new Error(`Target is not a directory: ${targetDir}`);
  }
  const names = fs.readdirSync(templatesDir, { withFileTypes: true })
    .filter((e) => e.isFile()).map((e) => e.name).sort();
  const created = [];
  const skipped = [];
  for (const name of names) {
    const dest = path.join(targetDir, name);
    // lstat: cross-platform hardening (COPYFILE_EXCL semantics differ on macOS); any existing entry (even a dangling symlink) is skipped, never written through
    if (fs.lstatSync(dest, { throwIfNoEntry: false })) { skipped.push(name); continue; }
    try {
      fs.copyFileSync(path.join(templatesDir, name), dest, fs.constants.COPYFILE_EXCL);
      created.push(name);
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      skipped.push(name);
    }
  }
  return { created, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--labels') {
    process.stdout.write(fs.readFileSync(new URL('labels.json', import.meta.url)));
    process.exit(0);
  }
  try {
    const { created, skipped } = scaffold(process.argv[2] ?? process.cwd());
    for (const n of [...created, ...skipped].sort()) console.log(created.includes(n) ? `create ${n}` : `skip   ${n} (exists)`);
    console.log(`team-init: ${created.length} created, ${skipped.length} skipped`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
