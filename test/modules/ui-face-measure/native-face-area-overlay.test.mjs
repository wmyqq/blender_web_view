import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {faceAreaAvailable,faceAreaEntries} from '../../../src/native-face-area-overlay.js'
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
const I=new T.Matrix4(),conv=p=>new T.Vector3(...p)
const mesh={
 vertices:[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[0,0,-4],[1,0,-4],[0,1,-4]],
 edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,4]],
 faces:[[0,1,2,3],[4,5,6]],hidden:{v:[],e:[],f:[]},
 faceAreaOverlay:{block:null,faces:[[4,12,'4 m²','12 m²',[.2,-.3,0]],[.5,1.5,'0.5 m²','1.5 m²',[.33,.33,-4]]]}
}
test('area labels use actual native tessellation anchor rather than polygon center and native local/world area',()=>{
 const run=(mode,ids,space)=>faceAreaEntries(T,mesh,mode,ids,space,I,camera,400,400,conv)
 assert.ok(faceAreaAvailable(mesh))
 const local=run('f',[0],'LOCAL')[0],world=run('e',[0,1,2,3],'GLOBAL')[0]
 assert.ok(Math.abs(local.x-220)<1e-10&&Math.abs(local.y-230)<1e-10)
 assert.equal(local.area,4);assert.equal(local.label,'4 m²')
 assert.equal(world.x,local.x);assert.equal(world.y,local.y);assert.equal(world.area,12);assert.equal(world.label,'12 m²')
 assert.deepEqual(run('v',[0,1,2],'LOCAL'),[])
 assert.deepEqual(run('v',[0,1,2,3],'LOCAL'),[local])
 const occluded=run('f',[1],'LOCAL')[0];assert.equal(occluded.area,.5);assert.equal(occluded.label,'0.5 m²')
})
test('hidden, unavailable, outside-anchor or malformed area records do not create false text',()=>{
 const run=m=>faceAreaEntries(T,m,'f',[0],'LOCAL',I,camera,400,400,conv)
 assert.deepEqual(run({...mesh,hidden:{...mesh.hidden,f:[0]}}),[])
 assert.deepEqual(run({...mesh,hidden:{...mesh.hidden,v:[0]}}),[])
 assert.deepEqual(run({...mesh,faceAreaOverlay:{...mesh.faceAreaOverlay,block:'unavailable'}}),[])
 assert.deepEqual(run({...mesh,faceAreaOverlay:{block:null,faces:[[4,12,'4','12',[3,0,0]],null]}}),[])
 assert.deepEqual(run({...mesh,faceAreaOverlay:{block:null,faces:[[4,12,'4','12',[NaN,0,0]],null]}}),[])
})
