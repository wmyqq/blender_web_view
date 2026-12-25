// Host-owned durable fail-stop ledger. No recovery override and no child
// spawn. An existing, incomplete or malformed marker blocks every instance.
// Private process termination/cleanup of unknown lease is never guessed.
import fs from 'node:fs'
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {trustedHostConfigView} from './local-runtime.mjs'
const need=(v,c)=>{if(!v)throw Error(c)}
const sha=b=>createHash('sha256').update(b).digest('hex')
const hex32=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x)
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const stamp=s=>[s.dev,s.ino,s.mode,s.nlink,s.size,s.mtimeNs,s.ctimeNs,s.uid,s.gid].map(String)
const identity=s=>[s.dev,s.ino,s.mode,s.uid,s.gid].map(String)
const MARKER='unresolved-cold-lease.v1.json'
function fsyncDir(root){
 const fd=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW)
 try{fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
}
function exactRoot(root){
 need(fs.realpathSync(root)===root,'LOCAL_LEDGER_ROOT')
 const s=fs.lstatSync(root,{bigint:true})
 need(s.isDirectory()&&!s.isSymbolicLink()&&s.uid===BigInt(process.getuid())&&(s.mode&0o777n)===0o700n,'LOCAL_LEDGER_ROOT')
 return identity(s)
}
function readMarker(p){
 const s=fs.lstatSync(p,{bigint:true}),a=stamp(s)
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n&&s.uid===BigInt(process.getuid())&&(s.mode&0o777n)===0o600n&&s.size>0n&&s.size<=4096n,'LOCAL_LEDGER_MARKER_METADATA')
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW)
 let b
 try{need(eq(a,stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_LEDGER_MARKER_DRIFT');b=fs.readFileSync(fd);need(eq(a,stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_LEDGER_MARKER_DRIFT')}finally{fs.closeSync(fd)}
 need(eq(a,stamp(fs.lstatSync(p,{bigint:true}))),'LOCAL_LEDGER_MARKER_DRIFT')
 return {stamp:a,sha256:sha(b)}
}
// Internal ONLY: no browser-provided nonce, no generic force-clear, no
// stale PID cleanup. Ownership is the fresh in-process exact marker handle.
// A crashing process leaves its marker; the next instance cannot recreate it.
function ledger(config){
 const initial=trustedHostConfigView(config),root=initial.quarantineRoot,p=path.join(root,MARKER),rootId=exactRoot(root)
 let active=null,poisoned=false
 function rootCurrent(){const x=trustedHostConfigView(config);need(x.quarantineRoot===root&&eq(exactRoot(root),rootId),'LOCAL_LEDGER_ROOT_DRIFT')}
 function blocked(){
  if(poisoned||active!==null)return true
  try{rootCurrent();return fs.readdirSync(root).length!==0}catch{return true}
 }
 function arm(){
  need(!blocked(),'LOCAL_LEDGER_UNRESOLVED')
  const operation=randomBytes(16).toString('hex');need(hex32(operation),'LOCAL_LEDGER_ID')
  const row={schema:'UI30_DURABLE_UNRESOLVED_LEASE_V1',operation,configSha256:initial.configSha256,lane:initial.lane,createdUnixMs:Date.now()}
  const b=Buffer.from(JSON.stringify(row)+'\n')
  let fd
  try{
   // O_EXCL is the single cross-process arbitration point. A concurrent
   // or ambiguous marker stays unresolved, even if not yet fully written.
   fd=fs.openSync(p,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_NOFOLLOW,0o600)
   fs.writeFileSync(fd,b);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined
   fsyncDir(root);rootCurrent()
   const pin=readMarker(p);need(pin.sha256===sha(b),'LOCAL_LEDGER_MARKER_DIGEST')
   need(eq(fs.readdirSync(root).sort(),[MARKER]),'LOCAL_LEDGER_UNKNOWN_CONTENT')
   const handle=Object.freeze({});active={handle,pin};return handle
  }catch(e){poisoned=true;throw e}
  finally{if(fd!==undefined)try{fs.closeSync(fd)}catch{}}
 }
 function check(handle){
  try{need(!poisoned&&active?.handle===handle,'LOCAL_LEDGER_NOT_OWNER');rootCurrent();need(eq(fs.readdirSync(root).sort(),[MARKER])&&eq(readMarker(p),active.pin),'LOCAL_LEDGER_MARKER_DRIFT');return true}
  catch{poisoned=true;return false}
 }
 function stop(){poisoned=true}
 function clearVerified(handle){
  // Only used by the same closure after true actual transport reaping +
  // verified original/clone handle disposal. No publicly supplied proof.
  if(!check(handle))return false
  try{fs.unlinkSync(p);fsyncDir(root);rootCurrent();need(fs.readdirSync(root).length===0,'LOCAL_LEDGER_UNKNOWN_CONTENT');active=null;return true}
  catch{poisoned=true;return false}
 }
 return Object.freeze({blocked,arm,check,stop,clearVerified})
}
function plain(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
const exact=(x,keys)=>plain(x)&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return !!d&&Object.hasOwn(d,'value')&&d.enumerable===true})
const promise=x=>x!==null&&typeof x?.then==='function'
const sameJSON=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function validPinProof(x,d){
 return exact(x,['entry','revision','sourceSha256','cloneSha256','byteLength','cloneBytes','readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'])&&x.entry===d.entry&&x.revision===d.revision&&typeof d.sourceSha256==='string'&&/^[0-9a-f]{64}$/.test(d.sourceSha256)&&x.sourceSha256===d.sourceSha256&&x.cloneSha256===d.sourceSha256&&Number.isSafeInteger(x.byteLength)&&x.byteLength>0&&x.byteLength<=64*1024*1024&&x.byteLength===x.cloneBytes&&['readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'].every(k=>x[k]===true)
}
// Native Python terminal JSON and JS request can insert the two seed keys
// in opposite order. Exact named fields, active value and ordered dense ID
// array constitute identity, not object property insertion order.
function sameSeed(a,b){
 if(!exact(a,['selectedIds','activeId'])||!exact(b,['selectedIds','activeId'])||a.activeId!==b.activeId)return false
 const x=a.selectedIds,y=b.selectedIds
 if(!Array.isArray(x)||!Array.isArray(y)||x.length!==y.length||x.length>24||Reflect.ownKeys(x).length!==x.length+1||Reflect.ownKeys(y).length!==y.length+1)return false
 for(let i=0;i<x.length;i++){
  const p=Object.getOwnPropertyDescriptor(x,String(i)),q=Object.getOwnPropertyDescriptor(y,String(i))
  if(!p||!q||!Object.hasOwn(p,'value')||!Object.hasOwn(q,'value')||p.enumerable!==true||q.enumerable!==true||typeof p.value!=='string'||p.value!==q.value)return false
 }
 return true
}
function validTransport(o,req,nonce){
 return exact(o,['nonce','frameCount','exitCode','signal','receipt'])&&o.nonce===nonce&&o.frameCount===1&&o.exitCode===0&&o.signal===null&&plain(o.receipt)&&o.receipt.block===null&&o.receipt.archiveWritten===false&&['protocol','role','requestId','operationId','sourceSha256','action'].every(k=>o.receipt[k]===req[k])&&sameSeed(o.receipt.seed,req.seed)
}
// Detached trusted DI lifecycle adapter. No readiness()/qualification()
// or execution provider is supplied by this module. The launcher must be
// a separately qualified internal host transport (never browser/client).
// Pure tests inject a synthetic launcher to test crash/fault gating only.
// No product broker factory exposes this adapter as enabled.
export function createDurablyGuardedTransport(config,trustedLauncher){
 const cfg=trustedHostConfigView(config),journal=ledger(config)
 need(trustedLauncher&&['pinArchive','inspectPin','startChild','releasePin'].every(k=>typeof trustedLauncher[k]==='function'),'LOCAL_LEDGER_LAUNCHER')
 let active=null,retired=false
 const generations=new WeakSet(),usedIds=new Set()
 function stop(){retired=true;journal.stop()}
 function isLive(a,l){return !!a&&!!l&&typeof l==='object'&&!retired&&active===a&&a.lease===l&&!a.signal.aborted&&journal.check(a.marker)}
 function requireLive(a,l){if(!isLive(a,l)){stop();throw Error('LOCAL_LEDGER_LEASE_STALE')}}
 async function pinArchive(d,s){
  need(!retired&&active===null&&!journal.blocked(),'LOCAL_LEDGER_BLOCKED')
  need(s instanceof AbortSignal&&!s.aborted,'LOCAL_LEDGER_OWNER_SIGNAL')
  need(exact(d,['path','entry','revision','sourceSha256','mainGeneration','writeEpoch'])&&typeof d.entry==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(d.entry)&&d.path===path.join(cfg.archiveRoot,d.entry+'.blend')&&Number.isSafeInteger(d.revision)&&d.revision>=0&&Number.isSafeInteger(d.writeEpoch)&&d.writeEpoch>=0&&hex32(d.mainGeneration)&&typeof d.sourceSha256==='string'&&/^[0-9a-f]{64}$/.test(d.sourceSha256),'LOCAL_LEDGER_SOURCE_DESCRIPTOR')
  const marker=journal.arm()
  const a={marker,descriptor:Object.freeze({...d}),signal:s,onAbort:null,lease:null,pin:null,child:null,phase:'CANARY_PENDING',opIdentity:null,releasing:false};active=a
  try{
   // One actual host-owned signal for the full accepted CANARY lease,
   // including idle time between phases and final verified cleanup.
   // Any cancellation/unknown retirement durably blocks the instance until
   // separately verified recovery; do not clear marker via a later release.
   a.onAbort=()=>{stop()}
   s.addEventListener('abort',a.onAbort,{once:true})
   if(s.aborted){a.onAbort();throw Error('LOCAL_LEDGER_OWNER_CANCELLED')}
   // Marker persists before launcher can perform CANARY or any subprocess.
   a.lease=await trustedLauncher.pinArchive(a.descriptor,s)
   need(a.lease&&typeof a.lease==='object'&&!s?.aborted,'LOCAL_LEDGER_PIN_UNPROVEN')
   requireLive(a,a.lease)
   const proof=await trustedLauncher.inspectPin(a.lease,s)
   need(validPinProof(proof,a.descriptor)&&!s?.aborted,'LOCAL_LEDGER_PIN_PROOF')
   requireLive(a,a.lease);a.pin=Object.freeze({...proof});a.phase='READY_OBSERVE'
   return a.lease
  }catch(e){stop();throw e}
 }
 async function inspectPin(l,s){
  const a=active;requireLive(a,l)
  try{need(s===a.signal&&!s.aborted,'LOCAL_LEDGER_OWNER_SIGNAL');need(a.child===null&&!a.releasing,'LOCAL_LEDGER_CHILD_UNREAPED');const p=await trustedLauncher.inspectPin(l,s);need(validPinProof(p,a.descriptor)&&sameJSON(p,a.pin)&&!s?.aborted,'LOCAL_LEDGER_PIN_PROOF');requireLive(a,l);return p}
  catch(e){stop();throw e}
 }
 function startChild(spec){
  const a=active;requireLive(a,spec?.lease)
  const request=spec?.request,nonce=spec?.nonce
  let h=null
  try{
   const id=x=>typeof x==='string'&&x.length>0&&x.length<=128&&Buffer.from(x).toString()===x
   need(exact(spec,['lease','request','nonce','signal'])&&spec.signal===a.signal&&!a.signal.aborted&&a.child===null&&!a.releasing&&exact(request,['protocol','role','requestId','operationId','sourceSha256','seed','action'])&&request.protocol===cfg.profile.childProtocol&&['OBSERVE','ACT'].includes(request.role)&&[request.requestId,request.operationId,nonce].every(hex32)&&new Set([request.requestId,request.operationId,nonce]).size===3&&request.sourceSha256===a.descriptor.sourceSha256&&['SELECT','DESELECT','INVERT'].includes(request.action)&&exact(request.seed,['selectedIds','activeId'])&&Array.isArray(request.seed.selectedIds)&&request.seed.selectedIds.length<=24&&Reflect.ownKeys(request.seed.selectedIds).length===request.seed.selectedIds.length+1&&Array.from({length:request.seed.selectedIds.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(request.seed.selectedIds,String(i));return !!d&&Object.hasOwn(d,'value')&&d.enumerable===true&&id(d.value)}).every(Boolean)&&new Set(request.seed.selectedIds).size===request.seed.selectedIds.length&&(request.seed.activeId===null||id(request.seed.activeId)),'LOCAL_LEDGER_CHILD_REQUEST')
   const r=Object.freeze({...request,seed:Object.freeze({selectedIds:Object.freeze([...request.seed.selectedIds]),activeId:request.seed.activeId})})
   need(usedIds.size<65536&&!usedIds.has(nonce)&&!usedIds.has(r.requestId),'LOCAL_LEDGER_CHILD_ID_REUSE')
   const opIdentity=Object.freeze({protocol:r.protocol,operationId:r.operationId,sourceSha256:r.sourceSha256,action:r.action,seed:r.seed,scope:a.descriptor})
   if(r.role==='OBSERVE'){
    need(a.phase==='READY_OBSERVE'&&a.opIdentity===null&&!usedIds.has(r.operationId),'LOCAL_LEDGER_CHILD_ROLE')
    a.opIdentity=opIdentity;usedIds.add(r.operationId)
   }else{
    need(a.phase==='READY_ACT'&&a.opIdentity!==null&&a.opIdentity.operationId===r.operationId,'LOCAL_LEDGER_CHILD_ROLE')
    // Same exact archived scope, action and ordered seed from the accepted
    // OBSERVE. A reused operation id alone is not phase authority.
    need(a.opIdentity.scope===a.descriptor&&sameJSON(a.opIdentity,opIdentity),'LOCAL_LEDGER_PHASE_IDENTITY')
   }
   usedIds.add(nonce);usedIds.add(r.requestId);a.phase=r.role==='OBSERVE'?'OBSERVING':'ACTING'
   // Synchronous attachment only. A thrown/malformed handle may already own
   // a child; preserve marker and never attempt release on uncertainty.
   h=trustedLauncher.startChild(Object.freeze({...spec,request:r}))
   need(exact(h,['generation','result','reaped','abort'])&&h.generation&&typeof h.generation==='object'&&!generations.has(h.generation)&&promise(h.result)&&promise(h.reaped)&&typeof h.abort==='function','LOCAL_LEDGER_CHILD_HANDLE')
   generations.add(h.generation);a.child=h
   const reaped=Promise.resolve(h.reaped).then(ok=>{if(ok!==true)stop();return ok===true},e=>{stop();throw e});reaped.catch(()=>{})
   const result=Promise.resolve(h.result).then(async out=>{
    need(await reaped&&validTransport(out,r,nonce),'LOCAL_LEDGER_CHILD_TRANSPORT')
    requireLive(a,spec.lease);need(a.child===h&&!spec.signal?.aborted,'LOCAL_LEDGER_CHILD_STALE')
    a.child=null;a.phase=r.role==='OBSERVE'?'READY_ACT':'DONE';return out
   }).catch(e=>{stop();throw e});result.catch(()=>{})
   let aborted=false
   return Object.freeze({generation:h.generation,result,reaped,abort:()=>{if(!aborted){aborted=true;stop();return h.abort()}}})
  }catch(e){
   stop()
   // If a malformed handle might have launched, only its own declared
   // abort is attempted. Never infer reap, never release uncertain lease.
   try{const d=h&&Object.getOwnPropertyDescriptor(h,'abort');if(d&&Object.hasOwn(d,'value')&&typeof d.value==='function')Promise.resolve(d.value.call(h)).catch(()=>{})}catch{}
   throw e
  }
 }
 async function releasePin(l){
  const a=active
  if(a?.releasing===true)return false
  if(!a||!isLive(a,l)||a.child!==null||!['READY_OBSERVE','READY_ACT','DONE'].includes(a.phase)){stop();return false}
  a.releasing=true
  try{
   // Normal release only after accepted CANARY and zero or more provably
   // reaped validated children. A true launcher release means its exact
   // private clone was safely removed; still require marker ownership.
   const p=await trustedLauncher.inspectPin(l,a.signal)
   need(validPinProof(p,a.descriptor)&&sameJSON(p,a.pin),'LOCAL_LEDGER_FINAL_PIN_PROOF');requireLive(a,l)
   need(await trustedLauncher.releasePin(l)===true,'LOCAL_LEDGER_RELEASE_UNPROVEN')
   requireLive(a,l);need(journal.clearVerified(a.marker),'LOCAL_LEDGER_DURABLE_CLEAR_UNPROVEN')
   // Keep owner signal attached until the exact ledger clear succeeded.
   a.signal.removeEventListener('abort',a.onAbort);active=null;return true
  }catch{stop();return false}
 }
 return Object.freeze({pinArchive,inspectPin,startChild,releasePin,status:()=>Object.freeze({blocked:retired||active!==null||journal.blocked(),retired,active:active!==null})})
}
// Read-only check: any unknown marker or other root entry makes new host
// unavailable. No read of opaque leases/paths from external callers.
export function localQuarantineStatus(config){try{const s=ledger(config);return Object.freeze({blocked:s.blocked()})}catch{return Object.freeze({blocked:true})}}
