import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  trisToQuadsDefaults, trisToQuadsOptions, captureTrisToQuadsScope, trisToQuadsEligibility,
  trisToQuadsPreviewCommand, validTrisToQuadsPreview, trisToQuadsCancelCommand,
  trisToQuadsCommand, validTrisToQuadsReceipt, trisToQuadsOverlay
} from '../../../src/modules/mesh-48/tris-to-quads-ui.mjs'
import {createTrisToQuadsController} from '../../../src/modules/mesh-48/tris-to-quads-controller.mjs'

const delay = () => new Promise(resolve => setImmediate(resolve))
const empty = () => ({v: [], e: [], f: []})
const proof = 'a'.repeat(64)
const signature = 'b'.repeat(64)
const draft = () => trisToQuadsDefaults()
const mesh = () => ({name: 'Pair', trisToQuadsBlock: null, hidden: empty(), count: [4, 5, 2],
  vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
  edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]], faces: [[0, 1, 2], [0, 2, 3]]})
const live = () => ({enabled: true, object: 'Pair', mesh: mesh(), mode: 'f', ids: [1, 0],
  revision: 4, epoch: 1, generation: 1, workspace: 'Layout'})
function native(scope) {
  return {object: scope.object, kind: 'TRIS_TO_QUADS', mode: 'f', sourceIds: [...scope.ids],
    options: {...scope.options}, before: [4, 5, 2], after: [4, 4, 1],
    vertices: structuredClone(scope.mesh.vertices), edges: scope.mesh.edges.slice(0, 4),
    faces: [[0, 1, 2, 3]], selectedDomains: {v: [0, 1, 2, 3], e: [0, 1, 2, 3], f: [0]},
    selected: [0], hidden: empty(), signature}
}
function previewFor(scope, sequence = 1) {
  return {...native(scope), revision: scope.revision, sequence, proof}
}
function persisted(scope) {
  const receipt = native(scope)
  return {revision: scope.revision + 1, selected: [0], trisToQuads: receipt,
    mesh: {name: receipt.object, vertices: receipt.vertices, edges: receipt.edges, faces: receipt.faces,
      count: receipt.after, hidden: empty()}}
}

test('sets explicit native angle thresholds in radians and leaves native compares off by default', () => {
  const defaults = draft()
  const options = trisToQuadsOptions(defaults)
  assert.equal(options.faceThreshold, 40 / 180 * Math.PI)
  assert.equal(options.shapeThreshold, options.faceThreshold)
  assert.deepEqual(Object.values(options).slice(2), [false, false, false, false, false])
  assert.deepEqual(trisToQuadsOptions({...defaults, faceAngle: '180', shapeAngle: '-0', uvs: true}),
    {...options, faceThreshold: Math.PI, shapeThreshold: 0, uvs: true})
  for (const value of ['', ' ', '-0.1', '180.1', 'NaN', 'Infinity', '0x45', true, null]) {
    assert.equal(trisToQuadsOptions({...defaults, faceAngle: value}), null)
    assert.equal(trisToQuadsOptions({...defaults, shapeAngle: value}), null)
  }
  for (const key of ['uvs', 'vcols', 'seam', 'sharp', 'materials'])
    assert.equal(trisToQuadsOptions({...defaults, [key]: 'false'}), null)
})

test('will not target stale mode, disabled or hidden geometry, unknown IDs, or a single triangle', () => {
  const active = live()
  assert.deepEqual(captureTrisToQuadsScope(active).ids, [0, 1])
  for (const patch of [{enabled: false}, {mode: 'e'}, {mode: 'v'}, {workspace: ''}, {object: 'other'},
    {ids: [1, 1]}, {ids: [0, 2]}, {ids: [1]}, {ids: []}, {revision: -1}])
    assert.equal(captureTrisToQuadsScope({...active, ...patch}), null)
  for (const meshPatch of [{trisToQuadsBlock: 'readonly'}, {hidden: {f: [1]}},
    {faces: [[0, 1, 2, 3], [0, 2, 3]]}, {count: [4, 6, 2]}])
    assert.equal(captureTrisToQuadsScope({...active, mesh: {...active.mesh, ...meshPatch}}), null)
})

