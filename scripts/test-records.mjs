// Exercise the real CLI. Keep all bindings, fixture projects and records disposable.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'private records ')));
const config = join(tmp, 'personal configuration');
const script = join(config, 'scripts', 'records.mjs');
const home = join(tmp, 'isolated user');
const env = { ...process.env, HOME: home, USERPROFILE: home };
// Test Git must never inherit an outer repository, index or identity.
for (const key of Object.keys(env)) if (/^GIT_/i.test(key)) delete env[key];
const pointer = join(home, '.agents', 'shawn-records-root.txt');
const root = join(tmp, 'shawn-records');
const app = join(tmp, 'app');
const other = join(tmp, 'app-copy');
const nested = join(app, 'embedded');
const project = join(root, 'projects', 'alpha');
const index = join(project, 'index.md');
const folder = join(project, 'work', 'retry_1');
const record = join(folder, 'record.md');
const bindings = join(root, 'workspaces.local.json');
const read = path => readFileSync(path, 'utf8');
const write = (path, text) => writeFileSync(path, text, 'utf8');
let calls = 0;

function run(status, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: app, env, encoding: 'utf8' });
  assert.equal(result.status, status, [args, result.error, result.stdout, result.stderr].join(' '));
  calls++;
  return result.stdout.trim();
}

// Optional WSL interop check. The Windows Node process has its own disposable home and checkout binding.
function windowsClient(library) {
  const asUNC = path => {
    const result = spawnSync('wslpath', ['-w', path], { encoding: 'utf8' });
    assert.equal(result.status, 0, 'Run --both from WSL with Windows interop enabled.');
    return result.stdout.trim();
  };
  const client = join(tmp, 'Windows test home');
  const config = join(client, '.agents');
  mkdirSync(config, { recursive: true });
  write(join(config, 'shawn-records-root.txt'), asUNC(library) + '\r\n');
  const invoke = args => {
    const command = [
      '$ErrorActionPreference = "Stop"',
      '$env:USERPROFILE = (Resolve-Path -LiteralPath "Windows test home").ProviderPath',
      '$env:HOME = $env:USERPROFILE',
      'node ".\\personal configuration\\scripts\\records.mjs" ' + args,
      'exit $LASTEXITCODE',
    ].join('; ');
    const result = spawnSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command],
      { cwd: tmp, encoding: 'utf8' });
    assert.equal(result.status, 0, [args, result.error, result.stderr].join(' '));
    calls++;
    return result.stdout.trim();
  };
  assert.equal(invoke('bind alpha ".\\app"'), asUNC(join(library, 'projects', 'alpha')));
  assert.equal(invoke('here ".\\app"'), asUNC(join(library, 'projects', 'alpha')));
  assert.equal(invoke('here ((Resolve-Path ".\\app").ProviderPath.Replace("wsl.localhost", "wsl$"))'),
    asUNC(join(library, 'projects', 'alpha')));
  assert.match(invoke('finish alpha one'), /Local commit/);
  assert.match(invoke('finish alpha one'), /No changes/);
}

