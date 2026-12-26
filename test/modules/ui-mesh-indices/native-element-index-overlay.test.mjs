import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {elementIndexAvailable,elementIndexEntries} from '../../../src/native-element-index-overlay.js'
import {edgeMeasureOffsets} from '../../../src/native-edge-angle-overlay.js'
const cam=new T.OrthographicCamera(-2,2,2,-2,.1,100)
cam.position.set(0,0,10);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix()
const I=new T.Matrix4(),conv=p=>new T.Vector3(...p)
const vertices=[[-3,-1,0],[1,-1,0],[1,1,0],[0,2,0],[3,-2,0],[-1,0,0]]
const edges=[[0,1],[1,2],[2,0],[4,5]],faces=[[0,1,2]]
const mesh={vertices,edges,faces,hidden:{v:[4],e:[3],f:[]},
  elementIndexOverlay:{block:null,vertices:vertices.map((p,i)=>i===4?null:p),edges:[...edges.slice(0,3),null],faces:[[faces[0],[-1/3,-1/3,0]]]}}
const run=(mode,sel,m=mesh)=>elementIndexEntries(T,m,mode,sel,I,cam,400,400,conv)
test('original debug index labels only selected active domain, exact native point/midpoint/median',()=>{
 assert.ok(elementIndexAvailable(mesh,'v'))
 assert.deepEqual(run('v',[1,2,4,99,1]).map(r=>[r.id,r.label,r.x,r.y]),[['v:1','1',300,300],['v:2','2',300,100]])
 assert.deepEqual(run('e',[0,1,3]).map(r=>[r.id,r.index,r.x,r.y]),[['e:0',0,150,300],['e:1',1,300,200]])
 const f=run('f',[0]);assert.equal(f.length,1);assert.equal(f[0].label,'0');assert.equal(f[0].id,'f:0')
 assert.ok(Math.abs(f[0].x-166.6667)<.001&&Math.abs(f[0].y-233.3333)<.001)
 assert.deepEqual(run('v',[0]),[]) // clipped, not fabricated at screen edge
 assert.deepEqual(run('f',[]),[])
})
test('unverified native identity/hidden vertices/invalid scope safely withheld',()=>{
 const bad=structuredClone(mesh);bad.elementIndexOverlay.faces[0][0]=[0,2,1]
 assert.deepEqual(run('f',[0],bad),[])
 bad.elementIndexOverlay.edges[0]=[1,0]
 assert.deepEqual(run('e',[0],bad),[])
 assert.deepEqual(run('v',[1],{...mesh,hidden:{...mesh.hidden,v:[1,4]}}),[])
 assert.deepEqual(run('v',[1],{...mesh,elementIndexOverlay:{...mesh.elementIndexOverlay,block:'invalid'}}),[])
})
test('official edge text count offsets exact 0/5/10 and two-flag index opposite',()=>{
 const cases=[
  [[false,false,false],{length:0,angle:0,index:0}],
  [[true,false,false],{length:0,angle:0,index:0}],
  [[false,true,false],{length:0,angle:0,index:0}],
  [[false,false,true],{length:0,angle:0,index:0}],
  [[true,true,false],{length:-5,angle:5,index:0}],
  [[true,false,true],{length:-5,angle:0,index:5}],
  [[false,true,true],{length:0,angle:5,index:-5}],
  [[true,true,true],{length:-10,angle:10,index:0}],
 ]
 for(const [flags,offsets] of cases)assert.deepEqual(edgeMeasureOffsets(...flags),offsets)
})
