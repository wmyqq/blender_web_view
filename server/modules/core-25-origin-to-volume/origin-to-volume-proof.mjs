// Independent future fourteenth proof family. No worker/router authority.
// Certification list empty by default until actual guarded native acceptance.
import {randomBytes} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import {parseOriginToVolumePreflight,parseOriginToVolumeConfirm,parseOriginToVolumeCancel,validateOriginToVolumePlan,isOriginToVolumePublicBefore} from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
const id=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const generation=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const revision=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER
const fields=['account','workspace','session','entry','revision','object','generation','focusGeneration','epoch','scene','frame','subframe']
const keySet=(x,ks)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k))
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(x,i)).every(Boolean)
const runtime=(v,b)=>dense(v,3)&&v.every(Number.isSafeInteger)&&(v[0]===4&&v[1]===3&&v[2]===2&&b===null||v[0]===5&&v[1]===3&&v[2]===1&&b==='6dba84d904e6')
const sameRuntime=(a,b)=>a.buildHash===b.buildHash&&a.version.every((x,i)=>Object.is(x,b.version[i]))
export const validOriginToVolumeScope=c=>c&&['account','workspace','session','entry','object','scene'].every(k=>id(c[k]))&&revision(c.revision)&&revision(c.epoch)&&generation(c.generation)&&generation(c.focusGeneration)&&Number.isSafeInteger(c.frame)&&Math.abs(c.frame)<=2147483647&&typeof c.subframe==='number'&&Number.isFinite(c.subframe)&&0<=c.subframe&&c.subframe<=1&&Math.fround(c.subframe)===c.subframe&&keySet(c.selection,['active','selected'])&&c.selection.active===c.object&&dense(c.selection.selected,1)&&c.selection.selected[0]===c.object
export const sameOriginToVolumeScope=(a,b)=>!!a&&!!b&&fields.every(k=>Object.is(a[k],b[k]))&&a.selection.active===b.selection.active&&a.selection.selected[0]===b.selection.selected[0]
export function captureOriginToVolumeScope(c){return validOriginToVolumeScope(c)?Object.freeze({...Object.fromEntries(fields.map(k=>[k,c[k]])),selection:Object.freeze({active:c.object,selected:Object.freeze([c.object])})}):null}
export const originToVolumeProofTTLms=120000
// Caller must supply genuine server-observed epoch/session/focus/generation;
// none are accepted from HTTP request bodies. now() is local monotonic clock.
export function createOriginToVolumeProof({enabled=false,certifiedRuntimes=[],now=()=>performance.now()}={}){
 const ready=enabled===true&&Array.isArray(certifiedRuntimes)&&certifiedRuntimes.length>0&&certifiedRuntimes.length<=2&&dense(certifiedRuntimes,certifiedRuntimes.length)&&certifiedRuntimes.every(x=>keySet(x,['version','buildHash'])&&runtime(x.version,x.buildHash))&&new Set(certifiedRuntimes.map(x=>x.version.join('.')+':'+x.buildHash)).size===certifiedRuntimes.length&&typeof now==='function'
 const certified=ready?certifiedRuntimes.map(x=>Object.freeze({version:Object.freeze([...x.version]),buildHash:x.buildHash})):[]
 let pending=null,lastClock=-1
 const invalidate=()=>{pending=null}
 function clock(){try{const n=now();if(typeof n!=='number'||!Number.isFinite(n)||n<0||n<lastClock){invalidate();return null}lastClock=n;return n}catch{invalidate();return null}}
 function live(){const n=clock();if(!pending||n===null||n<pending.issuedAt||n-pending.issuedAt>=originToVolumeProofTTLms){invalidate();return null}return pending}
 function issue(c,raw,native,before){
  invalidate();const issuedAt=clock(),r=parseOriginToVolumePreflight(raw)
  if(!ready||issuedAt===null||!validOriginToVolumeScope(c)||!r||c.revision!==r.revision||c.object!==r.object)return null
  const p=validateOriginToVolumePlan(native,r.selection)
  if(!p||!certified.some(x=>sameRuntime(x,{version:p.nativeVersion,buildHash:p.buildHash}))||p.scene!==c.scene||p.frame!==c.frame||!Object.is(p.subframe,c.subframe)||!isOriginToVolumePublicBefore(before,p,c.revision))return null
  const proof=randomBytes(32).toString('hex')
  pending=Object.freeze({...Object.fromEntries(fields.map(k=>[k,c[k]])),selection:Object.freeze({active:c.object,selected:Object.freeze([c.object])}),request:r,plan:p,before,proof,issuedAt})
  return {...structuredClone(p),revision:r.revision,sequence:r.sequence,proof}
 }
 function consume(c,raw){
  const p=live();invalidate();const r=parseOriginToVolumeConfirm(raw)
  if(!ready||!p||!validOriginToVolumeScope(c)||!sameOriginToVolumeScope(c,p)||!r||r.revision!==p.revision||r.object!==p.object||r.data.sequence!==p.request.sequence||r.data.proof!==p.proof||r.data.target!==p.request.selection.target||r.data.object!==p.request.selection.object)return null
  return {command:structuredClone(p.request.selection),expected:structuredClone(p.plan),publicBefore:p.before}
 }
 function cancel(c,raw){const p=live(),r=parseOriginToVolumeCancel(raw);if(!ready||!p||!r||!validOriginToVolumeScope(c)||!sameOriginToVolumeScope(c,p)||r.revision!==p.revision||r.object!==p.object||r.sequence!==p.request.sequence||r.proof!==p.proof)return false;invalidate();return true}
 function observeObject(object){const p=live();if(p&&object!==p.object)invalidate()}
 function observeContext(c){const p=live();if(p&&(!validOriginToVolumeScope(c)||!sameOriginToVolumeScope(c,p)))invalidate()}
 return Object.freeze({invalidate,issue,consume,cancel,observeObject,observeContext})
}
