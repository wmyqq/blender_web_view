import { applyBlenderWorldMatrix } from '../view-03/geometry-adapter.mjs';

const IDENTITY_FIELDS = ['sourceId', 'documentRevision', 'parameterIdentity'];
const IDENTITY_MATRIX = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function record(value) {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function frameNumber(value) {
  return Number.isInteger(value) && value >= -(2 ** 31) && value < 2 ** 31;
}

function identifier(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 1024;
}

function documentSnapshot(input) {
  if (!record(input)) throw new TypeError('Expected a playback document');
  const { sourceId, documentRevision, parameterIdentity, startFrame, endFrame, fps } = input;
  if (!identifier(sourceId) || !identifier(parameterIdentity) ||
      !Number.isSafeInteger(documentRevision) || documentRevision < 0) {
    throw new TypeError('Expected source, document revision and parameter identity');
  }
  if (!frameNumber(startFrame) || !frameNumber(endFrame) || startFrame > endFrame) {
    throw new RangeError('Expected a valid inclusive playback frame range');
  }
  if (!Number.isFinite(fps) || fps <= 0 || 1000 / fps > 2 ** 31 - 1) {
    throw new RangeError('Expected a positive, schedulable playback rate');
  }
  const document = { sourceId, documentRevision, parameterIdentity, startFrame, endFrame, fps };
  if (input.objectIds !== undefined) {
    if (!Array.isArray(input.objectIds) || input.objectIds.length === 0) {
      throw new TypeError('Expected nonempty playback object IDs');
    }
    const ids = Array.from({ length: input.objectIds.length }, (_, index) => input.objectIds[index]);
    if (!ids.every(identifier) || new Set(ids).size !== ids.length) {
      throw new TypeError('Expected distinct playback object IDs');
    }
    document.objectIds = Object.freeze(ids);
  }
  return Object.freeze(document);
}

function matrixSnapshot(values) {
  if (!Array.isArray(values) || values.length !== 16) {
    throw new TypeError('Expected 16 column-major matrix values');
  }
  const matrix = Array.from({ length: 16 }, (_, index) => values[index]);
  if (!matrix.every(Number.isFinite) || matrix[3] !== 0 || matrix[7] !== 0 ||
      matrix[11] !== 0 || matrix[15] !== 1) {
    throw new TypeError('Expected a finite affine Blender world matrix');
  }
  return Object.freeze(matrix);
}

function matrixMap(matrices) {
  if (!record(matrices)) throw new TypeError('Expected a named world matrix map');
  const entries = Object.entries(matrices);
  if (entries.length === 0) throw new TypeError('Expected at least one evaluated world matrix');
  return Object.freeze(Object.fromEntries(entries.map(([name, matrix]) => {
    if (!identifier(name)) throw new TypeError('Expected a valid world matrix object ID');
    return [name, matrixSnapshot(matrix)];
  })));
}

function frameResponse(reply, ticket, expectedIds) {
  if (!record(reply) || reply.requestId !== ticket.requestId || reply.frame !== ticket.frame ||
      !IDENTITY_FIELDS.every(key => reply[key] === ticket[key])) {
    throw new TypeError('Frame response does not match the current request');
  }
  const matrices = matrixMap(reply.matrices);
  if (expectedIds && (Object.keys(matrices).length !== expectedIds.length ||
      !expectedIds.every(id => Object.hasOwn(matrices, id)))) {
    throw new TypeError('Evaluated matrices do not match the active playback object IDs');
  }
  return matrices;
}

function idle(document = null) {
  return { document, requestedFrame: null, evaluatedFrame: null, matrices: null,
    playing: false, status: 'idle', error: null };
}

/**
 * Viewer-only timeline controller. requestFrame must echo the document
 * identities, requestId and frame and supply a named map of column-major
 * Blender world matrices. It must not modify the editable scene. Supply the
 * native ready objectIds to setDocument to enforce exact pose membership.
 *
 * Resume/seek/pause fence late replies locally, even if the underlying service
 * cannot abort native work. Playback delays one tick after each applied frame;
 * no wall-clock catch-up or claim about backend evaluation throughput.
 */
export function createPhysicsPlayback({
  requestFrame,
  setTimer = (callback, delay) => globalThis.setTimeout(callback, delay),
  clearTimer = handle => globalThis.clearTimeout(handle),
} = {}) {
  if ([requestFrame, setTimer, clearTimer].some(callback => typeof callback !== 'function')) {
    throw new TypeError('Playback needs a frame service and timer functions');
  }

  let state = Object.freeze(idle());
  let pending = null;
  let timer = null;
  let sequence = 0;
  let disposed = false;
  const listeners = new Set();

  function publish(patch) {
    const next = Object.freeze({ ...state, ...patch });
    state = next;
    for (const listener of [...listeners]) {
      // A subscriber may pause/seek/replace the document. Do not deliver an
      // older event to later listeners after that newer event is emitted.
      if (state !== next) break;
      if (!listeners.has(listener)) continue;
      try { listener(next); } catch { /* Subscribers cannot change playback outcomes by throwing. */ }
    }
    return next;
  }

  function clearScheduled() {
    const current = timer;
    timer = null;
    if (current?.scheduled) {
      // The token check also fences a callback already queued during clear.
      try { clearTimer(current.handle); } catch { /* Remains logically cancelled. */ }
    }
  }

  function isCurrent(ticket) {
    return !disposed && pending === ticket;
  }

  function scheduleNext() {
    if (disposed || pending || timer || !state.playing || state.evaluatedFrame === null ||
        state.evaluatedFrame >= state.document.endFrame) return;
    const token = { scheduled: false, handle: undefined };
    const frame = state.evaluatedFrame + 1;
    timer = token;
    try {
      token.handle = setTimer(() => {
        if (timer !== token) return;
        timer = null;
        if (state.playing) void seek(frame);
      }, Math.max(1, 1000 / state.document.fps));
      token.scheduled = true;
    } catch {
      if (timer === token) {
        timer = null;
        publish({ playing: false, status: 'error', error: 'Could not schedule frame playback' });
      }
    }
  }

  function setDocument(input) {
    if (disposed) throw new Error('Playback controller is disposed');
    const document = documentSnapshot(input);
    pending = null;
    clearScheduled();
    publish(idle(document));
  }

  async function seek(frame) {
    if (disposed) throw new Error('Playback controller is disposed');
    const document = state.document;
    if (!document || !frameNumber(frame) || frame < document.startFrame || frame > document.endFrame) {
      throw new RangeError('Requested frame is outside the active document range');
    }
    if (sequence === Number.MAX_SAFE_INTEGER) throw new RangeError('Playback request IDs exhausted');
    clearScheduled();
    const ticket = Object.freeze({
      ...Object.fromEntries(IDENTITY_FIELDS.map(key => [key, document[key]])),
      frame,
      requestId: ++sequence,
    });
    pending = ticket;
    publish({ requestedFrame: frame, status: 'loading', error: null });
    if (!isCurrent(ticket)) return false;

    let matrices;
    try {
      const reply = await requestFrame(ticket);
      if (!isCurrent(ticket)) return false;
      matrices = frameResponse(reply, ticket, document.objectIds);
    } catch (error) {
      if (!isCurrent(ticket)) return false;
      pending = null;
      publish({ playing: false, status: 'error',
        error: error instanceof TypeError ? error.message : 'Frame evaluation failed' });
      return false;
    }
    if (!isCurrent(ticket)) return false;
    pending = null;
    const next = publish({ evaluatedFrame: frame, matrices,
      playing: state.playing && frame < document.endFrame, status: 'ready', error: null });
    if (next === state) scheduleNext();
    return true;
  }

  function play() {
    const document = state.document;
    if (disposed || !document || state.playing) return false;
    const target = state.requestedFrame ?? document.startFrame;
    const settled = state.requestedFrame === state.evaluatedFrame &&
      state.evaluatedFrame !== null && state.status === 'ready';
    if (settled && state.evaluatedFrame === document.endFrame) return false;
    const next = publish({ playing: true });
    if (next === state && !pending) {
      if (settled) scheduleNext();
      else void seek(target);
    }
    return true;
  }

  function pause() {
    if (disposed || (!state.playing && !pending && !timer)) return false;
    pending = null;
    clearScheduled();
    publish({ playing: false,
      ...(state.status === 'loading' ? {
        status: state.evaluatedFrame === null ? 'idle' : 'ready', error: null,
      } : {}),
    });
    return true;
  }

  function subscribe(listener) {
    if (disposed) throw new Error('Playback controller is disposed');
    if (typeof listener !== 'function') throw new TypeError('Expected a playback subscriber');
    listeners.add(listener);
    try { listener(state); } catch (error) {
      listeners.delete(listener);
      throw error;
    }
    return () => listeners.delete(listener);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    pending = null;
    clearScheduled();
    listeners.clear();
    state = Object.freeze(idle());
  }

  return Object.freeze({ setDocument, seek, play, pause, getState: () => state, subscribe, dispose });
}

/**
 * Apply a complete pose to caller-owned Three preview clones under an
 * identity-world root. Never pass editable scene objects as preview targets.
 * Validate coverage, ownership and all matrices before changing any target.
 */
export function applyWorldPose(root, objects, matrices) {
  const validated = matrixMap(matrices);
  if (!root?.isObject3D || !(objects instanceof Map) || Object.keys(validated).length !== objects.size) {
    throw new TypeError('Expected a preview root and an exact object map for the pose');
  }
  const preview = new Set();
  for (const [name, target] of objects) {
    if (!identifier(name) || !Object.hasOwn(validated, name) || !target?.isObject3D ||
        target.parent !== root || preview.has(target)) {
      throw new TypeError('Each pose matrix needs a distinct direct child of the preview root');
    }
    preview.add(target);
  }
  root.updateWorldMatrix(true, false);
  if (!IDENTITY_MATRIX.every((component, index) => root.matrixWorld.elements[index] === component)) {
    throw new TypeError('Preview root must have an identity world transform');
  }
  for (const [name, target] of objects) applyBlenderWorldMatrix(target, validated[name]);
}
