import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localViewTarget,inLocalView} from '../src/local-view.mjs'

const base={selected:['Panel'],active:'Panel',objects:[
  {name:'Panel',kind:'MESH',visible:true,selectable:true},
  {name:'Reference',kind:'CAMERA',visible:true,selectable:true},
]}
test('only the visible single active mesh scopes local view, without changing scene visibility',()=>{
  assert.equal(localViewTarget(base),'Panel')
  assert.equal(inLocalView('Panel','Panel'),true)
  assert.equal(inLocalView('Panel','Reference'),false)
  assert.equal(inLocalView(null,'Reference'),true)
  assert.equal(base.objects[1].visible,true)
})
test('mismatched, hidden, non-mesh and modal targets do not enter local view',()=>{
  for(const patch of [
    {selected:['Panel','Reference']},{selected:[]},{selected:['Reference'],active:'Reference'},
    {objects:[{name:'Panel',kind:'MESH',hidden:true}]},
    {objects:[{name:'Panel',kind:'MESH',selectable:false}]},
    {previewing:true},{inCamera:true},{busy:true},{modal:true},
  ])assert.equal(localViewTarget({...base,...patch}),null)
})
