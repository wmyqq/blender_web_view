import assert from 'node:assert/strict'
import test from 'node:test'
import {sameUnwrapScope,unwrapCommand,uvUnwrapEligibility,UV_UNWRAP_MAX_FACES,UV_UNWRAP_MAX_SELECTED_LOOPS} from '../../../src/modules/uv-02/uv-unwrap.mjs'

const faces=[[0,1,2],[2,3,4],[5,6,7]]
const active=' 中文 UV🙂 '
const state={display:'edit',mode:'f',enabled:true,epoch:1,revision:11,object:'原始对象',
  uvInfo:{maps:[active,'别的图'],active,block:null},viewerOpen:true,viewedMap:active,ids:[2,0],faces,hidden:{v:[],e:[],f:[]}}

test('existing exact active map and original face IDs produce an explicit native command for either method', () => {
  const {scope,reason}=uvUnwrapEligibility(state)
  assert.equal(reason,null)
  assert.deepEqual(scope.ids,[0,2])
  assert.equal(scope.loopCount,6)
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.ids))
  for(const method of ['ANGLE_BASED','CONFORMAL']){
    assert.deepEqual(unwrapCommand({scope,method},{...state,ids:[0,2]}),{op:'uv_unwrap',object:'原始对象',revision:11,
      data:{method,mode:'f',ids:[0,2],uvMap:active}})
  }
  for(const method of [undefined,'angle_based','MINIMUM_STRETCH',null,{},'']){
    assert.equal(unwrapCommand({scope,method},state),null)
  }
})

test('displaying another layer blocks the write, but closing the pane permits a new 3D face action', () => {
  for(const viewedMap of ['别的图',active.trim(),null,undefined]){
    assert.equal(uvUnwrapEligibility({...state,viewedMap}).scope,null)
  }
  const closed={...state,viewerOpen:false,viewedMap:'别的图'}
  assert.equal(uvUnwrapEligibility(closed).scope.viewedMap,null)
  assert.equal(uvUnwrapEligibility(closed).scope.uvMap,active)
  assert.equal(unwrapCommand({scope:uvUnwrapEligibility(state).scope,method:'CONFORMAL'},closed),null)
  assert.deepEqual(unwrapCommand({scope:uvUnwrapEligibility(closed).scope,method:'CONFORMAL'},closed).data.ids,[0,2])
})

test('wrong scope, error state or temporary switch-away invalidates an already staged request', () => {
  const scope=uvUnwrapEligibility(state).scope
  for(const changed of [{epoch:2},{revision:12},{object:'别的对象'},{display:'object'},{mode:'e'},{enabled:false},
    {ids:[0]},{ids:[1,2]},{faces:[[0,1,2,3],...faces.slice(1)]},{hidden:{f:[0]}},{viewedMap:'别的图'},
    {unwrapBlock:'原生所限'},{uvInfo:{maps:[active,'别的图'],active:'别的图',block:null},viewedMap:'别的图'}]){
    assert.equal(unwrapCommand({scope,method:'ANGLE_BASED'},{...state,...changed}),null)
  }
  assert.equal(sameUnwrapScope(scope,uvUnwrapEligibility(state).scope),true)
  assert.equal(unwrapCommand({scope,method:'ANGLE_BASED',invalidated:true},state),null)
})

test('invalid or hidden bases are not silently narrowed, and unsupported meshes provide a reason', () => {
  for(const patch of [{ids:[]},{ids:[0,0]},{hidden:{f:[1]}},{hidden:{v:[1]}},{hidden:{e:[1]}},
    {ids:[0,-1]},{ids:[0,'2']},{ids:[0,3]},{faces:null},
    {uvInfo:null},{uvInfo:{maps:[active],active,block:'只读'}},{uvInfo:{maps:[active],active:null,block:null}}]){
    const result=uvUnwrapEligibility({...state,...patch})
    assert.equal(result.scope,null)
    assert.ok(result.reason)
  }
  const largeFaces=Array.from({length:UV_UNWRAP_MAX_FACES+1},()=>[0,1,2])
  const large={...state,faces:largeFaces,ids:largeFaces.map((_,i)=>i)}
  assert.equal(uvUnwrapEligibility(large).scope,null)
  assert.equal(uvUnwrapEligibility({...large,ids:large.ids.slice(1)}).scope.ids.length,UV_UNWRAP_MAX_FACES)
})

test('selected corner count uses raw polygon arity and is capped separately from selected faces', () => {
  const atCap={...state,faces:[Array.from({length:UV_UNWRAP_MAX_SELECTED_LOOPS})],ids:[0]}
  assert.equal(uvUnwrapEligibility(atCap).scope.ids.length,1)
  const over={...atCap,faces:[[...atCap.faces[0],0]]}
  assert.match(uvUnwrapEligibility(over).reason,/角点.*12000/)
})
