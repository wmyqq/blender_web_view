import assert from 'node:assert/strict'
import test from 'node:test'
import {captureUvPinSession,sameUvPinScope,uvPinCommand,uvPinEligibility,UV_PIN_MAX_FACES,UV_PIN_MAX_LOOPS} from '../../../src/modules/uv-08/uv-pin.mjs'

const active='图层 + / #é '
const make=(overrides={})=>({
  display:'edit',mode:'f',enabled:true,epoch:5,revision:12,intent:3,object:'物体',pinBlock:null,
  uvInfo:{block:null,active,maps:[active,'浏览']},viewerOpen:true,viewedMap:active,
  faces:[[0,1,2],[1,2,3,4],[5,6,7]],ids:[2,1],hidden:{v:[],e:[],f:[]},
  ...overrides,
})
const data=(pin)=>({uvMap:active,ids:[2,1],pin})

test('Pin and Unpin use same exact UTF-8 active map and the entire explicitly ordered 3D face selection',()=>{
  for(const pin of [true,false]){
    const state=make()
    const captured=captureUvPinSession(state,pin)
    assert.equal(captured.scope.loopCount,7)
    assert.deepEqual(uvPinCommand(captured,state),{op:'uv_pin',object:'物体',revision:12,data:data(pin)})
    assert(Object.isFrozen(captured)&&Object.isFrozen(captured.scope)&&Object.isFrozen(captured.scope.ids))
    state.ids.push(0)
    assert.deepEqual(captured.scope.ids,[2,1])
    assert.equal(uvPinCommand(captured,state),null)
  }
  for(const value of ['true','false',0,1,null,undefined])
    assert.equal(captureUvPinSession(make(),value),null)
})

test('Viewer blocks non-active map; closed viewer F3 targets native active map, regardless of remembered browse layer',()=>{
  assert.match(uvPinEligibility(make({viewedMap:'浏览'})).reason,/活动/)
  const state=make({viewerOpen:false,viewedMap:'浏览'})
  assert.equal(captureUvPinSession(state,true).scope.viewedMap,null)
  assert.deepEqual(uvPinCommand(captureUvPinSession(state,true),state).data,data(true))
  for(const candidate of [
    make({uvInfo:{block:null,active:null,maps:[]}}),
    make({uvInfo:{block:'只读',active,maps:[active]}}),
    make({uvInfo:{block:null,active:active.trim(),maps:[active]}}),
    make({viewerOpen:undefined}),
  ])assert.equal(captureUvPinSession(candidate,true),null)
})

test('Object/edge/vertex mode, busy/preview, absent write metadata, and explicit native blockers fail closed',()=>{
  const valid=make()
  assert(captureUvPinSession(valid,true))
  for(const override of [{display:'object'},{mode:'e'},{mode:'v'},{enabled:false},{pinBlock:undefined},
    {pinBlock:'对象共享，当前不能写入 UV。'},{epoch:null},{revision:NaN},{intent:-1}])
    assert.equal(captureUvPinSession(make(override),true),null)
  assert.equal(uvPinEligibility(make({pinBlock:'对象共享'})).reason,'对象共享')
})

test('Invalid, duplicate, hidden, or oversized explicit selection rejects whole batch, rather than filtering',()=>{
  for(const override of [{ids:[]},{ids:[2,2]},{ids:[2,3]},{ids:[2,Infinity]},{ids:[2,'1']},{ids:[2,-1]},
    {faces:[[],[1,2],[5,6,7]]},{hidden:{v:[99],e:[],f:[]}},{hidden:{v:[],e:[6],f:[]}},
    {hidden:{v:[],e:[],f:[0]}},{hidden:undefined},{ids:Array(UV_PIN_MAX_FACES+1).fill(0)},
    {faces:[Array(UV_PIN_MAX_LOOPS+1).fill(0)],ids:[0]}])
    assert.equal(captureUvPinSession(make(override),false),null)
  assert(captureUvPinSession(make({faces:[Array(UV_PIN_MAX_LOOPS).fill(0)],ids:[0]}),false))
})

test('Changed exact identity, ordered picks, counts, and later viewer ABA intent block confirmation',()=>{
  const previous=captureUvPinSession(make(),true)
  for(const override of [{revision:13},{epoch:6},{intent:5},{object:'另一个'},
    {viewerOpen:false},{ids:[1,2]},{ids:[2]},{faces:[[0,1,2],[1,2,3],[5,6,7]]},
    {uvInfo:{block:null,active:'浏览',maps:[active,'浏览']},viewedMap:'浏览'}]){
    assert.equal(sameUvPinScope(previous.scope,uvPinEligibility(make(override)).scope),false)
    assert.equal(uvPinCommand(previous,make(override)),null)
  }
  // App's synchronous watch latches edits such as face selection A→B→A.
  assert.equal(uvPinCommand(previous,make(),true),null)
  assert.deepEqual(uvPinCommand(previous,make()).data,data(true))
})
