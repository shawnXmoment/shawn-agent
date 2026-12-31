#!/usr/bin/env node
// Personal instructions, skills and checkout location. No project traversal.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  lstatSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apply, ensureDir, equal, file, snapshot } from './files.mjs';
import { planSkills } from './skills.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const home = homedir();
const sharedDir = join(home, '.agents');
const shared = join(sharedDir, 'AGENTS.md');
const history = join(sharedDir, 'shawn-agent-backups');
const codex = process.env.CODEX_HOME || join(home, '.codex');
const claude = process.env.CLAUDE_CONFIG_DIR || join(home, '.claude');
const config = process.env.XDG_CONFIG_HOME || join(home, '.config');
const paths = {
  Shared: shared,
  Codex: join(codex, 'AGENTS.md'),
  Claude: join(claude, 'CLAUDE.md'),
  OpenCode: join(config, 'opencode', 'AGENTS.md'),
};
const reference = file('@~/.agents/AGENTS.md\n');

function validatePaths(rollback) {
  if (!Object.values(paths).every(isAbsolute) || new Set(Object.values(paths)).size !== 4) {
    throw new Error('Instruction locations must be absolute and distinct.');
  }
  if (rollback) return;
  const dshRoot = process.env.DSH_AGENTS_HOME;
  if (dshRoot && resolve(dshRoot) !== sharedDir) {
    throw new Error('DSH_AGENTS_HOME points outside ~/.agents. Check the custom location first.');
  }
  const override = snapshot(join(codex, 'AGENTS.override.md'));
  if (override?.link || override?.data) throw new Error('Codex AGENTS.override.md takes precedence.');
}

function latest() {
  const info = lstatSync(history, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isDirectory()) throw new Error(`Invalid backup directory: ${history}`);
  const name = readdirSync(history).filter(s => /^\d{8}\.json$/.test(s)).sort().at(-1);
  if (!name) return null;
  const path = join(history, name);
  if (!lstatSync(path).isFile()) throw new Error(`Invalid backup: ${path}`);
  const record = JSON.parse(readFileSync(path, 'utf8'));
  if (!equal(record.paths, paths)) throw new Error('Instruction locations changed since the last deployment.');
  return { ...record, path, index: Number.parseInt(name, 10) };
}

// Older backups have no Repository entry. Keep the original paths schema intact.
function planRepository(last, skills, rollback) {
  const dependencies = new Map([
    ['Skill/shawn-distill', ['distillation/index.md', 'distillation/candidates.md', 'scripts/candidate.mjs']],
    ['Skill/shawn-case', ['cases/README.md']],
    ['Skill/shawn-archive', ['scripts/records.mjs', 'scripts/records-git.mjs', 'templates/record.md', 'templates/project.md']],
  ]);
  const files = skills.flatMap(entry => entry.after ? dependencies.get(entry.name) ?? [] : []);
  const enabled = files.length > 0;
  const previous = last?.entries.Repository;
  if (!previous && (rollback || !enabled)) return [];
  const path = join(sharedDir, 'shawn-agent-root.txt');
  const before = snapshot(path);
  if (!equal(before, previous?.after ?? null)) {
    throw new Error(`Existing or locally edited repository location: ${path}`);
  }
  if (!rollback) {
    for (const item of files) {
      const asset = join(root, item);
      if (!lstatSync(dirname(asset)).isDirectory() || !lstatSync(asset).isFile()) {
        throw new Error(`Expected a regular repository file: ${item}`);
      }
    }
  }
  const after = rollback ? previous.before : enabled ? file(root + '\n') : null;
  return [{ name: 'Repository', path, before, after, expected: after }];
}

function plan(last, desired, rollback, replace) {
  const instructions = Object.entries(paths).map(([name, path]) => {
    const before = snapshot(path);
    const previous = last?.entries[name];
    if (rollback) {
      if (!equal(before, previous.after)) throw new Error(`Local edits, rollback refused: ${path}`);
      return { name, path, before, after: previous.before };
    }

    const link = { link: relative(dirname(path), shared) };
    let after = name === 'Shared' ? desired : name === 'Claude' ? reference : link;
    // Preserve the verified copy strategy on hosts that cannot create links.
    if (after === link && previous?.after?.data !== undefined) after = desired;
    const canAdopt = !last && (equal(before, after) || (after === link && equal(before, desired)));
    const conflict = last ? !equal(before, previous.after) : Boolean(before?.data || before?.link);
    if (before?.link && (name === 'Shared' || name === 'Claude' || before.link !== link.link)) {
      throw new Error(`Unmanaged symlink, refusing to replace: ${path}`);
    }
    if (conflict && !canAdopt && !replace) throw new Error(`Review existing instructions or local edits: ${path}`);
    return { name, path, before, after, expected: name === 'Claude' ? reference : desired };
  });
  const skills = planSkills(root, sharedDir, claude, last, rollback);
  return instructions.concat(skills, planRepository(last, skills, rollback));
}

