import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {attachRenderEnvelope, createRenderResultGate, validateNativeRender, validateRenderRequest} from "../../../src/modules/render-01/render-result.mjs";

const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
const encoded = bytes.toString("base64");
const native = () => ({
  kind: "headless-blender-render",
  source: {scene: "Scene", camera: "Camera"},
  frame: {requested: 2.25, actual: 2, subframe: 0.25},
  render: {
    engine: "BLENDER_WORKBENCH",
    width: 2,
    height: 2,
    format: "PNG",
    channels: 4,
    byteLength: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  },
  payload: {encoding: "base64", mimeType: "image/png", byteLength: bytes.length, data: encoded},
});

test("validates bounded native render request and payload without a mesh rebuild", () => {
  const request = validateRenderRequest({revision: 4, sequence: 7, frame: 2.25, object: null});
  assert.deepEqual(request, {revision: 4, sequence: 7, frame: 2.25, object: null});
  const result = attachRenderEnvelope(request, native());
  assert.equal(result.kind, "headless-blender-render");
  assert.equal(result.request.sequence, 7);
  assert.equal(result.payload.mimeType, "image/png");
  assert.equal(result.payload.byteLength, bytes.length);
  assert.equal(result.mesh, undefined);
  assert.equal(result.geometry, undefined);
});

test("rejects unknown, stale, and oversized request metadata", () => {
  assert.throws(() => validateRenderRequest({revision: 0, sequence: 1, frame: 0, extra: true}), /未知字段/);
  assert.throws(() => validateRenderRequest({revision: 0, sequence: 1, frame: Infinity}), /frame 无效/);
  assert.throws(() => validateRenderRequest({revision: 0, sequence: 1, frame: 1_048_575}), /frame 无效/);
  assert.throws(() => validateRenderRequest({revision: -1, sequence: 1, frame: 0}), /revision 无效/);
});

test("publishes only the newest sequence and preserves the last successful result", () => {
  const gate = createRenderResultGate({revision: 4});
  const first = gate.begin({revision: 4, sequence: 1, frame: 1});
  const published = gate.publish(first, native());
  assert.equal(published.accepted, true);
  assert.equal(published.result.request.sequence, 1);
  const stale = gate.begin({revision: 4, sequence: 1, frame: 1});
  assert.equal(stale.accepted, false);
  assert.equal(stale.reason, "stale");
  assert.equal(stale.result, published.result);
  const second = gate.begin({revision: 4, sequence: 2, frame: 2});
  assert.equal(second.accepted, true);
  const next = gate.publish(second, native());
  assert.equal(next.result.request.sequence, 2);
  assert.equal(gate.latest(), next.result);
  assert.equal(gate.publish(stale, native()).result, next.result);
});

test("rejects stale revision and resets its sequence window", () => {
  const gate = createRenderResultGate({revision: 3});
  assert.equal(gate.begin({revision: 4, sequence: 1, frame: 0}).reason, "revision");
  gate.reset(4);
  const accepted = gate.begin({revision: 4, sequence: 1, frame: 0});
  assert.equal(accepted.accepted, true);
});

test("rejects a payload whose declared digest or bytes do not match", () => {
  const badHash = native();
  badHash.render.sha256 = "0".repeat(64);
  assert.throws(() => validateNativeRender(badHash), /摘要不一致/);
  const badLength = native();
  badLength.payload.byteLength += 1;
  assert.throws(() => validateNativeRender(badLength), /长度不一致/);
});
