/** Isolated SYNC-04 scene and receipt coordinator. These are local calls, not network frames. */
const counter = n => Number.isSafeInteger(n) && n >= 0;
const identifier = x => typeof x === 'string' && x.length > 0 && x.length <= 128;

const result = (status, reason) => reason ? {status,reason} : {status};
const ignored = reason => result('ignored',reason);

function synchronous(value) {
  if (value === undefined || (value && typeof value.then === 'function')) {
    // The adapters are synchronous, but contain a rejected promise if an
    // integration mistakenly makes one async.
    if (value && typeof value.then === 'function') void Promise.resolve(value).catch(()=>{});
    throw new TypeError('Expected a synchronous adapter result');
  }
  return value;
}

/**
 * validateResource(value, descriptor) returns owned/validated data or throws.
 * buildScene({manifest,resources,previous}) returns a complete scene or throws.
 * Both adapters are synchronous. A patch may read, never mutate, previous;
 * a snapshot always receives previous=null. Readers also treat active scenes
 * as read-only. Packet/aggregate byte budgets belong to the caller/decoder.
 */
export function createSceneSync({session,validateResource,buildScene,
  maxResources = 512,maxPendingCommands = 256} = {}) {
  if (!identifier(session) || typeof validateResource !== 'function' || typeof buildScene !== 'function' ||
      !counter(maxResources) || maxResources === 0 ||
      !counter(maxPendingCommands) || maxPendingCommands === 0)
    throw new TypeError('Invalid scene sync options');

  let active=null, staged=null, generation=null, newestRev=null, connection=null, serial=0;
  let needsSnapshot=true;
  // Only unresolved IDs, for authoritative receipt lookup. No command payloads,
  // send callback, automatic retries or second edit queue are kept here.
  const pending = new Set();

  const onConnection = channel => connection !== null && channel === connection;
  const current = (channel,event) => onConnection(channel) &&
    event?.session === session && event?.generation === generation;

  function needSnapshot(reason) {
    staged=null;
    needsSnapshot=true;
    return result('resync',reason);
  }

  function connect(hello) {
    if (hello?.session !== session || !counter(hello.generation) || !counter(hello.rev))
      return ignored('invalid-hello');
    if (generation !== null && (hello.generation < generation ||
        (hello.generation === generation && hello.rev < newestRev)))
      return ignored('stale-hello');
    const changed=hello.generation !== generation;
    if (changed) {
      pending.clear();
      needsSnapshot=true;
    }
    generation=hello.generation;
    newestRev=hello.rev;
    connection=++serial;
    staged=null;
    const status=needsSnapshot || active?.generation !== generation ? 'resync'
      : active.rev === hello.rev ? 'ready' : 'resume';
    return {status,connection,pendingIds:[...pending]};
  }

  function disconnect(channel) {
    if (!onConnection(channel)) return false;
    connection=null;
    staged=null;
    return true;
  }

  function publishIfComplete() {
    if (staged.resources.size !== staged.descriptors.size) return result('awaiting-resources');
    const {manifest,resources}=staged;
    const previous=manifest.kind === 'patch' ? active : null;
    let scene;
    try {
      scene=synchronous(buildScene({manifest,resources,previous}));
    } catch {
      return needSnapshot('scene-build-failed');
    }
    active=Object.freeze({session,generation,rev:manifest.rev,scene});
    newestRev=Math.max(newestRev,manifest.rev);
    staged=null;
    needsSnapshot=false;
    return result('swapped');
  }

  function stage(channel, proposal) {
    if (!current(channel,proposal)) return ignored('stale-event');
    const {rev,fromRev,kind}=proposal;
    if (!counter(rev) || (kind !== 'snapshot' && kind !== 'patch')) return needSnapshot('invalid-manifest');
    const currentRev=active?.generation === generation ? active.rev : null;
    if ((currentRev !== null && (rev < currentRev ||
        (rev === currentRev && !(needsSnapshot && kind === 'snapshot')))) ||
        (staged && rev <= staged.manifest.rev))
      return ignored('stale-or-duplicate-revision');
    // A snapshot must catch up to the authoritative revision hint, while
    // contiguous patches can bridge the gap from the visible older scene.
    if (kind === 'snapshot' && rev < newestRev) return ignored('old-snapshot');
    if (kind === 'patch') {
      if (needsSnapshot || currentRev === null) return needSnapshot('snapshot-required');
      if (!counter(fromRev) || fromRev !== currentRev || rev !== fromRev + 1)
        return needSnapshot('revision-gap');
    }
    if (!Array.isArray(proposal.resources) || proposal.resources.length > maxResources)
      return needSnapshot('invalid-resource-list');
    let manifest, descriptors;
    try {
      manifest=structuredClone(proposal);
      descriptors=new Map();
      for (const descriptor of manifest.resources) {
        if (!identifier(descriptor?.id) || Array.isArray(descriptor) || descriptors.has(descriptor.id))
          return needSnapshot('invalid-resource-list');
        descriptors.set(descriptor.id,descriptor);
      }
    } catch {
      return needSnapshot('invalid-manifest');
    }
    staged={manifest,descriptors,resources:new Map()};
    return publishIfComplete();
  }

  function receive(channel, item) {
    if (!current(channel,item)) return ignored('stale-event');
    if (!staged || item.rev !== staged.manifest.rev || !staged.descriptors.has(item.id))
      return ignored('unexpected-resource');
    if (staged.resources.has(item.id)) return ignored('duplicate-resource');
    try {
      const value=synchronous(validateResource(item.value,staged.descriptors.get(item.id)));
      staged.resources.set(item.id,value);
    } catch {
      return needSnapshot('invalid-resource');
    }
    return publishIfComplete();
  }

  function rememberCommit(channel, command) {
    if (!current(channel,command) || !identifier(command.id) || pending.has(command.id) ||
        pending.size >= maxPendingCommands) return false;
    pending.add(command.id);
    return true;
  }

  // The caller supplies the terminal, authoritative receipt. A transfer retry
  // or absence from a lookup is not a terminal receipt and must not call this.
  function confirmReceipt(channel, receipt) {
    if (!current(channel,receipt) || (receipt.kind !== 'ack' && receipt.kind !== 'error')) return false;
    return pending.delete(receipt.id);
  }

  return {connect,disconnect,getActive:()=>active,stage,receive,rememberCommit,confirmReceipt};
}
