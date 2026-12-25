// Independent default-off one-use proof store. Future server owns authenticated
// scope, all twelve-family retirement, save/rollback/journal and RPC recheck.
// This leaf never calls the worker or authorizes from client-generated plans.
import {randomBytes} from 'node:crypto'
import {parseOriginToGeometryPreflight,parseOriginToGeometryConfirm,parseOriginToGeometryCancel,
 validateOriginToGeometryPlan,isOriginToGeometryPublicBefore} from '../../../src/modules/core-23-origin-to-geometry/origin-to-geometry-contract.mjs'
const id=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const generation=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const fields=['account','workspace','entry','revision','object','generation','focusGeneration','scene','frame','subframe']
const scope=c=>c&&['account','workspace','entry','object','scene'].every(k=>id(c[k]))&&
 Number.isSafeInteger(c.revision)&&c.revision>=0&&c.revision<Number.MAX_SAFE_INTEGER&&generation(c.generation)&&generation(c.focusGeneration)&&
 Number.isSafeInteger(c.frame)&&Math.abs(c.frame)<=2147483647&&typeof c.subframe==='number'&&Number.isFinite(c.subframe)&&
 0<=c.subframe&&c.subframe<=1&&Math.fround(c.subframe)===c.subframe&&c.selection?.active===c.object&&
 Array.isArray(c.selection.selected)&&c.selection.selected.length===1&&Object.hasOwn(c.selection.selected,0)&&c.selection.selected[0]===c.object
const same=(a,b)=>!!a&&!!b&&fields.every(k=>Object.is(a[k],b[k]))&&a.selection.active===b.selection.active&&a.selection.selected[0]===b.selection.selected[0]
export function createOriginToGeometryProof({enabled=false}={}){
 let pending=null
 const invalidate=()=>{pending=null}
 function issue(c,raw,native,before){
  invalidate()
  const r=parseOriginToGeometryPreflight(raw)
  if(enabled!==true||!scope(c)||!r||c.revision!==r.revision||c.object!==r.object)return null
  const p=validateOriginToGeometryPlan(native,r.selection)
  if(!p||p.scene!==c.scene||p.frame!==c.frame||!Object.is(p.subframe,c.subframe)||
   !isOriginToGeometryPublicBefore(before,p,c.revision))return null
  const proof=randomBytes(32).toString('hex')
  pending=Object.freeze({...Object.fromEntries(fields.map(k=>[k,c[k]])),selection:Object.freeze({active:c.object,selected:Object.freeze([c.object])}),
   request:r,plan:p,before,proof})
  return {...structuredClone(p),revision:r.revision,sequence:r.sequence,proof}
 }
 function consume(c,raw){
  const p=pending;invalidate()
  const r=parseOriginToGeometryConfirm(raw)
  if(enabled!==true||!p||!scope(c)||!same(c,p)||!r||r.revision!==p.revision||r.object!==p.object||
   r.data.sequence!==p.request.sequence||r.data.proof!==p.proof||r.data.target!==p.request.selection.target||r.data.object!==p.request.selection.object)return null
  return {command:structuredClone(p.request.selection),expected:structuredClone(p.plan),publicBefore:p.before}
 }
 function cancel(c,raw){
  const p=pending,r=parseOriginToGeometryCancel(raw)
  if(enabled!==true||!p||!r||!scope(c)||!same(c,p)||r.revision!==p.revision||r.object!==p.object||
   r.sequence!==p.request.sequence||r.proof!==p.proof)return false
  invalidate();return true
 }
 function observeObject(object){if(pending&&object!==pending.object)invalidate()}
 function observeContext(c){if(pending&&(!scope(c)||!same(c,pending)))invalidate()}
 return Object.freeze({invalidate,issue,consume,cancel,observeObject,observeContext})
}
