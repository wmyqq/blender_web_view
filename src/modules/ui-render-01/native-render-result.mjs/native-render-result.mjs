export const MAX_NATIVE_RENDER_BYTES = 32 * 1024 * 1024
export const MAX_NATIVE_RENDER_DIMENSION = 8192
export const MAX_NATIVE_RENDER_PIXELS = 16_777_216

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/
const maxBase64Length = Math.ceil(MAX_NATIVE_RENDER_BYTES * 4 / 3) + 8

function protocolError(message, code = 'NATIVE_RENDER_INVALID') {
  const error = new Error(message)
  error.code = code
  return error
}

function staleError(message = '原生渲染结果已过期') {
  return protocolError(message, 'NATIVE_RENDER_STALE')
}

export function base64ByteLength(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length % 4 === 1 || !BASE64.test(value)) {
    throw protocolError('原生渲染结果不是有效的 base64')
  }
  const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0
  return Math.floor(value.length * 3 / 4) - padding
}

export function validateNativeRenderResponse(response, {revision, sequence, lastSequence = 0} = {}) {
  if (!response || typeof response !== 'object') throw protocolError('无原生渲染结果')
  if (response.kind === 'headless-blender-render-error') {
    throw protocolError(response.error?.message || 'Blender 原生渲染失败', response.error?.code || 'NATIVE_RENDER_ERROR')
  }
  if (response.kind !== 'headless-blender-render' || response.source !== 'blender-headless') {
    throw protocolError('原生渲染结果来源不可核验', 'NATIVE_RENDER_SOURCE')
  }
  if (Number.isSafeInteger(revision) && response.revision !== revision) throw staleError('项目版本已变化')
  if (!Number.isSafeInteger(response.sequence) || response.sequence !== sequence || response.sequence <= lastSequence) {
    throw staleError()
  }
  const render = response.render
  const payload = response.payload
  if (!render || !payload || render.format !== 'PNG' || payload.encoding !== 'base64' || payload.mimeType !== 'image/png') {
    throw protocolError('原生渲染结果格式不可核验')
  }
  if (!Number.isSafeInteger(render.width) || !Number.isSafeInteger(render.height) ||
      render.width < 1 || render.height < 1 || render.width > MAX_NATIVE_RENDER_DIMENSION ||
      render.height > MAX_NATIVE_RENDER_DIMENSION || render.width * render.height > MAX_NATIVE_RENDER_PIXELS) {
    throw protocolError('原生渲染结果尺寸超出范围', 'NATIVE_RENDER_DIMENSIONS')
  }
  if (!Number.isSafeInteger(render.byteLength) || render.byteLength < 1 || render.byteLength > MAX_NATIVE_RENDER_BYTES ||
      payload.byteLength !== render.byteLength || typeof payload.data !== 'string' ||
      payload.data.length === 0 || payload.data.length > maxBase64Length) {
    throw protocolError('原生渲染结果大小不可核验', 'NATIVE_RENDER_SIZE')
  }
  const byteLength = base64ByteLength(payload.data)
  if (byteLength !== render.byteLength) throw protocolError('原生渲染结果字节长度不一致', 'NATIVE_RENDER_SIZE')
  return Object.freeze({...response, imageSrc: 'data:image/png;base64,' + payload.data})
}
