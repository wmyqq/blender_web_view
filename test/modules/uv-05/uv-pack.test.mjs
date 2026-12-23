import test from 'node:test'
import assert from 'node:assert/strict'
import {parseUvPackMargin,sameUvPackScope,uvPackCommand,uvPackEligibility,uvPackMargin,UV_PACK_OPTIONS} from '../../../src/modules/uv-05/uv-pack.mjs'

const active=' 活动图🙂 ', alternative='本机备用'
const state={enabled:true,packBlock:null,epoch:5,revision:11,object:'网格',maps:[active,alternative],active,
  viewerOpen:true,viewedMap:active,faceCount:6,loopCount:24,display:'edit',mode:'f',ids:[0],hidden:{v:[],e:[],f:[]}}
const limits={min:0,max:.1} // Test fixture only. Native agreement must provide production limits.

test('pack command reaches the entire exact native active map regardless of browser face/edge/object selection',()=>{
  const {scope}=uvPackEligibility(state)
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.maps))
  const expected={op:'uv_pack',object:state.object,data:{uvMap:active,margin:.025}}
  for(const patch of [{ids:[]},{ids:[2,4]},{display:'object',mode:'v',ids:[]},{mode:'e',ids:[5]}]){
    assert.deepEqual(uvPackCommand({scope,margin:.025},{...state,...patch},limits),expected)
  }
  assert.equal(scope.faceCount,6)
  assert.equal(scope.loopCount,24)
})

test('a different viewed map blocks; closing the viewer unlocks exact native active',()=>{
  for(const viewedMap of [alternative,active.trim(),null])assert.equal(uvPackEligibility({...state,viewedMap}).scope,null)
  const closed={...state,viewerOpen:false,viewedMap:alternative}
  const scope=uvPackEligibility(closed).scope
  assert.equal(scope.viewedMap,null)
  assert.deepEqual(uvPackCommand({scope,margin:0},closed,limits).data,{uvMap:active,margin:0})
})

test('missing active map, hidden geometry, write blocks, and malformed mesh counts fail closed',()=>{
  for(const change of [{packBlock:undefined},{packBlock:'固定点需要保护'},{enabled:false},{active:null},{maps:[active,active]},
    {maps:Array.from({length:65},(_,i)=>String(i))},{maps:[active,'x\0y']},{hidden:{f:[2]}},{hidden:{v:[0]}},
    {hidden:{e:[1]}},{faceCount:0},{loopCount:17},{loopCount:null}])assert.equal(uvPackEligibility({...state,...change}).scope,null)
})

test('captures doc/mesh, revision, active and viewed identity; sticky invalidation prevents re-arming',()=>{
  const scope=uvPackEligibility(state).scope
  assert.equal(sameUvPackScope(scope,uvPackEligibility({...state,ids:[1]}).scope),true)
  for(const change of [{epoch:6},{revision:12},{object:'另一个网格'},{active:alternative,viewedMap:alternative},
    {viewerOpen:false},{maps:[alternative,active]},{faceCount:5},{loopCount:21}]){
    assert.equal(uvPackCommand({scope,margin:.025},{...state,...change},limits),null)
  }
  assert.equal(uvPackCommand({scope,margin:.025,invalidated:true},state,limits),null)
})

test('margin accepts only finite numbers in the supplied native contract, never coercing empty text',()=>{
  for(const value of [NaN,Infinity,-.01,.10001,'','.025',null,undefined,true])assert.equal(uvPackMargin(value,limits),null)
  assert.equal(uvPackMargin(-0,limits),0)
  assert.equal(uvPackMargin(.1,limits),.1)
  assert.equal(uvPackMargin(.01,null),null)
  assert.equal(uvPackMargin(.01,{min:0,max:-1}),null)
})

test('controlled decimal text enforces the native-tested .001–.05 interval and does not use an older valid draft',()=>{
  const opts=UV_PACK_OPTIONS
  assert.equal(opts.shapeMethod,'AABB')
  assert.deepEqual(parseUvPackMargin('0.01',opts),{margin:opts.defaultMargin,error:null})
  assert.deepEqual(parseUvPackMargin('.001',opts),{margin:.001,error:null})
  assert.deepEqual(parseUvPackMargin('5e-2',opts),{margin:.05,error:null})
  const scope=uvPackEligibility(state).scope
  for(const raw of ['', '  ', '0.0009999','0.0500001','Infinity','1e9999','0x1','0,01','１',NaN]) {
    const draft=parseUvPackMargin(raw,opts)
    assert.equal(draft.margin,null)
    assert.ok(draft.error,JSON.stringify(raw))
    assert.equal(uvPackCommand({scope,margin:draft.margin},state,opts),null)
  }
  assert.deepEqual(uvPackCommand({scope,margin:parseUvPackMargin('.031',opts).margin},state,opts).data,
    {uvMap:active,margin:.031})
  assert.equal(parseUvPackMargin('.01',null).margin,null)
})
