import test from 'node:test'
import assert from 'node:assert/strict'
import {lastCreaseRedo,creaseRedoRequest} from '../../../server/modules/ui-31/edge-crease-redo.mjs'
import {bevelWeightRedoInput,verifiedBevelWeightRedo,lastBevelWeightRedo,bevelWeightRedoRequest} from '../../../server/modules/ui-31/edge-bevel-weight-redo.mjs'
import {edgeBevelWeightF9Scope,edgeBevelWeightF9Command,sameEdgeBevelWeightF9Scope} from '../../../src/modules/ui-31/edge-bevel-weight-f9.mjs'
const a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222'
const settings={object:'Cube',ids:[2,0],value:.25}
const j={entries:[a,b],cursor:1,revision:1,lastEdgeBevelWeight:{id:b,previous:a,...settings}}
const raw={op:'adjust_edge_bevel_weight',object:'Cube',revision:1,data:{value:.75}}
test('server F9 uses original edge order and only accepts a scalar tied to current history',()=>{
 assert.deepEqual(lastBevelWeightRedo(j),settings)
 assert.deepEqual(bevelWeightRedoRequest(j,raw),{object:'Cube',data:{mode:'e',ids:[2,0],value:.75}})
 for(const bad of [
  {...raw,revision:0},{...raw,object:'Other'},{...raw,data:{value:.5,ids:[1]}},{...raw,data:{value:.5,pivot:0}},
  {...raw,data:{value:-.1}},{...raw,data:{value:1.1}},{...raw,data:{value:NaN}},{...raw,data:{value:true}},
  {...raw,data:{value:.25}},{...raw,data:{value:.250000001}},
 ])assert.equal(bevelWeightRedoRequest(j,bad),null)
 for(const bad of [{...j,cursor:0},{...j,entries:[b,a]},{...j,entries:[a,b,'33333333-3333-3333-3333-333333333333']},
  {...j,lastEdgeBevelWeight:{...j.lastEdgeBevelWeight,previous:b}},{...j,lastEdgeBevelWeight:{...j.lastEdgeBevelWeight,ids:[0,0]}}])assert.equal(lastBevelWeightRedo(bad),null)
})
test('only native FLOAT edge values and exact selected result create redo metadata',()=>{
 const data={mode:'e',ids:[2,0],value:.35},receipt={selected:[2,0],mesh:{name:'Cube',edges:[[0,1],[1,2],[2,3]],edgeBevelWeights:[[0,Math.fround(.35)],[1,.2],[2,Math.fround(.35)]],hidden:{e:[]}}}
 assert.deepEqual(verifiedBevelWeightRedo('Cube',data,receipt),{object:'Cube',ids:[2,0],value:.35})
 assert.equal(verifiedBevelWeightRedo('Cube',data,{...receipt,selected:[0,2]}),null)
 assert.equal(verifiedBevelWeightRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,edgeBevelWeights:[[0,.35],[2,.35]]}}),null)
 assert.equal(verifiedBevelWeightRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,edgeBevelWeights:[[0,.2],[2,.2]]}}),null)
 assert.equal(verifiedBevelWeightRedo('Cube',data,{...receipt,mesh:{...receipt.mesh,hidden:{e:[2]}}}),null)
 assert.deepEqual(verifiedBevelWeightRedo('Cube',{...data,value:0},{...receipt,mesh:{...receipt.mesh,edgeBevelWeights:[[1,.2]]}}),{object:'Cube',ids:[2,0],value:0})
 assert.equal(bevelWeightRedoInput('Cube',{...data,ids:[0,0]}),null)
})
const live={enabled:true,display:'edit',mode:'e',object:'Cube',ids:[2,0],revision:1,epoch:0,workspace:'model',last:settings}
test('UI F9 scope, selection and revision stay exact and existing same value is disabled',()=>{
 const scope=edgeBevelWeightF9Scope(live);assert.ok(scope)
 assert.deepEqual(edgeBevelWeightF9Command(scope,live,.75),{op:'adjust_edge_bevel_weight',object:'Cube',data:{value:.75}})
 for(const patch of [{enabled:false},{display:'object'},{mode:'v'},{ids:[0,2]},{ids:[0]},{object:'X'},{revision:2},{epoch:1},{workspace:'layout'},{last:null},{last:{...settings,value:.7}}])
   assert.equal(edgeBevelWeightF9Command(scope,{...live,...patch},.75),null)
 for(const value of [.25,.250000001,-1,2,NaN,'0.4'])assert.equal(edgeBevelWeightF9Command(scope,live,value),null)
 assert.ok(sameEdgeBevelWeightF9Scope(scope,edgeBevelWeightF9Scope({...live,ids:[2,0]})))
})

test('bevel weight and crease capabilities are mutually exclusive; forged cross-op or corrupted two capabilities fail closed',()=>{
 const crease={...j,lastEdgeBevelWeight:null,lastEdgeCrease:{id:b,previous:a,...settings}}
 assert.equal(lastBevelWeightRedo(crease),null);assert.equal(bevelWeightRedoRequest(crease,raw),null)
 assert.equal(lastCreaseRedo(j),null);assert.equal(creaseRedoRequest(j,{...raw,op:'adjust_edge_crease'}),null)
 assert.equal(lastBevelWeightRedo({...j,lastEdgeCrease:crease.lastEdgeCrease}),null)
 assert.equal(lastCreaseRedo({...j,lastEdgeCrease:crease.lastEdgeCrease}),null)
})
