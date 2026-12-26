import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activeCameraTarget,selectActiveCamera} from '../../../src/object-select-active-camera.mjs'
const row=(name,kind,hidden=false,visibleInView=true,selectableInView=true,sceneCamera=false)=>({name,kind,hidden,visibleInView,selectableInView,inspection:{sceneCamera}})
const cam=(name,source)=>({name,source})
const state={sceneCamera:{name:'Scene'},layout:[
  {name:'Layout',view:{localCamera:null,selectionCamera:cam('Scene','SCENE')}},
  {name:'Modeling',view:{localCamera:{name:'Local'},selectionCamera:cam('Local','LOCAL')}},
  {name:'Empty Local',view:{localCamera:null,selectionCamera:null}},
  {name:'Locked',view:{localCamera:{name:'Locked'},selectionCamera:cam('Locked','LOCAL')}},
  {name:'Hidden',view:{localCamera:{name:'Hidden'},selectionCamera:cam('Hidden','LOCAL')}}
],objects:[row('Scene','CAMERA',false,true,true,true),row('Local','CAMERA'),row('Mesh','MESH'),row('Invisible','MESH',true,false,false),
  row('Locked','CAMERA',false,true,false),row('Hidden','CAMERA',true,false,false)]}
test('actual saved reference viewport decides scene vs local, no preview projection requirement',()=>{
  assert.deepEqual(activeCameraTarget(state,'Layout'),cam('Scene','SCENE'))
  assert.deepEqual(activeCameraTarget(state,'Modeling'),cam('Local','LOCAL'))
  for(const ref of ['Empty Local','Locked','Hidden','Absent'])assert.equal(activeCameraTarget(state,ref),null)
})
test('native default replace clears visible selection, activates only exact camera, preserves hidden',()=>{
  const current={active:'Mesh',selected:['Mesh','Invisible']}
  assert.deepEqual(selectActiveCamera(current,state,'Layout'),{active:'Scene',selected:['Invisible','Scene']})
  assert.deepEqual(selectActiveCamera(current,state,'Modeling'),{active:'Local',selected:['Invisible','Local']})
  assert.equal(selectActiveCamera(current,state,'Empty Local'),null)
})
test('metadata mismatch and ambiguity safely refuse rather than guessing a camera',()=>{
  assert.equal(activeCameraTarget({...state,sceneCamera:{name:'Local'}},'Layout'),null)
  assert.equal(activeCameraTarget({...state,objects:[...state.objects,row('Scene','CAMERA')]},'Layout'),null)
  assert.equal(activeCameraTarget({...state,layout:[...state.layout,state.layout[0]]},'Layout'),null)
  assert.equal(selectActiveCamera({active:'missing',selected:['missing']},state,'Layout'),null)
})
