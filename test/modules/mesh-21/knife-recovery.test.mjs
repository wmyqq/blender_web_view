import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const fixture = fileURLToPath(new URL('knife-recovery-fixture.py', import.meta.url))
const checkout = fileURLToPath(new URL('../../../', import.meta.url))
const blocked = 'Knife recovery - explicit false mask'
const named = 'Knife recovery - reordered face with named focus'
const unfocused = 'Knife recovery - reordered face with no focus'

function ready(child) {
  return new Promise((resolve, reject) => {
    let stdout = '', stderr = ''
    const deadline = setTimeout(() => reject(Error('server startup timed out: ' + stderr)), 23000)
    child.stdout.on('data', chunk => {
      stdout = (stdout + chunk).slice(-8192)
      const endpoint = stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
      if (endpoint) {
        clearTimeout(deadline)
        resolve(endpoint[1])
      }
    })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-8192) })
    child.once('error', error => { clearTimeout(deadline); reject(error) })
    child.once('exit', code => {
      clearTimeout(deadline)
      reject(Error('server exited ' + code + ': ' + stderr))
    })
  })
}

const point = (mesh, a, b, t) => {
  const e = mesh.edges.findIndex(row => row.includes(a) && row.includes(b))
  assert.notEqual(e, -1, `native edge ${a},${b} missing`)
  return {e, from: a, t}
}
const byNumber = (a, b) => a - b
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6)

test('Knife restores live worker after native post-write rejection; reordered face-1 receipts and generic focus survive reopen',
  {timeout: 90000}, async t => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-knife-recovery-'))
    let child, closed
    t.after(async () => {
      if (child?.exitCode === null && child.signalCode === null) child.kill()
      if (closed) {
        // A timeout failing an earlier assertion must not strand a child.
        const grace = setTimeout(() => child.kill('SIGKILL'), 5000)
        try { await closed } finally { clearTimeout(grace) }
      }
      await fs.rm(temp, {force: true, recursive: true})
    })
    const env = {...process.env, XDG_CONFIG_HOME: path.join(temp, 'xdg'), BLENDER_USER_CONFIG: path.join(temp, 'user-config')}
    const archive = path.join(temp, 'archive')
    const source = path.join(temp, 'source.blend')
    const output = path.join(temp, 'download.blend')
    const sidecar = path.join(temp, 'receipts.json')
    const bin = process.env.BLENDER_BIN || 'blender'
    const blender = /[\\/]/.test(bin) ? path.resolve(bin) : bin
    const native = (scriptArgs, blend = []) => execFileSync(blender,
      ['-b', '--factory-startup', '-Y', '-t', '2', '--python-exit-code', '13',
        ...blend, '--python', fixture, '--', ...scriptArgs],
      {timeout: 20000, encoding: 'utf8', maxBuffer: 512 * 1024, env})
    native(['setup', source])
    native(['source', source], [source])
    const sourceBytes = await fs.readFile(source)

    child = spawn(process.execPath, ['server/index.mjs'], {
      cwd: checkout,
      env: {...env, MODELER_DATA: archive, BLEND_SOURCE: source, BLENDER_BIN: blender, PORT: '0'},
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    closed = new Promise(resolve => child.once('close', resolve))
    const origin = await ready(child)
    const request = (route, options = {}) => fetch(origin + route, {
      ...options, headers: {...options.headers, Connection: 'close'}, signal: AbortSignal.timeout(18000),
    })
    const state = async object => {
      const response = await request('/api/state?object=' + encodeURIComponent(object))
      const reply = await response.json()
      assert.equal(response.status, 200, JSON.stringify(reply))
      assert.equal(reply.mesh.name, object)
      return reply
    }
    const download = async () => {
      const response = await request('/api/download')
      assert.equal(response.status, 200)
      return Buffer.from(await response.arrayBuffer())
    }
    const checkpoints = async () => (await fs.readdir(archive)).filter(f => f.endsWith('.blend')).sort()
    const stamp = async () => ({
      journal: await fs.readFile(path.join(archive, 'history.json')),
      files: await checkpoints(),
      bytes: await download(),
    })
    const cut = async (input, face, points) => {
      const response = await request('/api/edit', {
        method: 'POST',
        headers: {Origin: origin, 'x-modeler-token': input.token, 'Content-Type': 'application/json'},
        body: JSON.stringify({op: 'knife_segment', object: input.mesh.name, revision: input.revision, data: {face, points}}),
      })
      return {status: response.status, body: await response.json()}
    }

    const before = await state(blocked)
    assert.equal(before.mesh.knifeBlock, null)
    assert.deepEqual(before.mesh.count, [4, 4, 1])
    const initial = await stamp()
    assert.equal(initial.files.length, 1)
    const denied = await cut(before, 0, [point(before.mesh, 0, 1, .30), point(before.mesh, 2, 3, .42)])
    assert.equal(denied.status, 422, JSON.stringify(denied.body))
    // Distinguish the post-to_mesh schema guard from preflight/native planning
    // rejection and from the separate permission-based save failure test.
    assert.match(denied.body.error, /刀切会改变原始网格属性，未保存/)
    assert.deepEqual(await stamp(), initial)
    const recovered = await state(blocked)
    assert.equal(recovered.revision, before.revision)
    assert.deepEqual(recovered.mesh, before.mesh)

    const receipts = {}
    let revision = before.revision
    for (const object of [named, unfocused]) {
      const input = await state(object)
      assert.equal(input.revision, revision)
      assert.equal(input.mesh.knifeBlock, null)
      assert.deepEqual(input.mesh.count, [6, 7, 2])
      assert.deepEqual(input.mesh.edges, [[4, 1], [0, 2], [3, 0], [5, 4], [4, 0], [3, 1], [2, 5]])
      assert.deepEqual(input.mesh.faces, [[4, 5, 2, 0], [1, 4, 0, 3]])
      // Both anchors start at the *second* endpoint in the original edge array.
      const points = [point(input.mesh, 1, 4, .25), point(input.mesh, 0, 4, .40)]
      assert.deepEqual(points.map(p => [p.e, input.mesh.edges[p.e][1]]), [[0, 1], [4, 0]])
      const edited = await cut(input, 1, points)
      assert.equal(edited.status, 200, JSON.stringify(edited.body))
      const {mesh, knifeResult: receipt} = edited.body
      assert.equal(edited.body.revision, ++revision)
      assert.deepEqual(mesh.count, [8, 10, 3])
      assert.deepEqual(edited.body.selected, [receipt.edge])
      assert.deepEqual([...mesh.edges[receipt.edge]].sort(byNumber), [...receipt.vertices].sort(byNumber))
      assert.deepEqual([...receipt.faces].sort(byNumber), [1, 2])
      const coords = receipt.vertices.map(i => mesh.vertices[i]).sort((a, b) => a[0] - b[0])
      assert.ok(close(coords[0], [.5, 0, 0]) && close(coords[1], [2, 1.2, 0]))
      receipts[object] = receipt
    }
    assert.equal((await checkpoints()).length, 3)
    await fs.writeFile(sidecar, JSON.stringify(receipts))
    await fs.writeFile(output, await download())
    // B/C each publish a new archive after A's failed mutating op. On reopen,
    // work on B/C must not accidentally persist A's transient native mutation.
    assert.match(native(['check', sidecar], [output]), /MESH21_RECOVERY_AND_RECEIPTS_PASS/)
    assert.deepEqual(await fs.readFile(source), sourceBytes)
  })