function testFinish() {
  const library = join(tmp, 'records with Git');
  const repo = join(library, '.git');
  const alpha = join(library, 'projects', 'alpha');
  const overview = join(alpha, '0_project_specification.md');
  const table = join(alpha, 'index.md');
  const one = join(alpha, 'work', 'one', 'record.md');
  const two = join(alpha, 'work', 'two', 'record.md');
  const paths = ['projects/alpha/0_project_specification.md', 'projects/alpha/index.md', 'projects/alpha/work/one/record.md'];
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: library, env, encoding: 'utf8' });
    assert.equal(result.status, 0, [args, result.error, result.stderr].join(' '));
    return result.stdout.trim().replaceAll('\r\n', '\n');
  };
  const head = () => git('rev-parse', 'HEAD');
  const expect = files => assert.deepEqual(git('diff-tree', '--no-commit-id', '-r', '--name-only', 'HEAD').split('\n'), files);
  const staged = () => git('diff', '--cached', '--binary');
  const complete = file => write(file, read(file)
    .replace('待整理', '导入').replace('待补现象、目标或待做的取舍', '丢失通知')
    .replace('待核实', '超时 重复').replace('版本与环境待核对', '本地样例') + '\n两个请求产生一个结果。\n');
  write(pointer, library + '\n');
  run(0, 'init');
  run(2, 'onboard', 'alpha', join(tmp, 'missing'), '无效');
  assert(!existsSync(alpha));
  run(0, 'onboard', 'alpha', app, '项目甲');
  assert.equal(run(0, 'here'), alpha);
  run(2, 'onboard', 'beta', app, '错误绑定');
  assert(!existsSync(join(library, 'projects', 'beta')));
  run(2, 'onboard', 'alpha', other, '不要覆盖同名项目');
  run(2, 'here', other);
  run(0, 'bind', 'alpha', other);
  assert.equal(run(0, 'here', other), alpha);
  run(0, 'new', '.', 'one', '第一项');
  run(2, 'finish', '.', 'one');
  complete(one);
  run(2, 'finish', '.', 'one'); // Empty project template.
  write(overview, read(overview) + '\n示例导入器，内部演练。\n');
  run(2, 'finish', '.', 'one'); // No Git. Index is still usable.
  run(0, 'check', '.');
  assert(!existsSync(repo));
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Archive fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'core.autocrlf', 'false');
  run(2, 'finish', '.', 'one'); // Never create a baseline implicitly.
  const ignore = join(library, '.gitignore');
  write(ignore, read(ignore) + '\n/projects/private/\n');
  git('add', '--', '.gitignore', '.shawn-records');
  git('commit', '-qm', 'fixture');
  const baseline = head();
  for (const dir of ['tools', 'evidence']) {
    mkdirSync(join(dirname(one), dir));
    write(join(dirname(one), dir, 'sample.txt'), 'local only');
  }
  run(2, 'finish', '.', '../one');
  run(2, 'finish', '.', '--overview');
  run(2, 'finish', '.', 'absent');
  run(0, 'index', '.');
  run(0, 'find', '.', '超时');
  assert.equal(head(), baseline);
  assert.match(run(0, 'finish', '.', 'one'), /Local commit/);
  expect(paths);
  assert.equal(git('status', '--porcelain'), '');
  if (process.argv.includes('--both')) {
    write(one, read(one) + '\nWindows 客户端归档。\n');
    windowsClient(library);
    expect([paths[2]]);
    assert.equal(git('status', '--porcelain'), '');
  }
  const first = head();
  assert.match(run(0, 'finish', 'alpha', 'one'), /No changes/);
  assert.equal(head(), first);
  write(overview, read(overview) + '\n另有改动。\n');
  write(one, read(one) + '\n正文修订。\n');
  run(0, 'finish', 'alpha', 'one');
  expect([paths[2]]);
  assert.notEqual(git('diff', '--', paths[0]), '');
  run(0, 'finish', '.', 'one', '--overview');
  expect([paths[0]]);

  run(0, 'onboard', 'private', nested, '仅本地');
  const secret = run(0, 'new', 'private', 'local', '局部');
  complete(secret);
  const local = join(library, 'projects', 'private', '0_project_specification.md');
  write(local, read(local) + '\n仅本机。\n');
  const beforeSecret = head();
  assert.match(run(0, 'finish', 'private', 'local'), /Local only/);
  assert.equal(head(), beforeSecret);
  run(0, 'check', 'private');
  assert.equal(git('ls-files', 'projects/private'), '');

  run(0, 'project', 'beta', '另一项目');
  const otherSpec = 'projects/beta/0_project_specification.md';
  git('add', '--', otherSpec);
  const unrelated = staged();
  write(one, read(one).replace('丢失通知', '重复通知'));
  run(0, 'finish', '.', 'one');
  expect(paths.slice(1));
  assert.equal(staged(), unrelated);
  git('restore', '--staged', '--', otherSpec);

  write(one, read(one) + '\n用户已暂存部分。\n');
  git('add', '--', paths[2]);
  const userIndex = staged();
  write(one, read(one) + '\n未暂存部分。\n');
  const beforeReject = head();
  run(2, 'finish', '.', 'one');
  assert.equal(head(), beforeReject);
  assert.equal(staged(), userIndex);
  git('restore', '--staged', '--', paths[2]);
  const gitLock = join(repo, 'index.lock');
  write(gitLock, 'other writer');
  run(2, 'finish', '.', 'one');
  assert.equal(read(gitLock), 'other writer');
  rmSync(gitLock);
  env.GIT_INDEX_FILE = join(tmp, 'foreign-index');
  run(2, 'finish', '.', 'one');
  assert(!existsSync(env.GIT_INDEX_FILE));
  delete env.GIT_INDEX_FILE;
  git('switch', '--detach', '-q');
  run(2, 'finish', '.', 'one');
  git('switch', '-q', 'main');
  git('config', 'user.name', '');
  run(2, 'finish', '.', 'one'); // A failed commit cannot leave new staged data.
  git('config', 'user.name', 'Archive fixture');
  assert.equal(staged(), '');
  assert(!existsSync(gitLock));
  assert.equal(head(), beforeReject);
  assert(read(one).includes('未暂存部分'));

  run(0, 'new', '.', 'two', '第二项');
  complete(two);
  run(2, 'finish', '.', 'one'); // New row does not belong to this archive.
  assert.equal(head(), beforeReject);
  assert.equal(staged(), '');
  run(0, 'finish', '.', 'one', 'two');
  expect([...paths.slice(1), 'projects/alpha/work/two/record.md']);
  write(two, read(two) + '\n无关正文。\n');
  write(one, read(one) + '\n本轮结果。\n');
  run(0, 'finish', '.', 'one');
  expect([paths[2]]);
  write(two, read(two).replace('丢失通知', '另一个问题'));
  write(one, read(one) + '\n第三轮结果。\n');
  const beforeConflict = head();
  run(2, 'finish', '.', 'one');
  assert.equal(head(), beforeConflict);
  assert.equal(staged(), '');
  const old = read(table);
  write(table, old + '\n手工笔记。\n');
  run(2, 'finish', '.', 'one', 'two');
  assert.equal(read(table), old + '\n手工笔记。\n');
  write(table, old);
  write(one, read(one) + '\n[缺失](evidence/gone.md)\n');
  run(2, 'finish', '.', 'one', 'two');
  assert.equal(head(), beforeConflict);
  assert.equal(git('remote'), '');
  assert.equal(git('ls-files', '--', 'workspaces.local.json', '*/tools/*', '*/evidence/*'), '');
  rmSync(pointer);
}

