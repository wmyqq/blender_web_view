import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
const app=parseVueApp(readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8'))
const ref=value=>({value}),computed=fn=>({get value(){return fn()}})
function fixture(overrides={}){
 return {state:ref({revision:3,trisToQuadsEnabled:true,shapeKeysEnabled:true,materialTexturesEnabled:true,baseColorTextureEnabled:true}),
   mesh:ref({name:'Cube',objectHidden:false,tooLarge:false,materialTextures:{block:null,triangles:[{}]},
     materialSlotInfo:{activeIndex:0,slots:[{material:{name:'Material'}}]}}),
   quadActive:ref(false),shapeCageOwner:null,shapeEvaluationOwner:null,wirePreviewOwner:ref(null),wireEditBlocked:()=>false,
   canTopologyPreview:ref(true),localTarget:ref(null),pendingFrame:ref(null),name:ref('Cube'),vertexGroupDocumentEpoch:ref(1),
   workspace:ref('layout'),trisToQuadsGeneration:ref(2),mode:ref('f'),sel:ref([1,2]),
   online:ref(true),objectPicked:ref(true),previewing:ref(false),inCamera:ref(false),display:ref('object'),tool:ref('select'),
   busy:ref(false),numericTransform:ref(null),modePieModalPresent:()=>false,computed,...overrides}
}
test('CORE M48 native menu and direct write blocked by independent shape-cage/evaluation/quad/wire owner',()=>{
 const names=['trisToQuadsLive','trisToQuadsBlocked']
 const e=appDeclarations(app,names)
 for(const kind of ['clean','shape-cage','shape-evaluation','quad','wire-peer']){
  const overrides=kind==='shape-cage'?{shapeCageOwner:{scope:{id:'KEY'}}}:
   kind==='shape-evaluation'?{shapeEvaluationOwner:{id:'KEY',kind:'parameters'}}:
   kind==='quad'?{quadActive:ref(true)}:
   kind==='wire-peer'?{wireEditBlocked:owner=>{assert.equal(owner,'tris-to-quads');return true}}:{}
  const live=runAppExtraction(e,fixture(overrides),names)
  assert.equal(live.trisToQuadsLive().enabled,['clean','wire-peer'].includes(kind),kind)
  assert.equal(live.trisToQuadsBlocked(),kind!=='clean',kind)
 }
})
test('actual KEY/MAT scopes refuse opening while M48 exclusively owns the wire preview; restore when owner releases',()=>{
 const names=['shapeKeyScope','canMaterialPreview','materialTextureScope','baseColorTextureScope']
 const env=fixture(),live=runAppExtraction(appDeclarations(app,names),env,names)
 const check=(expected)=>{
  assert.equal(!!live.shapeKeyScope.value,expected)
  assert.equal(live.canMaterialPreview.value,expected)
  assert.equal(!!live.materialTextureScope('Cube','ORIGINAL'),expected)
  assert.equal(!!live.baseColorTextureScope.value,expected)
 }
 check(true)
 assert.equal(live.shapeKeyScope.value.canWrite,true)
 assert.equal(live.baseColorTextureScope.value.canWrite,true)
 env.wirePreviewOwner.value='tris-to-quads'
 check(false)
 env.wirePreviewOwner.value=null
 check(true)
})
