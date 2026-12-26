import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {edgeMeasureAvailable,edgeMeasureEntries,projectEdgeMeasure} from '../../../src/native-edge-measure-overlay.js'
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
const I=new T.Matrix4()
const conv=p=>new T.Vector3(...p)
const mesh={
 vertices:[[-3,-1,0],[1,-1,0],[1,1,0],[-3,1,0],[0,0,-4],[0,1,-4],
  [0,2,0],[1,2,0]],edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[6,7]],
 faces:[[0,1,2,3]],hidden:{e:[5],v:[],f:[]},
 edgeMeasureOverlay:{block:null,edges:[[4,8,'4 m','8 m'],[2,3,'2 m','3 m'],[4,8,'4 m','8 m'],
  [2,3,'2 m','3 m'],[1,1.5,'1 m','1.5 m'],null]}
}
test('measurement uses actual selected edge or flushed vertex/face edges and native local/global strings',()=>{
 const run=(mode,sel,space)=>edgeMeasureEntries(T,mesh,mode,sel,space,I,camera,400,400,conv)
 assert.ok(edgeMeasureAvailable(mesh))
 assert.deepEqual(run('e',[0,5],'LOCAL'),[{id:0,x:150,y:300,length:4,label:'4 m',space:'LOCAL'}])
 assert.deepEqual(run('v',[0,1],'GLOBAL'),[{id:0,x:150,y:300,length:8,label:'8 m',space:'GLOBAL'}])
 const face=run('f',[0],'LOCAL')
 assert.deepEqual(face.map(e=>e.id),[0,1,2]) // edge3 fully clipped outside
 assert.equal(face[0].length,4) // full edge, not its clipped length
 // Source native text is projection only, including an occluded selected edge.
 assert.deepEqual(run('e',[4],'LOCAL'),[{id:4,x:200,y:150,length:1,label:'1 m',space:'LOCAL'}])
 assert.deepEqual(run('v',[0],'LOCAL'),[])
 assert.equal(edgeMeasureAvailable({...mesh,edgeMeasureOverlay:{...mesh.edgeMeasureOverlay,block:'unsupported'}}),false)
 assert.deepEqual(edgeMeasureEntries(T,{...mesh,hidden:{...mesh.hidden,v:[0]}},'e',[0],'LOCAL',I,camera,400,400,conv),[])
})
test('homogeneous clip anchors actual world midpoint after lateral clipping, not naive screen midpoint',()=>{
 const p=new T.PerspectiveCamera(90,1,.1,100);p.updateMatrixWorld(true);p.updateProjectionMatrix()
 // At z=-2 left endpoint x=-4 is out of frame; the other x=1,z=-4.
 // Clip left against x>=z: -4+5t >= -2-2t => t=2/7, use (2/7+1)/2.
 const a=new T.Vector3(-4,0,-2),b=new T.Vector3(1,0,-4)
 const t=(2/7+1)/2,expected=a.clone().lerp(b,t).project(p)
 const q=projectEdgeMeasure(T,a,b,p,400,400)
 assert.ok(Math.abs(q.x-(expected.x+1)*200)<1e-10);assert.equal(q.y,200)
 assert.equal(projectEdgeMeasure(T,new T.Vector3(0,0,1),new T.Vector3(1,0,1),p,400,400),null)
 assert.equal(projectEdgeMeasure(T,new T.Vector3(5,0,-1),new T.Vector3(6,0,-1),p,400,400),null)
})
