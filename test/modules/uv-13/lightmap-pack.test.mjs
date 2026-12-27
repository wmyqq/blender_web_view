import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_LIGHTMAP_PACK,lightmapPackCommand,lightmapPackEligibility,
  lightmapPackNewMapBlock,lightmapPackSettings,lightmapPackTarget,sameLightmapPackScope,
} from '../../../src/modules/uv-13/lightmap-pack.mjs'

const name=' 主 UV — 图层 '
const state={
  display:'edit',mode:'f',enabled:true,epoch:2,revision:7,object:'A',
  lightmapPackLimit:30000,lightmapPackBlock:null,
  uvInfo:{block:null,active:name,maps:['Other',name]},viewerOpen:false,viewedMap:'Other',
  faces:[[0,1,2],[0,2,3,4],[2,4,5],[5,6,2,7,8]],ids:[1,0],hidden:{f:[3]},
}
const settings=(attrs={})=>({...DEFAULT_LIGHTMAP_PACK,...attrs})
const open=attrs=>lightmapPackEligibility({...state,...attrs})
const command=(s,o={},params={},draft={})=>lightmapPackCommand({scope:s,settings:settings(params),...draft},{...state,...o})

test('exact Blender 4.3.2 defaults, RNA boundaries, strict parameter types and no fake resolution',()=>{
  assert.deepEqual(DEFAULT_LIGHTMAP_PACK,{context:'SEL_FACES',packInOne:true,newUvMap:false,quality:12,margin:.1})
  assert.deepEqual(lightmapPackSettings(settings({quality:48,margin:.001,resolution:256,textureSize:128})),
    {context:'SEL_FACES',packInOne:true,newUvMap:false,quality:48,margin:.001})
  assert.ok(lightmapPackSettings(settings({quality:1,margin:1,packInOne:false,newUvMap:true})))
  for(const bad of [{context:'OBJECT'},{quality:12.5},{quality:'12'},{quality:0},{quality:49},
    {margin:.0009},{margin:1.01},{margin:Infinity},{margin:NaN},{margin:''},{packInOne:0},{newUvMap:null}]){
    assert.equal(lightmapPackSettings(settings(bad)),null,JSON.stringify(bad))
  }
})

test('scope freezes sorted exact ids and matches command data',()=>{
  const {scope,reason}=open();assert.equal(reason,null)
  assert.ok(Object.isFrozen(scope));assert.ok(Object.isFrozen(scope.ids));assert.ok(Object.isFrozen(scope.maps))
  assert.deepEqual(lightmapPackTarget(scope,'SEL_FACES'),{reason:null,faceCount:2,loopCount:7})
  assert.deepEqual(lightmapPackTarget(scope,'ALL_FACES'),{reason:null,faceCount:4,loopCount:15})
  assert.equal(scope.hiddenFaceCount,1)
  assert.deepEqual(command(scope),{op:'uv_lightmap_pack',object:'A',revision:7,
    data:{mode:'f',ids:[0,1],uvMap:name,...DEFAULT_LIGHTMAP_PACK}})
  assert.deepEqual(command(scope,{ids:[0,1]},{context:'ALL_FACES',newUvMap:true}).data,
    {mode:'f',ids:[0,1],uvMap:name,...settings({context:'ALL_FACES',newUvMap:true})})
})

test('ALL includes hidden faces but sends unchanged visible selection including zero ids',()=>{
  const {scope}=open({ids:[]});assert.ok(scope)
  assert.match(lightmapPackTarget(scope,'SEL_FACES').reason,/请选择/)
  assert.equal(command(scope,{ids:[]}),null)
  assert.equal(lightmapPackTarget(scope,'ALL_FACES').faceCount,4)
  assert.deepEqual(command(scope,{ids:[]},{context:'ALL_FACES'}).data.ids,[])
  assert.equal(open({ids:[3]}).scope,null)
})

test('native backup allowed below 8, blocked at 8 without blocking in-place packing',()=>{
  const uvInfo={...state.uvInfo,maps:[name,'a','b','c','d','e','f','g']}
  const {scope}=open({uvInfo})
  assert.match(lightmapPackNewMapBlock(scope),/8 个 UV/)
  assert.equal(command(scope,{uvInfo},{newUvMap:true}),null)
  assert.ok(command(scope,{uvInfo}))
  assert.equal(lightmapPackNewMapBlock(open().scope),null)
})

test('only valid original active UV map and edit face scope; unsafe or malformed ids block',()=>{
  for(const bad of [{display:'object'},{mode:'e'},{enabled:false},{object:''},{epoch:-1},
    {lightmapPackBlock:'read-only'},{lightmapPackBlock:undefined},{lightmapPackLimit:undefined},
    {ids:[0,0]},{ids:[4]},{ids:[-1]},{ids:['0']},{ids:[3]},
    {faces:[null]},{hidden:{f:'3'}},{hidden:{f:[99]}},{viewerOpen:true},
    {uvInfo:{...state.uvInfo,active:'absent'}},{uvInfo:{...state.uvInfo,block:'blocked'}},
    {uvInfo:{...state.uvInfo,maps:[name,name]}}])assert.equal(open(bad).scope,null,JSON.stringify(bad))
  assert.ok(open({viewerOpen:true,viewedMap:name}).scope)
})

test('whole geometry limits retain a safe selection; selection limits fail closed',()=>{
  const {scope}=open({lightmapPackLimit:3})
  assert.ok(scope);assert.match(lightmapPackTarget(scope,'ALL_FACES').reason,/超过/)
  assert.ok(command(scope,{lightmapPackLimit:3}))
  assert.equal(command(scope,{lightmapPackLimit:3},{context:'ALL_FACES'}),null)
  assert.equal(open({lightmapPackLimit:1}).scope,null)
  assert.equal(open({lightmapPackLimit:2,faces:[[0,1,2,3,4,5,6,7,8],[0,1,2]]}).scope,null)
})

test('stale generation, map list, viewer, revision and selections never send a request',()=>{
  const {scope}=open()
  assert.equal(sameLightmapPackScope(scope,open({ids:[0,1]}).scope),true)
  for(const bad of [{epoch:3},{revision:8},{object:'Different'},{ids:[0,2]},{ids:[]},{viewerOpen:true,viewedMap:name},
    {uvInfo:{...state.uvInfo,maps:[name,'Other']}},{hidden:{f:[]}},
    {faces:[...state.faces,[1,2,3]]}])assert.equal(command(scope,bad,{context:'ALL_FACES'}),null,JSON.stringify(bad))
  assert.equal(command(scope,{},{},{invalidated:true}),null)
})
