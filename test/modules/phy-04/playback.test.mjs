import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Object3D, Scene} from 'three'
import {applyWorldPose, createPhysicsPlayback} from '../../../src/modules/phy-04/playback.mjs'

const docA = Object.freeze({
  sourceId: 'project-a', documentRevision: 4, parameterIdentity: 'gravity:a',
  startFrame: 7, endFrame: 10, fps: 25
})
const matrix = z => [1,0,0,0, 0,1,0,0, 0,0,1,0, 1.25,-.75,z,1]

function harness() {
  let timerSequence = 0
  const timers = new Map()
  const requests = []
  const controller = createPhysicsPlayback({
    requestFrame(args) {
      return new Promise((resolve, reject) => {
        requests.push({
          args,
          reply(patch = {}) {
            const result = {...args, matrices: {Drop: matrix(args.frame)}, ...patch}
            resolve(result)
            return result
          },
          fail: reject
        })
      })
    },
    setTimer(fn, delay) {
      const id = ++timerSequence
      timers.set(id, {fn, delay})
      return id
    },
    clearTimer(id) { timers.delete(id) }
  })
  const snapshots = []
  const unsubscribe = controller.subscribe(state => snapshots.push(state))
  function tick() {
    assert.equal(timers.size, 1)
    const [id, timer] = timers.entries().next().value
    timers.delete(id)
    timer.fn()
    return timer.delay
  }
  controller.setDocument(docA)
  return {controller, timers, requests, snapshots, unsubscribe, tick}
}

