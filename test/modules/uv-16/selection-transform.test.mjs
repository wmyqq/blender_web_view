import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'node:test'
import { fitUv, panUv, projectUv, zoomUv } from '../../../src/modules/uv-01/uv-view.mjs'
import {
  allUvElements, buildUvSelectionTopology, changeUvSelection, pickUvElement,
  remapUvSelectionKeys, uvSelectionCorners, uvSelectionPivot,
} from '../../../src/modules/uv-16/uv-selection.mjs'
import {
  applyUvTransformPreview, captureUvTransform, previewUvTransform, sameUvTransformScope,
} from '../../../src/modules/uv-16/uv-transform.mjs'

const ref = (face, corner) => ({ face, corner })
function fixture() {
  return {
    mesh: [[0, 1, 2], [1, 0, 3], [4, 5, 6], [10, 7, 8], [0, 1, 9]],
    // Reverse winding on the shared mesh edge, face 2 exactly overlaps
    // face 0, unrelated face 3 overlaps at one UV vertex, face 4 is hidden.
    visible: [
      { id: 2, uv: [[0, 0], [1, 0], [0, 2]] },
      { id: 1, uv: [[1, 0], [0, 0], [2, -1]] },
      { id: 3, uv: [[0, 2], [-2, 2], [-1, 3]] },
      { id: 0, uv: [[0, 0], [1, 0], [0, 2]], pinned: [true, false, true] },
    ],
  }
}
const view = fitUv({ minU: -2, maxU: 3, minV: -2, maxV: 3 }, 500, 400)
const hit = (topology, mode, u, v, currentView = view) =>
  pickUvElement(topology, mode, currentView, ...projectUv(currentView, u, v))
const near = (value, target, eps = 1e-7) => ok(Math.abs(value - target) <= eps, `${value} != ${target}`)

test('UV topology uses original face/corner order and shares a backwards edge across visible faces', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  deepEqual(topology.islands.map(item => item.faces), [[0, 1], [2], [3]])
  equal(topology.points.length, 10)
  equal(topology.edges.length, 11)
  deepEqual(topology.points[0], {
    key: 'v:0:0', uv: [0, 0], corners: [ref(0, 0), ref(1, 1)], pointKeys: ['v:0:0'],
  })
  deepEqual(topology.edges[0].corners, [ref(0, 0), ref(0, 1), ref(1, 0), ref(1, 1)])
  equal(visible[3].pinned[0], true)
  ok(uvSelectionCorners(topology, 'island', allUvElements(topology, 'island')).every(row => row.face !== 4))
})

test('UV island membership uses actual corner split, not Mark Seam flags, or mere positional overlap', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  equal(topology.points.filter(({ uv }) => uv[0] === 0 && uv[1] === 0).length, 2)
  equal(topology.points.filter(({ uv }) => uv[0] === 0 && uv[1] === 2).length, 3)
  // A caller retaining mesh seam hints must not introduce a cut unless the
  // actual UV endpoint values differ; same behavior for flags true or false.
  for (const seamEdges of [[], [0]]) {
    const marked = buildUvSelectionTopology(visible, mesh, { edges: [[0,1]], seamEdges })
    deepEqual(marked.islands.map(item => item.faces), [[0,1],[2],[3]])
    equal(marked.edges.length, 11)
    deepEqual(uvSelectionCorners(marked,'edge',['e:0:0']), [ref(0,0),ref(0,1),ref(1,0),ref(1,1)])
  }
  visible[1].uv[0][1] = 0.2
  // A partially split edge is separate, but the still-stitched UV vertex
  // keeps the two polygons linked and participates in sticky edge endpoints.
  const partial = buildUvSelectionTopology(visible,mesh)
  deepEqual(partial.islands.map(item=>item.faces),[[0,1],[2],[3]])
  equal(partial.edges.length,12)
  deepEqual(uvSelectionCorners(partial,'edge',['e:0:0']),[ref(0,0),ref(0,1),ref(1,1)])
  deepEqual(uvSelectionCorners(partial,'edge',['e:1:0']),[ref(0,0),ref(1,0),ref(1,1)])
  visible[1].uv[1][1] = -0.2
  for (const seamEdges of [[], [0]]) {
    const split = buildUvSelectionTopology(visible, mesh, { edges:[[0,1]], seamEdges })
    deepEqual(split.islands.map(item => item.faces), [[0],[1],[2],[3]])
    equal(split.edges.length,12)
    deepEqual(uvSelectionCorners(split,'edge',['e:0:0']),[ref(0,0),ref(0,1)])
    deepEqual(uvSelectionCorners(split,'edge',['e:1:0']),[ref(1,0),ref(1,1)])
    deepEqual(uvSelectionCorners(split,'vertex',['v:0:0']),[ref(0,0)])
    deepEqual(uvSelectionCorners(split,'vertex',['v:1:1']),[ref(1,1)])
  }
})

