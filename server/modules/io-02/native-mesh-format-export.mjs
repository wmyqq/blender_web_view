import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./native_mesh_format_export.py', import.meta.url))
import { validateGltfExportRequest, MAX_GLTF_EXPORT_BYTES as MAX_BYTES } from '../io-01/native-gltf-export.mjs'
const REQUEST_FIELDS = ['revision','format','scope','objects','applyModifiers','globalScale','axisForward','axisUp','exportMaterials']
const AXES = new Set(['X','-X','Y','-Y','Z','-Z'])
const MAX_FILES = 2048
const EXPORT_TIMEOUT_MS = 120_000
const LEAF_RESULT_LIMIT = 4096

function failure(status, message) {
  return Object.assign(new Error(message), {status})
}
export function validateMeshFormatExportRequest(raw) {
  const range = raw?.format === 'OBJ' ? [0.0001, 10000] : [0.001,1000]
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      Object.keys(raw).length !== REQUEST_FIELDS.length || REQUEST_FIELDS.some(k=>!Object.hasOwn(raw,k)) ||
      !['OBJ','FBX'].includes(raw.format) ||
      !Number.isFinite(raw.globalScale) || raw.globalScale < range[0] || raw.globalScale > range[1] ||
      !AXES.has(raw.axisForward) || !AXES.has(raw.axisUp) ||
      raw.axisForward.slice(-1) === raw.axisUp.slice(-1) || typeof raw.exportMaterials !== 'boolean') {
    throw failure(400,'OBJ/FBX 导出参数无效')
  }
  let common
  try {
    common=validateGltfExportRequest({revision:raw.revision,format:'GLB',scope:raw.scope,objects:raw.objects,applyModifiers:raw.applyModifiers})
  } catch {
    throw failure(400,'OBJ/FBX 导出参数无效')
  }
  return Object.freeze({...common, format:raw.format, globalScale:raw.globalScale,
    axisForward:raw.axisForward,axisUp:raw.axisUp,exportMaterials:raw.exportMaterials})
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
          TMPDIR: scratch, TEMP: scratch, TMP: scratch, PYTHONDONTWRITEBYTECODE:'1',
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
  packedUDIM: [422, '当前 OBJ/FBX 导出不支持 UDIM 图块的完整纹理携带'],
  unsupportedTexture: [422, '当前 OBJ/FBX 导出无法可靠携带该纹理类型，请转换为普通文件或打包纹理'],
  materialOmission: [422,'Blender 未能完整移除材质，导出已取消'],
  outputLimit: [413, '导出文件或资源超过 128 MiB / 2048 项上限，原档未改动'],
  native: [422, 'Blender 未能完成导出，原档未改动'],
})

export async function exportNativeMeshFormat({binary, source, request}) {
  request = validateMeshFormatExportRequest(request)
  if (typeof binary !== 'string' || !binary.length || typeof source !== 'string' || !source.length) {
    throw failure(503, '缺少 Blender 导出环境')
  }
  // Source is the server's immutable confirmed archive, never supplied by the browser.
  const sourceFile = path.resolve(source)
  const original = await fs.stat(sourceFile).catch(() => null)
  if (!original?.isFile()) throw failure(409, '当前已确认存档不可读取，请刷新后重试')
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'modeler-mesh-export-'))
    .catch(() => { throw failure(503, '无法准备 Blender 导出临时目录') })
  try {
    await fs.writeFile(path.join(scratch, 'request.json'), JSON.stringify({
      ...request, maxBytes: MAX_BYTES, maxFiles: MAX_FILES,
    }), {mode:0o600, flag:'wx'})
    const resultCode = await runBlender(binary, sourceFile, scratch)
    const result = await childResult(scratch)
    if (resultCode !== 0 || result?.ok !== true) {
      const [status, message] = Object.hasOwn(CHILD_ERRORS, result?.reason)
        ? CHILD_ERRORS[result.reason] : CHILD_ERRORS.native
      throw failure(status, message)
    }
    const fbx = request.format === 'FBX'
    const file = fbx ? path.join(scratch, 'export', 'scene.fbx') : path.join(scratch, 'scene.obj.zip')
    const stat = await fs.lstat(file).catch(() => null)
    if (!stat?.isFile() || stat.size < (fbx ? 27 : 22)) {
      throw failure(422, 'Blender 未生成有效的导出文件')
    }
    if (stat.size > MAX_BYTES) {
      throw failure(413, '导出文件超过 128 MiB 上限，原档未改动')
    }
    const bytes = await fs.readFile(file)
    if (bytes.length !== stat.size ||
        (fbx ? !bytes.subarray(0,23).equals(Buffer.from('Kaydara FBX Binary  \0\x1a\0','binary')) :
          bytes.subarray(0,4).compare(Buffer.from([0x50,0x4b,0x03,0x04])) !== 0)) {
      throw failure(422, 'Blender 未生成有效的导出文件')
    }
    return {
      bytes,
      contentType: fbx ? 'application/octet-stream' : 'application/zip',
      filename: 'scene-R' + request.revision + (fbx ? '.fbx' : '.obj.zip'),
    }
  } catch (error) {
    if (Number.isInteger(error?.status)) throw error
    throw failure(503, '无法完成 Blender 导出文件的读写，原档未改动')
  } finally {
    await fs.rm(scratch, {recursive:true, force:true, maxRetries:3, retryDelay:100})
      .catch(() => {})
  }
}
