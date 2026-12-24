import test from 'node:test'
import assert from 'node:assert/strict'
import {captureObjectDeleteScope,objectDeleteCommand,validObjectDeleteReceipt} from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
const object='Target'
const target={name:object,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,
 viewportGloballyHidden:false,renderHidden:false,selectableInView:true,count:[8,12,6],editable:true}
const other={...target,name:'Survivor',count:[4,4,1]}
const mesh={name:object,editable:true,objectHidden:false}
const live=(rows=[target,other])=>({enabled:true,state:{objects:rows,mesh,revision:2,scene:'Scene',frame:1,objectSelection:rows.some(o=>o.name==='Survivor')?{selected:['Survivor'],active:'Survivor'}:{selected:[object],active:object}},object,
 display:'object',selection:{selected:[object],active:object},mesh,workspace:'layout',epoch:0,generation:0})
test('draft strict browser singleton, confirmed one-shot command; native archived selection is deliberately not browser intent',()=>{
 const a=live();a.state.objectSelection={selected:['Survivor'],active:'Survivor'}
 const scope=captureObjectDeleteScope(a);assert.ok(scope)
 assert.equal(objectDeleteCommand(scope,a,false),null)
 assert.deepEqual(objectDeleteCommand(scope,a,true),{op:'delete_mesh_object',object,data:{mode:'OBJECT',selected:[object],confirm:true}})
 for(const change of [{display:'edit'},{enabled:false},{selection:{active:object,selected:[object,'Survivor']}},
   {selection:{active:'Survivor',selected:[object]}},{object:'Survivor'},{workspace:'modeling'},
   {epoch:1},{generation:1},{state:{...a.state}},{mesh:{...mesh}}]){
  assert.equal(objectDeleteCommand(scope,{...a,...change},true),null)
 }
 assert.equal(captureObjectDeleteScope(live([{...target,parent:'Child'},other])),null)
 assert.equal(captureObjectDeleteScope(live([{...target,hidden:true},other])),null)
 assert.equal(captureObjectDeleteScope(live([{...target,editable:false},other])),null)
})
test('draft receipt exact single removed target with unaffected survivor rows, no stale revision/select or phantom mesh; final mesh null supported',()=>{
 const a=live(),scope=captureObjectDeleteScope(a)
 const reply={revision:3,scene:'Scene',frame:1,objects:[other],mesh:{name:'Survivor'},objectSelection:{selected:['Survivor'],active:'Survivor'},selected:[],
  objectDeletion:{object,data:'TargetMesh',collection:'Collection',remainingObjectCount:1},context:[]}
 assert.ok(validObjectDeleteReceipt(reply,scope))
 for(const malformed of [{revision:2},{revision:4},{scene:'Other'},{frame:2},{objects:[target,other]},
  {objects:[{...other,count:[7,4,1]}]},{objects:[]},{mesh},{selected:[0]},
  {objectSelection:{selected:[object],active:object}},{context:[{name:object,kind:'MESH'}]},{mesh:null},
  {objectSelection:{selected:[],active:'Survivor'}},{objectSelection:{selected:['Survivor'],active:null}},
  {objectDeletion:{...reply.objectDeletion,object:'Survivor'}},{objectDeletion:{...reply.objectDeletion,remainingObjectCount:9}}]){
  assert.equal(validObjectDeleteReceipt({...reply,...malformed},scope),false)
 }
 const last=captureObjectDeleteScope(live([target]))
 assert.ok(validObjectDeleteReceipt({...reply,objects:[],mesh:null,objectSelection:{selected:[],active:null},
  objectDeletion:{...reply.objectDeletion,remainingObjectCount:0}},last))
})
test('draft receipt preserves exact archived surviving native picks despite web singleton; exact Python-order mesh fallback and context identities',()=>{
 const camera={...other,name:'Camera',kind:'CAMERA',count:null,editable:false}
 const aMesh={...other,name:'A-Mesh'},zMesh={...other,name:'Z-Mesh'}
 const a=live([target,aMesh,zMesh,camera])
 a.state.objectSelection={selected:[object,'Z-Mesh','Camera'],active:object}
 const scope=captureObjectDeleteScope(a)
 assert.deepEqual(scope.expectedSelection,{selected:['Camera','Z-Mesh'],active:null})
 assert.equal(scope.expectedMesh,'A-Mesh')
 const r={revision:3,scene:'Scene',frame:1,objects:[aMesh,zMesh,camera],mesh:{name:'A-Mesh'},
  objectSelection:{selected:['Z-Mesh','Camera'],active:null},selected:[],
  objectDeletion:{object,data:'TargetMesh',collection:'Collection',remainingObjectCount:3},
  context:[{name:'Camera',kind:'CAMERA'},{name:'Z-Mesh',kind:'MESH'}]}
 assert.ok(validObjectDeleteReceipt(r,scope))
 for(const patch of [{mesh:null},{mesh:{name:'Z-Mesh'}},{objectSelection:{selected:['Camera'],active:null}},
  {objectSelection:{selected:['Camera','Z-Mesh'],active:'Camera'}},
  {objectSelection:{selected:['Camera','Camera'],active:null}},
  {context:[null]},{context:[{name:'Camera',kind:'MESH'}]},
  {context:[{name:'Camera',kind:'CAMERA'},{name:'Camera',kind:'CAMERA'}]},
  {context:[{name:'A-Mesh',kind:'MESH'}]}]){
  assert.equal(validObjectDeleteReceipt({...r,...patch},scope),false)
 }
 a.state.objectSelection={active:'Camera',selected:['Camera','Z-Mesh']}
 assert.equal(objectDeleteCommand(scope,a,true),null)
 const cameraActive=captureObjectDeleteScope(a)
 assert.equal(cameraActive.expectedMesh,'A-Mesh')
 assert.ok(validObjectDeleteReceipt({...r,objectSelection:{active:'Camera',selected:['Camera','Z-Mesh']}},cameraActive))
 a.state.objectSelection={active:'Z-Mesh',selected:['Camera','Z-Mesh']}
 const zActive=captureObjectDeleteScope(a)
 assert.equal(zActive.expectedMesh,'Z-Mesh')
 assert.ok(validObjectDeleteReceipt({...r,mesh:{name:'Z-Mesh'},objectSelection:{active:'Z-Mesh',selected:['Camera','Z-Mesh']},
  context:[{name:'A-Mesh',kind:'MESH'}]},zActive))
})
