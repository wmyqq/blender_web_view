// Independent one-use proof store. Future server adapter owns all cross-family
// invalidation, auth, RPC rollback and archive commit. This leaf never writes.
import {randomBytes} from 'node:crypto'
import {parseIndividualSnapPreflight,parseIndividualSnapConfirm,parseIndividualSnapCancel,validateIndividualSnapPlan} from '../../../src/modules/snap-individual/individual-snap-contract.mjs'
// Opaque process-generation reference, never serialized as public authority.
// Object identity rejects same archive/revision with a newly booted worker.
const context=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&c.entry.length<=128&&Number.isSafeInteger(c.revision)&&c.revision>=0&&
 c.generation!==null&&typeof c.generation==='object'
const same=(a,b)=>!!a&&!!b&&a.entry===b.entry&&a.revision===b.revision&&a.generation===b.generation
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function createIndividualSnapProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,raw,native){
  invalidate()
  const request=parseIndividualSnapPreflight(raw)
  if(!context(c)||!request||c.revision!==request.revision)return null
  const plan=validateIndividualSnapPlan(native,request.selection)
  if(!plan)return null
  const proof=randomBytes(32).toString('hex')
  pending={entry:c.entry,revision:c.revision,generation:c.generation,request,plan,proof}
  return {...structuredClone(plan),revision:c.revision,sequence:request.sequence,proof}
 }
 function consume(c,raw){
  const p=pending;invalidate()
  const request=parseIndividualSnapConfirm(raw)
  if(!p||!context(c)||!same(c,p)||!request||request.revision!==p.revision||
   request.object!==p.request.object||request.data.sequence!==p.request.sequence||request.data.proof!==p.proof)return null
  const command={target:request.data.target,objects:request.data.objects,active:request.data.active}
  if(!equal(command,p.request.selection))return null
  return {command:structuredClone(p.request.selection),expected:structuredClone(p.plan)}
 }
 function cancel(c,raw){
  const r=parseIndividualSnapCancel(raw),p=pending
  if(!p||!r||!context(c)||!same(c,p)||r.revision!==p.revision||
    r.object!==p.request.object||r.sequence!==p.request.sequence||r.proof!==p.proof)return false
  invalidate();return true
 }
 function observeObject(object){
  if(pending&&typeof object==='string'&&object.length>0&&object!==pending.request.object)invalidate()
 }
 return {invalidate,issue,consume,cancel,observeObject}
}
