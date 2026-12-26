import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {edgeAngleAvailable,edgeAngleEntries,edgeMeasureOffsets} from '../../../src/native-edge-angle-overlay.js'
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
const I=new T.Matrix4(),convert=p=>new T.Vector3(...p)
const mesh={vertices:[[-3,-1,0],[1,-1,0],[1,1,0],[0,-2,0],[0,0,-4],[0,1,-4]],
 edges:[[0,1],[1,2],[2,0],[0,3],[3,1],[4,5]],faces:[[0,1,2],[1,0,3]],hidden:{e:[],v:[],f:[1]},
 edgeAngleOverlay:{block:null,rotationUnit:'DEGREES',edges:[[1.0,.5,'57.296°','28.648°',[0,1]],null,null,null,null,null]}}
test('only native distinct two-face records, visible shared edge and actual selection domains use native angle label',()=>{
 const run=(mode,sel,space,m=mesh)=>edgeAngleEntries(T,m,mode,sel,space,I,camera,400,400,convert)
 assert.ok(edgeAngleAvailable(mesh))
 assert.deepEqual(run('e',[0,1,5],'GLOBAL'),[{id:0,x:150,y:300,angle:.5,label:'28.648°',space:'GLOBAL'}])
 assert.deepEqual(run('v',[0,1],'LOCAL'),[{id:0,x:150,y:300,angle:1,label:'57.296°',space:'LOCAL'}])
 assert.deepEqual(run('f',[0],'LOCAL'),run('v',[0,1],'LOCAL'))
 assert.deepEqual(run('e',[0],'LOCAL',{...mesh,hidden:{...mesh.hidden,v:[0]}}),[])
 assert.deepEqual(run('e',[0],'LOCAL',{...mesh,edgeAngleOverlay:{block:null,edges:[[1,.5,'x','y',[0,0]],null,null,null,null,null]}}),[])
 assert.deepEqual(run('e',[0],'LOCAL',{...mesh,edgeAngleOverlay:{block:'unknown',edges:mesh.edgeAngleOverlay.edges}}),[])
})
test('two enabled native edge overlays shift their baselines by opposite five pixels, single overlay centered',()=>{
 assert.deepEqual(edgeMeasureOffsets(true,true),{length:-5,angle:5,index:0})
 assert.deepEqual(edgeMeasureOffsets(true,false),{length:0,angle:0,index:0})
 assert.deepEqual(edgeMeasureOffsets(false,true),{length:0,angle:0,index:0})
})
