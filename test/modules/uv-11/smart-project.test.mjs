import test from 'node:test'
import assert from 'node:assert/strict'
import {uvUnwrapEligibility} from '../../../src/modules/uv-02/uv-unwrap.mjs'
import {DEFAULT_SMART_PROJECT,smartProjectSettings,smartProjectCommand} from '../../../src/modules/uv-11/smart-project.mjs'
const state={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'Cube',unwrapBlock:null,
 uvInfo:{block:null,active:'UVMap',maps:['UVMap']},viewerOpen:false,faces:[[0,1,2],[2,3,4]],ids:[1,0]}
const scope=uvUnwrapEligibility(state).scope
test('native defaults and selected sorted face IDs',()=>{
 const req=smartProjectCommand({scope,settings:DEFAULT_SMART_PROJECT},state)
 assert.deepEqual(req,{op:'uv_smart_project',object:'Cube',revision:4,data:{mode:'f',ids:[0,1],uvMap:'UVMap',...DEFAULT_SMART_PROJECT}})
})
test('invalid angle, margin, enum, flag and NaN rejected',()=>{
 for(const val of [{angleLimit:91},{islandMargin:-.01},{areaWeight:NaN},{rotateMethod:'CARDINAL'},{correctAspect:1}])
  assert.equal(smartProjectSettings({...DEFAULT_SMART_PROJECT,...val}),null)
})
test('cancellation and stale revision, object, selection are fenced',()=>{
 const input={scope,settings:DEFAULT_SMART_PROJECT}
 assert.equal(smartProjectCommand({...input,invalidated:true},state),null)
 for(const patch of [{revision:5},{object:'Other'},{ids:[1]},{mode:'e'}])
  assert.equal(smartProjectCommand(input,{...state,...patch}),null)
})
