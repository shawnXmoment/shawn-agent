// Append one already-sanitized observation. Never read conversations or change rules.
import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apply, file, snapshot } from './files.mjs';

const dir = fileURLToPath(new URL('../distillation', import.meta.url));
const path = join(dir, 'candidates.md');
const lock = join(dir, '.candidates.lock');
const kinds = new Map([['preference', '个人偏好'], ['workflow', '工作流程'], ['counterexample', '反例']]);

function record([kind, input, source = '直接标记', ...extra]) {
  if (!kinds.has(kind) || !input || extra.length) {
    throw new Error('Usage: node scripts/candidate.mjs preference|workflow|counterexample "summary" [R-YYYYMMDD-NN]');
  }
  const summary = input.trim().replace(/ +/g, ' ');
  if (!summary || summary.length > 240 || /[\p{Cc}\p{Zl}\p{Zp}|<>]/u.test(input)) {
    throw new Error('Use a plain, single-line summary of 1 to 240 characters without | or angle brackets.');
  }
  // Basic tripwires only. The caller must remove identifying details before invocation.
  if (/:\/\/|@|[a-z]:[\\/]|\\\\|\/(?:home|Users|mnt|tmp)\/|(?:token|key|password|secret|密码|密钥)\s*[:=：]|bearer\s+\S+/i.test(summary)) {
    throw new Error('Potentially sensitive content. Generalize before recording.');
  }
  if (!lstatSync(dir).isDirectory()) throw new Error('Expected a real distillation directory.');
  if (source !== '直接标记' && (!/^R-\d{8}-\d{2}$/.test(source) ||
      !lstatSync(join(dir, 'reports', source + '.md')).isFile())) {
    throw new Error('Expected an existing report ID.');
  }
  mkdirSync(lock, { mode: 0o700 });
  try {
    const before = snapshot(path);
    if (!before?.data) throw new Error('Expected an existing candidates.md file.');
    const text = Buffer.from(before.data, 'base64').toString('utf8');
    const lines = text.trimEnd().split(/\r?\n/);
    const start = lines.indexOf('| --- | --- | --- | --- | --- | --- |');
    if (start < 0) throw new Error('Missing candidate table.');
    const type = kinds.get(kind);
    for (const line of lines.slice(start + 1)) {
      const fields = line.split('|').map(s => s.trim());
      const [, id, , category, , description, status] = fields;
      if (fields.length !== 8 || !/^C-[0-9a-f]{8}$/.test(id) || !status) {
        throw new Error('Check the format of candidates.md before appending.');
      }
      if (category === type && description === summary) {
        console.log('EXISTING', id, status);
        return;
      }
    }
    const date = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium',
    }).format(new Date());
    const id = 'C-' + randomUUID().slice(0, 8);
    if (text.includes(id)) throw new Error('Candidate ID collision. Retry.');
    const row = ['|', id, '|', date, '|', type, '|', source, '|', summary, '| 待审 |'].join(' ');
    const newline = text.includes('\r\n') ? '\r\n' : '\n';
    const after = file(text.trimEnd() + newline + row + newline);
    apply([{ path, before, after }], () => {}, () => {});
    console.log('ADDED', id, '待审');
  } finally {
    rmdirSync(lock);
  }
}

try {
  record(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
