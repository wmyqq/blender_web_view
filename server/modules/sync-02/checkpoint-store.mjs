/** Isolated SYNC-02 checkpoint store for one document, one writer and a private local directory. */
import {createHash, randomUUID} from 'node:crypto';
import * as nativeFs from 'node:fs/promises';
import path from 'node:path';

const manifestName = 'confirmed.json';
const isRevision = value => Number.isSafeInteger(value) && value >= 0;
const filenamePattern = /^checkpoint-(0|[1-9][0-9]*)-[a-f0-9-]{36}\.blend$/;
const shaPattern = /^[a-f0-9]{64}$/;
function checkpointError(code, message, cause) {
  return Object.assign(new Error(message, {cause}), {code});
}

async function withFile(fs, pathname, flags, fn) {
  const file = await fs.open(pathname, flags, 0o600);
  try {
    return await fn(file);
  } finally {
    await file.close();
  }
}

const syncDirectory = (fs, directory) => withFile(fs, directory, 'r', file => file.sync());

async function ensureDirectory(fs, directory) {
  const created = await fs.mkdir(directory, {recursive:true});
  // If this call created the workspace, persist its parents as well as the
  // directory entries that will be persisted by publication.
  if (created !== undefined) {
    const boundary = path.dirname(created);
    for (let parent = path.dirname(directory); ; parent = path.dirname(parent)) {
      await syncDirectory(fs, parent);
      if (parent === boundary) break;
    }
  }
}

async function requireRegularFile(fs, pathname, exclusive = false) {
  const info = await fs.lstat(pathname);
  if (!info.isFile() || !Number.isSafeInteger(info.size) || info.size <= 0 ||
      (exclusive && info.nlink !== 1))
    throw checkpointError('INVALID_CHECKPOINT', 'Expected a nonempty regular checkpoint file');
  return info;
}

async function fileSignature(fs, pathname, {sync = false, exclusive = false} = {}) {
  await requireRegularFile(fs, pathname, exclusive);
  return withFile(fs, pathname, 'r', async file => {
    const info = await file.stat();
    const hash = createHash('sha256');
    let size = 0;
    for await (const chunk of file.createReadStream({autoClose:false})) {
      hash.update(chunk);
      size += chunk.length;
    }
    if (size !== info.size)
      throw checkpointError('INVALID_CHECKPOINT', 'Checkpoint file changed during inspection');
    if (sync) await file.sync();
    return {size,sha256:hash.digest('hex')};
  });
}

