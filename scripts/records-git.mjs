// Only the archive's finish operation can reach this module. Git never runs in the business checkout.
import { spawnSync } from 'node:child_process';
import {
  constants, copyFileSync, lstatSync, readFileSync, renameSync, unlinkSync,
} from 'node:fs';
import { join, relative } from 'node:path';

const stat = path => lstatSync(path, { throwIfNoEntry: false });
const split = text => text.split('\0').filter(Boolean);
const normalize = text => text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');

function gitClient(root) {
  if (Object.keys(process.env).some(key =>
    /^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE|CONFIG(_.*)?)$/i.test(key))) {
    throw new Error('Conflicting Git environment. Run finish outside another Git operation.');
  }
  // A WSL checkout has Unix ownership, modes, line endings and Git configuration.
  // Pass the distro and paths as arguments. No shell, path conversion utility or global Git changes.
  const wsl = process.platform === 'win32' && root.match(/^\\\\(?:wsl\.localhost|wsl\$)\\([^\\]+)\\(.+)$/i);
  const cwd = wsl ? '/' + wsl[2].replaceAll('\\', '/') : root;
  const program = wsl ? 'wsl.exe' : 'git';
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' };
  let locked = false;
  function git(...args) {
    const settings = locked ? { GIT_INDEX_FILE: '.git/index.lock' } : {};
    const prefix = wsl ? [
      '--distribution', wsl[1], '--exec', '/usr/bin/env', 'GIT_TERMINAL_PROMPT=0', 'GIT_OPTIONAL_LOCKS=0',
      ...Object.entries(settings).map(([key, value]) => key + '=' + value), '/usr/bin/git',
    ] : [];
    const result = spawnSync(program, [...prefix, '-C', cwd, ...args], {
      cwd: root, env: { ...env, ...settings }, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024,
    });
    if (result.error) throw result.error;
    if (result.status === 1 && args[0] === 'check-ignore') return '';
    if (result.status !== 0) {
      throw new Error('git ' + args[0] + ' failed. ' + (result.stderr || result.stdout).trim());
    }
    return normalize(result.stdout);
  }
  const actual = git('rev-parse', '--show-toplevel').trimEnd();
  if (wsl ? actual !== cwd : relative(actual, cwd)) throw new Error('Expected the private records Git root.');
  return { git, useLock: () => { locked = true; } };
}

// Each generated row belongs to one topic. An unrelated draft must not leak through the shared table.
function otherRows(text, topics) {
  return text.split('\n').filter(line => line.startsWith('| [') &&
    !topics.has(line.match(/\]\(work\/([a-z0-9_-]+)\/record\.md\) \|/)?.[1])).join('\n');
}

export function commitRecords(root, name, rows, topics, overview, includeOverview, indexText, marker) {
  const gitDir = join(root, '.git');
  if (!stat(gitDir)?.isDirectory()) throw new Error('Missing independent local records Git repository.');
  const { git, useLock } = gitClient(root);
  const base = 'projects/' + name + '/';
  const index = base + 'index.md';
  const spec = base + '0_project_specification.md';
  const entries = new Map([[index, indexText]]);
  for (const row of rows) {
    if (topics.has(row.topic)) entries.set(base + 'work/' + row.topic + '/record.md', row.text);
  }
  if (git('check-ignore', '--no-index', '--', spec, ...entries.keys())) {
    return 'Local only. Excluded by records Git ignore rules.';
  }
  const operations = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-apply', 'rebase-merge', 'sequencer', 'BISECT_START'];
  if (operations.some(file => stat(join(gitDir, file)))) throw new Error('Finish the pending Git operation first.');
  git('symbolic-ref', '--quiet', 'HEAD');
  const head = git('rev-parse', '--verify', 'HEAD').trim();
  if (git('show', head + ':.shawn-records') !== marker ||
      git('diff', '--name-only', head, '--', '.shawn-records', '.gitignore')) {
    throw new Error('Review the private records marker and Git ignore rules first.');
  }
  const subjects = split(git('ls-tree', '-r', '--name-only', '-z', head, '--', index, spec));
  if (subjects.length === 1) throw new Error('Incomplete project in Git history.');
  const previous = subjects.length ? git('show', head + ':' + index) : '';
  if (otherRows(previous, topics) !== otherRows(indexText, topics)) {
    throw new Error('Another topic changed the same index. Review its summary before finishing.');
  }
  if (!subjects.length || includeOverview) entries.set(spec, overview);

  // Reserve the real index and work on a disposable copy. Git --only retains unrelated staged changes.
  // A failed add or commit discards only this copy, leaving the caller's index untouched.
  const real = join(gitDir, 'index');
  const lock = real + '.lock';
  if (!stat(real)?.isFile()) throw new Error('Missing local Git index. Verify the records baseline.');
  copyFileSync(real, lock, constants.COPYFILE_EXCL);
  let committed = false;
  try {
    useLock();
    const paths = [...entries.keys()];
    const staged = () => split(git('diff', '--cached', '--ita-visible-in-index', '--no-renames', '--name-only', '-z', head));
    if (staged().some(path => entries.has(path) || ['.shawn-records', '.gitignore'].includes(path))) {
      throw new Error('A selected file is already staged. Preserve and review it first.');
    }
    git('add', '--', ...paths);
    const selected = staged().filter(path => entries.has(path));
    for (const [path, text] of entries) {
      const file = join(root, path);
      if (!stat(file)?.isFile() || normalize(readFileSync(file, 'utf8')) !== text) {
        throw new Error('Archive changed after validation. Recheck before committing.');
      }
    }
    if (!selected.length) return 'No changes to commit.';
    if (git('rev-parse', '--verify', 'HEAD').trim() !== head) throw new Error('Records HEAD changed. Retry after review.');
    git('commit', '--quiet', '--only', '-m', '归档 ' + name + ' / ' + [...topics].join(', '), '--', ...selected);
    committed = true;
    const commit = git('rev-parse', '--short', 'HEAD').trim();
    try {
      renameSync(lock, real);
    } catch (error) {
      throw new Error('Local commit ' + commit + ' created. Preserve .git/index.lock and review the index. ' + error.message);
    }
    return 'Local commit ' + commit + ' (' + selected.length + ' files).';
  } finally {
    if (!committed && stat(lock)) unlinkSync(lock);
  }
}
