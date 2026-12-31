#!/usr/bin/env node
/* DEPLOY-RENDER-01 runtime gate. Use --require-render on a post-merge checkout. */
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import http from 'node:http'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const requireRender = process.argv.includes('--require-render')
const outputArg = process.argv.find(value => value.startsWith('--output='))
const outputPath = outputArg ? path.resolve(outputArg.slice('--output='.length)) : null
const timeoutMs = 40000
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

function httpRequest(base, route, options = {}) {
  const target = new URL(route, base)
  const headers = {...(options.headers || {})}
  if (options.host) headers.host = options.host
  const body = options.body == null ? null : Buffer.from(options.body)
  if (body) headers['content-length'] = String(body.length)
  return new Promise((resolve, reject) => {
    const request = http.request({protocol: target.protocol, hostname: target.hostname,
      port: target.port, path: target.pathname + target.search,
      method: options.method || 'GET', headers, timeout: options.timeout || 10000}, response => {
      const chunks = []
      response.on('data', chunk => chunks.push(chunk))
      response.on('end', () => resolve({status: response.statusCode, headers: response.headers, bytes: Buffer.concat(chunks)}))
    })
    request.on('timeout', () => request.destroy(new Error('HTTP request timeout')))
    request.on('error', reject)
    if (body) request.write(body)
    request.end()
  })
}

const jsonBody = value => JSON.stringify(value)
const parseJson = response => { try { return JSON.parse(response.bytes.toString('utf8')) } catch { return null } }

