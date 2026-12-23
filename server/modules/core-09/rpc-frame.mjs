import {Buffer, constants, isAscii} from 'node:buffer';

export const RPC_LABEL = '@@BLENDER_WEB@@';
export const RPC_START = 0x1e; // RFC 7464-style record separator; logs may surround the frame.
export const RPC_END = 0x1f;   // JSON produced by ensure_ascii=True escapes both separators.
export const DEFAULT_MAX_FRAME_BYTES = 64 * 1024 * 1024;

export class RpcFrameError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RpcFrameError';
    this.code = code;
  }
}

function bad(code, message) {
  throw new RpcFrameError(code, message);
}

function validateEnvelope(reply) {
  if (reply === null || typeof reply !== 'object' || Array.isArray(reply)) {
    bad('RPC_ENVELOPE', 'Reply is not an envelope');
  }
  const fields = Object.keys(reply);
  if (fields.length === 1 && Object.hasOwn(reply, 'ready') && reply.ready === true) {
    return reply;
  }
  if (fields.length !== 3 || !Object.hasOwn(reply, 'id') || !Number.isSafeInteger(reply.id) || reply.id < 1 ||
      !Object.hasOwn(reply, 'ok') || typeof reply.ok !== 'boolean') {
    bad('RPC_ENVELOPE', 'Reply has an invalid ID or status');
  }
  if (reply.ok ? !Object.hasOwn(reply, 'payload') : (!Object.hasOwn(reply, 'error') || typeof reply.error !== 'string')) {
    bad('RPC_ENVELOPE', 'Reply has no payload or error for its status');
  }
  return reply;
}

/**
 * Streaming decoder for LF + RS + label + 32-char lowercase hex nonce + ':'
 * + decimal ASCII payload byte count + ':' + ASCII JSON envelope + US + LF.
 *
 * The surrounding LFs are emitted by the writer, but not required by this
 * decoder: it explicitly tolerates native log bytes adjacent to the frame.
 * Feed raw stdout Buffer/Uint8Array chunks. onReply is called synchronously for
 * each validated reply. Stateful matching to the live worker's pending ID
 * map and one-time READY belongs in the consumer, before resolving any RPC.
 *
 * Native log bytes and other nonce tags are ignored. Once the exact tag for
 * this nonce is found, any malformed/truncated frame is fatal; push()/finish()
 * throw an RpcFrameError and the decoder must be discarded with that worker.
 */
export function createRpcFrameDecoder({nonce, maxFrameBytes = DEFAULT_MAX_FRAME_BYTES, onReply}) {
  if (typeof nonce !== 'string' || !/^[0-9a-f]{32}$/.test(nonce)) {
    throw new TypeError('nonce must be exactly 32 lowercase hexadecimal characters');
  }
  if (!Number.isSafeInteger(maxFrameBytes) || maxFrameBytes < 1 || maxFrameBytes > constants.MAX_LENGTH) {
    throw new RangeError('maxFrameBytes must be a positive Buffer length');
  }
  if (typeof onReply !== 'function') throw new TypeError('onReply must be a callback');

  const marker = Buffer.from(String.fromCharCode(RPC_START) + RPC_LABEL + nonce + ':', 'ascii');
  const maxDigits = String(maxFrameBytes).length;
  let stage = 'SCAN';
  let suffix = Buffer.alloc(0);
  let declared = 0;
  let digits = 0;
  let firstZero = false;
  let body = null;
  let used = 0;
  let failed = null;
  let ended = false;

  function reset() {
    stage = 'SCAN';
    declared = 0;
    digits = 0;
    firstZero = false;
    body = null;
    used = 0;
  }

  function parseBody() {
    if (!isAscii(body)) bad('RPC_ASCII', 'Reply contains non-ASCII bytes');
    const json = body.toString('ascii');
    if (/[\x00-\x1f\x7f]/.test(json)) bad('RPC_ASCII', 'Reply contains unescaped control bytes');
    let reply;
    try {reply = JSON.parse(json);}
    catch {bad('RPC_JSON', 'Reply is not valid JSON');}
    return validateEnvelope(reply);
  }

  function push(chunk) {
    if (failed) throw failed;
    if (ended) bad('RPC_CLOSED', 'Decoder has already finished');
    if (!(chunk instanceof Uint8Array)) throw new TypeError('stdout chunks must be byte arrays');
    let bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    let at = 0;
    try {
      while (at < bytes.length) {
        if (stage === 'SCAN') {
          if (suffix.length) {
            bytes = Buffer.concat([suffix, bytes.subarray(at)]);
            suffix = Buffer.alloc(0);
            at = 0;
          }
          const start = bytes.indexOf(marker, at);
          if (start === -1) {
            // Never keep an arbitrary logging line or its original allocation.
            suffix = Buffer.from(bytes.subarray(Math.max(at, bytes.length - marker.length + 1)));
            break;
          }
          at = start + marker.length;
          stage = 'LENGTH';
        } else if (stage === 'LENGTH') {
          const char = bytes[at++];
          if (char === 0x3a) {
            if (!digits || declared === 0) bad('RPC_LENGTH', 'Reply byte count must be positive');
            body = Buffer.allocUnsafe(declared);
            stage = 'BODY';
          } else {
            const digit = char - 0x30;
            if (digit < 0 || digit > 9 || firstZero || ++digits > maxDigits) bad('RPC_LENGTH', 'Invalid reply byte count');
            if (digits === 1) firstZero = digit === 0;
            declared = declared * 10 + digit;
            if (declared > maxFrameBytes) bad('RPC_LENGTH', 'Reply exceeds the frame byte limit');
          }
        } else if (stage === 'BODY') {
          const count = Math.min(declared - used, bytes.length - at);
          const part = bytes.subarray(at, at + count);
          if (part.includes(RPC_START) || part.includes(RPC_END)) bad('RPC_END', 'Reply ended before its declared byte count');
          part.copy(body, used);
          used += count;
          at += count;
          if (used === declared) stage = 'END';
        } else {
          if (bytes[at++] !== RPC_END) bad('RPC_END', 'Missing reply terminator at its declared byte count');
          const reply = parseBody();
          reset();
          onReply(reply);
        }
      }
    } catch (error) {
      failed = error;
      suffix = Buffer.alloc(0);
      reset();
      throw error;
    }
  }

  function finish() {
    if (failed) throw failed;
    if (ended) return;
    ended = true;
    suffix = Buffer.alloc(0);
    if (stage !== 'SCAN') {
      failed = new RpcFrameError('RPC_EOF', 'stdout closed before the reply frame was complete');
      reset();
      throw failed;
    }
  }

  return {push, finish};
}
