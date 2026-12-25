// Detached controlled-route request lifecycle. No native process, route,
// production import, or readiness mint. The private DI seam is only for a
// future startup-issued admission verifier and synthetic source tests.
import path from 'node:path'
import {captureJSON,captureScope,childRequest,hex32,sameJSON,CHILD_SCHEMA} from '../ui-30-object-select/selection-contract.mjs'
import {sameControlledMainSource,fixedKnownFixtureRequest} from './controlled-known-fixture-policy.mjs'
import {createDetachedProductHost} from './host-attestation.mjs'
const off=createDetachedProductHost() // permanent disabled fallback; never use a DI readiness value
export const controlledRequestDisabledBroker=()=>off
const exact=(x,ks)=>{
 if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x)))return false
 const d=Object.getOwnPropertyDescriptors(x);return Reflect.ownKeys(d).length===ks.length&&ks.every(k=>Object.hasOwn(d,k)&&Object.hasOwn(d[k],'value')&&d[k].enumerable===true)
}
const principalKeys=['account','workspace','session']
const goodPrincipal=x=>exact(x,principalKeys)&&principalKeys.every(k=>hex32(x[k]))&&new Set(principalKeys.map(k=>x[k])).size===3
const descriptorKeys=['account','workspace','session','revision','entry','mainGeneration','mainWorker','writeEpoch','publication']
const pinKeys=['path','entry','revision','sourceSha256','mainGeneration','writeEpoch']
const transportKeys=['pinArchive','inspectPin','startChild','releasePin','status']
const qualKeys=['schema','revision','entry','mainGeneration','writeEpoch','sourceSha256','scene','layer','frame','subframe','workspace','screen','runtime','buildHash','originalArchiveOnly','completeInventory','noExternalResources']
const promise=x=>x&&typeof x.then==='function'
const need=(x,c)=>{if(!x)throw Error(c)}
function qualificationMatches(q,s){
 return exact(q,qualKeys)&&Object.isFrozen(q)&&q.schema==='UI30_ARCHIVE_SOURCE_V1'&&q.entry===s.entry&&q.revision===s.revision&&q.mainGeneration===s.mainGeneration&&q.writeEpoch===s.writeEpoch&&q.sourceSha256===s.intent.sourceSha256&&q.scene===s.intent.scene&&q.layer===s.intent.layer&&q.frame===s.intent.frame&&q.subframe===s.intent.subframe&&q.workspace==='Layout'&&q.screen==='Layout'&&sameJSON(q.runtime,[5,3,1])&&Object.isFrozen(q.runtime)&&q.buildHash==='6dba84d904e6'&&q.originalArchiveOnly===true&&q.completeInventory===true&&q.noExternalResources===true
}
// This is NOT an admission factory. The caller must later be the genuine
// startup-admission weak-handle verifier, never browser/body/env or historical
// receipt. The kernel has deliberately NO readiness() or capability() method,
// even if all synthetic DI values claim verified. Cannot attach to normal bridge.
export function createControlledRequestKernel({admitted,readLiveSource,lifetimeSignal,retireAdmission}){
 need(exact(admitted,['source','qualification','archivePath','transport']),'CONTROLLED_ADMISSION_SHAPE')
 const {source:s,qualification:q,transport:t,archivePath}=admitted
 need(sameControlledMainSource(s,s)&&qualificationMatches(q,s)&&typeof archivePath==='string'&&path.isAbsolute(archivePath)&&path.normalize(archivePath)===archivePath&&path.basename(archivePath)===s.entry+'.blend'&&exact(t,transportKeys)&&transportKeys.every(k=>typeof t[k]==='function')&&typeof readLiveSource==='function'&&lifetimeSignal instanceof AbortSignal&&!lifetimeSignal.aborted&&typeof retireAdmission==='function','CONTROLLED_ADMISSION_SHAPE')
 const expectedPin=Object.freeze({path:archivePath,entry:s.entry,revision:s.revision,sourceSha256:s.intent.sourceSha256,mainGeneration:s.mainGeneration,writeEpoch:s.writeEpoch})
 let owner=null,reservation=null,active=null,retired=false,consumed=false
 function retire(){if(retired)return;retired=true;lifetimeSignal.removeEventListener('abort',retire);try{active?.controller.abort()}catch{}try{retireAdmission()}catch{}}
 lifetimeSignal.addEventListener('abort',retire,{once:true});if(lifetimeSignal.aborted)retire()
 function statusValue(){try{const x=t.status();return exact(x,['blocked','retired','active'])&&['blocked','retired','active'].every(k=>typeof x[k]==='boolean')?x:null}catch{return null}}
 function sourceCurrent(){
  if(retired||consumed)return null
  try{const now=readLiveSource();if(retired||lifetimeSignal.aborted||!sameControlledMainSource(s,now)||!qualificationMatches(q,now)){retire();return null}return now}catch{retire();return null}
 }
 // Active guarded transport's blocked=true is normal for our own lease.
 // Foreign/unknown active or retired markers are never treated as ready.
 // While pin or release awaits, no scope reentry is required or allowed.
 function available(){
  if(!sourceCurrent())return false
  const st=statusValue();if(retired||lifetimeSignal.aborted||!st||st.retired){retire();return false}
  if(active){
   if(active.phase==='PINNING'||active.phase==='RELEASING')return false
   if(active.reservation!==reservation||active.external.aborted||active.controller.signal.aborted||!active.lease||!st.active||!st.blocked){retire();return false}
   return true
  }
  if(st.active||st.blocked){retire();return false}
  return true
 }
 function allowPublicScope(){return reservation===null&&active===null&&available()}
 function qualificationFor(d,ticket=null){
  // Only trusted bridge scope descriptor; it cannot originate from HTTP.
  if(!available()||!exact(d,descriptorKeys)||(reservation?reservation.ticket!==ticket:ticket!==null))return null
  const a=Object.fromEntries(principalKeys.map(k=>[k,d[k]]))
  if(!goodPrincipal(a)||d.entry!==s.entry||d.revision!==s.revision||d.mainGeneration!==s.mainGeneration||d.mainWorker!==s.mainWorker||d.writeEpoch!==s.writeEpoch||d.publication!==s.publicationRef)return null
  if(owner&&!sameJSON(owner,a))return null
  if(!owner)owner=Object.freeze(a)
  return q // exact stable ref, no new proof construction or copying
 }
 function reserve(raw,a){
  // Unsupported requests fail before reserve, pin, CANARY or poisoning.
  if(!available()||!owner||!goodPrincipal(a)||!sameJSON(owner,a)||reservation)return null
  const r=fixedKnownFixtureRequest(raw,sourceCurrent(),a);if(!r)return null
  const scope=captureScope({account:a.account,workspace:a.workspace,session:a.session,entry:s.entry,revision:s.revision,mainGeneration:s.mainGeneration,mainWorker:s.mainWorker,writeEpoch:s.writeEpoch,publication:s.publicationRef,sourceQualification:q,healthy:true,importing:false,peerPending:false,closing:false},r,a)
  if(!scope)return null
  const ticket=Object.freeze({});reservation={ticket,request:r,principal:Object.freeze({...a}),pinUsed:false,released:false};return ticket
 }
 function finish(ticket){
  // Route finally only its own ticket, after workflow final scope check.
  // A stale/foreign ticket cannot clear the live owner or admit successors.
  if(!reservation||reservation.ticket!==ticket)return false
  if(active){retire();return false} // unknown lease/child never cleared
  const clean=reservation.released&&!retired&&available()
  reservation=null;consumed=true // one attempted public operation per startup
  retire() // retire startup lifetime even after clean success; no second claim
  return clean
 }
 function exactPin(d){return exact(d,pinKeys)&&sameJSON(d,expectedPin)}
 function ownerLive(a,lease,signal){return !!a&&active===a&&a.reservation===reservation&&a.lease===lease&&a.external===signal&&!signal.aborted&&!a.controller.signal.aborted&&available()}
 function insist(a,l,signal){if(!ownerLive(a,l,signal)){retire();throw Error('CONTROLLED_LEASE_STALE')}}
 async function pinArchive(d,signal){
  // The existing bridge pin descriptor lacks request/session fields. The
  // route must first reserve its exact parsed fixed request. No reservation
  // or wrong descriptor can trigger any durable lease/CANARY.
  need(reservation&&!reservation.pinUsed&&!active&&available()&&exactPin(d)&&signal instanceof AbortSignal&&!signal.aborted,'CONTROLLED_PIN_REFUSED')
  const r=reservation;r.pinUsed=true
  const a={reservation:r,external:signal,controller:new AbortController(),onAbort:null,lease:null,phase:'PINNING',child:null,op:null}
  active=a;a.onAbort=()=>retire();signal.addEventListener('abort',a.onAbort,{once:true})
  try{
   if(signal.aborted){retire();throw Error('CONTROLLED_OWNER_CANCELLED')}
   const lease=await t.pinArchive(expectedPin,a.controller.signal)
   need(lease&&typeof lease==='object'&&active===a&&!retired&&!signal.aborted,'CONTROLLED_PIN_UNPROVEN')
   a.lease=lease;a.phase='READY_OBSERVE';insist(a,lease,signal)
   return lease
  }catch(e){retire();throw e} // preserve uncertainty even when pin throws
 }
 async function inspectPin(lease,signal){
  const a=active;insist(a,lease,signal)
  need(!a.child&&['READY_OBSERVE','READY_ACT','DONE'].includes(a.phase),'CONTROLLED_CHILD_UNREAPED')
  try{const p=await t.inspectPin(lease,a.controller.signal);insist(a,lease,signal);return p}catch(e){retire();throw e}
 }
 function startChild(spec){
  const a=active
  if(!exact(spec,['lease','request','nonce','signal'])){retire();throw Error('CONTROLLED_CHILD_SPEC')}
  insist(a,spec.lease,spec.signal)
  let h=null
  try{
   const r=captureJSON(spec.request,{nodes:64,bytes:4096}),n=spec.nonce
   need(exact(r,['protocol','role','requestId','operationId','sourceSha256','seed','action'])&&r.protocol===CHILD_SCHEMA&&[n,r.requestId,r.operationId].every(hex32)&&new Set([n,r.requestId,r.operationId]).size===3&&r.sourceSha256===s.intent.sourceSha256&&r.action==='SELECT'&&exact(r.seed,['selectedIds','activeId'])&&sameJSON(r.seed.selectedIds,['A'])&&r.seed.activeId==='A'&&!a.child,'CONTROLLED_CHILD_REQUEST')
   const expected=childRequest(r.role,r.requestId,r.operationId,s.intent.sourceSha256,a.reservation.request)
   need(expected&&sameJSON(expected,r),'CONTROLLED_CHILD_RESERVATION_MISMATCH')
   if(r.role==='OBSERVE'){need(a.phase==='READY_OBSERVE'&&a.op===null,'CONTROLLED_CHILD_PHASE');a.op=r.operationId}
   else{need(r.role==='ACT'&&a.phase==='READY_ACT'&&a.op===r.operationId,'CONTROLLED_CHILD_PHASE')}
   a.phase=r.role==='OBSERVE'?'OBSERVING':'ACTING'
   h=t.startChild(Object.freeze({lease:a.lease,request:expected,nonce:n,signal:a.controller.signal}))
   need(exact(h,['generation','result','reaped','abort'])&&h.generation&&typeof h.generation==='object'&&promise(h.result)&&promise(h.reaped)&&typeof h.abort==='function','CONTROLLED_CHILD_HANDLE')
   a.child=h;let aborted=false
   const reaped=Promise.resolve(h.reaped).then(x=>{if(x!==true)retire();return x===true},e=>{retire();throw e});reaped.catch(()=>{})
   // Real guarded transport independently binds role/nonce/phase, raw
   // transport and reaping. Workflow still validates actual OBSERVE/PAIR
   // and public result. This seam never fabricates/rewrites receipts.
   const result=Promise.resolve(h.result).then(async out=>{
    need(await reaped,'CONTROLLED_CHILD_REAP_UNPROVEN');insist(a,spec.lease,spec.signal);need(a.child===h,'CONTROLLED_CHILD_STALE')
    a.child=null;a.phase=r.role==='OBSERVE'?'READY_ACT':'DONE';return out
   }).catch(e=>{retire();throw e});result.catch(()=>{})
   return Object.freeze({generation:h.generation,result,reaped,abort:()=>{if(!aborted){aborted=true;retire();return h.abort()}}})
  }catch(e){retire();try{const d=h&&Object.getOwnPropertyDescriptor(h,'abort');if(d&&Object.hasOwn(d,'value')&&typeof d.value==='function')Promise.resolve(d.value.call(h)).catch(()=>{})}catch{}throw e}
 }
 async function releasePin(lease){
  const a=active
  if(!a||!ownerLive(a,lease,a.external)||a.child||!['READY_OBSERVE','READY_ACT','DONE'].includes(a.phase)){retire();return false}
  const actualDone=a.phase==='DONE';a.phase='RELEASING'
  try{
   // Guarded transport performs exact last inspect, disposal and durable
   // marker clear while its linked signal is still alive. Any failure keeps
   // the reservation retired; never fake release or retry with new lease.
   need(await t.releasePin(lease)===true&&!a.external.aborted&&!a.controller.signal.aborted&&!retired&&active===a&&sourceCurrent(),'CONTROLLED_RELEASE_UNPROVEN')
   const st=statusValue();need(st&&!st.active&&!st.blocked&&!st.retired,'CONTROLLED_RELEASE_MARKER_UNPROVEN')
   a.external.removeEventListener('abort',a.onAbort);active=null;reservation.released=actualDone;return true
  }catch{retire();return false}
 }
 return Object.freeze({available,allowPublicScope,qualificationFor,reserve,finish,pinArchive,inspectPin,startChild,releasePin,retire,
  privateStatus:()=>Object.freeze({retired,consumed,ownerBound:owner!==null,reserved:reservation!==null,ownLease:active!==null,ownPhase:active?.phase??null})})
}
