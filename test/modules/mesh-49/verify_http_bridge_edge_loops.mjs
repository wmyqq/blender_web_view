/** Independent integration verifier. Explicit CLI run, never default Node discovery:
 * node test/modules/mesh-49/verify_http_bridge_edge_loops.mjs --app /integrated/checkout
 *
 * Use BLENDER_BIN to test a different Blender. The integrated checkout needs
 * MESH-49 worker/HTTP wiring, not the browser bundle. With --evidence DIR the
 * checker retains its own temporary run directory and summary under DIR.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const script = fileURLToPath(new URL('verify_native_bridge_edge_loops.py', import.meta.url))
const OP = 'bridge_edge_loops_native'
const PREVIEW = '/api/preview-bridge-edge-loops'
const CANCEL = '/api/cancel-bridge-edge-loops'
const COMMIT = '/api/bridge-edge-loops'
// Native's CLOSED/PAIRS multi-loop ordering can follow temporary allocation
// order, and interpolated single-precision coordinates can vary by ~1e-6.
// Compare directed face cycles, domain/corner data and selection by incidence;
// do not require Blender to assign the same ephemeral array indices.
const EPS = 3e-6

if (!process.env.NODE_TEST_CONTEXT) await run()

async function run() {
  const arg = key => process.argv.includes(key) ? process.argv[process.argv.indexOf(key) + 1] : null
  const app = path.resolve(arg('--app') || '.')
  const evidenceRoot = arg('--evidence')
  if (evidenceRoot) await mkdir(path.resolve(evidenceRoot), {recursive: true})
  const work = await mkdtemp(path.join(evidenceRoot ? path.resolve(evidenceRoot) : tmpdir(), 'mesh49-http-'))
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
  async function start(archive, target, disabled = false) {
    const env = {...process.env, BLENDER_USER_CONFIG: config,
      MODELER_DATA: archive, BLEND_SOURCE: source, BLENDER_BIN: blender, PORT: '0'}
    delete env.MODELER_DISABLE_BRIDGE_EDGE_LOOPS
    if (disabled) env.MODELER_DISABLE_BRIDGE_EDGE_LOOPS = '1'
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
  const indexDomains = ['v','e','f']
  const sorted = ids => [...ids].sort((a,b)=>a-b)
  const vertexBin = co => co.map(x=>Math.floor(x / EPS))
  const faceKey = ids => {
    const i = ids.indexOf(Math.min(...ids))
    return [...ids.slice(i), ...ids.slice(0,i)].join(',')
  }
  const edgeKey = ids => sorted(ids).join(',')
  function correspondence(actual, expected, where) {
    const buckets = new Map()
    expected.vertices.forEach((co,i) => {
      const key = vertexBin(co).join(',')
      const bin = buckets.get(key) || []
      bin.push(i)
      buckets.set(key,bin)
    })
    assert.equal(actual.vertices.length,expected.vertices.length,where + ' point count')
    const seen = new Set()
    let maxPositionDelta = 0
    const v = actual.vertices.map(co => {
      const [x,y,z] = vertexBin(co)
      const candidates = []
      for(let i=x-1; i<=x+1; i++) for(let j=y-1; j<=y+1; j++) for(let k=z-1; k<=z+1; k++) {
        for(const target of buckets.get([i,j,k].join(',')) || []) {
          if(!seen.has(target) && co.every((n,d)=>Math.abs(n-expected.vertices[target][d])<=EPS))
            candidates.push(target)
        }
      }
      assert.equal(candidates.length,1,where + ' uniquely mapped vertex ' + JSON.stringify(co))
      const [match] = candidates
      seen.add(match)
      maxPositionDelta = Math.max(maxPositionDelta,compare(co,expected.vertices[match],where+' point',true))
      return match
    })
    const fromIncidence = (received, wanted, key, label) => {
      assert.equal(received.length,wanted.length,where + ' ' + label + ' count')
      const lookup = new Map(wanted.map((ids,i)=>[key(ids),i]))
      assert.equal(lookup.size,wanted.length,where + ' oracle has duplicate ' + label + ' keys')
      const map = received.map(ids=>lookup.get(key(ids.map(i=>v[i]))))
      assert.ok(map.every(Number.isInteger) && new Set(map).size===wanted.length,
        where + ' unmatched or duplicate ' + label + ' incidence')
      return map
    }
    return {
      v,
      e:fromIncidence(actual.edges,expected.edges,edgeKey,'edge'),
      f:fromIncidence(actual.faces,expected.faces,faceKey,'directed face cycle'),
      maxPositionDelta,
    }
  }
  const geometry = m => ({
    vertices:m.verts.map(x=>x[0]), edges:m.edges.map(x=>x[0]), faces:m.faces.map(x=>x[0]),
  })
  function assertReceiptGeometry(receipt, oracleMesh, where) {
    const map = correspondence(receipt, geometry(oracleMesh), where)
    const shape = {v:['verts',1],e:['edges',1],f:['faces',2]}
    for(const domain of indexDomains) {
      const [field,hideOffset] = shape[domain]
      const hidden = oracleMesh[field].flatMap((el,i) => el[hideOffset] ? [i] : [])
      assert.deepEqual(sorted(receipt.hidden[domain].map(i=>map[domain][i])),hidden,where+' hidden '+domain)
      assert.deepEqual(sorted(receipt.selectedDomains[domain].map(i=>map[domain][i])),
        oracleMesh.selectedDomains[domain],where+' selected '+domain)
    }
    assert.deepEqual(receipt.selected,receipt.selectedDomains[receipt.mode],where+' primary selection')
    return map.maxPositionDelta
  }
  function assertNativeMesh(actual, expected, where) {
    const map = correspondence(geometry(actual),geometry(expected),where)
    map.corner = Array(actual.loops.length).fill(null)
    for(const [i,face] of actual.faces.entries()) {
      const e = expected.faces[map.f[i]]
      for(const [j,vertex] of face[0].entries()) {
        const corner = face[1][j]
        const expectedCorner = e[1][e[0].indexOf(map.v[vertex])]
        assert.ok(Number.isInteger(expectedCorner)&&map.corner[corner]===null,where+' corner ownership')
        map.corner[corner] = expectedCorner
        compare([map.v[actual.loops[corner][0]], map.e[actual.loops[corner][1]]],
          expected.loops[expectedCorner],where+' corner incidence')
      }
    }
    assert.equal(new Set(map.corner).size,expected.loops.length,where+' all corner mappings')
    assert.ok(map.corner.every(Number.isInteger),where+' sparse corner mapping')
    for(const [domain,field,geometryOffset] of [['v','verts',1],['e','edges',1],['f','faces',2]]) {
      compare(sorted(actual.selectedDomains[domain].map(i=>map[domain][i])),
        expected.selectedDomains[domain],where+' mesh selection '+domain)
      actual[field].forEach((row,i)=>compare(row.slice(geometryOffset),
        expected[field][map[domain][i]].slice(geometryOffset),where+' mesh flags '+domain+' '+i,true))
    }
    assert.deepEqual(Object.keys(actual.attributes).sort(),Object.keys(expected.attributes).sort(),where+' attribute names')
    const domainNames = {POINT:'v',EDGE:'e',FACE:'f',CORNER:'corner'}
    for(const [name,[domain,kind,data]] of Object.entries(actual.attributes)) {
      const [wantDomain,wantKind,wantData] = expected.attributes[name]
      assert.deepEqual([domain,kind,data.length],[wantDomain,wantKind,wantData.length],where+' attribute '+name)
      data.forEach((value,i)=>{
        let target = wantData[map[domainNames[domain]][i]]
        if(name==='.edge_verts') {
          value = sorted(value.map(v=>map.v[v]))
          target = sorted(target)
        } else if(name==='.corner_edge') value = map.e[value]
        else if(name==='.corner_vert') value = map.v[value]
        compare(value,target,where+' '+name+' '+i,kind.startsWith('FLOAT')||kind==='BYTE_COLOR')
      })
    }
    const omit = new Set(['verts','edges','faces','loops','attributes','selectedDomains'])
    const metadata = m => Object.fromEntries(Object.entries(m).filter(([k])=>!omit.has(k)))
    compare(metadata(actual),metadata(expected),where+' mesh metadata')
    return map.maxPositionDelta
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
    assert.equal(s.initial.bridgeEdgeLoopsEnabled, true)
    assert.equal(s.initial.mesh.bridgeEdgeLoopsBlock, null)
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
    const preview = (object, bridge, opt = {}) => s.request(PREVIEW, {
      data: {object, revision: opt.revision ?? revision, sequence: ++sequence, bridge},
      ...Object.fromEntries(Object.entries(opt).filter(([k]) => k !== 'revision'))
    })
    const commit = (object, data, opt = {}) => s.request(opt.route || COMMIT, {
      data: {op: opt.op || OP, object, revision: opt.revision ?? revision, data},
      ...Object.fromEntries(Object.entries(opt).filter(([k]) => !['route', 'op', 'revision'].includes(k)))
    })
    const cancel = (object, seq, proof, opt = {}) => s.request(CANCEL, {data: {object, revision, sequence:seq, proof}, ...opt})
    const base = payload(first)
    const rejected = [
      ['empty selection', {ids: []}], ['duplicates', {ids: [base.ids[0], base.ids[0]]}],
      ['foreign edge', {ids: [base.ids[0],9999]}], ['negative ID', {ids: [-1,base.ids[0]]}],
      ['fractional ID', {ids: [1.5]}], ['boolean ID', {ids: [true]}],
      ['hidden edge', {ids: [...base.ids,first.hiddenIds.e]}],
      ['missing field', {numberCuts: undefined}], ['null twist', {twistOffset: null}],
      ['minimum cuts', {numberCuts: -1}], ['maximum cuts', {numberCuts: 1001}],
      ['fractional cuts', {numberCuts: 1.5}], ['fractional twist', {twistOffset: 1.5}],
      ['twist below min', {twistOffset: -1001}], ['twist above max', {twistOffset: 1001}],
      ['smooth below min', {smoothness:-.01}], ['smooth above max', {smoothness:1001}],
      ['merge boolean', {useMerge:'true'}], ['type enum', {type:'CUSTOM'}],
      ['merge below min', {mergeFactor:-.0001}], ['merge above max', {mergeFactor:1.0001}],
      ['profile below min', {profileShapeFactor:-1001}], ['profile above max', {profileShapeFactor:1001}],
      ['profile shape enum', {profileShape:'SINE'}], ['interpolation enum', {interpolation:'CUBIC'}],
      ['unknown field', {closed:true}], ['mode domain', {mode:'EDGE'}],
    ]
    for (const [label, bad] of rejected) {
      try { await preview(first.object, {...base,...bad}, {expected:422}); await requireUnchanged(initial) }
      catch(e) { throw Error(label, {cause:e}) }
    }
    for (const name of ['Shape keys invalid','Shared mesh invalid','missing object','Parent frame']) {
      await preview(name, base, {expected:422})
      await requireUnchanged(initial)
    }
    for (const c of oracle.cases.filter(c => !c.accepted)) {
      await preview(c.object, payload(c), {expected:422})
      await requireUnchanged(initial)
      result.nativeRejected ??= []
      result.nativeRejected.push({object:c.object, before:c.before, nativeAfter:c.after})
    }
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
      assert.equal(p.kind, 'BRIDGE_EDGE_LOOPS')
      assert.equal(p.object, c.object)
      assert.equal(p.mode, c.mode)
      assert.equal(p.sequence, sequence)
      assert.equal(p.revision, revision)
      assert.match(p.proof, /^[0-9a-f]{64}$/)
      assert.deepEqual(p.sourceIds, c.ids)
      assert.deepEqual(p.options, c.options)
      assert.deepEqual(p.before, c.before)
      assert.deepEqual(p.after, c.after)
      assert.match(p.signature,/^[0-9a-f]{64}$/)
      const maxPositionDelta = assertReceiptGeometry(p,c.mesh,c.object+' preview')
      return [p, {...data, confirm:true, sequence:p.sequence, proof:p.proof}, maxPositionDelta]
    }
    for (const [phase, manipulate] of [
      ['cancel', async ([p,d]) => {
        assert.deepEqual(await cancel(first.object,p.sequence,p.proof), {cancelled:true, revision})
        await commit(first.object,d,{expected:422})
      }],
      ['tampered options', async ([,d]) => { await commit(first.object,{...d,twistOffset:d.twistOffset+1},{expected:422}) }],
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

      ['legacy bridge preview retires native proof', async ([,d]) => {
        const legacy = await s.request('/api/preview-bridge-rims', {
          data:{object:first.object, revision, sequence:++sequence, bridge:{mode:'e', ids:base.ids}},
        })
        assert.deepEqual(legacy.before, first.before)
        assert.deepEqual(legacy.count, first.after)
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
    for (const c of oracle.cases.filter(c => c.accepted)) {
      const before = await s.stamp()
      const st = await s.state(c.object)
      assert.deepEqual(st.mesh.count,c.before)
      assert.equal(st.mesh.bridgeEdgeLoopsBlock,null)
      const [p, d, maxPositionDelta] = await makeProof(c)
      await requireUnchanged(before)
      const r = await commit(c.object, d, c === first ? {route:'/api/edit'} : {})
      lastCommit = [c.object,d]
      assert.equal(r.revision, ++revision)
      assert.deepEqual(r.mesh.count, c.after)
      const confirmed = {...r.bridgeEdgeLoops}
      const topologyFields = new Set(['proof','revision','sequence','signature','previewSignature',
        'vertices','edges','faces','selectedDomains','selected','hidden'])
      const meta = x => Object.fromEntries(Object.entries(x).filter(([k])=>!topologyFields.has(k)))
      assert.deepEqual(meta(confirmed),meta(p),'confirmed receipt options differ from authorized preview')
      assert.match(confirmed.signature,/^[0-9a-f]{64}$/)
      assert.equal(confirmed.previewSignature,p.signature,'confirmed receipt credits a different preview')
      const confirmMaxDelta = assertReceiptGeometry(confirmed,c.mesh,c.object+' confirmed receipt')
      assert.deepEqual(r.selected, confirmed.selected)
      const bytes = await s.download()
      versions.push(bytes)
      // Blender sometimes loses the active generic-attribute designation
      // on edit-mode exit even though the channel is still present. The
      // web command deliberately keeps the existing designation by name.
      const originalAttribute = oracle.original.objects[c.object].mesh.activeAttribute
      const oracleMesh = {...c.mesh, activeAttribute:originalAttribute}
      expected.mode = ['v','e','f'].map(mode => c.mode === mode)
      const readback = await inspect(bytes)
      const savedMesh = readback.objects[c.object].mesh
      const reopenMaxDelta = assertNativeMesh(savedMesh,oracleMesh,c.object+' reopened archive')
      // Only the operated mesh may differ. Its topology and attributes are
      // matched above by incidence, the enclosing objects/scene exactly here.
      expected.objects[c.object].mesh = savedMesh
      compare(readback, expected, c.object)
      const committedStamp = await s.stamp()
      await commit(c.object, d, {expected:422})
      await requireUnchanged(committedStamp)
      result.cases.push({object:c.object, mode:c.mode, options:c.options,
        before:c.before, after:c.after, maxPositionDelta, confirmMaxDelta, reopenMaxDelta})
      console.log('MESH49_HTTP_NATIVE_ARCHIVE_PASS', c.object, c.after.join('/'))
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
    assert.equal(s.initial.bridgeEdgeLoopsEnabled,undefined)
    assert.equal(s.initial.mesh.bridgeEdgeLoopsBlock,undefined)
    assert.equal(s.initial.subdivideWireEnabled,true)
    const disabled = await s.stamp()
    await preview(first.object,base,{expected:422})
    await requireUnchanged(disabled)
    await commit(first.object,base,{expected:422})
    await requireUnchanged(disabled)
    await cancel(first.object,sequence,'0'.repeat(64),{expected:422})
    await requireUnchanged(disabled)
    await stop()
    assert.deepEqual(await readFile(source),srcBytes,'do not modify uploaded source')
    result.undo = result.redo = versions.length-1
    result.workerRestart = result.disabled = true
    console.log('MESH49_HTTP_VERIFY_PASS', JSON.stringify(result))
    if (evidenceRoot) {
      await writeFile(path.join(work,'result.json'),JSON.stringify(result,null,2))
      console.log('Evidence:',work)
    }
  } finally {
    await stop()
    if (!evidenceRoot) await rm(work,{recursive:true,force:true})
  }
}
