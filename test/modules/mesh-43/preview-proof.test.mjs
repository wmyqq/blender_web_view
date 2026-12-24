import test from 'node:test'
import assert from 'node:assert/strict'
import {createCollapsePreviewProof} from '../../../server/modules/mesh-43/preview-proof.mjs'
const current={entry:'archive-1',revision:7},object='Wire',sequence=9,data={mode:'v',ids:[4,3,2,0,1]}
const native={object,kind:'COLLAPSE',sourceIds:[0,1,2,3,4],components:[{source:[0,1,2],vertex:1,co:[2.345,0,0]},{source:[3,4],vertex:0,co:[14.8,0,0]}]}
const rows=native.components.map(r=>({source:r.source,co:r.co}))
const request=proof=>({...data,confirm:true,sequence,proof,preview:structuredClone(rows)})
test('bounded current native-issued one-shot proof authenticates exact archive, revision, object, selection, sequence, coordinates',()=>{
 const q=createCollapsePreviewProof()
 assert.equal(q.consume(current,object,request('0'.repeat(64))),null)
 const token=q.issue(current,object,sequence,data,native)
 assert.match(token,/^[0-9a-f]{64}$/)
 assert.deepEqual(q.consume(current,object,request(token)),{mode:'v',ids:[0,1,2,3,4],confirm:true,preview:rows})
 assert.equal(q.consume(current,object,request(token)),null)
 for(const f of [p=>delete p.proof,p=>p.proof='0'.repeat(64),p=>p.sequence++,p=>p.ids=[0,1,3,4],
  p=>p.mode='e',p=>p.preview[0].co[0]+=1e-8,p=>p.preview[0].source=[0,2],p=>p.confirm=false]){
  const proof=q.issue(current,object,sequence,data,native),r=request(proof);f(r)
  assert.equal(q.consume(current,object,r),null)
  assert.equal(q.consume(current,object,request(proof)),null,'even a failed use retires proof')
 }
 for(const [ctx,obj] of [[{...current,revision:8},object],[{...current,entry:'archive-2'},object],[current,'Other']]){
  const proof=q.issue(current,object,sequence,data,native)
  assert.equal(q.consume(ctx,obj,request(proof)),null)
 }
})
test('new preview, explicit cancellation, object switch, revision intent invalidate proof; obsolete cancellation cannot revoke new',()=>{
 const q=createCollapsePreviewProof(),token=q.issue(current,object,sequence,data,native)
 assert.equal(q.cancel({...current,revision:8},object,sequence,token),false)
 assert.equal(q.cancel(current,object,sequence,token),true)
 assert.equal(q.consume(current,object,request(token)),null)
 const old=q.issue(current,object,sequence,data,native),fresh=q.issue(current,object,sequence,data,native)
 assert.notEqual(old,fresh);assert.equal(q.cancel(current,object,sequence,old),false)
 assert.deepEqual(q.consume(current,object,request(fresh))?.ids,[0,1,2,3,4])
 const switched=q.issue(current,object,sequence,data,native)
 q.observeObject(object);q.observeObject('Other')
 assert.equal(q.consume(current,object,request(switched)),null)
 const retired=q.issue(current,object,sequence,data,native);q.invalidate()
 assert.equal(q.consume(current,object,request(retired)),null)
})
test('cannot issue proofs for non-native or malformed results; one invalid preview retires previous',()=>{
 const q=createCollapsePreviewProof(),token=q.issue(current,object,sequence,data,native)
 for(const change of [r=>r.kind='CENTER',r=>r.object='Other',r=>r.sourceIds=[1,2],r=>r.components[0].source=[0,1,1],
  r=>r.components.reverse(),r=>r.components[1].co=[Infinity,0,0],r=>r.components=[]]){
  const v=structuredClone(native);change(v);assert.equal(q.issue(current,object,sequence,data,v),null)
 }
 assert.equal(q.consume(current,object,request(token)),null)
})
