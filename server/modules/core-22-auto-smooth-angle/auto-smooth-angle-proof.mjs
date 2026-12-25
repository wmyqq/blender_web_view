// One-use authorization for a distinct, normally disabled CORE22 operation.
// The adapter must supply authenticated account/workspace identity (opaque,
// never request JSON), and live archive, focus and worker generation. Retire
// every peer through the common serial-queue invalidator before accepted intent.
// Nothing here executes, saves or attests a Blender mutation.
import {randomBytes} from 'node:crypto'
import {parseAutoSmoothAnglePreflight,parseAutoSmoothAngleConfirm,parseAutoSmoothAngleCancel,
 validateAutoSmoothAnglePlan} from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs'
const identity=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const generation=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const fields=['account','workspace','entry','revision','object','generation','focusGeneration']
const context=c=>c&&identity(c.account)&&identity(c.workspace)&&identity(c.entry)&&identity(c.object)&&
 Number.isSafeInteger(c.revision)&&c.revision>=0&&c.revision<Number.MAX_SAFE_INTEGER&&generation(c.generation)&&generation(c.focusGeneration)
const same=(a,b)=>!!a&&!!b&&fields.every(k=>a[k]===b[k])
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function createAutoSmoothAngleProof({enabled=false}={}){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,raw,native){
  invalidate()
  const r=parseAutoSmoothAnglePreflight(raw)
  if(enabled!==true||!context(c)||!r||c.revision!==r.revision||c.object!==r.object)return null
  const plan=validateAutoSmoothAnglePlan(native,r.object,r.selection)
  if(!plan)return null
  const proof=randomBytes(32).toString('hex')
  pending=Object.freeze({...Object.fromEntries(fields.map(k=>[k,c[k]])),request:r,plan,proof})
  return {...structuredClone(plan),revision:r.revision,sequence:r.sequence,proof}
 }
 function consume(c,raw){
  const p=pending;invalidate()
  const r=parseAutoSmoothAngleConfirm(raw)
  if(enabled!==true||!p||!context(c)||!same(c,p)||!r||r.revision!==p.revision||r.object!==p.object||
   r.data.sequence!==p.request.sequence||r.data.proof!==p.proof)return null
  const d={mode:r.data.mode,selected:r.data.selected,angleDegrees:r.data.angleDegrees}
  if(!equal(d,p.request.selection))return null
  return {command:structuredClone(p.request.selection),expected:structuredClone(p.plan)}
 }
 function cancel(c,raw){
  const r=parseAutoSmoothAngleCancel(raw),p=pending
  if(enabled!==true||!p||!r||!context(c)||!same(c,p)||r.revision!==p.revision||r.object!==p.object||
   r.sequence!==p.request.sequence||r.proof!==p.proof)return false
  invalidate();return true
 }
 function observeObject(object){if(pending&&object!==pending.object)invalidate()}
 function observeContext(c){if(pending&&(!context(c)||!same(c,pending)))invalidate()}
 return Object.freeze({invalidate,issue,consume,cancel,observeObject,observeContext})
}
