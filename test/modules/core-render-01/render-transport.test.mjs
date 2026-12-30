import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRenderRequest,
  createRenderGate,
  envelopeNativeRender,
  renderErrorEnvelope
} from '../../../server/modules/core-render-01/render-transport.mjs';

const native = {
  kind: 'headless-blender-render',
  source: {scene: 'Scene', camera: 'Camera'},
  frame: {requested: 1.5, actual: 1, subframe: 0.5},
  render: {engine: 'BLENDER_EEVEE_NEXT', width: 1, height: 1, format: 'PNG', channels: 4, byteLength: 8, sha256: 'a'.repeat(64)},
  payload: {encoding: 'base64', mimeType: 'image/png', byteLength: 8, data: 'iVBORw0KGgo='}
};

test('validates bounded request and emits native bytes with metadata', () => {
  const request = validateRenderRequest({frame: 1.5, sequence: 7, revision: 3, scene: 'Scene'}, 3);
  assert.deepEqual(request, {frame: 1.5, sequence: 7, scene: 'Scene'});
  const output = envelopeNativeRender({revision: 3, sequence: 7, native});
  assert.equal(output.source, 'blender-headless');
  assert.equal(output.kind, 'headless-blender-render');
  assert.equal(output.render.colorSpace, 'sRGB');
  assert.equal(output.payload.data, native.payload.data);
  assert.equal(output.render.byteLength, native.render.byteLength);
  assert.equal('geometry' in output, false);
  assert.equal('mesh' in output, false);
});

test('rejects stale revision and sequence before transport', () => {
  assert.throws(() => validateRenderRequest({frame: 1, sequence: 1, revision: 4}, 3), /项目版本已变/);
  const gate = createRenderGate();
  gate.assert(3, 1);
  gate.commit(3, 1);
  assert.throws(() => gate.assert(3, 1), /渲染结果已过期/);
  assert.throws(() => gate.assert(2, 2), /渲染结果已过期/);
});

test('rejects missing or oversized native result without a fallback', () => {
  assert.throws(() => envelopeNativeRender({revision: 0, sequence: 1, native: null}), /未返回有效/);
  assert.throws(() => envelopeNativeRender({revision: 0, sequence: 1, native: {
    ...native,
    render: {...native.render, byteLength: 32 * 1024 * 1024 + 1},
    payload: {...native.payload, byteLength: 32 * 1024 * 1024 + 1}
  }}), /元数据无效/);
});

test('serializes explicit transport errors', () => {
  assert.deepEqual(renderErrorEnvelope({revision: 3, sequence: 7, code: 'RENDER_TIMEOUT', message: 'bounded timeout'}), {
    kind: 'headless-blender-render-error',
    source: 'blender-headless',
    revision: 3,
    sequence: 7,
    error: {code: 'RENDER_TIMEOUT', message: 'bounded timeout'}
  });
});
