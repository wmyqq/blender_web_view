import assert from 'node:assert/strict'
import test from 'node:test'
import {acceptUvReply, fitUv, panUv, projectUv, readUvGeometry, sameUvRequest, unprojectUv,
  visibleFaceHighlight, zoomUv} from '../../../src/modules/uv-01/uv-view.mjs'

const faces = [[0,1,2,3],[1,4,5,2]]
const data = {faces:[{id:0,uv:[[-1,0],[0,0],[0,1],[-1,1]]},{id:1,uv:[[2,0],[3,0],[3,1],[2,1]]}]}

test('UV view preserves independent ordered face corners at a seam and UVs outside the unit tile', () => {
  const raw = readUvGeometry(data,faces)
  assert.deepEqual(raw.bounds,{minU:-1,minV:0,maxU:3,maxV:1})
  assert.deepEqual(raw.visible,data.faces)
  // Mesh vertices 1,2 are shared. Their UV corners are not shared.
  assert.deepEqual(raw.visible[0].uv.slice(1,3),[[0,0],[0,1]])
  assert.deepEqual(raw.visible[1].uv[0],[2,0])
  assert.deepEqual(readUvGeometry({faces:[data.faces[1]]},faces,[0]).bounds,{minU:2,minV:0,maxU:3,maxV:1})
  assert.equal(readUvGeometry({faces:[]},faces,[0,1]).bounds,null)
})

test('UV view rejects malformed or partial polygon-corner data instead of using wrong face IDs', () => {
  const [a,b]=data.faces
  for (const malformed of [[null,b],[a,a],[a],[a,{...b,id:2}],[a,{...b,uv:[[0,0],[0,1],[1,1]]}],
    [a,{...b,uv:[[0,0],[0,1],[1,1,1],[1,0]]}],[a,{...b,uv:[[NaN,0],[0,1],[1,1],[1,0]]}]]) {
    assert.equal(readUvGeometry({faces:malformed},faces,[]),null)
  }
  assert.equal(readUvGeometry(data,faces,[1]),null)
  assert.deepEqual(readUvGeometry({faces:[]},[]),{visible:[],bounds:null})
})

test('UV viewing falls back to archived face count without inventing a cage or a visible selection', () => {
  assert.deepEqual(readUvGeometry({faces:[data.faces[1]]},null,null,2).visible,[data.faces[1]])
  assert.deepEqual(readUvGeometry({faces:[data.faces[1]]},null,[0],2).visible,[data.faces[1]])
  assert.equal(readUvGeometry({faces:[data.faces[1]]},null,null,1),null)
  assert.equal(readUvGeometry(data,null),null)
  assert.equal(readUvGeometry({faces:[{id:1,uv:[[0,0],[1,0]]}]},null,null,2),null)
  assert.deepEqual(visibleFaceHighlight({display:'edit',mode:'f',ids:[1],faces:null}),[])
})

test('UV fit uses square units with V upwards, including tiny and collapsed UV regions', () => {
  const view=fitUv(readUvGeometry(data,faces).bounds,440,240)
  assert.deepEqual(projectUv(view,-1,0),[20,170])
  assert.deepEqual(projectUv(view,3,1),[420,70])
  assert.deepEqual(unprojectUv(view,420,70),[3,1])
  const collapsed = {minU:4,minV:8,maxU:4,maxV:8}
  assert.deepEqual(projectUv(fitUv(collapsed,100,80,20,false),4,8),[50,40])
  assert.deepEqual(projectUv(fitUv(collapsed,100,80),0,0),[40,60])
  const small = fitUv({minU:0,minV:0,maxU:1e-8,maxV:0},300,200,20,false)
  assert.ok(Number.isFinite(small.scale)&&small.scale>1e8)
  assert.equal(fitUv(null,440,0),null)
})

test('UV zoom retains the coordinate below the cursor; pan remains display only', () => {
  const view=fitUv(null,500,300)
  const coordinate=unprojectUv(view,120,130)
  const zoomed=zoomUv(view,2,120,130)
  assert.deepEqual(projectUv(zoomed,...coordinate),[120,130])
  const delta = projectUv(panUv(zoomed,20,-30),...coordinate)
  assert.deepEqual(delta.map(Math.round),[140,100])
  assert.equal(zoomUv(zoomed,Infinity),zoomed)
  assert.equal(zoomUv(view,100000).scale,view.fitScale*128)
})

test('only 3D face mode shares visible local polygon selection with the UV display', () => {
  assert.deepEqual(visibleFaceHighlight({display:'edit',mode:'f',ids:[1,1,0,-1,3,0.5],faces,hiddenIds:[1]}),[0])
  assert.deepEqual(visibleFaceHighlight({display:'edit',mode:'e',ids:[1,0],faces}),[])
  assert.deepEqual(visibleFaceHighlight({display:'object',mode:'f',ids:[1],faces}),[])
})

test('UV reads accept only the latest exact map, document, mesh and revision', () => {
  const current = {epoch:3,revision:5,object:'Mesh',uvMap:' UV原图 ',request:11}
  const reply={object:'Mesh',revision:5,map:' UV原图 ',faces:data.faces}
  assert.equal(acceptUvReply({...current},current,reply),true)
  for (const fields of [{epoch:4},{revision:6},{object:'Other'},{uvMap:'UV原图'},{request:12}]) {
    assert.equal(sameUvRequest(current,{...current,...fields}),false)
    assert.equal(acceptUvReply(current,{...current,...fields},reply),false)
  }
  assert.equal(sameUvRequest({},{}),false)
  assert.equal(sameUvRequest({...current,uvMap:null},{...current,uvMap:null}),true)
  assert.equal(acceptUvReply(current,current,{...reply,map:reply.map.trim()}),false)
  assert.equal(acceptUvReply(current,current,{...reply,revision:6}),false)
})