test('permits native mixed face selections without imposing an exactly-two pair restriction', () => {
  const active = live()
  const second = {...active.mesh, count: [4, 5, 4],
    faces: [...active.mesh.faces, [0, 1, 2, 3], [0, 1, 2]]}
  const selected = {...active, mesh: second, ids: [3, 2, 1, 0]}
  assert.deepEqual(captureTrisToQuadsScope(selected).ids, [0, 1, 2, 3])
})

test('builds exact request envelopes and blocks stale or unconfirmed writes', () => {
  const active = live(), settings = draft(), scope = trisToQuadsEligibility(active, settings)
  const preview = previewFor(scope, 3)
  const source = {mode: 'f', ids: [0, 1], ...scope.options}
  assert.deepEqual(trisToQuadsPreviewCommand(scope, active, settings, 3),
    {object: 'Pair', revision: 4, sequence: 3, triangles: source})
  assert.deepEqual(trisToQuadsCancelCommand(scope, preview, 3), {object: 'Pair', revision: 4, sequence: 3, proof})
  assert.deepEqual(trisToQuadsCommand(scope, active, settings, preview, 3, true),
    {op: 'tris_to_quads', object: 'Pair', revision: 4, data: {...source, confirm: true, sequence: 3, proof}})
  for (const patch of [{revision: 5}, {workspace: 'Modeling'}, {epoch: 2}, {generation: 2}, {mesh: mesh()}])
    assert.equal(trisToQuadsCommand(scope, {...active, ...patch}, settings, preview, 3, true), null)
  assert.equal(trisToQuadsCommand(scope, active, {...settings, materials: true}, preview, 3, true), null)
  assert.equal(trisToQuadsCommand(scope, active, settings, preview, 4, true), null)
  assert.equal(trisToQuadsCommand(scope, active, settings, preview, 3, 'true'), null)
})

test('validates native preview and rejects no-op, malformed geometry or context, and wrong results', () => {
  const active = live(), settings = draft(), scope = trisToQuadsEligibility(active, settings)
  const preview = previewFor(scope)
  assert.equal(validTrisToQuadsPreview(preview, scope, 1), true)
  for (const patch of [{object: 'other'}, {revision: 3}, {sequence: 2}, {proof: 'bad'}, {signature: ''},
    {sourceIds: [0, 0]}, {options: {...scope.options, sharp: true}}, {after: [4, 5, 2]},
    {vertices: [[NaN, 0, 0]]}, {edges: [[0, 1], [0, 1], [2, 3], [3, 0]]},
    {faces: [[0, 1, 3, 2]]}, {selected: []}, {hidden: {v: [0], e: [], f: []}}])
    assert.equal(validTrisToQuadsPreview({...preview, ...patch}, scope, 1), false)
  assert.deepEqual(trisToQuadsOverlay(preview, scope, 1),
    {object: 'Pair', removedEdges: [[[0, 0, 0], [1, 1, 0]]], removedTriangles: [], removedPoints: []})
  assert.equal(trisToQuadsOverlay({...preview, proof: ''}, scope, 1), null)
})

test('verifies archived receipt matches the exact preview instead of optimistic state', () => {
  const active = live(), settings = draft(), scope = trisToQuadsEligibility(active, settings)
  const preview = previewFor(scope), receipt = persisted(scope)
  assert.equal(validTrisToQuadsReceipt(receipt, scope, preview, 1), true)
  assert.equal(validTrisToQuadsReceipt({...receipt, revision: 6}, scope, preview, 1), false)
  assert.equal(validTrisToQuadsReceipt({...receipt,
    trisToQuads: {...receipt.trisToQuads, signature: 'c'.repeat(64)}}, scope, preview, 1), false)
  assert.equal(validTrisToQuadsReceipt({...receipt, mesh: {...receipt.mesh, faces: [[0, 3, 2, 1]]}},
    scope, preview, 1), false)
  assert.equal(validTrisToQuadsReceipt({...receipt, mesh: {...receipt.mesh, faces: [[1, 2, 3, 0]]}},
    scope, preview, 1), true)
})