test('hidden faces never serve as bridge, even when their original topology joins all three faces', () => {
  const mesh = [[0,1,2], [2,1,3,4], [4,3,5]]
  const byId = [
    {id:0,uv:[[0,0],[1,0],[0,1]]},
    {id:1,uv:[[0,1],[1,0],[1,1],[0,2]]},
    {id:2,uv:[[0,2],[1,1],[1,2]]},
  ]
  deepEqual(buildUvSelectionTopology(byId, mesh).islands.map(x=>x.faces), [[0,1,2]])
  const hidden = buildUvSelectionTopology([byId[2], byId[0]], mesh)
  deepEqual(hidden.islands.map(x=>x.faces), [[0],[2]])
  deepEqual(uvSelectionCorners(hidden, 'vertex', ['v:0:2','v:2:0']), [ref(0,2), ref(2,0)])
})

test('point/segment/interior picking is reproducible under pan and zoom, including overlapping islands', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  for (const map of [view, zoomUv(panUv(view, 62, -34), 3, 160, 300)]) {
    equal(hit(topology, 'vertex', 0, 0, map), 'v:0:0')
    equal(hit(topology, 'edge', .4, 0, map), 'e:0:0')
    equal(hit(topology, 'island', .2, .2, map), 'i:0')
    equal(hit(topology, 'island', -.8, 2.2, map), 'i:3')
    equal(hit(topology, 'island', 5, 4, map), null)
    equal(pickUvElement(topology, 'vertex', map, ...projectUv(map, .2, .2), 0), null)
  }
  deepEqual(uvSelectionCorners(topology, 'island', ['i:0']),
    [ref(0,0), ref(0,1), ref(0,2), ref(1,0), ref(1,1), ref(1,2)])
})

test('edge intersection is a hit without a join; a concave island does not fill its bounding box', () => {
  const visible = [
    {id:0,uv:[[0,0],[2,0],[2,.5],[.5,.5],[.5,2],[0,2]]},
    {id:1,uv:[[1,-1],[1,1],[3,-1]]},
  ]
  const topology = buildUvSelectionTopology(visible, [[0,1,2,3,4,5],[6,7,8]])
  equal(hit(topology, 'edge', 1, 0), 'e:0:0')
  equal(hit(topology, 'edge', 1, -.2), 'e:1:0')
  equal(hit(topology, 'island', 1.1, .25), 'i:0')
  equal(hit(topology, 'island', 1.6, 1.6), null)
  equal(topology.islands.length, 2)
})

test('collapsed UV edges and polygons are pickable precisely without creating imaginary welds', () => {
  const topology = buildUvSelectionTopology([{ id: 0, uv: [[.25,.25],[.25,.25],[.25,.25]] }], [[0,1,2]])
  equal(topology.points.length, 3)
  equal(topology.edges.length, 3)
  equal(hit(topology, 'vertex', .25, .25), 'v:0:0')
  equal(hit(topology, 'edge', .25, .25), 'e:0:0')
  equal(hit(topology, 'island', .25, .25), 'i:0')
  const [x,y] = projectUv(view,.25,.25)
  equal(pickUvElement(topology,'island',view,x+2,y+2),'i:0')
  equal(hit(topology,'island',.45,.45),null)
  deepEqual(uvSelectionCorners(topology, 'edge', ['e:0:0']), [ref(0, 0), ref(0, 1)])
})

