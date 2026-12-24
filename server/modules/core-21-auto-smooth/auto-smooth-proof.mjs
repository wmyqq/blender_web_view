// Independent generation-bound single-use native add authorization.
// Server adapter owns actual auth, all-family retirement, worker health and
// transaction rollback. No writes or client-provided stock path in this leaf.
import {randomBytes} from 'node:crypto'
import {parseAutoSmoothPreflight,parseAutoSmoothConfirm,parseAutoSmoothCancel,validateAutoSmoothPlan} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
const context=c=>c&&typeof c.entry==='string'&&c.entry.length>0&&c.entry.length<=128&&Number.isSafeInteger(c.revision)&&c.revision>=0&&
 c.generation!==null&&typeof c.generation==='object'
const same=(a,b)=>!!a&&!!b&&a.entry===b.entry&&a.revision===b.revision&&a.generation===b.generation
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function createAutoSmoothProof(){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,raw,native){
  invalidate()
  const request=parseAutoSmoothPreflight(raw)
  if(!context(c)||!request||c.revision!==request.revision)return null
  const plan=validateAutoSmoothPlan(native,request.object,request.selection)
  if(!plan)return null
  const proof=randomBytes(32).toString('hex')
  pending={entry:c.entry,revision:c.revision,generation:c.generation,request,plan,proof}
  return {...structuredClone(plan),revision:c.revision,sequence:request.sequence,proof}
 }
 function consume(c,raw){
  const p=pending;invalidate()
  const r=parseAutoSmoothConfirm(raw)
  if(!p||!context(c)||!same(c,p)||!r||r.revision!==p.revision||r.object!==p.request.object||
   r.data.sequence!==p.request.sequence||r.data.proof!==p.proof)return null
  const d={mode:r.data.mode,selected:r.data.selected,angleDegrees:r.data.angleDegrees}
  if(!equal(d,p.request.selection))return null
  return {command:structuredClone(p.request.selection),expected:structuredClone(p.plan)}
 }
 function cancel(c,raw){
  const r=parseAutoSmoothCancel(raw),p=pending
  if(!p||!r||!context(c)||!same(c,p)||r.revision!==p.revision||r.object!==p.request.object||
   r.sequence!==p.request.sequence||r.proof!==p.proof)return false
  invalidate();return true
 }
 function observeObject(object){
  if(pending&&typeof object==='string'&&object.length>0&&object!==pending.request.object)invalidate()
 }
 return {invalidate,issue,consume,cancel,observeObject}
}
