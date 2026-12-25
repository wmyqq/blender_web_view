// Dependency-injected source-only integration leaf. No HTTP, child spawn,
// main worker access, archive writes or journal/cache dependencies here.
import {randomBytes} from 'node:crypto'
import {captureJSON,captureScope,childRequest,featureEnabled,hex32,parseRequest,publicResult,sameJSON,sameScope,sha256,validateNativeObserve,validateNativePair} from './selection-contract.mjs'
const fail=code=>Object.freeze({ok:false,code})
const opaque=()=>randomBytes(16).toString('hex')
const finite=x=>Number.isSafeInteger(x)&&x>0&&x<=120000
const shape=(x,keys)=>x!==null&&typeof x==='object'&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
class Refused extends Error{constructor(code){super(code);this.code=code}}
const stop=code=>{throw new Refused(code)}
function bounded(p,ms,signal){
 return new Promise((resolve,reject)=>{
  let settled=false,timer;const end=(fn,v)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',onAbort);fn(v)}
  const onAbort=()=>end(reject,new Refused('STALE_OR_CANCELLED'))
  if(signal?.aborted){Promise.resolve(p).catch(()=>{});onAbort();return}
  timer=setTimeout(()=>end(reject,new Refused('ISOLATED_TIMEOUT')),ms)
  signal?.addEventListener('abort',onAbort,{once:true})
  Promise.resolve(p).then(v=>end(resolve,v),e=>end(reject,e))
 })
}
// Host integration contracts documented in README:
// authenticate(auth) server-owned principal; serial(fn) exact main queue;
// scope() actual current archived cache, no side-effecting /api/state/live();
// pin(scope,signal) private immutable archive lease enforced by host sandbox;
// inspectPin(lease,signal) checks actual original AND clone hash/no-write;
// startChild({lease,request,nonce,signal}) dedicated ephemeral process;
// releasePin(lease) only after child reaping, never main archive deletion.
// None of these implementations exists in this leaf. A source-only mock can
// exercise the protocol but cannot confer production native/sandbox approval.
export function createColdObjectSelectWorkflow({env={},host={},idFactory=opaque,timeoutMs=25000,cleanupMs=3000,operationTimeoutMs=60000}={}){
 const enabled=featureEnabled(env)&&['authenticate','serial','scope','pin','inspectPin','startChild','releasePin'].every(k=>typeof host[k]==='function')&&typeof idFactory==='function'&&finite(timeoutMs)&&finite(cleanupMs)&&finite(operationTimeoutMs)
 const lastBySession=new Map(),usedOpaque=new Set(),childGenerations=new WeakSet()
 let current=null,ownEpoch=0,poisoned=false,closed=false
 function freshId(){if(usedOpaque.size>=65536){poisoned=true;stop('ISOLATED_RESTART_REQUIRED')}const x=idFactory();if(!hex32(x)||usedOpaque.has(x)){poisoned=true;stop('ISOLATED_ID_COLLISION')}usedOpaque.add(x);return x}
 function invalidate(){
  if(ownEpoch===Number.MAX_SAFE_INTEGER-1){poisoned=true}else ownEpoch++
  if(current)current.controller.abort()
 }
 function cancel(authToken,requestSequence){
  // Exact active own session only; no effect on main 14 proof families or a
  // newer request. Authentication host must never mutate any peer scope.
  if(!current||!Number.isSafeInteger(requestSequence))return false
  let auth;try{auth=captureJSON(host.authenticate(authToken),{nodes:20,bytes:2048})}catch{return false}
  if(!auth||!sameJSON(auth,current.auth)||requestSequence!==current.request.sequence)return false
  invalidate();return true
 }
 function close(){closed=true;invalidate()}
 function isLive(a){return enabled&&!poisoned&&!closed&&current===a&&a.epoch===ownEpoch&&!a.controller.signal.aborted&&lastBySession.get(a.auth.session)===a.request.sequence}
 function assertLive(a){if(!isLive(a))stop('STALE_OR_CANCELLED')}
 async function inspect(a,lease){
  assertLive(a);const state=await bounded(host.inspectPin(lease,a.controller.signal),timeoutMs,a.controller.signal);assertLive(a)
  // An actual host must enforce these facts rather than trust strings from
  // the request or from Blender. Recheck independently before/after children.
  const s=captureJSON(state,{nodes:32,bytes:4096})
  if(!shape(s,['entry','revision','sourceSha256','cloneSha256','byteLength','cloneBytes','readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'])||s.entry!==a.scope.entry||s.revision!==a.scope.revision||!sha256(s.sourceSha256)||s.sourceSha256!==a.scope.qualification.sourceSha256||s.cloneSha256!==s.sourceSha256||!Number.isSafeInteger(s.byteLength)||s.byteLength<1||s.byteLength>64*1024*1024||s.cloneBytes!==s.byteLength||!['readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'].every(k=>s[k]===true)||a.pinState&&!sameJSON(a.pinState,s))stop('ARCHIVE_ISOLATION_UNPROVEN')
  if(!a.pinState)a.pinState=s
 }
 async function cleanupChild(a,handle,{abort=false}={}){
  if(!handle)return
  try{
   if(abort){const result=handle.abort();if(result&&typeof result.then==='function')await bounded(result,cleanupMs)}
   if(await bounded(handle.reaped,cleanupMs)!==true)throw Error('not reaped')
  }catch{poisoned=true;throw new Refused('ISOLATED_REAP_UNPROVEN')}
  finally{if(a.handle===handle)a.handle=null}
 }
 async function child(a,role){
  assertLive(a);await inspect(a,a.lease);assertLive(a)
  const request=childRequest(role,freshId(),a.operationId,a.pinState.sourceSha256,a.request),nonce=freshId()
  if(!request)stop('ISOLATED_REQUEST_INVALID')
  let handle=null,reaped=false
  try{
   const launch=async()=>{
     // Synchronous start returns the only child handle, not a deferred process
     // creation promise that could launch after cancellation. Identity is a
     // fresh host object, never supplied by the web client.
     try{handle=host.startChild(Object.freeze({lease:a.lease,request,nonce,signal:a.controller.signal}))}catch{poisoned=true;stop('ISOLATED_TRANSPORT_UNPROVEN')}
     if(!shape(handle,['generation','result','reaped','abort'])||handle.generation===null||typeof handle.generation!=='object'||childGenerations.has(handle.generation)||typeof handle.abort!=='function'||!handle.result||typeof handle.result.then!=='function'||!handle.reaped||typeof handle.reaped.then!=='function'){
      // A malformed handle may already own a process. Only attempt its own
      // cleanup if it offers explicit abort/reap, and poison the workspace
      // either way. Never release that lease or dispatch another child.
      poisoned=true;if(handle&&typeof handle.abort==='function'&&handle.reaped&&typeof handle.reaped.then==='function'){a.handle=handle;await cleanupChild(a,handle,{abort:true})}stop('ISOLATED_TRANSPORT_UNPROVEN')
     }
     childGenerations.add(handle.generation);a.handle=handle
   }
   if(role==='ACT'){
    // A failed observation never reaches this branch. Re-enter the existing
    // serial queue to validate current authority and bytes immediately before
    // synchronous spawn; release it without awaiting the cold process.
    await host.serial(async()=>{
     assertLive(a);if(!sameScope(a.scope,captureScope(host.scope(),a.request,a.auth)))stop('STALE_OR_CANCELLED')
     await inspect(a,a.lease);assertLive(a);if(!sameScope(a.scope,captureScope(host.scope(),a.request,a.auth)))stop('STALE_OR_CANCELLED')
     await launch()
    })
   }else await launch()
   // Consume exactly one nonce-bound framed response after process exit. No
   // opportunity for retry, replay or applying a cached prior native answer.
   const raw=await bounded(handle.result,timeoutMs,a.controller.signal);assertLive(a)
   const outcome=captureJSON(raw);if(!shape(outcome,['nonce','frameCount','exitCode','signal','receipt'])||outcome.nonce!==nonce||outcome.frameCount!==1||outcome.exitCode!==0||outcome.signal!==null||!outcome.receipt)stop('ISOLATED_TRANSPORT_INVALID')
   await cleanupChild(a,handle);reaped=true;assertLive(a);await inspect(a,a.lease);assertLive(a)
   // A refusal can have a deliberately bounded/minimal native report. It
   // never becomes public selection or an implicit fallback operation.
   if(outcome.receipt.block!==null)stop('NATIVE_REFUSED')
   return Object.freeze({request,receipt:outcome.receipt})
  }catch(e){
   if(handle&&!reaped&&a.handle===handle)await cleanupChild(a,handle,{abort:true})
   throw e
  }
 }
 async function execute(a){
  // Short serial pin, pre-ACT launch and final sections. No child runtime
  // awaited under normal main queue use; cold startup is independent.
  await host.serial(async()=>{
   assertLive(a);a.scope=captureScope(host.scope(),a.request,a.auth);if(!a.scope)stop('SOURCE_OR_VIEW_UNQUALIFIED')
   // Host MUST bound/cancel pin IO. If it returns after invalidate, cleanup
   // still owns the lease; no attempt starts on that stale generation.
   a.lease=await host.pin(a.scope,a.controller.signal);if(!a.lease||typeof a.lease!=='object')stop('ARCHIVE_PIN_FAILED');assertLive(a)
   await inspect(a,a.lease);assertLive(a)
  })
  assertLive(a);const observe=await child(a,'OBSERVE');assertLive(a)
  if(!validateNativeObserve(observe.receipt,observe.request,a.scope.publication))stop('NATIVE_OBSERVATION_INVALID')
  assertLive(a);const act=await child(a,'ACT')
  const native=validateNativePair(act.receipt,observe.receipt,act.request,observe.request,a.scope.publication);if(!native)stop('NATIVE_RECEIPT_INVALID')
  let result=null
  await host.serial(async()=>{
   assertLive(a);const now=captureScope(host.scope(),a.request,a.auth);if(!sameScope(a.scope,now))stop('STALE_OR_CANCELLED')
   await inspect(a,a.lease);assertLive(a);const final=captureScope(host.scope(),a.request,a.auth);if(!sameScope(a.scope,final))stop('STALE_OR_CANCELLED')
   result=publicResult(a.request,native);if(!result)stop('NATIVE_RECEIPT_INVALID')
   // Dispose only the private clone after both processes are definitively
   // reaped, still under final serialization. A changed scope during disposal
   // or failed cleanup cannot return a usable result.
   try{if(await bounded(host.releasePin(a.lease),cleanupMs)!==true)stop('ARCHIVE_RELEASE_UNPROVEN');a.lease=null}catch{poisoned=true;stop('ARCHIVE_RELEASE_UNPROVEN')}
   assertLive(a);if(!sameScope(a.scope,captureScope(host.scope(),a.request,a.auth)))stop('STALE_OR_CANCELLED')
  })
  assertLive(a);return result
 }
 async function submit(authToken,input){
  if(!enabled||closed||poisoned)return fail('DRAFT_DISABLED_OR_RETIRED')
  let auth;try{auth=captureJSON(host.authenticate(authToken),{nodes:20,bytes:2048})}catch{return fail('UNAUTHORIZED')}
  if(!shape(auth,['account','workspace','session'])||!['account','workspace','session'].every(k=>hex32(auth[k])))return fail('UNAUTHORIZED')
  const request=parseRequest(input);if(!request||request.session!==auth.session)return fail('INVALID_REQUEST')
  if(!lastBySession.has(auth.session)&&lastBySession.size>=16){poisoned=true;invalidate();return fail('ISOLATED_RESTART_REQUIRED')}
  if((lastBySession.get(auth.session)??0)>=request.sequence)return fail('STALE_OR_REUSED_REQUEST')
  lastBySession.set(auth.session,request.sequence)
  if(current){if(sameJSON(current.auth,auth))invalidate();return fail('ISOLATED_BUSY')}
  let a;try{a={auth,request,epoch:ownEpoch,controller:new AbortController(),operationId:freshId(),scope:null,lease:null,pinState:null,handle:null}}catch(e){return fail(e?.code||'ISOLATED_FAILURE')}
  current=a;let value,settled=false
  const work=execute(a).then(v=>{settled=true;return v},e=>{settled=true;throw e})
  try{value=await bounded(work,operationTimeoutMs,a.controller.signal)}catch(e){
   value=fail(e instanceof Refused?e.code:'ISOLATED_FAILURE')
   if(!settled){
    // Abort host queue/pin wait too. If host refuses cancellation or cannot
    // prove bounded unwind, keep the exclusive record and lease quarantined.
    // Return a refusal promptly; never dispatch a successor or delete a
    // possibly still-open source/clone. A late continuation is stale by signal.
    a.controller.abort()
    try{await bounded(work.catch(()=>null),cleanupMs*3+50)}catch{}
    if(!settled){poisoned=true;return fail('HOST_RETIRE_UNPROVEN')}
   }
  }
  try{
   if(a.handle)await cleanupChild(a,a.handle,{abort:true})
   if(a.lease){if(poisoned)stop('ISOLATED_REAP_UNPROVEN');if(await bounded(host.releasePin(a.lease),cleanupMs)!==true){poisoned=true;stop('ARCHIVE_RELEASE_UNPROVEN')}}
  }catch(e){poisoned=true;value=fail(e instanceof Refused?e.code:'ARCHIVE_RELEASE_UNPROVEN')}
  // Final synchronous epoch check after cleanup. No stale raw result can
  // apply if owner/write intent changed during private lease disposal.
  if(value?.schema&&!isLive(a))value=fail('STALE_OR_CANCELLED')
  if(current===a)current=null
  return value??fail('ISOLATED_FAILURE')
 }
 return Object.freeze({enabled,submit,cancel,invalidate,close,status:()=>Object.freeze({enabled:enabled&&!closed&&!poisoned,busy:!!current,poisoned})})
}
