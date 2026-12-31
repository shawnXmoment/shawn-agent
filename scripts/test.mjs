// All writes, including backups, stay within a temporary checkout and home.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { apply, file } from './files.mjs';

const root = mkdtempSync(join(tmpdir(), 'shawn-agent test-'));
const home = join(root, 'User home');
const shared = join(home, '.agents', 'AGENTS.md');
const codex = join(home, '.codex', 'AGENTS.md');
const claude = join(home, '.claude', 'CLAUDE.md');
const opencode = join(home, '.config', 'opencode', 'AGENTS.md');
const override = join(home, '.codex', 'AGENTS.override.md');
const history = join(home, '.agents', 'shawn-agent-backups');
const location = join(home, '.agents', 'shawn-agent-root.txt');
const source = join(root, 'AGENTS.md');
const installer = join(root, 'scripts', 'install.mjs');
const recorder = join(root, 'scripts', 'candidate.mjs');
const records = join(root, 'distillation');
const candidates = join(records, 'candidates.md');
const skills = join(root, 'skills');
const example = join(skills, 'shawn-debug', 'SKILL.md');
const installed = join(home, '.agents', 'skills', 'shawn-debug', 'SKILL.md');
const alias = join(home, '.claude', 'skills', 'shawn-debug', 'SKILL.md');
const env = { ...process.env, HOME: home, USERPROFILE: home };
for (const key of ['DSH_AGENTS_HOME', 'CODEX_HOME', 'CLAUDE_CONFIG_DIR', 'XDG_CONFIG_HOME']) {
  delete env[key];
}
const read = path => readFileSync(path, 'utf8');
const backups = () => readdirSync(history).filter(s => s.endsWith('.json')).length;

function execute(script, status, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { env, encoding: 'utf8', cwd: root });
  assert.equal(result.status, status, [args, result.error, result.stdout, result.stderr].join(' '));
  return result.stdout.trim();
}

const run = (...args) => execute(installer, ...args);
const record = (...args) => execute(recorder, ...args);

function testCandidates() {
  const instructions = read(source);
  const first = record(0, 'preference', '示例  一');
  assert.match(first, /^ADDED C-[0-9a-f]{8} 待审$/);
  assert.equal(record(0, 'preference', '示例 一'), first.replace('ADDED', 'EXISTING'));
  record(0, 'workflow', '同一输入，独立测量');
  const report = 'R-20260101-01';
  record(2, 'counterexample', '反例示意', report);
  writeFileSync(join(records, 'reports', report + '.md'), '示例报告');
  record(0, 'counterexample', '反例示意', report);
  const saved = read(candidates);
  assert.equal(saved.match(/^\| C-/gm).length, 3);
  assert(saved.includes('个人偏好 | 直接标记 | 示例 一 | 待审'));
  assert(saved.includes('工作流程 | 直接标记'));
  assert(saved.includes('反例 | ' + report));
  writeFileSync(candidates, saved.replace('| 待审 |', '| 延后 |'));
  assert.equal(record(0, 'preference', '示例 一'), first.replace('ADDED', 'EXISTING').replace('待审', '延后'));
  writeFileSync(candidates, saved);
  for (const input of ['', 'a'.repeat(241), 'a|b', 'a\nb', 'a@b.test', '/home/example', 'token=demo']) {
    record(2, 'preference', input);
  }
  record(2, 'other', '示例');
  const lock = join(records, '.candidates.lock');
  mkdirSync(lock);
  record(2, 'workflow', '另一个进程正在写入');
  assert(existsSync(lock));
  rmSync(lock, { recursive: true });
  assert.equal(read(candidates), saved);
  writeFileSync(candidates, 'broken table');
  record(2, 'workflow', '格式错误');
  assert.equal(read(candidates), 'broken table');
  writeFileSync(candidates, saved);
  assert.equal(read(source), instructions);
}

