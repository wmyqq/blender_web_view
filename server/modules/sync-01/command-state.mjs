/** Isolated SYNC-01 protocol. Inject a transactional commit and read-only preview. */
import {createHash} from 'node:crypto';

const counter = x => Number.isSafeInteger(x) && x >= 0;
const ident = x => typeof x === 'string' && /^[\w.:-]{1,128}$/.test(x);
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const clone = x => structuredClone(x);
const allowed = new Set(['v','kind','session','generation','id','baseRev','phase','op','target','args','gestureId','seq']);

function canonical(x, depth = 0) {
  if (depth > 40) throw TypeError('JSON nesting limit');
  if (x === null || typeof x === 'string' || typeof x === 'boolean' ||
      (typeof x === 'number' && Number.isFinite(x))) return JSON.stringify(x);
  if (Array.isArray(x) && Object.keys(x).length === x.length)
    return '[' + Array.from(x, y => canonical(y, depth + 1)).join(',') + ']';
  if (record(x)) return '{' + Object.keys(x).sort().map(k =>
    JSON.stringify(k) + ':' + canonical(x[k], depth + 1)).join(',') + '}';
  throw TypeError('Expected a JSON value');
}

function snapshotReply(value) {
  const json = canonical(value);
  if (Buffer.byteLength(json) > 64 * 1024) throw RangeError('Reply payload larger than 64 KiB');
  return JSON.parse(json);
}

function decode(x) {
  if (!record(x) || !Object.keys(x).every(k => allowed.has(k)) || x.v !== 2 ||
      x.kind !== 'command' || !ident(x.id) || !ident(x.session) || !ident(x.op) ||
      !counter(x.baseRev) || !counter(x.generation) || !record(x.args) ||
      !(x.target === undefined || record(x.target))) throw TypeError('Invalid envelope');
  if (x.phase === 'preview') {
    if (!ident(x.gestureId) || !counter(x.seq)) throw TypeError('Invalid preview envelope');
  } else if (x.phase !== 'commit' || x.gestureId !== undefined || x.seq !== undefined) {
    throw TypeError('Invalid commit envelope');
  }
  if (x.target?.topologyRev !== undefined && (!ident(x.target.mesh) || !counter(x.target.topologyRev)))
    throw TypeError('Invalid mesh topology reference');
  const key = canonical(x);
  if (Buffer.byteLength(key) > 256 * 1024) throw RangeError('Command larger than 256 KiB');
  return [JSON.parse(key), createHash('sha256').update(key).digest('hex')];
}

const messages = {
  INVALID_COMMAND: '命令格式无效。', SESSION_MISMATCH: '命令不属于当前会话。',
  STALE_GENERATION: '会话世代已过期，请重新同步。', ID_REUSE: '命令 ID 已用于不同请求。',
  REV_CONFLICT: '文档版本不同，请重新同步。', STALE_TOPOLOGY: '网格拓扑已改变，请重新选择。',
  STALE_PREVIEW: '预览序号不再有效。', APPLY_FAILED: '命令未能完成。',
  COMMAND_LIMIT: '会话命令容量已满，请建立新世代。',
  QUEUE_FULL: '暂有其他命令在处理，请稍后重试。'
};

export function createCommandState({session, generation, rev: initialRev = 0,
  commit, preview, topologyRev, maxIds = 4096, maxPending = 64} = {}) {
  if (!ident(session) || !counter(generation) || !counter(initialRev) ||
      typeof commit !== 'function' || typeof preview !== 'function' ||
      (topologyRev !== undefined && typeof topologyRev !== 'function') ||
      !counter(maxIds) || maxIds === 0 || !counter(maxPending) || maxPending === 0)
    throw TypeError('Invalid command state options');
  let rev = initialRev, tail = Promise.resolve(), pending = 0;
  const commits = new Map(), previews = new Map();
  const error = (id, code, recoverable = true) =>
    ({v:2, kind:'error', session, generation, id, rev, code, recoverable, message:messages[code]});

  async function handle(c, key) {
    if (c.session !== session) return error(c.id, 'SESSION_MISMATCH');
    if (c.generation !== generation) return error(c.id, 'STALE_GENERATION');
    const writing = c.phase === 'commit';
    if (writing && commits.has(c.id)) {
      const prior = commits.get(c.id);
      return prior.key === key ? clone(prior.result) : error(c.id, 'ID_REUSE', false);
    }
    if (c.baseRev !== rev) return error(c.id, 'REV_CONFLICT');
    if (c.target?.topologyRev !== undefined &&
        (!topologyRev || await topologyRev(c.target.mesh) !== c.target.topologyRev))
      return error(c.id, 'STALE_TOPOLOGY');
    if (!writing) {
      const priorSeq = previews.get(c.gestureId);
      if (priorSeq !== undefined && c.seq <= priorSeq) return error(c.id, 'STALE_PREVIEW');
      if (priorSeq === undefined && previews.size >= maxIds) return error(c.id, 'COMMAND_LIMIT');
      // Do not consume a preview sequence until the full result can be sent as JSON.
      const result = snapshotReply(await preview(c));
      previews.set(c.gestureId, c.seq);
      return {v:2,kind:'preview',session,generation,id:c.id,rev,gestureId:c.gestureId,seq:c.seq,result};
    }
    // Never discard committed IDs within a generation: their retries must not execute again.
    if (commits.size >= maxIds || rev === Number.MAX_SAFE_INTEGER) return error(c.id, 'COMMAND_LIMIT');
    let rawPatch;
    try {
      rawPatch = await commit(c);
    } catch {
      // Rejection means the adapter rolled back. Do not blindly re-execute the same ID.
      const result = error(c.id, 'APPLY_FAILED');
      commits.set(c.id, {key,result});
      return clone(result);
    }
    // A successful adapter commit stays successful even if its patch is unusable.
    // Advance the persistent revision once and require a fresh snapshot in that case.
    let patch = null, resyncRequired = false;
    try {
      patch = snapshotReply(rawPatch);
    } catch {
      resyncRequired = true;
    }
    const result = {v:2,kind:'ack',session,generation,id:c.id,fromRev:rev,rev:++rev,patch};
    if (resyncRequired) result.resyncRequired = true;
    previews.clear();
    commits.set(c.id, {key,result});
    return clone(result);
  }

  return {
    get revision() { return rev; },
    dispatch(raw) {
      // Bound accepted work without adding rejected requests to the queue.
      const requestId = ident(raw?.id) ? raw.id : null;
      if (pending >= maxPending) return Promise.resolve(error(requestId, 'QUEUE_FULL'));
      // Snapshot synchronously, before other code can mutate a queued request.
      let decoded;
      try { decoded = decode(raw); } catch {
        return Promise.resolve(error(requestId, 'INVALID_COMMAND', false));
      }
      const [c,key] = decoded;
      ++pending;
      const job = tail.then(() => handle(c,key)).catch(() => error(c.id, 'APPLY_FAILED'))
        .finally(() => { --pending; });
      tail = job.then(() => undefined);
      return job;
    }
  };
}