test('plain replacement, Shift toggle, background deselect and A scope all keep canonical corner refs', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  const primary = changeUvSelection(topology, 'edge', ['e:0:2'], 'e:0:0')
  deepEqual(primary, ['e:0:0'])
  deepEqual(changeUvSelection(topology, 'edge', primary, null, {toggle:true}), primary)
  const shifted = changeUvSelection(topology, 'edge', primary, 'e:0:1', {toggle:true})
  deepEqual(shifted, ['e:0:0','e:0:1'])
  deepEqual(changeUvSelection(topology, 'edge', shifted, 'e:0:0', {toggle:true}), ['e:0:1'])
  deepEqual(changeUvSelection(topology, 'edge', shifted, null), [])
  deepEqual(uvSelectionCorners(topology, 'edge', shifted.reverse()), [
    ref(0,0), ref(0,1), ref(0,2), ref(1,0), ref(1,1),
  ])
  equal(uvSelectionCorners(topology, 'vertex', allUvElements(topology, 'vertex')).length, 12)
  equal(uvSelectionCorners(topology, 'edge', allUvElements(topology, 'edge')).length, 12)
  equal(uvSelectionCorners(topology, 'island', allUvElements(topology, 'island')).length, 12)
  deepEqual(changeUvSelection(topology, 'vertex', ['e:0:0', 'v:0:0'], null, {toggle:true}), ['v:0:0'])
})

test('selection pivot counts connected UV points once and never crosses offscreen coincident IDs', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  deepEqual(uvSelectionPivot(topology, 'island', ['i:0']), [.75, .25])
  deepEqual(uvSelectionPivot(topology, 'edge', ['e:0:0']), [.5, 0])
  deepEqual(uvSelectionPivot(topology, 'vertex', ['i:0','v:0:1','v:0:1']), [1,0])
  equal(uvSelectionPivot(topology, 'vertex', []), null)
})

test('invalid rows or original topology fail closed, without turning malformed values into hits', () => {
  const { visible, mesh } = fixture()
  equal(buildUvSelectionTopology([...visible, visible[0]], mesh), null)
  equal(buildUvSelectionTopology([{ id: 4, uv: [[1, 0], [0, Infinity], [0, 1]] }], mesh), null)
  equal(buildUvSelectionTopology([{ id: 4, uv: [[1, 0], [, 1], [0, 1]] }], mesh), null)
  equal(buildUvSelectionTopology([{ id: 0, uv: [[1, 0], [0, 1], [0, 1]] }], [[9, 9, 7]]), null)
  equal(pickUvElement(buildUvSelectionTopology(visible, mesh),'edge',view,NaN,0), null)
})

const triangle = () => buildUvSelectionTopology([{id: 0, uv: [[0,0],[1,0],[0,1]]}], [[0,1,2]])
const begin = (kind, topology, start, extra = {}) => {
  const [x, y] = projectUv(view, ...start)
  return captureUvTransform({ kind, topology, mode: 'island', keys: ['i:0'], view, x, y, pivot: [0,0], ...extra })
}
const drag = (gesture, u, v, opts) => previewUvTransform(gesture, ...projectUv(view, u, v), opts)

test('G maps screen axes to UV X/Y constraints, supports optional increments and ignores pins', () => {
  const topology = buildUvSelectionTopology([{id: 0, uv: [[0,0],[1,0],[0,1]], pinned:[true,false,true]}], [[0,1,2]])
  const gesture = begin('G', topology, [0, 0])
  const x = drag(gesture, .224, -.38, { axis:'X', snap:{translate:.125} })
  deepEqual(x.delta, [.25, 0])
  deepEqual(x.updates.map(x=>x.uv), [[.25,0],[1.25,0],[.25,1]])
  const y = drag(gesture, .224, -.38, { axis:'Y', snap:{translate:.125} })
  deepEqual(y.delta, [0, -.375])
  deepEqual(y.updates.map(x=>x.uv), [[0,-.375],[1,-.375],[0,.625]])
  deepEqual(drag(gesture, .02, -.04, {snap:true}).delta, [.02,-.04])
  deepEqual(drag(gesture, -.375, .375, {snap:{translate:.25}}).delta, [-.5,.5])
  deepEqual(topology.islands[0].polygons[0].uv, [[0,0],[1,0],[0,1]])
  equal(drag(gesture, 0, 0).noop, true)
})