async function flush() {
  // Drain each microtask in the controller promise chain; no wall-clock waits.
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

test('latest explicit seek owns the accepted frame and its matrices, even if an old request resolves last', async () => {
  const {controller: player, requests, snapshots} = harness()
  assert.equal(requests.length, 0)
  assert.equal(player.getState().evaluatedFrame, null)

  const initial = player.seek(7)
  requests[0].reply({matrices: {Drop: matrix(4)}})
  assert.equal(await initial, true)
  assert.equal(player.getState().evaluatedFrame, 7)
  assert.deepEqual(player.getState().matrices.Drop, matrix(4))

  const stale = player.seek(8)
  const latest = player.seek(10)
  assert.equal(player.getState().requestedFrame, 10)
  assert.equal(player.getState().evaluatedFrame, 7)
  assert.deepEqual(player.getState().matrices.Drop, matrix(4))
  assert.equal(player.getState().status, 'loading')
  assert.ok(requests[2].args.requestId > requests[1].args.requestId)
  assert.deepEqual(requests[2].args, {
    sourceId: docA.sourceId, documentRevision: docA.documentRevision,
    parameterIdentity: docA.parameterIdentity, frame: 10, requestId: requests[2].args.requestId
  })

  requests[2].reply({matrices: {Drop: matrix(1.04)}})
  assert.equal(await latest, true)
  const after = player.getState()
  assert.equal(after.evaluatedFrame, 10)
  assert.deepEqual(after.matrices.Drop, matrix(1.04))
  const published = snapshots.length
  requests[1].reply()
  assert.equal(await stale, false)
  assert.equal(snapshots.length, published)
  assert.deepEqual(player.getState(), after)
})

test('a rejected superseded transport cannot clear the pose or report an error on the current document', async () => {
  const {controller: player, requests} = harness()
  const older = player.seek(7)
  const latest = player.seek(8)
  requests[1].reply()
  assert.equal(await latest, true)
  const approved = player.getState()
  requests[0].fail(new Error('obsolete simulated backend error'))
  assert.equal(await older, false)
  assert.deepEqual(player.getState(), approved)
  assert.equal(approved.status, 'ready')
})

test('pause fences the in-flight playback request and retains the last displayable pose', async () => {
  const h = harness()
  const player = h.controller
  const first = player.seek(7)
  h.requests[0].reply({matrices: {Drop: matrix(4)}})
  assert.equal(await first, true)
  player.play()
  await flush()
  if (h.requests.length === 1) assert.equal(h.tick(), 40)
  assert.equal(h.requests.length, 2)
  assert.equal(h.requests[1].args.frame, 8)
  assert.equal(player.getState().playing, true)
  assert.equal(player.getState().evaluatedFrame, 7)
  player.pause()
  assert.equal(player.getState().playing, false)
  assert.equal(h.timers.size, 0)
  h.requests[1].reply({matrices: {Drop: matrix(1.25)}})
  await flush()
  assert.equal(player.getState().evaluatedFrame, 7)
  assert.deepEqual(player.getState().matrices.Drop, matrix(4))
  assert.equal(h.requests.length, 2)
  assert.equal(h.timers.size, 0)
})

test('document swaps invalidate pending results including revision, parameter identity and frame-range edits', async () => {
  const variants = [
    {sourceId: 'project-b'},
    {documentRevision: 5},
    {parameterIdentity: 'gravity:b'},
    {startFrame: 20, endFrame: 23}
  ]
  for (const change of variants) {
    const {controller: player, requests, timers} = harness()
    const initial = player.seek(7)
    requests[0].reply()
    await initial
    const late = player.seek(8)
    player.setDocument({...docA, ...change})
    assert.equal(player.getState().evaluatedFrame, null)
    assert.equal(player.getState().playing, false)
    assert.equal(timers.size, 0)
    assert.equal(requests.length, 2)
    const target = change.startFrame ?? 7
    const next = player.seek(target)
    const before = player.getState()
    requests[1].reply()
    assert.equal(await late, false)
    assert.deepEqual(player.getState(), before)
    assert.ok(requests[2].args.requestId > requests[1].args.requestId)
    requests[2].reply()
    assert.equal(await next, true)
    assert.equal(player.getState().evaluatedFrame, target)
  }
})

test('malformed current replies cannot replace the last matrix or displayed frame', async () => {
  const bad = [
    req => ({frame: req.frame + 1}),
    req => ({requestId: req.requestId + 1}),
    () => ({sourceId: 'wrong'}),
    () => ({documentRevision: 100}),
    () => ({parameterIdentity: 'wrong'}),
    () => ({matrices: {Drop: [0, 1, 2]}}),
    () => ({matrices: {Drop: Array(16)}}),
    () => ({matrices: {Drop: matrix(NaN)}}),
    () => ({matrices: {Drop: matrix(Infinity)}}),
    () => ({matrices: {Drop: matrix('1.04')}}),
    () => ({matrices: {Drop: [...matrix(1.04).slice(0, 15), 2]}}),
    () => ({matrices: {}}),
    () => ({matrices: null})
  ]
  for (const wrong of bad) {
    const {controller: player, requests} = harness()
    const first = player.seek(7)
    requests[0].reply({matrices: {Drop: matrix(4)}})
    assert.equal(await first, true)
    const edit = player.seek(8)
    requests[1].reply(wrong(requests[1].args))
    assert.equal(await edit, false)
    assert.equal(player.getState().evaluatedFrame, 7)
    assert.deepEqual(player.getState().matrices.Drop, matrix(4))
    assert.notEqual(player.getState().status, 'ready')
  }
})

test('play advances on the fake clock and stops at the inclusive end without looping', async () => {
  const h = harness()
  const player = h.controller
  player.play()
  await flush()
  if (h.requests.length === 0) h.tick()
  for (let i = 0; i < 4; i++) {
    assert.equal(h.requests.length, i + 1)
    assert.equal(h.requests[i].args.frame, i + 7)
    h.requests[i].reply()
    await flush()
    assert.equal(player.getState().evaluatedFrame, i + 7)
    assert.deepEqual(player.getState().matrices.Drop, matrix(i + 7))
    if (i < 3) {
      assert.equal(player.getState().playing, true)
      assert.equal(h.tick(), 40)
    }
  }
  assert.equal(player.getState().playing, false)
  assert.equal(player.getState().status, 'ready')
  assert.equal(h.timers.size, 0)
  assert.equal(h.requests.length, 4)
})

test('dispose fences pending replies, stops timers and prevents publication to former subscribers', async () => {
  const h = harness()
  const pending = h.controller.seek(8)
  h.controller.dispose()
  const count = h.snapshots.length
  h.requests[0].reply()
  assert.equal(await pending, false)
  assert.equal(h.snapshots.length, count)
  assert.equal(h.timers.size, 0)
  h.unsubscribe()
})

test('reject out-of-range or noninteger seeks without changing state or issuing work', async () => {
  const {controller: player, requests} = harness()
  const before = player.getState()
  for (const value of [6, 11, 8.5, NaN, Infinity, '8', true]) {
    await assert.rejects(async () => player.seek(value), RangeError)
    assert.deepEqual(player.getState(), before)
  }
  assert.equal(requests.length, 0)
})

test('frame poses are immutable snapshots rather than aliases owned by the transport', async () => {
  const {controller: player, requests} = harness()
  const pose = {Drop: matrix(4)}
  const first = player.seek(7)
  requests[0].reply({matrices: pose})
  assert.equal(await first, true)
  pose.Drop[14] = 99
  assert.deepEqual(player.getState().matrices.Drop, matrix(4))
  assert.ok(Object.isFrozen(player.getState()))
  assert.ok(Object.isFrozen(player.getState().document))
  assert.ok(Object.isFrozen(player.getState().matrices))
  assert.ok(Object.isFrozen(player.getState().matrices.Drop))
})


test('callbacks already queued by the timer cannot restart playback after a pause', async () => {
  const h = harness()
  const first = h.controller.seek(7)
  h.requests[0].reply()
  await first
  h.controller.play()
  assert.equal(h.timers.size, 1)
  const queuedCallback = [...h.timers.values()][0].fn
  h.controller.pause()
  queuedCallback()
  await flush()
  assert.equal(h.requests.length, 1)
  assert.equal(h.controller.getState().evaluatedFrame, 7)
  assert.equal(h.timers.size, 0)
})

test('Three preview rejects bad coverage, invalid affine input, or non-preview objects before mutation', () => {
  const scene = new Scene()
  const left = new Object3D()
  const right = new Object3D()
  const editable = new Object3D()
  scene.add(left, right)
  const objects = new Map([['left', left], ['right', right]])
  applyWorldPose(scene, objects, {left: matrix(1.25), right: matrix(2.5)})
  assert.deepEqual(left.matrixWorld.elements, matrix(1.25))
  assert.deepEqual(right.matrixWorld.elements, matrix(2.5))
  const before = [left, right, editable].map(x => x.matrixWorld.elements.slice())
  const badInputs = [
    [objects, {left: matrix(3)}],
    [objects, {left: matrix(3), foreign: matrix(4)}],
    [objects, {left: matrix(3), right: [...matrix(4).slice(0, 15), 2]}],
    [new Map([['left', left], ['right', left]]), {left: matrix(3), right: matrix(4)}],
    [new Map([['left', left], ['right', editable]]), {left: matrix(3), right: matrix(4)}]
  ]
  for (const [map, pose] of badInputs) {
    assert.throws(() => applyWorldPose(scene, map, pose), TypeError)
    assert.deepEqual([left, right, editable].map(x => x.matrixWorld.elements.slice()), before)
  }
  scene.position.x = 2
  assert.throws(() => applyWorldPose(scene, objects, {left: matrix(3), right: matrix(4)}), TypeError)
  assert.deepEqual([left, right, editable].map(x => x.matrixWorld.elements.slice()), before)
})


test('declared preview IDs require every body and no foreign body before replacing the evaluated frame', async () => {
  const {controller: player, requests} = harness()
  player.setDocument({...docA, objectIds: ['Drop', 'Ground']})
  const initial = player.seek(7)
  requests[0].reply({matrices: {Ground: matrix(0), Drop: matrix(4)}})
  assert.equal(await initial, true)
  for (const invalid of [
    {Drop: matrix(3)},
    {Drop: matrix(3), Sneaky: matrix(0)},
    {Drop: matrix(3), Ground: matrix(0), Extra: matrix(1)}
  ]) {
    const next = player.seek(8)
    requests.at(-1).reply({matrices: invalid})
    assert.equal(await next, false)
    assert.equal(player.getState().evaluatedFrame, 7)
    assert.deepEqual(player.getState().matrices, {Ground: matrix(0), Drop: matrix(4)})
    assert.equal(player.getState().status, 'error')
  }
})
