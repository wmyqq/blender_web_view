const MAX_RENDER_BYTES = 32 * 1024 * 1024;
const MAX_FRAME = 1048574;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

function protocolError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

export function validateRenderRequest(data, revision) {
  if (!data || typeof data.frame !== 'number' || !Number.isFinite(data.frame) ||
      Math.abs(data.frame) > MAX_FRAME || !Number.isSafeInteger(data.sequence) || data.sequence < 1) {
    throw protocolError(400, 'INVALID_RENDER_REQUEST', '渲染帧参数无效');
  }
  if (data.scene != null && (typeof data.scene !== 'string' || data.scene.length === 0 || data.scene.length > 256)) {
    throw protocolError(400, 'INVALID_RENDER_SCENE', '渲染场景参数无效');
  }
  if (revision !== undefined && data.revision !== revision) {
    throw protocolError(409, 'STALE_REVISION', '项目版本已变，请重新读取');
  }
  return {frame: data.frame, sequence: data.sequence, scene: data.scene ?? null};
}

export function createRenderGate() {
  let revision = null;
  let sequence = 0;
  return {
    assert(nextRevision, nextSequence) {
      if (!Number.isSafeInteger(nextRevision) || !Number.isSafeInteger(nextSequence) || nextSequence < 1 ||
          (revision !== null && (nextRevision !== revision || nextSequence <= sequence))) {
        throw protocolError(409, 'STALE_RENDER', '渲染结果已过期');
      }
    },
    commit(nextRevision, nextSequence) {
      revision = nextRevision;
      sequence = nextSequence;
    },
    current() { return {revision, sequence}; }
  };
}

function validateNative(native) {
  if (!native || native.kind !== 'headless-blender-render' || native.source == null ||
      !native.frame || !native.render || !native.payload || native.payload.encoding !== 'base64' ||
      native.payload.mimeType !== 'image/png' || typeof native.payload.data !== 'string' ||
      !BASE64.test(native.payload.data) || native.payload.data.length === 0) {
    throw protocolError(502, 'NO_RENDER_RESULT', 'Blender 未返回有效的原生渲染结果');
  }
  const render = native.render;
  if (render.format !== 'PNG' || !Number.isSafeInteger(render.width) || render.width < 1 ||
      !Number.isSafeInteger(render.height) || render.height < 1 ||
      !Number.isSafeInteger(render.byteLength) || render.byteLength < 1 || render.byteLength > MAX_RENDER_BYTES ||
      native.payload.data.length > Math.ceil(MAX_RENDER_BYTES * 4 / 3) + 8 ||
      native.payload.byteLength !== render.byteLength) {
    throw protocolError(502, 'NO_RENDER_RESULT', 'Blender 原生渲染结果元数据无效');
  }
}

export function envelopeNativeRender({revision, sequence, native}) {
  validateNative(native);
  const source = native.source || {};
  return {
    kind: 'headless-blender-render',
    source: 'blender-headless',
    revision,
    sequence,
    scene: typeof source.scene === 'string' ? source.scene : null,
    camera: typeof source.camera === 'string' ? source.camera : null,
    frame: {...native.frame},
    render: {
      ...native.render,
      format: 'PNG',
      colorSpace: 'sRGB'
    },
    payload: {
      encoding: 'base64',
      mimeType: 'image/png',
      byteLength: native.payload.byteLength,
      data: native.payload.data
    }
  };
}

export function renderErrorEnvelope({revision = null, sequence = null, code, message}) {
  return {kind: 'headless-blender-render-error', source: 'blender-headless', revision, sequence, error: {code, message}};
}

export {MAX_RENDER_BYTES};
