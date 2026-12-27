/** Independent integration verifier. Explicit CLI run, never default Node discovery:
 * node test/modules/mesh-47/verify_http_subdivide_mesh.mjs --app /integrated/checkout
 *
 * Use BLENDER_BIN to test a different Blender. The integrated checkout needs
 * MESH-47 worker/HTTP wiring, not the browser bundle. With --evidence DIR the
 * checker retains its own temporary run directory and summary under DIR.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const script = fileURLToPath(new URL('verify_native_subdivide_mesh.py', import.meta.url))
const OP = 'subdivide_mesh'
const PREVIEW = '/api/preview-subdivide-mesh'
const CANCEL = '/api/cancel-subdivide-mesh'
const COMMIT = '/api/subdivide-mesh'
const EPS = 2e-6

if (!process.env.NODE_TEST_CONTEXT) await run()

async function run() {
  const arg = key => process.argv.includes(key) ? process.argv[process.argv.indexOf(key) + 1] : null
  const app = path.resolve(arg('--app') || '.')
  const evidenceRoot = arg('--evidence')
  if (evidenceRoot) await mkdir(path.resolve(evidenceRoot), {recursive: true})
  const work = await mkdtemp(path.join(evidenceRoot ? path.resolve(evidenceRoot) : tmpdir(), 'mesh47-http-'))
  const source = path.join(work, 'source.blend'), current = path.join(work, 'current.blend')
  const oraclePath = path.join(work, 'native-oracle.json')
  const config = path.join(work, 'config')
  const bin = process.env.BLENDER_BIN || 'blender'
  const blender = /[\\/]/.test(bin) ? path.resolve(bin) : bin
  let child, exited
  const result = {cases: [], zeroWriteChecks: 0}
  function native(args = [], blend = []) {
    return execFileSync(blender, [
      '-b', '-t', '2', '--factory-startup', '-Y', ...blend,
      '--python-exit-code', '13', '--python', script, '--', ...args
    ], {encoding: 'utf8', timeout: 60000, env: {...process.env, BLENDER_USER_CONFIG: config}})
  }
  async function inspect(bytes) {
    const report = path.join(work, 'current.json')
    await writeFile(current, bytes)
    native(['inspect', report], [current])
    return JSON.parse(await readFile(report, 'utf8'))
  }
  async function start(archive, target, disabled = false, fixture = source) {
    const env = {...process.env, BLENDER_USER_CONFIG: config,
      MODELER_DATA: archive, BLEND_SOURCE: fixture, BLENDER_BIN: blender, PORT: '0'}
    delete env.MODELER_DISABLE_SUBDIVIDE_MESH
    if (disabled) env.MODELER_DISABLE_SUBDIVIDE_MESH = '1'
    child = spawn(process.execPath, ['server/index.mjs'], {cwd: app, env, stdio: ['ignore', 'pipe', 'pipe']})
    exited = once(child, 'exit')
    let stderr = ''
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-8000) })
    const origin = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('server startup deadline: ' + stderr)), 45000)
      let output = ''
      child.stdout.on('data', chunk => {
        output = (output + chunk).slice(-8000)
        const hit = output.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
        if (hit) { clearTimeout(timer); resolve(hit[1]) }
      })
      child.once('error', e => { clearTimeout(timer); reject(e) })
      child.once('exit', code => { clearTimeout(timer); reject(Error('server exited ' + code + ': ' + stderr)) })
    })
    let token
    async function request(route, {data, expected = 200, requireToken = true, from = origin} = {}) {
      const opt = {
        signal: AbortSignal.timeout(45000),
        headers: {connection:'close', ...(token && requireToken ? {'x-modeler-token': token} : {})},
      }
      if (data !== undefined) {
        opt.method = 'POST'
        opt.body = JSON.stringify(data)
        Object.assign(opt.headers, {origin: from, 'content-type': 'application/json'})
      }
      const r = await fetch(origin + route, opt)
      if (route === '/api/download') {
        assert.equal(r.status, expected, 'download failed')
        return Buffer.from(await r.arrayBuffer())
      }
      const raw = await r.text()
      assert.equal(r.status, expected, route + ' ' + raw.slice(0, 900))
      const body = JSON.parse(raw)
      if (expected >= 400) assert.equal(typeof body.error, 'string')
      return body
    }
    const state = object => request('/api/state?object=' + encodeURIComponent(object))
    const initial = await state(target)
    token = initial.token
    assert.equal(typeof token, 'string')
    const download = () => request('/api/download')
    const stamp = async () => ({
      bytes: await download(),
      journal: await readFile(path.join(archive, 'history.json')),
      files: (await readdir(archive)).sort()
    })
    return {initial, state, request, download, stamp}
  }
  async function stop() {
    const handle = child
    if (!handle) return
    if (handle.exitCode === null && handle.signalCode === null) handle.kill()
    const timer = setTimeout(() => handle.kill('SIGKILL'), 5000)
    try { await exited } finally { clearTimeout(timer); child = null }
  }
  function compare(actual, expected, where = 'state', approx = false) {
    if (typeof expected === 'number' && approx) {
      const d = Math.abs(expected - actual)
      assert.ok(Number.isFinite(actual) && d <= EPS, where + ': expected ' + expected + ', got ' + actual)
      return d
    }
    if (Array.isArray(expected)) {
      assert.ok(Array.isArray(actual), where + ': expected array')
      assert.equal(actual.length, expected.length, where + ': length')
      let max = 0
      for (let i=0; i<expected.length; i++) max = Math.max(max, compare(actual[i], expected[i], where+'['+i+']', approx))
      return max
    }
    if (expected !== null && typeof expected === 'object') {
      assert.ok(actual && typeof actual === 'object', where + ': expected object')
      assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), where + ': fields')
      let max = 0
      for (const k of Object.keys(expected)) max = Math.max(max, compare(actual[k], expected[k], where+'.'+k, approx))
      return max
    }
    assert.equal(actual, expected, where)
    return 0
  }
  try {
    native(['create', source])
    process.stdout.write(native(['oracle', oraclePath], [source]))
    const oracle = JSON.parse(await readFile(oraclePath, 'utf8'))
    result.blender = oracle.blender
    const srcBytes = await readFile(source)
    const archive = path.join(work, 'archive')
    const first = oracle.cases[0]
    let s = await start(archive, first.object)
    assert.equal(s.initial.subdivideMeshEnabled, true)
    assert.equal(s.initial.subdivideWireEnabled, true)
    assert.equal(s.initial.mesh.subdivideMeshBlock, null)
    const initial = await s.stamp()
    compare(await inspect(initial.bytes), oracle.original, 'fresh source')
    const versions = [initial.bytes]
    const expected = structuredClone(oracle.original)
    let revision = s.initial.revision, sequence = 0
    const payload = c => ({mode:c.mode, ids:[...c.ids].reverse(), ...c.options})
    const requireUnchanged = async before => {
      assert.deepEqual(await s.stamp(), before, 'a noncommit touched archive, journal, or files')
      result.zeroWriteChecks++
    }
    const preview = (object, subdivide, opt = {}) => s.request(PREVIEW, {
      data: {object, revision: opt.revision ?? revision, sequence: ++sequence, subdivide},
      ...Object.fromEntries(Object.entries(opt).filter(([k]) => k !== 'revision'))
    })
    const commit = (object, data, opt = {}) => s.request(opt.route || COMMIT, {
      data: {op: opt.op || OP, object, revision: opt.revision ?? revision, data},
      ...Object.fromEntries(Object.entries(opt).filter(([k]) => !['route', 'op', 'revision'].includes(k)))
    })
    const cancel = (object, seq, proof, opt = {}) => s.request(CANCEL, {data: {object, revision, sequence:seq, proof}, ...opt})
    const noOp = oracle.cases.find(c => !c.changed)
    const base = payload(first)
    const rejected = [
      ['empty selection', {ids: []}], ['duplicates', {ids: [1,1]}],
      ['foreign face', {ids: [1,9999]}], ['negative ID', {ids: [-1,1]}],
      ['fractional ID', {ids: [1.5]}], ['boolean ID', {ids: [true]}],
      ['hidden face', {ids: [1,11]}], ['missing fields', {cuts: null}],
      ['minimum cuts', {cuts: 0}], ['maximum cuts', {cuts: 101}], ['fractional cuts', {cuts: 1.5}],
      ['smooth below min', {smoothness:-.01}], ['smooth above max', {smoothness:1001}],
      ['ngon boolean', {ngon:'true'}], ['unknown corner type', {quadcorner:'CUSTOM'}],
      ['negative fractal', {fractal:-1}], ['fractal limit', {fractal:1000001}],
      ['normal mix limit', {fractalAlongNormal:1.1}], ['seed below min', {seed:-1}],
      ['seed above max', {seed:2147483648}], ['unknown field', {smoothed:2}], ['mode domain', {mode:'EDGE'}],
    ]
    for (const [label, bad] of rejected) {
      try { await preview(first.object, {...base,...bad}, {expected:422}); await requireUnchanged(initial) }
      catch(e) { throw Error(label, {cause:e}) }
    }
    for (const name of ['Shape keys invalid','Shared mesh invalid','missing object','Parent frame']) {
      await preview(name, base, {expected:422})
      await requireUnchanged(initial)
    }
    await preview(noOp.object, payload(noOp), {expected:422})
    await requireUnchanged(initial)
    await preview(first.object, base, {revision:revision + 1,expected:409})
    await requireUnchanged(initial)
    await preview(first.object, base, {expected:403, requireToken:false})
    await requireUnchanged(initial)
    await preview(first.object, base, {expected:403, from:'http://invalid.example'})
    await requireUnchanged(initial)
    await commit(first.object, base, {expected:422})
    await requireUnchanged(initial)
    await commit(first.object, base, {op:'undo', expected:400})
    await requireUnchanged(initial)

    const makeProof = async c => {
      const data = payload(c)
      const p = await preview(c.object, data)
      assert.equal(p.kind, 'SUBDIVIDE_MESH')
      assert.equal(p.object, c.object)
      assert.equal(p.mode, c.mode)
      assert.equal(p.sequence, sequence)
      assert.equal(p.revision, revision)
      assert.match(p.proof, /^[0-9a-f]{64}$/)
      assert.deepEqual(p.sourceIds, c.ids)
      assert.deepEqual(p.options, Object.fromEntries(Object.keys(c.options).map(k=>[k,c.options[k]])))
      assert.deepEqual(p.before, c.before)
      assert.deepEqual(p.after, c.after)
      assert.deepEqual(p.selectedDomains, c.mesh.selectedDomains)
      assert.deepEqual(p.selected, c.mesh.selectedDomains[c.mode])
      const schema = {v:['verts',1],e:['edges',1],f:['faces',2]}
      assert.deepEqual(p.hidden, Object.fromEntries(Object.entries(schema).map(([domain,[field,idx]]) =>
        [domain, c.mesh[field].flatMap((el,i) => el[idx] ? [i] : [])])))
      assert.deepEqual(p.edges, c.mesh.edges.map(x=>x[0]))
      assert.deepEqual(p.faces, c.mesh.faces.map(x=>x[0]))
      const maxPositionDelta = compare(p.vertices,c.mesh.verts.map(x=>x[0]), 'preview local positions', true)
      return [p, {...data, confirm:true, sequence:p.sequence, proof:p.proof}, maxPositionDelta]
    }
    for (const [phase, manipulate] of [
      ['cancel', async ([p,d]) => {
        assert.deepEqual(await cancel(first.object,p.sequence,p.proof), {cancelled:true, revision})
        await commit(first.object,d,{expected:422})
      }],
      ['tampered options', async ([,d]) => { await commit(first.object,{...d,cuts:d.cuts+1},{expected:422}) }],
      ['tampered IDs', async ([,d]) => { await commit(first.object,{...d,ids:[d.ids[0]]},{expected:422}) }],
      ['tampered proof', async ([,d]) => { await commit(first.object,{...d,proof:'f'.repeat(64)},{expected:422}) }],
      ['target switch invalidates proof', async ([,d]) => {
        await s.state('Outside mesh unchanged')
        await commit(first.object,d,{expected:422})
      }],
      ['new preview retires previous proof', async ([,d]) => {
        await makeProof(first)
        await commit(first.object,d,{expected:422})
      }],
      ['stale revision', async ([,d]) => { await commit(first.object,d,{revision:revision+1,expected:409}) }],
      ['untrusted origin', async ([,d]) => { await commit(first.object,d,{expected:403,from:'http://invalid.example'}) }],
    ]) {
      try {
        await s.state(first.object)
        await manipulate(await makeProof(first))
        await requireUnchanged(initial)
      } catch(e) { throw Error(phase, {cause:e}) }
    }

    let lastCommit
    for (const c of oracle.cases.filter(c => c.changed)) {
      const before = await s.stamp()
      const st = await s.state(c.object)
      assert.deepEqual(st.mesh.count,c.before)
      assert.equal(st.mesh.subdivideMeshBlock,null)
      const [p, d, maxPositionDelta] = await makeProof(c)
      await requireUnchanged(before)
      const r = await commit(c.object, d, c === first ? {route:'/api/edit'} : {})
      lastCommit = [c.object,d]
      assert.equal(r.revision, ++revision)
      assert.deepEqual(r.mesh.count, c.after)
      const confirmed = {...r.subdivideMesh}
      const previewOnly = new Set(['proof','revision','sequence'])
      const pResult = Object.fromEntries(Object.entries(p).filter(([k])=>!previewOnly.has(k)))
      assert.deepEqual(confirmed,pResult,'confirmed receipt differs from authorized preview')
      assert.deepEqual(r.selected, c.mesh.selectedDomains[c.mode])
      const bytes = await s.download()
      versions.push(bytes)
      // Blender sometimes loses the active generic-attribute designation
      // on edit-mode exit even though the channel is still present. The
      // web command deliberately keeps the existing designation by name.
      const originalAttribute = oracle.original.objects[c.object].mesh.activeAttribute
      expected.objects[c.object].mesh = {...c.mesh, activeAttribute:originalAttribute}
      expected.mode = ['v','e','f'].map(mode => c.mode === mode)
      const readback = await inspect(bytes)
      // Geometry receipt may round through JSON, but native archive and direct
      // Blender operation must agree exactly on every point/edge/face, hidden
      // and selected flags, object transforms, modifiers, pins and attributes.
      compare(readback, expected, c.object)
      const committedStamp = await s.stamp()
      await commit(c.object, d, {expected:422})
      await requireUnchanged(committedStamp)
      result.cases.push({object:c.object, mode:c.mode, before:c.before, after:c.after, maxPositionDelta})
      console.log('MESH47_HTTP_NATIVE_ARCHIVE_PASS', c.object, c.after.join('/'))
    }

    const last = await s.stamp()
    await stop()
    s = await start(archive, first.object)
    assert.equal(s.initial.revision, revision)
    assert.deepEqual(await s.stamp(),last,'restart should retain journal and exact bytes')
    await commit(...lastCommit,{expected:422})
    await requireUnchanged(last)
    for (let i=versions.length-2; i>=0; i--) {
      const r = await commit(first.object, {}, {route:'/api/edit',op:'undo'})
      assert.equal(r.revision, ++revision)
      assert.deepEqual(await s.download(),versions[i],'undo must restore exact saved bytes')
    }
    for (let i=1; i<versions.length; i++) {
      const r = await commit(first.object, {}, {route:'/api/edit',op:'redo'})
      assert.equal(r.revision, ++revision)
      assert.deepEqual(await s.download(),versions[i],'redo must restore exact saved bytes')
    }
    await stop()
    s = await start(path.join(work,'disabled'),first.object,true)
    revision = s.initial.revision
    assert.equal(s.initial.subdivideMeshEnabled,undefined)
    assert.equal(s.initial.mesh.subdivideMeshBlock,undefined)
    assert.equal(s.initial.subdivideWireEnabled,true)
    const disabled = await s.stamp()
    await preview(first.object,base,{expected:422})
    await requireUnchanged(disabled)
    await commit(first.object,base,{expected:422})
    await requireUnchanged(disabled)
    await cancel(first.object,sequence,'0'.repeat(64),{expected:422})
    await requireUnchanged(disabled)
    await stop()
    const wire = 'MESH-45 preview peer'
    const compatSource = path.join(work,'compat.blend')
    native(['create-compat',compatSource])
    s = await start(path.join(work,'compat'),wire,false,compatSource)
    revision = s.initial.revision
    const compatBefore = await s.stamp()
    const wireState = await s.state(wire)
    assert.equal(wireState.mesh.subdivideWireBlock, null)
    assert.equal(wireState.mesh.subdivideMeshBlock, null)
    const narrow = {mode:'e', ids:[wireState.mesh.subdivideWireCandidates[0]], cuts:1, smoothness:0}
    const general = {...base, ...narrow}
    const generalBeforeNarrow = await preview(wire,general)
    const narrowBeforeGeneral = await s.request('/api/preview-subdivide-wire',{
      data:{object:wire, revision, sequence:++sequence, subdivide:narrow}
    })
    assert.equal(narrowBeforeGeneral.kind,'SUBDIVIDE_WIRE')
    await commit(wire,{...general,confirm:true,sequence:generalBeforeNarrow.sequence,proof:generalBeforeNarrow.proof},
      {expected:422})
    await requireUnchanged(compatBefore)
    const narrowAgain = await s.request('/api/preview-subdivide-wire',{
      data:{object:wire, revision, sequence:++sequence, subdivide:narrow}
    })
    await preview(wire,general)
    await commit(wire,{...narrow,confirm:true,sequence:narrowAgain.sequence,proof:narrowAgain.proof},
      {route:'/api/edit',op:'subdivide_wire',expected:422})
    await requireUnchanged(compatBefore)

    assert.deepEqual(await readFile(source),srcBytes,'do not modify uploaded source')
    result.undo = result.redo = versions.length-1
    result.workerRestart = result.disabled = result.mesh45Compatible = true
    console.log('MESH47_HTTP_VERIFY_PASS', JSON.stringify(result))
    if (evidenceRoot) {
      await writeFile(path.join(work,'result.json'),JSON.stringify(result,null,2))
      console.log('Evidence:',work)
    }
  } finally {
    await stop()
    if (!evidenceRoot) await rm(work,{recursive:true,force:true})
  }
}