async function readConfirmed(fs, directory) {
  const manifestPath = path.join(directory, manifestName);
  let stat;
  try {
    stat = await fs.lstat(manifestPath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  let data;
  try {
    if (!stat.isFile() || stat.size === 0 || stat.size > 4096)
      throw new Error('Invalid manifest file');
    data = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
    const nameMatch = typeof data?.file === 'string' && filenamePattern.exec(data.file);
    if (data?.schema !== 1 || !isRevision(data.revision) || !nameMatch ||
        nameMatch[1] !== String(data.revision) || !isRevision(data.size) || data.size === 0 ||
        typeof data.sha256 !== 'string' || !shaPattern.test(data.sha256))
      throw new Error('Invalid manifest fields');
    const actual = await fileSignature(fs, path.join(directory, data.file));
    if (actual.size !== data.size || actual.sha256 !== data.sha256)
      throw new Error('Confirmed checkpoint bytes do not match the manifest');
  } catch (cause) {
    throw checkpointError('CORRUPT_CHECKPOINT', 'Cannot recover the confirmed checkpoint', cause);
  }
  return data;
}

/**
 * One caller-owned writer instance per directory. The filesystem must support
 * atomic same-directory rename, hard links and directory fsync.
 *
 * writeBlend(stagedPath) replaces the reserved empty file with a native .blend
 * and must finish writing before resolving. It is a trusted adapter, accepts
 * only the given output path and throws on save failure. The optional trusted
 * validateBlend(stagedPath) may reopen it and check Blender/external resources;
 * false or rejection fails publication. Reads must treat returned paths as
 * immutable. No history pruning or adoption of orphan files is performed.
 */
export async function openCheckpointStore({directory, validateBlend, fs = nativeFs} = {}) {
  if (typeof directory !== 'string' || directory.length === 0 ||
      (validateBlend !== undefined && typeof validateBlend !== 'function'))
    throw new TypeError('Invalid checkpoint store options');
  directory = path.resolve(directory);
  await ensureDirectory(fs, directory);
  directory = await fs.realpath(directory);
  let confirmed = await readConfirmed(fs, directory);
  // A reopen can reconcile an earlier post-rename sync error in this process.
  if (confirmed) await syncDirectory(fs, directory);
  let uncertain = null;
  let tail = Promise.resolve();

  function getConfirmed() {
    if (uncertain) throw uncertain;
    if (!confirmed) return null;
    const {revision,file,size,sha256} = confirmed;
    return {revision,path:path.join(directory,file),size,sha256};
  }

  async function install(expectedRevision, writeBlend) {
    if (uncertain) throw uncertain;
    const current = confirmed?.revision ?? null;
    if (expectedRevision !== current)
      throw checkpointError('REV_CONFLICT', 'Checkpoint revision is not current');
    if (current === Number.MAX_SAFE_INTEGER)
      throw checkpointError('REV_LIMIT', 'Checkpoint revision limit reached');

    const revision = current === null ? 0 : current + 1;
    const nonce = randomUUID();
    const staged = path.join(directory, `.pending-${nonce}.blend`);
    const stagedManifest = path.join(directory, `.manifest-${nonce}.tmp`);
    const file = `checkpoint-${revision}-${nonce}.blend`;
    const target = path.join(directory, file);
    let stageOwned = false, manifestOwned = false, linked = false, published = false;
    try {
      await withFile(fs, staged, 'wx', () => { stageOwned = true; });
      await writeBlend(staged);
      await requireRegularFile(fs, staged, true);
      if (validateBlend && await validateBlend(staged) === false)
        throw checkpointError('INVALID_CHECKPOINT', 'Native checkpoint validation failed');
      const signature = await fileSignature(fs, staged, {sync:true,exclusive:true});
      await fs.link(staged, target);
      linked = true;
      await fs.unlink(staged);
      const entry = {schema:1,revision,file,...signature};
      await withFile(fs, stagedManifest, 'wx', async handle => {
        manifestOwned = true;
        await handle.writeFile(JSON.stringify(entry) + '\n');
        await handle.sync();
      });
      await syncDirectory(fs, directory);
      // This rename is the only point at which a new revision becomes visible.
      await fs.rename(stagedManifest, path.join(directory, manifestName));
      published = true;
      try {
        await syncDirectory(fs, directory);
      } catch (cause) {
        // It is no longer safe to promise rollback. Do not acknowledge success
        // or remove the now-referenced blob. A reopen reconciles disk state.
        uncertain = checkpointError('PUBLISH_UNCERTAIN', 'Manifest changed; reopen the store to verify it', cause);
        throw uncertain;
      }
      confirmed = entry;
      return getConfirmed();
    } finally {
      const scratch = [];
      if (stageOwned) scratch.push(staged, staged + '1');
      if (manifestOwned && !published) scratch.push(stagedManifest);
      if (linked && !published) scratch.push(target);
      // A process crash or failed cleanup may leave unreachable files. Reopen
      // reads only confirmed.json, never guesses a revision from a filename.
      for (const unused of scratch) {
        try { await fs.unlink(unused); } catch { /* cleanup cannot change the result */ }
      }
    }
  }

  return {
    getConfirmed,
    publish({expectedRevision,writeBlend} = {}) {
      if ((expectedRevision !== null && !isRevision(expectedRevision)) || typeof writeBlend !== 'function')
        return Promise.reject(new TypeError('Invalid checkpoint publication'));
      const job = tail.then(() => install(expectedRevision,writeBlend));
      tail = job.catch(() => {});
      return job;
    }
  };
}
