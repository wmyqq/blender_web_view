import {Buffer} from "node:buffer";
import {createHash} from "node:crypto";

export const MAX_RENDER_BYTES = 32 * 1024 * 1024;
export const MAX_RENDER_FRAME = 1_048_574;

const sceneName = value => typeof value === "string" && value.length > 0 && value.length <= 63 && !value.includes("\0");
const finite = value => typeof value === "number" && Number.isFinite(value);
const fail = message => { throw new TypeError("RENDER-01：" + message); };

export function validateRenderRequest(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) fail("请求必须是对象");
  const allowed = new Set(["revision", "sequence", "frame", "object"]);
  if (Object.keys(value).some(key => !allowed.has(key))) fail("请求含未知字段");
  if (!Number.isSafeInteger(value.revision) || value.revision < 0) fail("revision 无效");
  if (!Number.isSafeInteger(value.sequence) || value.sequence < 1) fail("sequence 无效");
  if (!finite(value.frame) || Math.abs(value.frame) > MAX_RENDER_FRAME) fail("frame 无效");
  if (value.object !== null && value.object !== undefined && !sceneName(value.object)) fail("object 无效");
  return Object.freeze({
    revision: value.revision,
    sequence: value.sequence,
    frame: value.frame,
    object: value.object ?? null,
  });
}

function readBase64(data) {
  if (typeof data !== "string" || data.length === 0 || data.length > Math.ceil(MAX_RENDER_BYTES * 4 / 3) + 8 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) fail("渲染数据不是规范 base64");
  const bytes = Buffer.from(data, "base64");
  if (bytes.toString("base64") !== data) fail("渲染数据 base64 不规范");
  if (bytes.length < 8 || bytes.length > MAX_RENDER_BYTES || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) fail("渲染数据不是受支持的 PNG");
  return bytes;
}

export function validateNativeRender(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value) || value.kind !== "headless-blender-render") fail("不是 headless Blender 渲染结果");
  const source = value.source, frame = value.frame, render = value.render, payload = value.payload;
  if (source === null || typeof source !== "object" || !sceneName(source.scene) ||
      (source.camera !== null && source.camera !== undefined && !sceneName(source.camera))) fail("source 身份无效");
  if (frame === null || typeof frame !== "object" || !finite(frame.requested) || Math.abs(frame.requested) > MAX_RENDER_FRAME ||
      !Number.isSafeInteger(frame.actual) || !finite(frame.subframe) || frame.subframe < 0 || frame.subframe >= 1) fail("frame 元数据无效");
  if (render === null || typeof render !== "object" || render.format !== "PNG" || typeof render.engine !== "string" ||
      !Number.isSafeInteger(render.width) || render.width < 1 || !Number.isSafeInteger(render.height) || render.height < 1 ||
      ![1, 3, 4].includes(render.channels) || !Number.isSafeInteger(render.byteLength) || render.byteLength < 1 ||
      !/^[0-9a-f]{64}$/.test(render.sha256)) fail("render 元数据无效");
  if (payload === null || typeof payload !== "object" || payload.encoding !== "base64" || payload.mimeType !== "image/png") fail("payload 元数据无效");
  const bytes = readBase64(payload.data);
  if (bytes.length !== render.byteLength || bytes.length !== payload.byteLength) fail("payload 长度不一致");
  if (createHash("sha256").update(bytes).digest("hex") !== render.sha256) fail("payload 摘要不一致");
  return Object.freeze({
    kind: value.kind,
    source: Object.freeze({scene: source.scene, camera: source.camera ?? null}),
    frame: Object.freeze({requested: frame.requested, actual: frame.actual, subframe: frame.subframe}),
    render: Object.freeze({engine: render.engine, width: render.width, height: render.height, format: "PNG", channels: render.channels, byteLength: bytes.length, sha256: render.sha256}),
    payload: Object.freeze({encoding: "base64", mimeType: "image/png", byteLength: bytes.length, data: payload.data}),
  });
}

export function attachRenderEnvelope(request, native) {
  const checkedRequest = validateRenderRequest(request);
  const checkedNative = validateNativeRender(native);
  return Object.freeze({...checkedNative, request: checkedRequest});
}

export function createRenderResultGate({revision = 0} = {}) {
  if (!Number.isSafeInteger(revision) || revision < 0) fail("初始 revision 无效");
  let currentRevision = revision;
  let lastSequence = 0;
  let lastResult = null;
  const stale = reason => ({accepted: false, reason, result: lastResult});
  return {
    revision: () => currentRevision,
    reset(nextRevision) {
      if (!Number.isSafeInteger(nextRevision) || nextRevision < 0) fail("revision 无效");
      currentRevision = nextRevision;
      lastSequence = 0;
      lastResult = null;
    },
    begin(request) {
      const checked = validateRenderRequest(request);
      if (checked.revision !== currentRevision) return stale("revision");
      if (checked.sequence <= lastSequence) return stale("stale");
      return {accepted: true, request: checked};
    },
    publish(beginResult, native) {
      if (!beginResult?.accepted || !beginResult.request) return stale("invalid-begin");
      const request = validateRenderRequest(beginResult.request);
      if (request.revision !== currentRevision || request.sequence <= lastSequence) return stale("stale");
      const result = attachRenderEnvelope(request, native);
      lastSequence = request.sequence;
      lastResult = result;
      return {accepted: true, result};
    },
    latest: () => lastResult,
  };
}
