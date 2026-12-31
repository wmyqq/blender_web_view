import test from 'node:test';
import assert from 'node:assert/strict';

const MAX_RENDER_BYTES = 32 * 1024 * 1024;
const PNG_SIGNATURE = Object.freeze([137, 80, 78, 71, 13, 10, 26, 10]);
const ONE_PIXEL_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function decodeBase64(data) {
  assert.equal(typeof data, 'string');
  assert.match(data, /^[A-Za-z0-9+/]*={0,2}$/);
  assert.equal(data.length % 4, 0, 'base64 payload must be padded');
  const bytes = Buffer.from(data, 'base64');
  assert.equal(bytes.toString('base64'), data, 'base64 payload must be canonical');
  return bytes;
}

export function validateNativeEnvelope(envelope, {revision, sequence, maxBytes = MAX_RENDER_BYTES}) {
  assert.equal(envelope?.kind, 'headless-blender-render');
  assert.equal(envelope.source, 'blender-headless');
  assert.equal(envelope.revision, revision);
  assert.equal(envelope.sequence, sequence);
  assert.equal(typeof envelope.frame?.requested, 'number');
  assert.equal(typeof envelope.frame?.actual, 'number');
  assert.equal(typeof envelope.frame?.subframe, 'number');
  assert.ok(Number.isFinite(envelope.frame.requested));
  assert.ok(Number.isFinite(envelope.frame.actual));
  assert.ok(Number.isFinite(envelope.frame.subframe));

  const render = envelope.render;
  assert.equal(render?.format, 'PNG');
  assert.equal(render?.colorSpace, 'sRGB');
  assert.ok(Number.isSafeInteger(render?.width) && render.width > 0);
  assert.ok(Number.isSafeInteger(render?.height) && render.height > 0);
  assert.ok(Number.isSafeInteger(render?.byteLength) && render.byteLength > 0);
  assert.ok(render.byteLength <= maxBytes, 'oversize render result');

  const payload = envelope.payload;
  assert.equal(payload?.encoding, 'base64');
  assert.equal(payload?.mimeType, 'image/png');
  const bytes = decodeBase64(payload?.data);
  assert.equal(payload.byteLength, bytes.length);
  assert.equal(render.byteLength, bytes.length);
  assert.deepEqual([...bytes.subarray(0, PNG_SIGNATURE.length)], PNG_SIGNATURE);

  assert.equal('geometry' in envelope, false);
  assert.equal('mesh' in envelope, false);
  return bytes;
}

function makeEnvelope({revision = 7, sequence = 1, requested = 1.5, actual = 1, subframe = 0.5, data = ONE_PIXEL_PNG} = {}) {
  const bytes = Buffer.from(data, 'base64');
  return {
    kind: 'headless-blender-render',
    source: 'blender-headless',
    revision,
    sequence,
    frame: {requested, actual, subframe},
    render: {
      engine: 'BLENDER_EEVEE_NEXT',
      width: 1,
      height: 1,
      format: 'PNG',
      colorSpace: 'sRGB',
      channels: 4,
      byteLength: bytes.length,
      sha256: '0'.repeat(64)
    },
    payload: {
      encoding: 'base64',
      mimeType: 'image/png',
      byteLength: bytes.length,
      data
    }
  };
}

function createGate() {
  let revision = null;
  let sequence = 0;
  return {
    accept(envelope) {
      if (!Number.isSafeInteger(envelope?.revision) || !Number.isSafeInteger(envelope?.sequence) ||
          envelope.sequence < 1 || (revision !== null &&
          (envelope.revision !== revision || envelope.sequence <= sequence))) {
        throw new Error('STALE_RENDER');
      }
      validateNativeEnvelope(envelope, {revision: envelope.revision, sequence: envelope.sequence});
      revision = envelope.revision;
      sequence = envelope.sequence;
      return envelope;
    },
    state() { return {revision, sequence}; }
  };
}

export function consumeBounded(envelopes, {revision, maxFrames}) {
  assert.ok(Number.isSafeInteger(revision));
  assert.ok(Number.isSafeInteger(maxFrames) && maxFrames > 0);
  const gate = createGate();
  const accepted = [];
  for (const envelope of envelopes) {
    if (accepted.length >= maxFrames) throw new Error('RENDER_FRAME_LIMIT');
    gate.accept(envelope);
    assert.equal(envelope.revision, revision);
    accepted.push(envelope);
  }
  return {accepted, state: gate.state()};
}

test('accepts direct native PNG bytes and keeps geometry out of the envelope', () => {
  const envelope = makeEnvelope();
  const bytes = validateNativeEnvelope(envelope, {revision: 7, sequence: 1});
  assert.ok(bytes.length > PNG_SIGNATURE.length);
  assert.equal(envelope.payload.data, ONE_PIXEL_PNG);
});

test('fails closed on stale revision and out-of-order sequence', () => {
  const gate = createGate();
  gate.accept(makeEnvelope({revision: 3, sequence: 1}));
  assert.throws(() => gate.accept(makeEnvelope({revision: 3, sequence: 1})), /STALE_RENDER/);
  assert.throws(() => gate.accept(makeEnvelope({revision: 2, sequence: 2})), /STALE_RENDER/);
  assert.throws(() => gate.accept(makeEnvelope({revision: 3, sequence: 0})), /STALE_RENDER/);
});

test('accepts only a finite bounded sequence', () => {
  const frames = [1, 2, 3].map(sequence => makeEnvelope({revision: 11, sequence, requested: sequence}));
  const result = consumeBounded(frames, {revision: 11, maxFrames: 3});
  assert.equal(result.accepted.length, 3);
  assert.deepEqual(result.state, {revision: 11, sequence: 3});
  assert.throws(() => consumeBounded([...frames, makeEnvelope({revision: 11, sequence: 4})], {revision: 11, maxFrames: 3}), /RENDER_FRAME_LIMIT/);
});

test('rejects bad PNG signature, byte mismatch, and oversize output', () => {
  const envelope = makeEnvelope();
  const badPng = makeEnvelope({data: Buffer.from('not a png').toString('base64')});
  assert.throws(() => validateNativeEnvelope(badPng, {revision: 7, sequence: 1}), /PNG/);
  assert.throws(() => validateNativeEnvelope({ ...envelope, payload: {...envelope.payload, byteLength: envelope.payload.byteLength + 1} }, {revision: 7, sequence: 1}), /byteLength/);
  assert.throws(() => validateNativeEnvelope(envelope, {revision: 7, sequence: 1, maxBytes: 8}), /oversize/);
});