try {
  assert.notEqual(home, homedir());
  for (const path of [dirname(script), dirname(pointer), nested, other]) mkdirSync(path, { recursive: true });
  for (const file of ['records.mjs', 'records-git.mjs', 'files.mjs']) {
    copyFileSync(new URL(file, import.meta.url), join(dirname(script), file));
  }
  cpSync(new URL('../templates/', import.meta.url), join(config, 'templates'), { recursive: true });
  const probe = spawnSync(process.execPath, ['-p', "require('node:os').homedir()"], { cwd: app, env, encoding: 'utf8' });
  assert.equal(probe.stdout.trim(), home);

  run(2, 'here');
  run(2, 'find', '.', '故障');
  assert(!existsSync(root));
  run(0, 'init');
  run(2, 'init');
  run(2, 'project', '../escape', '错误');
  run(2, 'project', 'con', '错误');
  rmSync(join(root, 'projects'), { recursive: true });
  run(0, 'project', 'alpha', '项目甲');
  assert(read(join(project, '0_project_specification.md')).includes('[工作索引](index.md)'));
  run(2, 'project', 'alpha', '覆盖');
  run(0, 'project', 'beta', '项目乙');
  run(2, 'here');
  assert(!existsSync(bindings));
  run(0, 'bind', 'alpha', app);
  run(0, 'bind', 'alpha', app);
  assert.equal(JSON.parse(read(bindings)).length, 1);
  run(2, 'here', other); // A common string prefix is not a parent directory.
  run(0, 'bind', 'alpha', other);
  run(0, 'bind', 'beta', nested);
  assert.equal(run(0, 'here', nested), join(root, 'projects', 'beta'));
  assert.equal(run(0, 'here', other), project);
  assert.equal(run(0, 'here'), project);
  const before = read(bindings);
  run(2, 'bind', 'beta', app);
  assert.equal(read(bindings), before);
  write(bindings, JSON.stringify([...JSON.parse(before), { path: app, platform: process.platform, project: 'beta' }]));
  run(2, 'here');
  write(bindings, before);

  rmSync(join(project, 'work'), { recursive: true });
  run(0, 'check', 'alpha');
  assert(!existsSync(join(project, 'work')));
  assert.equal(run(0, 'new', '.', 'retry_1', '超时 | [延迟]'), record);
  run(2, 'new', '.', 'retry_1', '覆盖');
  run(2, 'new', '.', '../escape', '越界');
  run(2, 'new', '.', 'bad', '多行\n标题');
  run(0, 'new', 'beta', 'follow', '另一份记录');
  const related = join(root, 'projects', 'beta', 'work', 'follow', 'record.md');
  const edited = read(record).replace('待核实', 'ACK 丢失 重试').replace('进行中', '模拟验证');
  const evidence = join(folder, 'evidence');
  const log = join(evidence, 'case 1.log');
  mkdirSync(evidence);
  write(log, 'fixture');
  const body = edited + '\n[复验](evidence/case%201.log#L1) · [关联](../../../beta/work/follow/record.md)\n' +
    '独有正文词只在此处。`[忽略示例](missing.md)`\n```text\n[x](missing.md)\n```\n';
  write(record, body);
  const initial = read(index);
  run(2, 'check', '.');
  assert.equal(read(index), initial);
  run(0, 'index', '.');
  run(0, 'check', '.');
  assert.match(read(index), /超时 \\\|/);
  const result = run(0, 'find', '.', 'ack', '超时');
  assert.match(result, /work\/retry_1\/record.md/);
  assert.match(result, /模拟验证/);
  run(1, 'find', '.', '独有正文词');
  assert.match(run(0, 'text', '.', '独有正文词'), /retry_1/);
  run(1, 'text', '.', '另一份记录');
  assert.match(run(0, 'find', 'alpha,beta', '另一份记录'), /^\[beta\]/);
  run(2, 'find', 'alpha,../x', '内容');
  assert.equal(read(record), body);
  assert.equal(read(bindings), before);

  const good = read(index);
  const saved = join(tmp, 'missing records');
  renameSync(join(project, 'work'), saved);
  run(2, 'index', '.');
  run(2, 'new', '.', 'retry_1', '未恢复的资料');
  renameSync(saved, join(project, 'work'));
  renameSync(folder, saved);
  run(2, 'index', '.');
  run(2, 'new', '.', 'retry_1', '不能替代丢失的历史');
  assert(!existsSync(folder));
  assert.equal(read(index), good);
  renameSync(saved, folder);
  rmSync(log);
  run(2, 'check', '.');
  run(2, 'index', '.');
  assert.equal(read(index), good);
  write(log, 'fixture');
  rmSync(related);
  run(2, 'check', '.');
  write(related, 'restored');
  for (const bad of ['[x](../../../../workspaces.local.json)', '[x](file:///private)', '[x](%2Fabsolute)']) {
    write(record, body + bad + '\n');
    run(2, 'check', '.');
  }
  write(record, 'broken header');
  run(2, 'index', '.');
  assert.equal(read(index), good);
  write(record, body);
  write(index, 'pre-existing manual notes');
  run(2, 'index', '.');
  run(2, 'new', '.', 'another', '不应留下文件');
  assert.equal(read(index), 'pre-existing manual notes');
  assert(!existsSync(join(project, 'work', 'another')));
  write(index, good);
  const lock = join(root, '.records.lock');
  mkdirSync(lock);
  run(2, 'new', '.', 'locked', '稍后再试');
  assert(existsSync(lock));
  rmSync(lock, { recursive: true });

  if (process.platform !== 'win32') {
    renameSync(log, log + '.origin');
    symlinkSync(log + '.origin', log);
    run(2, 'check', '.');
    rmSync(log);
    renameSync(log + '.origin', log);
    symlinkSync(app, join(project, 'work', 'external'));
    run(2, 'index', '.');
    rmSync(join(project, 'work', 'external'));
  }
  for (const bad of ['relative', root + '\n' + app, join(config, 'nested')]) {
    write(pointer, bad);
    run(2, 'here');
    run(2, 'init');
  }
  assert(!existsSync(join(config, 'nested')));
  testFinish();
  const moved = join(tmp, 'moved private library');
  renameSync(root, moved);
  run(2, 'here');
  assert(!existsSync(root));
  write(pointer, moved + '\r\n');
  run(0, 'check', 'alpha');
  assert.equal(run(0, 'here'), join(moved, 'projects', 'alpha'));
  assert.deepEqual(readdirSync(app), ['embedded']);
  assert.deepEqual(readdirSync(other), []);
  console.log('PASS:', calls, 'CLI calls covering private storage, lookup, indexing, evidence, local Git, conflicts and relocation.');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
