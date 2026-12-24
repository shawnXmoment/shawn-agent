// Install only this repository's portable, single-file skills.
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { equal, file, snapshot } from './files.mjs';

function checkName(name) {
  if (name.length > 64 || !/^shawn-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`Invalid personal skill name: ${name}`);
  }
}

function checkDirectory(dir) {
  const info = lstatSync(dir, { throwIfNoEntry: false });
  if (info && !info.isDirectory()) throw new Error(`Unexpected skill directory or link: ${dir}`);
}

function loadSources(dir) {
  checkDirectory(dir);
  const sources = new Map();
  for (const name of readdirSync(dir).sort()) {
    if (!name.startsWith('shawn-')) continue;
    checkName(name);
    const folder = join(dir, name);
    checkDirectory(folder);
    const path = join(folder, 'SKILL.md');
    if (readdirSync(folder).length !== 1 || !lstatSync(path).isFile()) {
      throw new Error(`Expected only a regular SKILL.md in ${folder}`);
    }
    const data = readFileSync(path);
    const text = data.toString('utf8').replaceAll('\r\n', '\n');
    const fields = /^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n([\s\S]+)$/.exec(text);
    if (!fields || fields[1] !== name || !fields[2].trim() || !fields[3].trim()) {
      throw new Error(`Check skill name, one-line description and body: ${path}`);
    }
    sources.set(name, file(data));
  }
  if (!sources.size) throw new Error('No personal skills in the checkout. Check the repository before deploying.');
  return sources;
}

export function planSkills(root, sharedDir, claudeDir, last, rollback) {
  const sources = rollback ? new Map() : loadSources(join(root, 'skills'));
  const names = new Set(sources.keys());
  // Derive paths from checked names, never from arbitrary paths in a backup.
  for (const [key, record] of Object.entries(last?.entries ?? {})) {
    if (key.startsWith('Skill/') && (rollback || record.after)) names.add(key.slice(6));
  }

  const entries = [];
  for (const name of names) {
    checkName(name);
    const shared = join(sharedDir, 'skills', name, 'SKILL.md');
    const alias = join(claudeDir, 'skills', name, 'SKILL.md');
    const expected = sources.get(name) ?? null;
    for (const [key, path] of [[`Skill/${name}`, shared], [`Claude/${name}`, alias]]) {
      checkDirectory(dirname(dirname(path)));
      checkDirectory(dirname(path));
      const previous = last?.entries[key];
      const before = snapshot(path);
      if (!equal(before, previous?.after ?? null)) {
        throw new Error(`Existing or locally edited skill, refusing to overwrite: ${path}`);
      }
      if (rollback) {
        entries.push({ name: key, path, before, after: previous.before });
        continue;
      }
      const useLink = path === alias && expected && !previous?.after?.data;
      const after = useLink ? { link: relative(dirname(path), shared) } : expected;
      entries.push({ name: key, path, before, after, expected });
    }
  }
  return entries;
}
