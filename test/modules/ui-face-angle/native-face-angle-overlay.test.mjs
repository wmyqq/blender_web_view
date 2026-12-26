import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {faceAngleAvailable,faceAngleEntries} from '../../../src/native-face-angle-overlay.js'
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
const I=new T.Matrix4(),convert=p=>new T.Vector3(...p)
const row=(a,b,anchor,loop,v)=>[a,b,'a','b',anchor,loop,v]
const mesh={vertices:[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[0,1,1]],
 edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,2]],faces:[[0,1,2,3],[1,4,2]],
 hidden:{v:[],e:[],f:[1]},
 faceAngleOverlay:{rotationUnit:'DEGREES',block:null,faces:[
  [row(1.3,.7,[-.8,-.8,0],0,0),row(1.4,1.7,[.8,-.8,0],1,1),
   row(1.5,2.1,[.8,.8,0],2,2),row(1.6,2.2,[-.8,.8,0],3,3)],null]}}
test('selected face and flushed full edge/vertex selection show one unique native label per corner',()=>{
 const run=(mode,sel,space='LOCAL',m=mesh)=>faceAngleEntries(T,m,mode,sel,space,I,camera,400,400,convert)
 assert.ok(faceAngleAvailable(mesh))
 const local=run('f',[0]),global=run('f',[0],'GLOBAL')
 assert.equal(local.length,4)
 assert.deepEqual(local.map(x=>x.id),['0:0','0:1','0:2','0:3'])
 assert.deepEqual(local.map(x=>x.loop),[0,1,2,3])
 assert.deepEqual(local.map(x=>[Math.round(x.x),Math.round(x.y)]),[[120,280],[280,280],[280,120],[120,120]])
 assert.deepEqual(global.map(x=>[x.angle,x.label]),[[.7,'b'],[1.7,'b'],[2.1,'b'],[2.2,'b']])
 assert.deepEqual(run('e',[0,1,2,3]),local)
 assert.deepEqual(run('v',[0,1,2,3]),local)
 assert.deepEqual(run('v',[0,1]),[])
 assert.deepEqual(run('e',[0,1]),[])
 assert.deepEqual(run('f',[1]),[])
 assert.deepEqual(run('f',[0],'LOCAL',{...mesh,hidden:{...mesh.hidden,v:[0]}}),[])
})
test('invalid loop identity and outside-view native corners are withheld without shifting IDs',()=>{
 const run=m=>faceAngleEntries(T,m,'f',[0],'LOCAL',I,camera,400,400,convert)
 const bad=structuredClone(mesh)
 bad.faceAngleOverlay.faces[0][1][6]=0
 bad.faceAngleOverlay.faces[0][2][4]=[4,4,0]
 bad.faceAngleOverlay.faces[0][3]=null
 assert.deepEqual(run(bad).map(x=>x.id),['0:0'])
 assert.deepEqual(run({...mesh,faceAngleOverlay:{...mesh.faceAngleOverlay,block:'unavailable'}}),[])
})