async function waitReady(child) {
  let stdout = '', stderr = ''
  child.stdout.on('data', chunk => { stdout += chunk.toString() })
  child.stderr.on('data', chunk => { stderr += chunk.toString() })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server readiness timeout: ${stderr}`)), timeoutMs)
    const poll = () => {
      const match = stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/)
      if (match) { clearTimeout(timer); resolve({url: match[1], stdout, stderr}); return }
      if (child.exitCode !== null || child.signalCode !== null) {
        clearTimeout(timer); reject(new Error(`server exited before ready (${child.exitCode || child.signalCode}): ${stderr}`)); return
      }
      setTimeout(poll, 25).unref()
    }
    poll()
  })
}

async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  child.kill('SIGTERM')
  await Promise.race([once(child, 'exit'), sleep(2500)])
  if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
}

async function start(workspace) {
  const child = spawn(process.execPath, ['server/index.mjs'], {cwd: root,
    env: {...process.env, MODELER_DATA: workspace, PORT: '0'}, stdio: ['ignore', 'pipe', 'pipe']})
  return {child, ...(await waitReady(child))}
}

async function sourceDigests(workspace) {
  const history = JSON.parse(await fs.readFile(path.join(workspace, 'history.json'), 'utf8'))
  assert.ok(Array.isArray(history.entries) && history.entries.length, 'history has no checkpoint')
  const result = {}
  for (const id of history.entries) {
    const file = path.join(workspace, `${id}.blend`)
    result[id] = {path: file, sha256: sha256(await fs.readFile(file))}
  }
  return {history, result}
}

function assertPngAndMetadata(native) {
  assert.equal(native?.kind, 'headless-blender-render')
  assert.equal(native?.source, 'blender-headless')
  assert.equal(native?.render?.format, 'PNG')
  assert.ok(Number.isSafeInteger(native.render.width) && native.render.width > 0)
  assert.ok(Number.isSafeInteger(native.render.height) && native.render.height > 0)
  assert.ok(Number.isSafeInteger(native.render.byteLength) && native.render.byteLength > 0)
  assert.equal(native.payload?.encoding, 'base64')
  assert.equal(native.payload?.mimeType, 'image/png')
  const raw = Buffer.from(native.payload.data, 'base64')
  assert.ok(raw.length > 8)
  assert.deepEqual([...raw.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
  assert.equal(raw.length, native.render.byteLength)
  assert.equal(raw.length, native.payload.byteLength)
  assert.equal(sha256(raw), native.render.sha256)
  assert.ok(native.render.width * native.render.height <= 16_777_216)
  assert.equal('geometry' in native, false)
  assert.equal('mesh' in native, false)
  return raw
}

const summary = {card: 'DEPLOY-RENDER-01', runner: 'test/modules/deploy-render-01/runtime-smoke.mjs', requireRender, checks: [], status: 'not-run'}
const check = (name, status, detail = null) => summary.checks.push({name, status, ...(detail ? {detail} : {})})
let workspace, first, second
try {
  workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-deploy-render-01-'))
  first = await start(workspace)
  check('server-ready', 'pass', {url: first.url, bind: '127.0.0.1'})
  const stateResponse = await httpRequest(first.url, '/api/state')
  assert.equal(stateResponse.status, 200)
  const state = parseJson(stateResponse)
  assert.ok(state && Number.isSafeInteger(state.revision))
  assert.equal(typeof state.token, 'string')
  check('state-token-revision', 'pass', {revision: state.revision})
  const auth = {origin: first.url, 'content-type': 'application/json', 'x-modeler-token': state.token}
  const initialSource = await sourceDigests(workspace)

  const render = await httpRequest(first.url, '/api/render-frame', {method: 'POST', headers: auth, body: jsonBody({revision: state.revision, sequence: 1, frame: 1})})
  if (render.status === 404 || render.status === 405) {
    check('render-route', 'blocked', {reason: 'POST /api/render-frame is absent; merge RENDER-02/CORE-RENDER-01 first'})
    summary.status = requireRender ? 'fail' : 'blocked'
  } else {
    const wrongHost = await httpRequest(first.url, '/api/render-frame', {method: 'POST', host: 'wrong-host.invalid', headers: {...auth}, body: jsonBody({revision: state.revision, sequence: 1, frame: 1})})
    assert.equal(wrongHost.status, 403)
    check('wrong-host-denied', 'pass', {status: wrongHost.status})
    const missingToken = await httpRequest(first.url, '/api/render-frame', {method: 'POST', headers: {origin: first.url, 'content-type': 'application/json'}, body: jsonBody({revision: state.revision, sequence: 1, frame: 1})})
    assert.equal(missingToken.status, 403)
    check('missing-token-denied', 'pass', {status: missingToken.status})
    assert.equal(render.status, 200, render.bytes.toString('utf8'))
    const native = parseJson(render), raw = assertPngAndMetadata(native)
    check('native-render-png', 'pass', {bytes: raw.length, width: native.render.width, height: native.render.height, sha256: native.render.sha256})
    for (const [name, payload, expected] of [
      ['bad-revision', {revision: state.revision + 1, sequence: 2, frame: 1}, 409],
      ['bad-frame-type', {revision: state.revision, sequence: 3, frame: 'NaN'}, 400],
      ['bad-frame-range', {revision: state.revision, sequence: 4, frame: 1_048_575}, 400],
      ['stale-sequence', {revision: state.revision, sequence: 1, frame: 1}, 409],
    ]) {
      const response = await httpRequest(first.url, '/api/render-frame', {method: 'POST', headers: auth, body: jsonBody(payload)})
      assert.equal(response.status, expected, `${name}: ${response.bytes.toString('utf8')}`)
      check(name, 'pass', {status: response.status})
    }
    const afterRender = await sourceDigests(workspace)
    assert.deepEqual(afterRender.result, initialSource.result)
    check('source-archive-unchanged', 'pass', {revision: afterRender.history.revision})
    check('timeout-probe', 'manual-required', {reason: 'requires a deterministic slow render fixture; do not fake a timeout by killing the service'})
  }
  await stop(first.child); first = null
  second = await start(workspace)
  const restarted = parseJson(await httpRequest(second.url, '/api/state'))
  assert.equal(restarted.revision, state.revision)
  check('restart-and-ready', 'pass', {revision: restarted.revision})
  summary.status = summary.status === 'fail' ? 'fail' : (summary.status === 'blocked' ? 'blocked' : 'pass')
} catch (error) {
  check('runner', 'fail', {message: error instanceof Error ? error.message : String(error)})
  summary.status = 'fail'
} finally {
  await stop(first?.child); await stop(second?.child)
  if (workspace) await fs.rm(workspace, {recursive: true, force: true})
}
if (outputPath) await fs.writeFile(outputPath, `${JSON.stringify(summary, null, 2)}\n`)
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
if (summary.status === 'fail') process.exitCode = 1
