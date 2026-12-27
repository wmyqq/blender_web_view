import test from 'node:test'
import assert from 'node:assert/strict'
import {creaseRedoInput,verifiedCreaseRedo,lastCreaseRedo,creaseRedoRequest} from '../../../server/modules/ui-31/edge-crease-redo.mjs'
import {edgeCreaseF9Scope,edgeCreaseF9Command,sameEdgeCreaseF9Scope} from '../../../src/modules/ui-31/edge-crease-f9.mjs'
const a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222'
const settings={object:'Cube',ids:[2,0],value:.25}
const j={entries:[a,b],cursor:1,revision:1,lastEdgeCrease:{id:b,previous:a,...settings}}
const raw={op:'adjust_edge_crease',object:'Cube',revision:1,data:{value:.75}}
test('server F9 uses original edge order and only accepts a scalar tied to current history',()=>{
 assert.deepEqual(lastCreaseRedo(j),settings)
 assert.deepEqual(creaseRedoRequest(j,raw),{object:'Cube',data:{mode:'e',ids:[2,0],value:.75}})
 for(const bad of [
  {...raw,revision:0},{...raw,object:'Other'},{...raw,data:{value:.5,ids:[1]}},{...raw,data:{value:.5,pivot:0}},
  {...raw,data:{value:-.1}},{...raw,data:{value:1.1}},{...raw,data:{value:NaN}},{...raw,data:{value:true}},
  {...raw,data:{value:.25}},{...raw,data:{value:.250000001}},
 ])assert.equal(creaseRedoRequest(j,bad),null)
 for(const bad of [{...j,cursor:0},{...j,entries:[b,a]},{...j,entries:[a,b,'33333333-3333-3333-3333-333333333333']},
  {...j,lastEdgeCrease:{...j.lastEdgeCrease,previous:b}},{...j,lastEdgeCrease:{...j.lastEdgeCrease,ids:[0,0]}}])assert.equal(lastCreaseRedo(bad),null)
})
test('only native FLOAT edge values and exact selected result create redo metadata',()=>{
 const data={mode:'e',ids:[2,0],value:.35},receipt={selected:[2,0],mesh:{name:'Cube',edges:[[0,1],[1,2],[2,3]],edgeCreases:[[0,Math.fround(.35)],[1,.2],[2,Math.fround(.35)]],hidden:{e:[]}}}
 assert.deepEqual(verifiedCreaseRedo('Cube',data,receipt),{object:'Cube',ids:[2,0],value:.35})
 assert.equal(verifiedCreaseRedo('Cube',data,{...receipt,selected:[0,2]}),null)
 assert.equal(verifiedCreaseRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,edgeCreases:[[0,.35],[2,.35]]}}),null)
 assert.equal(verifiedCreaseRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,edgeCreases:[[0,.2],[2,.2]]}}),null)
 assert.equal(verifiedCreaseRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,hidden:{e:[2]}}}),null)
 assert.deepEqual(verifiedCreaseRedo('Cube',{...data,value:0},{...receipt,mesh:{...receipt.mesh,edgeCreases:[[1,.2]]}}),{object:'Cube',ids:[2,0],value:0})
 assert.equal(creaseRedoInput('Cube',{...data,ids:[0,0]}),null)
})
const live={enabled:true,display:'edit',mode:'e',object:'Cube',ids:[2,0],revision:1,epoch:0,workspace:'model',last:settings}
test('UI F9 scope, selection and revision stay exact and existing same value is disabled',()=>{
 const scope=edgeCreaseF9Scope(live);assert.ok(scope)
 assert.deepEqual(edgeCreaseF9Command(scope,live,.75),{op:'adjust_edge_crease',object:'Cube',data:{value:.75}})
 for(const patch of [{enabled:false},{display:'object'},{mode:'v'},{ids:[0,2]},{ids:[0]},{object:'X'},{revision:2},{epoch:1},{workspace:'layout'},{last:null},{last:{...settings,value:.7}}])
   assert.equal(edgeCreaseF9Command(scope,{...live,...patch},.75),null)
 for(const value of [.25,.250000001,-1,2,NaN,'0.4'])assert.equal(edgeCreaseF9Command(scope,live,value),null)
 assert.ok(sameEdgeCreaseF9Scope(scope,edgeCreaseF9Scope({...live,ids:[2,0]})))
})
