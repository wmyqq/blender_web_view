import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pickBox} from '../src/select.js'
const projection=[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([x,y])=>[{x,y,z:.5},{x,y,z:-.5}])
const mesh={faces:[[0,2,4,6],[1,3,5,7]],edges:[[0,2],[2,4],[4,6],[6,0],[1,3],[3,5],[5,7],[7,1]],
  tri:[[0,2,4,0],[0,4,6,0],[1,3,5,1],[1,5,7,1]]}
test('box selection excludes hidden layers in solid and includes them in X-Ray',()=>{
  const r={l:-2,r:2,t:-2,b:2}
  assert.deepEqual(pickBox(mesh,projection,r,'v',false),[1,3,5,7])
  assert.deepEqual(pickBox(mesh,projection,r,'v',true),[0,1,2,3,4,5,6,7])
  assert.deepEqual(pickBox(mesh,projection,r,'e',false),[4,5,6,7])
  assert.deepEqual(pickBox(mesh,projection,r,'f',false),[1])
  assert.deepEqual(pickBox(mesh,projection,r,'f',true),[0,1])
})
test('solid face can intersect box without a vertex inside it',()=>{
  assert.deepEqual(pickBox(mesh,projection,{l:.3,r:.5,t:.3,b:.5},'f',false),[1])
})
test('box selection prefers a fully contained applicable edge and otherwise uses crossings',()=>{
  const pts=[{x:2,y:2,z:0},{x:8,y:2,z:0},{x:-4,y:6,z:0},{x:14,y:6,z:0}]
  const edges={edges:[[0,1],[2,3]],tri:[],faces:[]}
  const full={l:0,r:10,t:0,b:10}, narrow={...full,t:5,b:7}
  assert.deepEqual(pickBox(edges,pts,full,'e',true),[0])
  assert.deepEqual(pickBox(edges,pts,narrow,'e',true),[1])
  assert.deepEqual(pickBox(edges,pts,full,'e',true,1e-5,id=>id!==0),[1])
  assert.deepEqual(pickBox({...edges,hidden:{e:[0]}},pts,full,'e',true),[1])
})
test('X-Ray does not unhide edit vertices or select a face away from its dot',()=>{
  const hiddenMesh={...mesh,hidden:{v:[0],f:[0]}}
  assert.deepEqual(pickBox(hiddenMesh,projection,{l:-2,r:2,t:-2,b:2},'v',true),[1,2,3,4,5,6,7])
  assert.deepEqual(pickBox(hiddenMesh,projection,{l:.6,r:1.2,t:.6,b:1.2},'f',true),[])
})
