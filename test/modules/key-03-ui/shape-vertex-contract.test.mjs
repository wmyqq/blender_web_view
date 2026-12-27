import test from 'node:test'
import assert from 'node:assert/strict'
import {rawShapeKeySnapshot,vertexPatch,vertexReceiptMatches,pickProjectedVertex} from '../../../src/modules/key-03-ui/shape-vertex-contract.mjs'
const scope={object:'Cube',revision:3}
const raw={object:'Cube',revision:3,key:'Smile',relativeKey:'Rest',isBasis:false,editable:true,block:null,positions:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]]}
test('raw key receipt binds object, revision, key; null imported coordinates read but not converted',()=>{
 assert.ok(rawShapeKeySnapshot(raw,scope,'Smile'));assert.ok(rawShapeKeySnapshot({...raw,positions:[[null,0,0]]},scope,'Smile'))
 assert.equal(rawShapeKeySnapshot({...raw,revision:2},scope,'Smile'),false)
 assert.equal(rawShapeKeySnapshot(raw,scope,'Other'),false)
})
test('absolute local Float32 patch only for valid existing non-Basis index and actual change',()=>{
 assert.deepEqual(vertexPatch(raw,1,['1.2','0',2]),{key:'Smile',vertices:[{index:1,position:[Math.fround(1.2),0,2]}]})
 for(const [i,p] of [[-1,[1,2,3]],[3,[1,2,3]],[0,[0,0,0]],[1,[true,2,3]],[1,['',0,0]],[1,[1e60,0,0]]])assert.equal(vertexPatch(raw,i,p),null)
 assert.equal(vertexPatch({...raw,isBasis:true},1,[1,2,3]),null)
 assert.equal(vertexPatch({...raw,editable:false},1,[1,2,3]),null)
})
test('native write receipt requires exact target key, next revision and requested Float32 coordinates',()=>{
 const data=vertexPatch(raw,1,[1,2,3])
 const reply={revision:4,mesh:{name:'Cube'},shapeKeyVertices:{...raw,positions:[[0,0,0],[1,2,3],[0,1,0]]}}
 assert.ok(vertexReceiptMatches(reply,scope,data))
 assert.equal(vertexReceiptMatches({...reply,revision:3},scope,data),false)
 assert.equal(vertexReceiptMatches({...reply,shapeKeyVertices:{...reply.shapeKeyVertices,key:'Rest'}},scope,data),false)
})
test('raw cage screen picking radius, closest depth on coincident projections, ambiguous no-op',()=>{
 const p=[{index:0,x:100,y:100,z:.3},{index:1,x:100,y:100,z:-.2},{index:2,x:130,y:100,z:0}]
 assert.equal(pickProjectedVertex(p,100,100),1);assert.equal(pickProjectedVertex(p,132,100),2);assert.equal(pickProjectedVertex(p,200,100),null)
 assert.equal(pickProjectedVertex([...p,{index:4,x:100,y:100,z:-.2}],100,100),null)
 assert.equal(pickProjectedVertex([{index:3,x:100,y:100,z:2}],100,100),null)
})