function save(entries, last, pair) {
  ensureDir(history);
  const path = join(history, String((last?.index ?? 0) + 1).padStart(8, '0') + '.json');
  const record = {
    date: new Date().toISOString(), pair, paths,
    entries: Object.fromEntries(entries.map(({ name, before, after }) => [name, { before, after }])),
  };
  writeFileSync(path, JSON.stringify(record) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(`Backup: ${path}`);
  return () => unlinkSync(path);
}

function report(entries) {
  let pending = false;
  let skills = 0;
  let copies = 0;
  for (const { name, path, before, after } of entries) {
    const match = equal(before, after);
    if (name.startsWith('Skill/') && after) skills++;
    if (name.startsWith('Claude/') && after?.data) copies++;
    if (match && name.includes('/')) continue;
    const mode = !after ? 'remove' : after.link ? 'link' : name === 'Claude' ? 'import' : name === 'Shared' ? 'DSH' : 'copy';
    const target = name === 'Repository' && after ? ` -> ${root}` : '';
    console.log(`${match ? 'OK' : 'UPDATE'} ${name} (${mode}) ${path}${target}`);
    if (!match) pending = true;
  }
  if (!pending) {
    verify(entries);
    console.log(`OK Skills: ${skills} shared, Claude: ${skills - copies} links, ${copies} copies`);
  }
  return pending;
}

function verify(entries) {
  for (const { path, expected } of entries) {
    if (expected === null) continue; // apply() already checked removal without following links.
    if (!equal(file(readFileSync(path)), expected)) throw new Error(`Wrong content: ${path}`);
  }
}

// The second runtime resolves its own home. Pass only validated actions and UUIDs.
function peer(action, pair) {
  let result;
  const args = [action, ...(pair ? ['--pair', pair] : [])];
  const options = { cwd: root, stdio: 'inherit' };
  if (process.platform === 'win32') {
    result = spawnSync('wsl.exe', ['--exec', 'node', 'scripts/install.mjs', ...args], options);
  } else if (process.env.WSL_DISTRO_NAME) {
    result = spawnSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
      `node ./scripts/install.mjs ${args.join(' ')}; exit $LASTEXITCODE`], options);
  } else {
    throw new Error('--both requires Windows with WSL interop.');
  }
  if (result.error) throw result.error;
  if (result.status === 0 || (action === 'check' && result.status === 1)) return result.status;
  throw new Error(`Other environment failed: ${action}`);
}

function main([action = 'check', ...flags]) {
  const both = flags.length === 1 && flags[0] === '--both';
  const replace = action === 'install' && flags.length === 1 && flags[0] === '--replace';
  const paired = flags.length === 2 && flags[0] === '--pair' && /^[a-f0-9-]{36}$/.test(flags[1]);
  if (!['check', 'install', 'rollback'].includes(action) || (flags.length && !both && !replace && !paired)) {
    throw new Error('Usage: node scripts/install.mjs [check | install | rollback] [--both] or install --replace');
  }
  const rollback = action === 'rollback';
  validatePaths(rollback);
  const last = latest();
  if (rollback && !last) throw new Error('No shared deployment to roll back.');
  if (rollback && ((both && !last.pair) || (paired && flags[1] !== last.pair))) {
    throw new Error('Latest deployments are not a matching pair. Check each environment separately.');
  }
  console.log(`[${process.platform}] ${action}`);
  if (rollback) {
    const entries = plan(last, null, true, false);
    apply(entries, () => {}, () => {
      if (both) peer(action, last.pair);
      renameSync(last.path, last.path + '.' + randomUUID() + '.restored');
    });
    console.log('Restored previous instructions, skills and checkout location.');
    return;
  }

  const data = readFileSync(join(root, 'AGENTS.md'));
  if (!data.toString('utf8').trim()) throw new Error('Empty repository AGENTS.md.');
  const desired = file(data);
  const entries = plan(last, desired, false, replace);
  const pending = report(entries);
  const otherPending = both && peer('check') === 1;
  if (action === 'check') {
    process.exitCode = pending || otherPending ? 1 : 0;
    return;
  }
  if (!pending && !otherPending && !paired) return;
  const pair = both ? randomUUID() : paired ? flags[1] : null;
  apply(entries, () => save(entries, last, pair), () => {
    verify(entries);
    if (both) peer(action, pair);
  });
  console.log('Installed and verified.');
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