test('R angles are counterclockwise in UV space, with signed/default/custom snaps', () => {
  const gesture = begin('R', triangle(), [.5,0])
  const rotation = drag(gesture, 0, .5)
  near(rotation.angle, Math.PI / 2)
  near(rotation.updates[1].uv[0], 0)
  near(rotation.updates[1].uv[1], 1)
  near(rotation.updates[2].uv[0], -1)
  near(rotation.updates[2].uv[1], 0)
  const theta = 23 * Math.PI / 180
  near(drag(gesture, Math.cos(theta), Math.sin(theta), { snap: true }).angle, Math.PI * 25 / 180)
  near(drag(gesture, Math.cos(theta), -Math.sin(theta), { snap: { rotate: Math.PI/6 } }).angle, -Math.PI/6)
  equal(drag(gesture, 0, 0), null)
  equal(begin('R', triangle(), [0,0]), null)
})

test('S supports signed radial and per-axis factors, snaps relative to 1 and admits 0', () => {
  const gesture = begin('S', triangle(), [.5,.5])
  const scale = drag(gesture, 1.1, 1.1, { snap: true })
  near(scale.scale[0], 2.2)
  near(scale.scale[1], 2.2)
  near(scale.updates[1].uv[0], Math.fround(2.2))
  deepEqual(drag(gesture, -.5, -.5, {snap:true}).scale, [-1,-1])
  deepEqual(drag(gesture, 0, 0).scale, [0,0])
  deepEqual(drag(gesture, 1, 3, {axis:'X', snap:{scale:.3}}).scale, [1.9,1])
  deepEqual(drag(gesture, 2, -1, {axis:'Y', snap:{scale:.25}}).scale, [1,-2])
  const singular = begin('S', triangle(), [0, .5])
  equal(drag(singular, 1, 1, {axis:'X'}), null)
  ok(drag(singular, 1, 1, {axis:'Y'}))
  equal(begin('S', triangle(), [0,0]), null)
})

test('stale scope, invalid increments and overflow cannot produce a commit preview', () => {
  const scope = { revision: 7, object: 'Mesh', uvMap: 'UVMap', epoch: 2 }
  const gesture = begin('G', triangle(), [0,0], { scope })
  ok(sameUvTransformScope(gesture.scope, scope))
  equal(sameUvTransformScope(gesture.scope, { ...scope, object: 'Other' }), false)
  equal(drag(gesture, .2, .2), null)
  equal(drag(gesture, .2, .2, {scope:{...scope, revision:8}}), null)
  equal(drag(gesture, .2, .2, {scope:{...scope, uvMap:'Second'}}), null)
  equal(drag(gesture, .2, .2, {scope:{...scope, epoch:3}}), null)
  equal(drag(gesture, .2, .2, {scope, snap:{translate:0}}), null)
  equal(drag(gesture, .2, .2, {scope, axis:'Z'}), null)
  equal(applyUvTransformPreview(gesture,{delta:[1000000,0]},{scope}), null)
  equal(applyUvTransformPreview(gesture,{delta:[Infinity,0]},{scope}), null)
  ok(applyUvTransformPreview(gesture,{delta:[999999,0]},{scope}))
})

test('rounding to native FLOAT2 gates no-op; a huge pivot cannot convert identity into an edit', () => {
  const topology = triangle()
  const gesture = begin('G', topology, [0,0], { mode:'vertex', keys:['v:0:1'] })
  const preview = applyUvTransformPreview(gesture, {delta:[1e-12,0]})
  equal(preview.noop, true)
  deepEqual(preview.updates,[{face:0,corner:1,uv:[1,0]}])
  const move = applyUvTransformPreview(gesture, {delta:[.125,-0]})
  equal(move.noop,false)
  deepEqual(move.updates,[{face:0,corner:1,uv:[1.125,0]}])
  for (const [kind, parameter] of [['R',{angle:0}],['S',{scale:[1,1]}]]) {
    const extreme = begin(kind, topology, [1,1], {pivot:[3e38,-3e38]})
    equal(applyUvTransformPreview(extreme,parameter).noop,true)
  }
})

