import test from 'node:test'
import assert from 'node:assert/strict'
import {createBridgeEdgeLoopsPreviewProof} from '../../../server/modules/mesh-49/preview-proof.mjs'
import {nativeFixture} from './bridge-test-data.mjs'

const context={entry:'archive-v7.blend',revision:7}, object='Samples', sequence=12
function fixture(name='edge_default'){
 const f=nativeFixture(name), {revision,sequence,proof,...result}=f.preview(7,12)
 const data={mode:result.mode,ids:[...result.sourceIds].reverse(),...result.options}
 return {result,data}
}
function issue(name){
 const {result,data}=fixture(name), gate=createBridgeEdgeLoopsPreviewProof()
 const proof=gate.issue(context,object,sequence,data,result)
 assert.match(proof,/^[0-9a-f]{64}$/)
 return {gate,result,data,request:{...data,sequence,confirm:true,proof}}
}
for(const name of ['edge_default','vertex_merge','face_default']){
 test('valid '+name+' result binds one immutable native preview',()=>{
  const {gate,result,request}=issue(name)
  const expected=structuredClone(result)
  result.vertices[0][0]+=100
  const consumed=gate.consume(context,object,request)
  assert.deepEqual(consumed.expected,expected)
  assert.equal(gate.consume(context,object,request),null)
 })
}
for(const [field,value] of Object.entries({
 mode:'v',ids:[0],type:'PAIRS',useMerge:true,mergeFactor:.9,twistOffset:1,numberCuts:1,
 interpolation:'LINEAR',smoothness:.5,profileShapeFactor:.25,profileShape:'SHARP',
 sequence:13,confirm:false,proof:'e'.repeat(64),expected:{}
})){
 test('changing '+field+' retires preview',()=>{
  const {gate,request}=issue()
  assert.equal(gate.consume(context,object,{...request,[field]:value}),null)
  assert.equal(gate.consume(context,object,request),null)
 })
}
for(const [name,ctx,target] of [
 ['revision',{...context,revision:8},object],['archive',{...context,entry:'older.blend'},object],
 ['object',context,'Other']
]){
 test('changing '+name+' retires preview',()=>{
  const {gate,request}=issue();assert.equal(gate.consume(ctx,target,request),null)
  assert.equal(gate.consume(context,object,request),null)
 })
}
test('exact cancellation and object switching',()=>{
 const {gate,request}=issue()
 assert.equal(gate.cancel(context,object,sequence+1,request.proof),false)
 assert.equal(gate.cancel(context,object,sequence,request.proof),true)
 assert.equal(gate.consume(context,object,request),null)
 const p=issue();p.gate.observeObject('Other');assert.equal(p.gate.consume(context,object,p.request),null)
})
for(const [name,mutate] of [
 ['nonfinite coordinate',r=>r.vertices[0][0]=Infinity],
 ['duplicate edge',r=>r.edges[0]=r.edges[1]],
 ['missing boundary',r=>r.faces[0]=[0,1,2,7]],
 ['bad flag',r=>r.hidden.e=[r.edges.length]],
 ['malformed count',r=>r.after[2]++],
 ['unexpected key',r=>r.expected={}]
]){
 test('malformed native result: '+name,()=>{
  const {result,data}=fixture();mutate(result)
  assert.equal(createBridgeEdgeLoopsPreviewProof().issue(context,object,sequence,data,result),null)
 })
}
