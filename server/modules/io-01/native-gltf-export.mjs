import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./native_gltf_export.py', import.meta.url))
const REQUEST_FIELDS = ['revision', 'format', 'scope', 'objects', 'applyModifiers']
const FORMATS = new Set(['GLB', 'GLTF'])
const SCOPES = new Set(['SCENE', 'SELECTED'])
export const MAX_GLTF_EXPORT_BYTES = 128 * 1024 * 1024
const MAX_OBJECTS = 2048
const MAX_NAME_BYTES = 255
const MAX_FILES = 2048
const EXPORT_TIMEOUT_MS = 120_000
const LEAF_RESULT_LIMIT = 4096

function failure(status, message) {
  return Object.assign(new Error(message), {status})
}

function validObjectName(value) {
  return typeof value === 'string' && value.length > 0 && value.isWellFormed() &&
    !value.includes('\0') && Buffer.byteLength(value, 'utf8') <= MAX_NAME_BYTES
}

// Copy the names before async work: the validated request is immutable.
export function validateGltfExportRequest(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      Object.keys(raw).length !== REQUEST_FIELDS.length ||
      REQUEST_FIELDS.some(k => !Object.hasOwn(raw, k)) ||
      !Number.isSafeInteger(raw.revision) || raw.revision < 0 ||
      !FORMATS.has(raw.format) || !SCOPES.has(raw.scope) ||
      typeof raw.applyModifiers !== 'boolean' || !Array.isArray(raw.objects) ||
      raw.objects.length > MAX_OBJECTS ||
      Array.from(raw.objects).some(n => !validObjectName(n)) ||
      new Set(raw.objects).size !== raw.objects.length ||
      (raw.scope === 'SCENE' ? raw.objects.length !== 0 : raw.objects.length === 0)) {
    throw failure(400, 'GLB/glTF 导出参数无效')
  }
  return Object.freeze({
    revision: raw.revision,
    format: raw.format,
    scope: raw.scope,
    objects: Object.freeze([...raw.objects]),
    applyModifiers: raw.applyModifiers,
  })
}

function runBlender(binary, source, scratch) {
  return new Promise((resolve, reject) => {
    const executable = /[\\/]/.test(binary) ? path.resolve(binary) : binary
    let child
    try {
      child = spawn(executable, [
        '--factory-startup', '--background', '--disable-autoexec', '--python-exit-code', '17',
        '-t', '2', source, '--python', script, '--', scratch,
      ], {
        cwd: scratch, windowsHide: true, stdio: 'ignore',
        env: {
          ...process.env,
          BLENDER_USER_CONFIG: path.join(scratch, 'config'),
          BLENDER_USER_SCRIPTS: path.join(scratch, 'scripts'),
          BLENDER_USER_EXTENSIONS: path.join(scratch, 'extensions'),
          TMPDIR: scratch, TEMP: scratch, TMP: scratch,
        },
      })
    } catch {
      reject(failure(503, '无法启动 Blender 导出进程'))
      return
    }

    let timedOut = false, launchFailed = false
    const timeout = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, EXPORT_TIMEOUT_MS)
    child.once('error', () => { launchFailed = true })
    child.once('close', (code, signal) => {
      clearTimeout(timeout)
      if (timedOut) reject(failure(504, 'Blender 导出超时，原档未改动'))
      else if (launchFailed) reject(failure(503, '无法启动 Blender 导出进程'))
      else if (signal || (code !== 0 && code !== 17)) reject(failure(422, 'Blender 未能完成导出，原档未改动'))
      else resolve(code)
    })
  })
}

async function childResult(scratch) {
  try {
    const result = path.join(scratch, 'result.json')
    const stat = await fs.lstat(result)
    if (!stat.isFile() || stat.size < 1 || stat.size > LEAF_RESULT_LIMIT) return null
    return JSON.parse(await fs.readFile(result, 'utf8'))
  } catch { return null }
}

const CHILD_ERRORS = Object.freeze({
  selection: [422, '部分所选对象不在活动场景的可选范围，导出已取消'],
  missingTexture: [422, '导出对象使用了无法读取的外部纹理；请修复纹理路径或打包后重试'],
  packedUDIM: [422, '当前 Blender glTF 导出器不支持已打包的 UDIM 纹理'],
  outputLimit: [413, '导出文件或资源超过 128 MiB / 2048 项上限，原档未改动'],
  native: [422, 'Blender 未能完成导出，原档未改动'],
})

export async function exportNativeGltf({binary, source, request}) {
  request = validateGltfExportRequest(request)
  if (typeof binary !== 'string' || !binary.length || typeof source !== 'string' || !source.length) {
    throw failure(503, '缺少 Blender 导出环境')
  }
  // Source is the server's immutable confirmed archive, never supplied by the browser.
  const sourceFile = path.resolve(source)
  const original = await fs.stat(sourceFile).catch(() => null)
  if (!original?.isFile()) throw failure(409, '当前已确认存档不可读取，请刷新后重试')
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'modeler-gltf-'))
    .catch(() => { throw failure(503, '无法准备 Blender 导出临时目录') })
  try {
    await fs.writeFile(path.join(scratch, 'request.json'), JSON.stringify({
      ...request, maxBytes: MAX_GLTF_EXPORT_BYTES, maxFiles: MAX_FILES,
    }), {mode:0o600, flag:'wx'})
    const resultCode = await runBlender(binary, sourceFile, scratch)
    const result = await childResult(scratch)
    if (resultCode !== 0 || result?.ok !== true) {
      const [status, message] = Object.hasOwn(CHILD_ERRORS, result?.reason)
        ? CHILD_ERRORS[result.reason] : CHILD_ERRORS.native
      throw failure(status, message)
    }
    const glb = request.format === 'GLB'
    const file = glb ? path.join(scratch, 'export', 'scene.glb') : path.join(scratch, 'scene.gltf.zip')
    const stat = await fs.lstat(file).catch(() => null)
    if (!stat?.isFile() || stat.size < (glb ? 20 : 22)) {
      throw failure(422, 'Blender 未生成有效的导出文件')
    }
    if (stat.size > MAX_GLTF_EXPORT_BYTES) {
      throw failure(413, '导出文件超过 128 MiB 上限，原档未改动')
    }
    const bytes = await fs.readFile(file)
    if (bytes.length !== stat.size ||
        (glb ? bytes.subarray(0,4).toString() !== 'glTF' :
          bytes.subarray(0,4).compare(Buffer.from([0x50,0x4b,0x03,0x04])) !== 0)) {
      throw failure(422, 'Blender 未生成有效的导出文件')
    }
    return {
      bytes,
      contentType: glb ? 'model/gltf-binary' : 'application/zip',
      filename: 'scene-R' + request.revision + (glb ? '.glb' : '.gltf.zip'),
    }
  } catch (error) {
    if (Number.isInteger(error?.status)) throw error
    throw failure(503, '无法完成 Blender 导出文件的读写，原档未改动')
  } finally {
    await fs.rm(scratch, {recursive:true, force:true, maxRetries:3, retryDelay:100})
      .catch(() => {})
  }
}