test('all selection accepts over 12000 original corners within the existing view limit', () => {
  const n = 4001, visible = Array.from({length:n}, (_, id) => ({id,uv:[[0,0],[1,0],[0,1]]}))
  const mesh = visible.map(({id}) => [3*id,3*id+1,3*id+2])
  const topology = buildUvSelectionTopology(visible,mesh)
  const gesture = begin('G',topology,[0,0],{keys:allUvElements(topology,'island')})
  equal(gesture.corners.length,12003)
  equal(applyUvTransformPreview(gesture,{delta:[0,.25]}).updates.length,12003)
})

test('repeated clicks can cycle truly coincident points, edges, or islands without welding them', () => {
  const { visible, mesh } = fixture()
  const topology = buildUvSelectionTopology(visible, mesh)
  const cycle = (mode, u, v, cycleAfter) =>
    pickUvElement(topology, mode, view, ...projectUv(view,u,v), 7, {cycleAfter})
  equal(cycle('vertex', 0, 0, 'v:0:0'), 'v:2:0')
  equal(cycle('edge', .4, 0, 'e:0:0'), 'e:2:0')
  equal(cycle('island', .1, .1, 'i:0'), 'i:2')
  equal(cycle('island', .1, .1, 'i:2'), 'i:0')
  equal(cycle('island', 1.4, -.5, 'i:2'), 'i:0')
  deepEqual(uvSelectionCorners(topology,'island',['i:2']),[ref(2,0),ref(2,1),ref(2,2)])
})


test('UV-only regroup can retain original point, edge or face seeds after a UV weld', () => {
  const { visible, mesh } = fixture()
  const welded = buildUvSelectionTopology(visible,mesh)
  visible[1].uv[0][1] = -.5
  visible[1].uv[1][1] = -.25
  const split = buildUvSelectionTopology(visible,mesh)
  const points = changeUvSelection(split,'vertex',[],'v:1:1')
  const edges = changeUvSelection(split,'edge',[],'e:1:0')
  const islands = changeUvSelection(split,'island',[],'i:1')
  deepEqual(remapUvSelectionKeys(welded,'vertex',points),['v:0:0'])
  deepEqual(remapUvSelectionKeys(welded,'edge',edges),['e:0:0'])
  deepEqual(remapUvSelectionKeys(welded,'island',islands),['i:0'])
  deepEqual(remapUvSelectionKeys(welded,'island',['i:1','i:0','i:4']),['i:0'])
})


test('native sticky Shared Location and linked island join point-touching source geometry only', () => {
  const mesh = [[0,1,2],[0,3,4],[0,5,6],[7,8,9],[0,10,11]]
  const visible = [
    {id:0,uv:[[0,0],[1,0],[0,1]]},
    {id:1,uv:[[0,0],[-1,0],[0,-1]]},
    {id:2,uv:[[2,2],[3,2],[2,3]]},
    {id:3,uv:[[0,0],[1,0],[0,1]]},
    // Face 4 has the same source vertex and UV but is hidden.
  ]
  const topology = buildUvSelectionTopology(visible,mesh)
  deepEqual(topology.islands.map(item=>item.faces),[[0,1],[2],[3]])
  equal(topology.points.length,11)
  equal(topology.edges.length,12)
  deepEqual(uvSelectionCorners(topology,'vertex',['v:0:0']),[ref(0,0),ref(1,0)])
  deepEqual(uvSelectionCorners(topology,'edge',['e:0:0']),[ref(0,0),ref(0,1),ref(1,0)])
  const linked = [ref(0,0),ref(0,1),ref(0,2),ref(1,0),ref(1,1),ref(1,2)]
  deepEqual(uvSelectionCorners(topology,'island',['i:0']),linked)
  deepEqual(uvSelectionCorners(topology,'island',['i:2']),[ref(2,0),ref(2,1),ref(2,2)])
  equal(hit(topology,'island',-.2,-.2),'i:0')
  deepEqual(remapUvSelectionKeys(topology,'vertex',['v:1:0']),['v:0:0'])
  deepEqual(remapUvSelectionKeys(topology,'island',['i:1']),['i:0'])
  deepEqual(remapUvSelectionKeys(topology,'edge',['e:1:0']),['e:1:0'])
  const move = begin('G',topology,[0,0],{keys:['i:0']})
  deepEqual(applyUvTransformPreview(move,{delta:[.125,0]}).updates.map(({face,corner})=>ref(face,corner)),linked)
})