try {
  mkdirSync(dirname(installer));
  for (const script of ['install.mjs', 'files.mjs', 'skills.mjs', 'candidate.mjs', 'records.mjs', 'records-git.mjs']) {
    copyFileSync(new URL(script, import.meta.url), join(root, 'scripts', script));
  }
  const probe = spawnSync(process.execPath, ['-p', "require('node:os').homedir()"], { env, encoding: 'utf8' });
  assert.notEqual(home, homedir());
  assert.equal(probe.stdout.trim(), home);
  cpSync(new URL('../skills/', import.meta.url), skills, { recursive: true });
  const original = read(example);
  writeFileSync(source, '第一版\n');
  run(2, 'check');
  mkdirSync(join(records, 'reports'), { recursive: true });
  writeFileSync(join(records, 'index.md'), '本地测试');
  const header = read(new URL('../distillation/candidates.md', import.meta.url)).split(/^\| C-/m)[0];
  writeFileSync(candidates, header);
  testCandidates();
  mkdirSync(join(root, 'cases'));
  writeFileSync(join(root, 'cases', 'README.md'), '案例索引');
  cpSync(new URL('../templates/', import.meta.url), join(root, 'templates'), { recursive: true });
  const recordsGit = join(root, 'scripts', 'records-git.mjs');
  renameSync(recordsGit, recordsGit + '.saved');
  run(2, 'check');
  renameSync(recordsGit + '.saved', recordsGit);
  const template = join(root, 'templates', 'record.md');
  renameSync(template, template + '.saved');
  run(2, 'check');
  renameSync(template + '.saved', template);
  if (process.platform !== 'win32') {
    const linked = join(root, 'linked records');
    renameSync(records, linked);
    symlinkSync(linked, records);
    record(2, 'preference', '禁止跟随链接');
    run(2, 'check');
    rmSync(records);
    renameSync(linked, records);
  }
  run(1, 'check');
  assert(!existsSync(home));
  const other = join(home, '.agents', 'skills', 'other', 'SKILL.md');
  mkdirSync(dirname(other), { recursive: true });
  writeFileSync(other, 'leave me alone');
  mkdirSync(dirname(alias), { recursive: true });
  writeFileSync(alias, 'custom');
  run(2, 'install', '--replace');
  assert.equal(read(alias), 'custom');
  assert(!existsSync(shared));
  rmSync(alias);
  writeFileSync(location, 'custom');
  run(2, 'install', '--replace');
  assert.equal(read(location), 'custom');
  rmSync(location);
  writeFileSync(example, original.replace('name: shawn-debug', 'name: unrelated'));
  run(2, 'install');
  writeFileSync(example, original);
  run(0, 'install');
  run(0, 'check');
  run(0, 'install');
  assert.equal(backups(), 1);
  assert.equal(read(location).trim(), root);
  writeFileSync(location, 'local edit');
  run(2, 'install');
  run(2, 'rollback');
  writeFileSync(location, root + '\n');
  assert.equal(read(claude), '@~/.agents/AGENTS.md\n');
  assert(!existsSync(join(home, '.dsh')));
  assert.equal(read(installed), original);
  assert.equal(read(alias), original);
  if (process.platform !== 'win32') assert.equal(realpathSync(alias), installed);
  writeFileSync(installed, 'local skill edit');
  run(2, 'install');
  run(2, 'rollback');
  assert.equal(read(installed), 'local skill edit');
  writeFileSync(installed, original);
  writeFileSync(example, original + '\nUpdated skill.\n');
  run(1, 'check');
  run(0, 'install');
  assert.equal(read(alias), read(example));
  assert.equal(read(shared), '第一版\n');
  rmSync(dirname(example), { recursive: true });
  run(0, 'install');
  run(0, 'check');
  assert(!existsSync(installed));
  assert(!lstatSync(alias, { throwIfNoEntry: false }));
  run(0, 'rollback');
  assert.equal(read(alias), original + '\nUpdated skill.\n');
  run(0, 'rollback');
  assert.equal(read(alias), original);
  mkdirSync(dirname(example));
  writeFileSync(example, original);
  for (const path of [codex, opencode]) {
    assert.equal(read(path), read(source));
    if (process.platform !== 'win32' || lstatSync(path).isSymbolicLink()) {
      assert.equal(realpathSync(path), realpathSync(shared));
    }
  }

  writeFileSync(source, '第二版\n');
  run(1, 'check');
  run(0, 'install');
  for (const path of [shared, codex, opencode]) assert.equal(read(path), '第二版\n');
  run(0, 'rollback');
  assert.equal(read(codex), '第一版\n');
  run(0, 'rollback');
  for (const path of [shared, codex, claude, opencode, installed, alias, location]) {
    assert(!lstatSync(path, { throwIfNoEntry: false }));
  }
  run(2, 'rollback');

  // Migrate the first release's regular Codex file. Restore it on rollback.
  copyFileSync(source, codex);
  writeFileSync(claude, '');
  run(0, 'install');
  run(0, 'rollback');
  assert(lstatSync(codex).isFile());
  assert.equal(read(codex), read(source));
  assert.equal(read(claude), '');
  writeFileSync(opencode, 'existing\r\n');
  run(2, 'install');
  assert(!existsSync(shared));
  writeFileSync(override, 'override');
  run(2, 'install', '--replace');
  rmSync(override);
  run(0, 'install', '--replace');
  writeFileSync(claude, 'local edits');
  run(2, 'install');
  run(2, 'rollback');
  assert.equal(read(claude), 'local edits');
  writeFileSync(claude, '@~/.agents/AGENTS.md\n');
  run(0, 'rollback');
  assert.equal(read(opencode), 'existing\r\n');

  // A machine without file-link privileges must keep updating copies.
  rmSync(opencode);
  const noLinks = join(root, 'no-links.cjs');
  writeFileSync(noLinks, `
    require('node:fs').symlinkSync = () => { throw Object.assign(new Error(), { code: 'EPERM' }); };
    require('node:module').syncBuiltinESMExports();
  `);
  const copyOnly = spawnSync(process.execPath, ['--require', noLinks, installer, 'install'], { env });
  assert.equal(copyOnly.status, 0, copyOnly.stderr.toString());
  assert(lstatSync(alias).isFile());
  assert.equal(read(alias), original);
  run(0, 'check');
  writeFileSync(example, original + '\nCopy update.\n');
  writeFileSync(source, '第三版\n');
  run(0, 'install');
  assert.equal(read(alias), read(example));
  for (const path of [codex, opencode]) {
    assert(lstatSync(path).isFile());
    assert.equal(read(path), read(source));
  }
  run(0, 'rollback');
  run(0, 'rollback');
  writeFileSync(source, '第二版\n');
  if (process.platform !== 'win32') {
    symlinkSync(source, opencode);
    run(2, 'install', '--replace');
    assert.equal(read(source), '第二版\n');
    rmSync(opencode);
  }
  const entry = { path: codex, before: file(read(codex)), after: file('staged') };
  assert.throws(() => apply([entry], () => {}, () => { throw new Error('peer failed'); }), /peer failed/);
  assert.equal(read(codex), read(source));
  assert.equal(read(other), 'leave me alone');
  console.log('PASS: instructions, skills, repository location, candidates, updates, removals, migration, link fallback, rollback and conflicts');
} finally {
  rmSync(root, { recursive: true, force: true });
}
