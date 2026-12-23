import test from 'node:test'
import assert from 'node:assert/strict'
import {sameUvAverageScaleScope,uvAverageScaleCommand,uvAverageScaleEligibility,
  UV_AVERAGE_MAX_FACES,UV_AVERAGE_MAX_LOOPS} from '../../../src/modules/uv-06/uv-average-scale.mjs'

const active=' 编辑图🌿 ',other=' 渲染 · 备用 '
const state={enabled:true,averageBlock:null,epoch:2,revision:14,object:'原始网格',maps:[active,other],active,
  viewerOpen:true,viewedMap:active,faceCount:18,loopCount:72,display:'edit',mode:'f',ids:[1],hidden:{v:[],e:[],f:[]}}

test('whole native active layer operation does not depend on selected IDs or object/edit domain',()=>{
  const scope=uvAverageScaleEligibility(state).scope
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.maps))
  assert.equal(scope.faceCount,18)
  assert.equal(scope.loopCount,72)
  for(const changes of [{ids:[]},{ids:[2,4]},{display:'object',mode:'v',ids:[]},{mode:'e',ids:[0]}]){
    assert.deepEqual(uvAverageScaleCommand({scope},{...state,...changes}),{
      op:'uv_average',object:state.object,data:{uvMap:active},
    })
  }
})

test('current UV view must be active, but a closed viewer F3 uses exact native active',()=>{
  for(const viewedMap of [other,active.trim(),null]){
    assert.equal(uvAverageScaleEligibility({...state,viewedMap}).scope,null)
  }
  const closed={...state,viewerOpen:false,viewedMap:other},scope=uvAverageScaleEligibility(closed).scope
  assert.equal(scope.viewedMap,null)
  assert.equal(uvAverageScaleCommand({scope},closed).data.uvMap,active)
})

test('native blocks, hidden mesh, missing active maps and invalid whole-cage counts cannot write',()=>{
  for(const changes of [{enabled:false},{averageBlock:undefined},{averageBlock:'活动 UV 图层含固定点'},
    {averageBlock:'存在退化岛'}, {maps:[active,active]}, {maps:[active,'x\0y']}, {active:null}, {active:'不存在'},
    {faceCount:0},{loopCount:53},{hidden:{v:[1]}},{hidden:{e:[1]}},{hidden:{f:[1]}},
    {maps:[active,...Array.from({length:64},(_,i)=>'图层'+i)]}]){
    const checked=uvAverageScaleEligibility({...state,...changes})
    assert.equal(checked.scope,null)
    assert.ok(checked.reason)
  }
})

test('scope snapshots document, exact map, object, cage and viewport; A→B→A remains stale',()=>{
  const scope=uvAverageScaleEligibility(state).scope
  assert.equal(sameUvAverageScaleScope(scope,uvAverageScaleEligibility({...state,ids:[2,3]}).scope),true)
  for(const patch of [{epoch:3},{revision:15},{object:'另一对象'},{maps:[other,active]},{viewerOpen:false},
    {active:other,viewedMap:other},{viewedMap:other},{faceCount:17},{loopCount:73}]){
    assert.equal(uvAverageScaleCommand({scope},{...state,...patch}),null)
  }
  assert.equal(uvAverageScaleCommand({scope,invalidated:true},state),null)
})

test('whole-layer face and corner caps are independent and inclusive',()=>{
  const atCap={...state,faceCount:UV_AVERAGE_MAX_FACES,loopCount:UV_AVERAGE_MAX_LOOPS}
  assert.ok(uvAverageScaleEligibility(atCap).scope)
  assert.match(uvAverageScaleEligibility({...atCap,faceCount:UV_AVERAGE_MAX_FACES+1}).reason,/2000.*12000/)
  assert.match(uvAverageScaleEligibility({...atCap,loopCount:UV_AVERAGE_MAX_LOOPS+1}).reason,/2000.*12000/)
})
