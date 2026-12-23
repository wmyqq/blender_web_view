import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {test} from 'node:test';
import {
  createRpcFrameDecoder, DEFAULT_MAX_FRAME_BYTES, RpcFrameError, RPC_LABEL, RPC_START, RPC_END,
} from '../../../server/modules/core-09/rpc-frame.mjs';

const nonce = '1f'.repeat(16);
const foreign = 'e4'.repeat(16);
const start = String.fromCharCode(RPC_START);
const end = String.fromCharCode(RPC_END);
const ascii = text => Buffer.from(text, 'ascii');
const success = {id: 12, ok: true, payload: {mesh: null}};
const rejection = {id: 13, ok: false, error: 'invalid edit'};
const ready = {ready: true};
const concat = (...chunks) => Buffer.concat(chunks.map(c => typeof c === 'string' ? ascii(c) : c));
function frame(body, {key = nonce, len = Buffer.byteLength(body, 'ascii'), suffix = end} = {}) {
  return concat(start, RPC_LABEL, key, ':', String(len), ':', body, suffix);
}
const reply = (envelope, options) => frame(JSON.stringify(envelope), options);
function collect(options = {}) {
  const seen = [];
  const decoder = createRpcFrameDecoder({nonce, onReply: payload => seen.push(payload), ...options});
  return {seen, ...decoder};
}
const hasCode = code => error => error instanceof RpcFrameError && error.code === code;

test('raw stdout framing ignores documented pre/suffix logs on the same line', () => {
  const d = collect();
  // The original failure had no newline from native C stdout before the reply.
  d.push(concat('Read blend: "/scene.blend"', reply(ready), 'Blender C log tail\r\n',
    'Info: rewind finished', reply(success), 'trailing progress\r\n\n', reply(rejection), '\n'));
  d.finish();
  assert.deepEqual(d.seen, [ready, success, rejection]);
});

test('each byte may split a marker, count, escaped JSON string or trailer', () => {
  const d = collect();
  const received = {
    id: 1, ok: true, payload: {name: '顶点组', literal: '\x1e'+RPC_LABEL+nonce+':\x1f', newline: '\n'},
  };
  const json = '{"id":1,"ok":true,"payload":{"name":"\\u9876\\u70b9\\u7ec4","literal":"\\u001e'
    + RPC_LABEL + nonce + ':\\u001f","newline":"\\n"}}';
  const stream = concat('pre\n\r', frame(json), 'tail\r\n', reply(ready), '\r\n');
  for (const byte of stream) d.push(Uint8Array.of(byte));
  d.finish();
  d.finish();
  assert.deepEqual(d.seen, [received, ready]);
  assert.throws(() => d.push(Buffer.alloc(0)), hasCode('RPC_CLOSED'));
});

test('logs, old prefixes and malformed foreign nonce frames do not resolve a reply', () => {
  const d = collect();
  d.push(concat(
    'Info: @@BLENDER_WEB@@{"ready":true}\n', start+RPC_LABEL+foreign+':bad:{',
    '{ "id": 12, "ok": true, "payload": "not a protocol reply" }\n',
    'partial log: '+start+RPC_LABEL+nonce.slice(0, 22),
    reply(success), '\n',
  ));
  d.finish();
  assert.deepEqual(d.seen, [success]);
});

test('single large log allocation is discarded and a suffix split remains readable', () => {
  const d = collect();
  const prefix = ascii(start + RPC_LABEL + nonce + ':');
  d.push(concat(Buffer.alloc(128 * 1024, 0x61), prefix.subarray(0, -1)));
  d.push(reply(success).subarray(prefix.length - 1));
  d.finish();
  assert.deepEqual(d.seen, [success]);
  assert.equal(DEFAULT_MAX_FRAME_BYTES, 64 * 1024 * 1024);
});

