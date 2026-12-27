/**
 * Independent UV-12 runtime verifier: HTTP -> saved .blend -> native reopen
 * -> direct Blender (actual RegionView3D) UV oracle. Runs against a temporary
 * or formal CORE integration. Does not create or modify app source files.
 *
 *   node test/modules/uv-12/verify-http-native-oracle.mjs --app ../uv12-integration
 */
import assert from 'node:assert/strict'
import {spawn, execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp, readFile, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// Run explicitly, not under Node default discovery on the unintegrated main.
if(!process.env.NODE_TEST_CONTEXT){
const arg = name => {
  const index = process.argv.indexOf('--' + name)
  return index < 0 ? null : process.argv[index + 1]
}
const app = path.resolve(arg('app') || '.')
const directory = arg('evidence') ? path.resolve(arg('evidence')) : await mkdtemp(path.join(tmpdir(), 'uv12-http-oracle-'))
const script = fileURLToPath(new URL('./verify_native_projection.py', import.meta.url))
const blender = process.env.BLENDER_BIN || 'blender'
const runBlender = (blendArgs, ...args) => execFileSync(blender,
  ['--factory-startup', '-b', '-Y', '-t', '2', ...blendArgs, '--python-exit-code', '13', '--python', script, '--', ...args],
  {encoding: 'utf8', timeout: 65000})
function inspect(file) {
  const line = runBlender([file], '--inspect').split('\n').find(x => x.startsWith('UV12_HTTP_REOPEN '))
  assert.ok(line, 'Blender native readback missing')
  return JSON.parse(line.slice('UV12_HTTP_REOPEN '.length))
}
const source = pivot => path.join(directory, 'uv12-source-' + pivot + '.blend')
runBlender([], '--oracle-only', '--http-fixture', '--out-dir', directory)
const evidence = JSON.parse(await readFile(path.join(directory, 'uv12-verification.json'), 'utf8'))
const results = []
for (const pivot of new Set(Object.values(evidence.cases).map(x => x.pivot))) {
  const original = source(pivot), expectedBytes = await readFile(original), originalState = inspect(original)
  const work = await mkdtemp(path.join(directory, 'worker-'))
  const out = path.join(directory, 'uv12-last-applied-' + pivot + '.blend')
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: original,
    BLENDER_BIN: blender, PORT: '0', XDG_CONFIG_HOME: path.join(work, 'xdg')}
  const appProcess = spawn(process.execPath, ['server/index.mjs'], {cwd: app, env, stdio: ['ignore', 'pipe', 'pipe']})
  const exited = once(appProcess, 'exit')
  let stderr = ''
  appProcess.stderr.on('data', x => { stderr += x })
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = ''
      const timer = setTimeout(() => reject(new Error('Server listen deadline')), 30000)
      appProcess.stdout.on('data', buffer => {
        output += buffer
        const ready = output.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
        if (ready) {
          clearTimeout(timer)
          resolve(ready[1])
        }
      })
      appProcess.once('error', error => { clearTimeout(timer); reject(error) })
      appProcess.once('exit', code => { clearTimeout(timer); reject(new Error('server exited ' + code)) })
    })
    const get = route => fetch(origin + route, {headers: {connection: 'close'}, signal: AbortSignal.timeout(30000)})
    const current = await (await get('/api/state')).json()
    assert.ok(Number.isInteger(current.revision) && current.token, 'No API state')
    const headers = {origin, 'content-type': 'application/json', 'x-modeler-token': current.token, connection: 'close'}
    const request = async (op, data, revision) => {
      const response = await fetch(origin + '/api/edit', {
        method: 'POST', headers, body: JSON.stringify({op, object: originalState.object, data, revision}),
        signal: AbortSignal.timeout(30000),
      })
      const body = await response.json()
      assert.equal(response.status, 200, JSON.stringify(body).slice(0, 500))
      assert.equal(body.revision, revision + 1, 'revision should advance once')
      return body
    }
    const archive = async () => Buffer.from(await (await get('/api/download')).arrayBuffer())
    const clean = await archive()
    let revision = current.revision
    const selected = new Set(evidence.selectedLoops)
    for (const [name, test] of Object.entries(evidence.cases)) {
      if (test.pivot !== pivot) continue
      await request('uv_native_projection', test.payload, revision++)
      const bytes = await archive()
      assert.notDeepEqual(bytes, clean, name + ' did not save')
      await writeFile(out, bytes)
      const reopened = inspect(out)
      assert.deepEqual(reopened.invariants, originalState.invariants, name + ' unexpected native change')
      const actual = reopened.coordinates
      const error = Math.max(...[...selected].map(i => Math.max(
        Math.abs(actual[i][0] - test.coordinates[i][0]), Math.abs(actual[i][1] - test.coordinates[i][1]))))
      assert.ok(error < 1e-5, name + ' oracle delta ' + error)
      assert.deepEqual(actual.filter((_, i) => !selected.has(i)),
        originalState.coordinates.filter((_, i) => !selected.has(i)), name + ' touched unselected UV corners')
      await request('undo', {}, revision++)
      assert.deepEqual(await archive(), clean, name + ' undo not byte-exact')
      assert.deepEqual(await readFile(original), expectedBytes, name + ' modified source')
      results.push({name, pivot, error, revision})
      console.log('PASS HTTP native oracle and exact undo', name, pivot, 'delta', error)
    }
  } catch (error) {
    console.error(stderr.slice(-4000))
    throw error
  } finally {
    appProcess.kill()
    await exited.catch(() => {})
  }
}
assert.equal(results.length, Object.keys(evidence.cases).length)
await writeFile(path.join(directory, 'uv12-http-oracle.json'), JSON.stringify(results, null, 2))
console.log('PASS', results.length, 'real HTTP/archive/oracle/Undo calls; evidence:', directory)
}
