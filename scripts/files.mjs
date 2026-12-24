// Snapshot managed files. Never follow an existing link to write a file.
import { randomUUID } from 'node:crypto';
import {
  lstatSync, mkdirSync, readFileSync, readlinkSync, renameSync,
  rmSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

export const file = data => ({ data: Buffer.from(data).toString('base64') });
export const equal = isDeepStrictEqual;

export function snapshot(path) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info) return null;
  if (info.isSymbolicLink()) return { link: readlinkSync(path) };
  if (!info.isFile()) throw new Error(`Expected an instruction file: ${path}`);
  return file(readFileSync(path));
}

export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!lstatSync(dir).isDirectory()) throw new Error(`Expected a real directory: ${dir}`);
}

function assertUnchanged(entry) {
  if (!equal(snapshot(entry.path), entry.before)) {
    throw new Error(`Changed during deployment: ${entry.path}`);
  }
}

// Prepare replacements beside their destination so each rename stays on one volume.
function stage(entry, fallback) {
  if (entry.after === null) return;
  const dir = dirname(entry.path);
  ensureDir(dir);
  entry.tmp = join(dir, `.shawn-agent-${randomUUID()}.tmp`);
  if (entry.after.link) {
    try {
      symlinkSync(entry.after.link, entry.tmp, 'file');
      return;
    } catch (error) {
      if (!fallback || !['EPERM', 'EACCES', 'ENOSYS', 'ENOTSUP', 'EINVAL'].includes(error.code)) throw error;
      console.warn(`Symlink unavailable (${error.code}), using a copy: ${entry.path}`);
      entry.after = fallback;
    }
  }
  writeFileSync(entry.tmp, Buffer.from(entry.after.data, 'base64'), { flag: 'wx', mode: 0o600 });
}

function publish(entry) {
  assertUnchanged(entry);
  if (entry.after === null) unlinkSync(entry.path);
  else renameSync(entry.tmp, entry.path);
}

function clean(entry) {
  if (entry.tmp) rmSync(entry.tmp, { force: true });
}

// Keep the previous state until verification and any paired operation finish.
export function apply(entries, save, finish) {
  const changes = entries.filter(e => !equal(e.before, e.after));
  const done = [];
  let cancel;
  try {
    for (const entry of changes) stage(entry, entry.expected);
    for (const entry of entries) assertUnchanged(entry);
    cancel = save();
    for (const entry of changes) {
      publish(entry);
      done.push(entry);
    }
    for (const entry of entries) {
      if (!equal(snapshot(entry.path), entry.after)) throw new Error(`Verification failed: ${entry.path}`);
    }
    finish();
  } catch (error) {
    for (const { path, before, after } of done.reverse()) {
      const undo = { path, before: after, after: before };
      try {
        stage(undo);
        publish(undo);
      } finally {
        clean(undo);
      }
    }
    cancel?.();
    throw error;
  } finally {
    for (const entry of changes) clean(entry);
  }
}