test('configured length cap is exact, invalid counts fail before allocation', () => {
  const payload = JSON.stringify(success);
  const d = collect({maxFrameBytes: payload.length});
  d.push(frame(payload));
  assert.deepEqual(d.seen, [success]);
  for (const len of ['0', '01', '', '-1', '+1', '1.0', '1e2', String(payload.length + 1), '999999999999999999999']) {
    const invalid = collect({maxFrameBytes: payload.length});
    assert.throws(() => invalid.push(frame(payload, {len})), hasCode('RPC_LENGTH'), 'length '+len);
    assert.equal(invalid.seen.length, 0);
  }
});

test('log insertion inside an otherwise valid JSON string cannot alter delivered data', () => {
  const expected = '{"id":3,"ok":true,"payload":"original"}';
  for (const changed of [
    '{"id":3,"ok":true,"payload":"log original"}',
    '{"id":3,"ok":true,"payload":"orig"}',
  ]) {
    assert.doesNotThrow(() => JSON.parse(changed));
    const d = collect();
    assert.throws(() => d.push(frame(changed, {len: expected.length})), hasCode('RPC_END'));
    assert.deepEqual(d.seen, []);
    // The caller cannot resurrect this generation by passing a later good frame.
    assert.throws(() => d.push(reply(success)), hasCode('RPC_END'));
    assert.throws(() => d.finish(), hasCode('RPC_END'));
  }
});

test('bad suffix and truncated frames are fatal; an incomplete ordinary log is not', () => {
  const wrongEnd = collect();
  assert.throws(() => wrongEnd.push(reply(ready, {suffix: '\n'})), hasCode('RPC_END'));
  for (const fragment of [
    ascii(start+RPC_LABEL+nonce+':'),
    ascii(start+RPC_LABEL+nonce+':23:'),
    reply(ready).subarray(0, -1),
  ]) {
    const d = collect();
    d.push(fragment);
    assert.throws(() => d.finish(), hasCode('RPC_EOF'));
    assert.deepEqual(d.seen, []);
  }
  const d = collect();
  d.push(ascii('Unfinished native log without newline or frame'));
  d.finish();
  assert.deepEqual(d.seen, []);
});

test('bad ASCII, JSON and structurally invalid envelopes never dispatch', () => {
  for (const [wire, code] of [
    [frame(Buffer.of(0xff)), 'RPC_ASCII'],
    [frame('{"id":7,"ok":true,"payload":"'+String.fromCharCode(0)+'"}'), 'RPC_ASCII'],
    [frame('{"id":7,"ok":true,"payload":!}'), 'RPC_JSON'],
    [reply(null), 'RPC_ENVELOPE'], [reply([]), 'RPC_ENVELOPE'],
    [reply({ready: 1}), 'RPC_ENVELOPE'], [reply({ready: true, id: 4}), 'RPC_ENVELOPE'],
    [reply({id: '9', ok: true, payload: 0}), 'RPC_ENVELOPE'],
    [reply({id: 0, ok: true, payload: 0}), 'RPC_ENVELOPE'],
    [reply({id: 1.25, ok: true, payload: 0}), 'RPC_ENVELOPE'],
    [frame('{"id":9007199254740993,"ok":true,"payload":0}'), 'RPC_ENVELOPE'],
    [reply({id: 3, ok: 'true', payload: null}), 'RPC_ENVELOPE'],
    [reply({id: 3, ok: true, error: 'missing payload'}), 'RPC_ENVELOPE'],
    [reply({id: 3, ok: false, error: null}), 'RPC_ENVELOPE'],
    [reply({id: 3, ok: true, payload: null, error: 'extra field'}), 'RPC_ENVELOPE'],
  ]) {
    const d = collect();
    assert.throws(() => d.push(wire), hasCode(code));
    assert.deepEqual(d.seen, []);
  }
});

test('a valid frame is emitted in order before later corruption even in one chunk', () => {
  const d = collect();
  assert.throws(() => d.push(concat(reply(success), frame('{"id":13,!}'), reply(rejection))), hasCode('RPC_JSON'));
  assert.deepEqual(d.seen, [success]);
});
