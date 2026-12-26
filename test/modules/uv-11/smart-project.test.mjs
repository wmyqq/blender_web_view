import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_SMART_PROJECT,smartProjectEligibility,smartProjectSettings,smartProjectCommand} from '../../../src/modules/uv-11/smart-project.mjs'
const state={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'Cube',unwrapBlock:null,smartProjectBlock:null,smartProjectLimit:30000,
 uvInfo:{block:null,active:'UVMap',maps:['UVMap']},viewerOpen:false,faces:[[0,1,2],[2,3,4]],ids:[1,0]}
const scope=smartProjectEligibility(state).scope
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

test('own native permission allows unselected hidden faces, but never selected hidden faces',()=>{
 const mixed={...state,unwrapBlock:'old unrelated unwind restriction',hidden:{f:[1]},ids:[0]}
 assert.ok(smartProjectEligibility(mixed).scope)
 assert.equal(smartProjectEligibility({...mixed,ids:[0,1]}).scope,null)
 assert.equal(smartProjectEligibility({...mixed,smartProjectBlock:'shared mesh'}).scope,null)
 assert.equal(smartProjectEligibility({...mixed,smartProjectBlock:undefined}).scope,null)
})
test('no 2000-face or 12000-corner subset cap; respects native mesh cap',()=>{
 const count=3249
 const large={...state,faces:Array.from({length:count},()=>[0,1,2,3]),ids:Array.from({length:count},(_,i)=>i)}
 const eligible=smartProjectEligibility(large)
 assert.equal(eligible.scope.loopCount,12996)
 assert.equal(smartProjectCommand({scope:eligible.scope,settings:DEFAULT_SMART_PROJECT},large).data.ids.length,count)
 assert.equal(smartProjectEligibility({...large,smartProjectLimit:3000}).scope,null)
})
