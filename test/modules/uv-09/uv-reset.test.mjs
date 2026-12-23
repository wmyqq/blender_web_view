import assert from 'node:assert/strict'
import test from 'node:test'
import {sameUvResetScope,uvResetCommand,uvResetEligibility,UV_RESET_MAX_FACES,UV_RESET_MAX_LOOPS} from '../../../src/modules/uv-09/uv-reset.mjs'

const uvMap=' 原生活动 UV #/+é '
const other='仅浏览 UV'
const make=(overrides={})=>({
  display:'edit',mode:'f',enabled:true,epoch:4,revision:12,intent:9,object:'物体 + #',
  resetBlock:null,uvInfo:{block:null,active:uvMap,maps:[uvMap,other]},viewerOpen:true,viewedMap:uvMap,
  faces:[[0,1,2],[1,2,3,4],[5,6,7]],ids:[2,1],hidden:{v:[],e:[],f:[]},
  ...overrides,
})
const getScope=(state=make())=>uvResetEligibility(state).scope

test('native Reset has exactly raw ordered face IDs and the literal active map; scope and command do not share mutable picks',()=>{
  const state=make()
  const scope=getScope(state)
  assert.equal(scope.loopCount,7)
  assert.deepEqual(scope.ids,[2,1])
  assert(Object.isFrozen(scope)&&Object.isFrozen(scope.ids))
  const cmd=uvResetCommand(scope,state)
  assert.deepEqual(cmd,{op:'uv_reset',object:'物体 + #',revision:12,data:{uvMap,ids:[2,1]}})
  cmd.data.ids.push(0)
  assert.deepEqual(scope.ids,[2,1])
  assert.deepEqual(state.ids,[2,1])
  state.ids.push(0)
  assert.equal(uvResetCommand(scope,state),null)
})

test('read-only nonactive browsing never writes; F3 closed targets actual active, not previously browsed',()=>{
  assert.match(uvResetEligibility(make({viewedMap:other})).reason,/只能重置原生活动/)
  const state=make({viewerOpen:false,viewedMap:other})
  const scope=getScope(state)
  assert.equal(scope.viewedMap,null)
  assert.equal(uvResetCommand(scope,state).data.uvMap,uvMap)
  for(const override of [
    {uvInfo:{block:null,active:null,maps:[]}},
    {uvInfo:{block:null,active:uvMap.trim(),maps:[uvMap,other]}},
    {uvInfo:{block:'只读',active:uvMap,maps:[uvMap]}},
    {viewerOpen:undefined},
  ])assert.equal(getScope(make(override)),null)
})

test('only writable edit face mode, explicit native eligibility, and valid exact archive identity',()=>{
  const invalid=[
    {display:'object'},{mode:'e'},{mode:'v'},{enabled:false},
    {epoch:null},{revision:12.5},{intent:NaN},{object:''},{object:'含\0'},
    {resetBlock:undefined},{resetBlock:true},{resetBlock:''},
  ]
  for(const override of invalid)assert.equal(getScope(make(override)),null)
  assert.equal(uvResetEligibility(make({resetBlock:'当前网格含隐藏元素'})).reason,'当前网格含隐藏元素')
})

test('selection is never silently filtered; validates exact raw original IDs, hidden state and face/corner bounds',()=>{
  for(const override of [{ids:[]},{ids:[0,0]},{ids:[0,'1']},{ids:[0,Infinity]},{ids:[2,3]},{ids:[0,-1]},
    {faces:[[],[],[]]},{hidden:{v:[20],e:[],f:[]}},{hidden:{v:[],e:[5],f:[]}},{hidden:{v:[],e:[],f:[0]}},
    {hidden:undefined},{ids:Array(UV_RESET_MAX_FACES+1).fill(0)},
    {faces:[Array(UV_RESET_MAX_LOOPS+1).fill(0)],ids:[0]}])assert.equal(getScope(make(override)),null)
  assert(getScope(make({faces:[Array(UV_RESET_MAX_LOOPS).fill(0)],ids:[0]})))
})

test('changed revision, native active, view A→B→A intent, and changed ordered selection block confirmation',()=>{
  const scope=getScope()
  for(const override of [{epoch:5},{revision:13},{intent:11},{object:'另一个'},{viewerOpen:false},
    {ids:[1,2]},{ids:[1]},{faces:[[0,1,2],[1,2,3],[5,6,7]]},
    {uvInfo:{block:null,active:other,maps:[uvMap,other]},viewedMap:other}]){
    assert(!sameUvResetScope(scope,getScope(make(override))))
    assert.equal(uvResetCommand(scope,make(override)),null)
  }
  // A synchronous App watcher latches A→B→A edits to the exact view/selection or context.
  assert.equal(uvResetCommand(scope,make(),true),null)
})