function setup(overrides = {}) {
  let current = live()
  let settings = draft()
  let blocked = false
  const states = [], cancellations = [], commits = [], results = [], errors = []
  const scope = () => trisToQuadsEligibility(current, settings)
  const control = createTrisToQuadsController({
    getLive: () => current, getDraft: () => settings, blocked: () => blocked,
    preview: payload => Promise.resolve(previewFor(scope(), payload.sequence)),
    cancel: async payload => { cancellations.push(payload) },
    commit: async payload => { commits.push(payload); return persisted(scope()) },
    onState: state => states.push(state), onCommitted: result => results.push(result),
    onCommitError: error => errors.push(error), ...overrides
  })
  return {control, states, cancellations, commits, results, errors, scope,
    changeLive: patch => { current = {...current, ...patch} },
    changeDraft: patch => { settings = {...settings, ...patch} },
    setBlocked: value => { blocked = value }}
}

test('explicit captured ready state commits once and verifies server receipt', async () => {
  const {control, states, cancellations, commits, results} = setup()
  assert.equal(control.open(), true)
  assert.equal(control.open(), false)
  await delay()
  const ready = control.getState()
  assert.equal(ready.phase, 'ready')
  assert.equal(await control.apply({...ready}, true), false)
  assert.equal(await control.apply(ready, false), false)
  const write = control.apply(ready, true)
  assert.equal(control.cancel(), false)
  assert.equal(await control.apply(ready, true), false)
  assert.equal(await write, true)
  assert.deepEqual(states.map(state => state.phase), ['pending', 'ready', 'committing', 'idle'])
  assert.equal(commits.length, 1)
  assert.equal(results.length, 1)
  assert.deepEqual(cancellations, [])
})

test('cancels a delayed preview before issuing a new one; no late response can become ready', async () => {
  let resolve
  const {control, cancellations, commits, scope} = setup({preview: () => new Promise(r => { resolve = r })})
  assert.equal(control.open(), true)
  assert.equal(control.cancel(), true)
  assert.equal(control.getState().phase, 'retiring')
  assert.equal(control.open(), false)
  resolve(previewFor(scope()))
  await delay()
  assert.equal(control.getState().phase, 'idle')
  assert.deepEqual(cancellations, [{object: 'Pair', revision: 4, sequence: 1, proof}])
  assert.deepEqual(commits, [])
})

test('changed options, route or external modal retire a ready proof with no commit', async () => {
  for (const displace of [
    s => s.changeLive({generation: 2}), s => s.changeDraft({sharp: true}), s => s.setBlocked(true)
  ]) {
    const s = setup()
    s.control.open()
    await delay()
    const ready = s.control.getState()
    displace(s)
    s.control.observe()
    assert.equal(await s.control.apply(ready, true), false)
    await delay()
    assert.equal(s.control.getState().phase, 'idle')
    assert.equal(s.cancellations.length, 1)
    assert.equal(s.commits.length, 0)
  }
})

test('unknown commit result reports uncertain status, never retries, and retires the proof', async () => {
  let writes = 0
  const s = setup({commit: async () => { writes++; return {revision: 5} }})
  s.control.open()
  await delay()
  assert.equal(await s.control.apply(s.control.getState(), true), false)
  assert.equal(writes, 1)
  assert.equal(s.errors.length, 1)
  assert.equal(s.cancellations.length, 1)
  assert.equal(s.results.length, 0)
})