test('linked islands tolerate native near-location UVs, while sticky points and edges remain exact', () => {
  const mesh = [[0,1,2],[0,3,4],[0,5,6],[7,8,9]]
  const nearUv = Math.fround(.125001)
  const visible = [
    {id:0,uv:[[.125,.125],[1,0],[0,1]]},
    {id:1,uv:[[nearUv,.125],[-1,0],[0,-1]]},
    {id:2,uv:[[Math.fround(.1252),.125],[3,2],[2,3]]},
    {id:3,uv:[[.125,.125],[1,0],[0,1]]},
  ]
  const topology = buildUvSelectionTopology(visible,mesh)
  deepEqual(topology.islands.map(item=>item.faces),[[0,1],[2],[3]])
  equal(topology.points.length,12)
  equal(topology.edges.length,12)
  deepEqual(uvSelectionCorners(topology,'vertex',['v:0:0']),[ref(0,0)])
  deepEqual(uvSelectionCorners(topology,'edge',['e:0:0']),[ref(0,0),ref(0,1)])
  deepEqual(uvSelectionCorners(topology,'island',['i:0']),[ref(0,0),ref(0,1),ref(0,2),ref(1,0),ref(1,1),ref(1,2)])
})


test('native linked tolerance is inclusive per axis and uses descending seed grouping, not transitive closeness', () => {
  const mesh = [[0,1,2],[0,3,4],[0,5,6]]
  const rows = coords => coords.map(([u,v],id)=>({id,uv:[[Math.fround(u),Math.fround(v)],[1+id,1],[1+id,2]]}))
  const islands = coords => buildUvSelectionTopology(rows(coords),mesh).islands.map(item=>item.faces)
  deepEqual(islands([[0,0],[8e-5,8e-5],[.001,.001]]),[[0,1],[2]])
  deepEqual(islands([[0,0],[1e-4,0],[.001,0]]),[[0,1],[2]])
  deepEqual(islands([[.125,.125],[.1251,.125],[.13,.125]]),[[0],[1],[2]])
  const a=[0,0], b=[.000075,0], c=[.00015,0]
  deepEqual(islands([a,b,c]),[[0],[1,2]])
  deepEqual(islands([c,b,a]),[[0],[1,2]])
  deepEqual(islands([a,c,b]),[[0,1,2]])
})


test('island fallback picks nearby collapsed lines and cycles ties, but actual interiors take priority', () => {
  const topology = buildUvSelectionTopology([
    {id:0,uv:[[0,0],[1,0],[.5,0]]},
    {id:1,uv:[[0,0],[1,0],[.5,0]]},
    {id:2,uv:[[0,0],[1,0],[.5,1]]},
  ],[[0,1,2],[3,4,5],[6,7,8]])
  const [x,y] = projectUv(view,.5,0)
  equal(pickUvElement(topology,'island',view,x,y+2),'i:0')
  equal(pickUvElement(topology,'island',view,x,y+2,7,{cycleAfter:'i:0'}),'i:1')
  equal(pickUvElement(topology,'island',view,x,y+2,7,{cycleAfter:'i:1'}),'i:2')
  equal(pickUvElement(topology,'island',view,x,y-2),'i:2')
  equal(pickUvElement(topology,'island',view,x,y+8),null)
})
