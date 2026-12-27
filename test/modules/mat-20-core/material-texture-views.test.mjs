import test from 'node:test'
import assert from 'node:assert/strict'
import {createMaterialTextureViews} from '../../../src/modules/mat-20-core/material-texture-views.mjs'
const tick=()=>new Promise(r=>setTimeout(r,0))
function fixture(){
 let scope={id:'R0'},resolver=null
 const events=[],added=[],disposed=[]
 const source={parent:{add:v=>added.push(v)}}
 const manager=createMaterialTextureViews({T:{},captureScope:()=>scope,loadAsset:()=>{},report:s=>events.push(s),frame:()=>{},
  create:(_T,_source,_tri,_ids,_meta,_load,{signal})=>new Promise(r=>{resolver=()=>r({kind:'ready',visual:{},apply(){},dispose(){disposed.push(signal.aborted)}})})})
 manager.register(source,{materialTextures:{block:null,materials:[]}},[],[],'active','Cube','ORIGINAL')
 return {manager,source,events,added,disposed,resolve:()=>resolver(),setScope:v=>{scope=v}}
}
test('mode exit aborts pending texture generation; late ready surface never mounted',async()=>{
 const f=fixture();f.manager.setMode(true);f.manager.apply(f.source,true,true);await tick();f.manager.setMode(false)
 f.resolve();await tick();assert.deepEqual(f.added,[]);assert.deepEqual(f.disposed,[true])
})
test('native revision change before load completion is refused even when old object remains',async()=>{
 const f=fixture();f.manager.setMode(true);f.manager.apply(f.source,true,true);await tick();f.setScope({id:'R1'});f.resolve();await tick()
 assert.deepEqual(f.added,[]);assert.equal(f.disposed.length,1);assert.ok(f.events.at(-1).includes('回退'))
})
test('visible ready visual is disposed on geometry move and original draw replacement',async()=>{
 const f=fixture();f.manager.setMode(true);f.manager.apply(f.source,true,true);await tick();f.resolve();await tick()
 assert.equal(f.added.length,1);f.manager.invalidate(f.source);assert.equal(f.disposed.length,1)
 f.manager.apply(f.source,true,true);assert.ok(f.events.at(-1).includes('回退'))
 f.manager.clear('active');assert.equal(f.disposed.length,1)
})
