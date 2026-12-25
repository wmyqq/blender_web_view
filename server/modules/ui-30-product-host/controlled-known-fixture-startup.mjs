// Private, fixed-fixture qualification seam. NOT imported by formal server.
// No injectable launcher, receipt, readiness or qualification provider.
// Never call this on arbitrary archives or without separate actual approval.
import fs from 'node:fs'
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {TextDecoder} from 'node:util'
import {readTrustedLocalHostConfig,trustedHostConfigView,verifyIndependentRuntimes,localRuntimeIntegritySummary,bindActualPrimaryWorker,currentPrimaryBinding} from './local-runtime.mjs'
import {createDurablyGuardedTransport,localQuarantineStatus} from './durable-quarantine.mjs'
import {createKnownFixtureLinuxLauncher,QUALIFICATION_SCOPE,KNOWN_ARCHIVE_SHA,parseUniqueJSON} from '../ui-30-broker/linux-broker-launcher.mjs'
import {captureControlledFixtureIntent,captureControlledMainSource,sameControlledMainSource,fixedKnownFixtureRequest} from './controlled-known-fixture-policy.mjs'
import {captureJSON,childRequest,validateNativeObserve,validateNativePair,sha256,hex32,sameJSON,REQUEST_SCHEMA} from '../ui-30-object-select/selection-contract.mjs'
const need=(v,c)=>{if(!v)throw Error(c)}
const own=(x,k)=>Object.hasOwn(x,k)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))
function exact(x,ks){
 if(!plain(x))return false
 const d=Object.getOwnPropertyDescriptors(x)
 return Reflect.ownKeys(d).length===ks.length&&ks.every(k=>own(d,k)&&own(d[k],'value')&&d[k].enumerable===true)
}
const abs=p=>typeof p==='string'&&p.length<=4096&&path.isAbsolute(p)&&path.normalize(p)===p&&fs.realpathSync(p)===p
const stamp=s=>[s.dev,s.ino,s.mode,s.nlink,s.size,s.mtimeNs,s.ctimeNs,s.uid,s.gid].map(String)
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const digest=b=>createHash('sha256').update(b).digest('hex')
const random=()=>randomBytes(16).toString('hex')
const pins=new WeakMap(),admissions=new WeakMap(),attemptedWorkers=new WeakSet()
function bytes(p,want,{mode,maxBytes,byteLength=null}){
 need(process.platform==='linux'&&typeof process.getuid==='function'&&process.getuid()!==0&&abs(p)&&sha256(want),'CONTROLLED_PATH')
 const a=fs.lstatSync(p,{bigint:true}),before=stamp(a)
 need(a.isFile()&&!a.isSymbolicLink()&&a.nlink===1n&&a.uid===BigInt(process.getuid())&&(a.mode&0o777n)===BigInt(mode)&&a.size>0n&&a.size<=BigInt(maxBytes)&&(byteLength===null||a.size===BigInt(byteLength)),'CONTROLLED_FILE')
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);let data
 try{
  need(eq(before,stamp(fs.fstatSync(fd,{bigint:true}))),'CONTROLLED_FD')
  data=fs.readFileSync(fd)
  need(eq(before,stamp(fs.fstatSync(fd,{bigint:true})))&&data.length===Number(a.size),'CONTROLLED_FD')
 }finally{fs.closeSync(fd)}
 need(eq(before,stamp(fs.lstatSync(p,{bigint:true})))&&digest(data)===want,'CONTROLLED_DIGEST')
 return {data,before}
}
// Separate local private descriptor, same owner-local config parent; it
// explicitly names the approved fixture digest, not a client-selected path.
export function readControlledFixtureDescriptor(d,{hostConfigPath}={}){
 need(exact(d,['configPath','expectedConfigSha256'])&&typeof hostConfigPath==='string'&&abs(d.configPath)&&abs(hostConfigPath)&&
 d.configPath!==hostConfigPath&&path.dirname(d.configPath)===path.dirname(hostConfigPath),'CONTROLLED_CONFIG_PATH')
 const parent=path.dirname(d.configPath),st=fs.lstatSync(parent,{bigint:true})
 need(st.isDirectory()&&!st.isSymbolicLink()&&st.uid===BigInt(process.getuid())&&(st.mode&0o777n)===0o700n,'CONTROLLED_CONFIG_PARENT')
 const r=bytes(d.configPath,d.expectedConfigSha256,{mode:0o600,maxBytes:4096})
 const intent=captureControlledFixtureIntent(parseUniqueJSON(new TextDecoder('utf-8',{fatal:true}).decode(r.data),{maxBytes:4096,maxNodes:64,maxDepth:5}))
 need(intent,'CONTROLLED_CONFIG_SCHEMA')
 const h=Object.freeze({})
 pins.set(h,{d:Object.freeze({...d}),hostConfigPath,intent,descriptorStamp:r.before,parentIdentity:[st.dev,st.ino,st.uid,st.mode].map(String)})
 return h
}
export function currentControlledFixtureIntent(h){
 const p=pins.get(h);need(p,'CONTROLLED_CONFIG_HANDLE')
 const parent=fs.lstatSync(path.dirname(p.d.configPath),{bigint:true})
 need(eq(p.parentIdentity,[parent.dev,parent.ino,parent.uid,parent.mode].map(String)),'CONTROLLED_CONFIG_PARENT_DRIFT')
 const q=bytes(p.d.configPath,p.d.expectedConfigSha256,{mode:0o600,maxBytes:4096})
 need(eq(q.before,p.descriptorStamp),'CONTROLLED_CONFIG_DRIFT')
 return p.intent
}
function originalPin(cfg,intent){
 const p=path.join(cfg.archiveRoot,intent.entry+'.blend')
 need(path.dirname(p)===cfg.archiveRoot,'CONTROLLED_SOURCE_PATH')
 const r=bytes(p,intent.sourceSha256,{mode:0o400,maxBytes:16*1024*1024,byteLength:intent.byteLength})
 return Object.freeze({path:p,stamp:r.before,sha256:intent.sourceSha256,byteLength:intent.byteLength})
}
function samePin(a,b){
 return a.path===b.path&&a.sha256===b.sha256&&a.byteLength===b.byteLength&&eq(a.stamp,b.stamp)
}
const validPin=(p,d)=>exact(p,['entry','revision','sourceSha256','cloneSha256','byteLength','cloneBytes','readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'])&&
 p.entry===d.entry&&p.revision===d.revision&&p.sourceSha256===d.sourceSha256&&p.cloneSha256===d.sourceSha256&&p.byteLength===d.byteLength&&p.cloneBytes===d.byteLength&&
 ['readOnlySource','readOnlyClone','noExternalAccess','privateDirectory','scriptsDisabled'].every(k=>p[k]===true)
const validFrame=(o,nonce)=>exact(o,['nonce','frameCount','exitCode','signal','receipt'])&&o.nonce===nonce&&o.frameCount===1&&o.exitCode===0&&o.signal===null&&plain(o.receipt)
const fixedSeed=x=>exact(x,['selectedIds','activeId'])&&sameJSON(x.selectedIds,['A'])&&x.activeId==='A'
const fixedCommand=(x,source)=>exact(x,['protocol','role','requestId','operationId','sourceSha256','seed','action'])&&x.protocol==='UI30_COLD_SELECTION_V1'&&['OBSERVE','ACT'].includes(x.role)&&hex32(x.requestId)&&hex32(x.operationId)&&
 x.sourceSha256===source.intent.sourceSha256&&x.action==='SELECT'&&fixedSeed(x.seed)
const reqIDs=()=>{const ids=new Set();return()=>{const x=random();need(hex32(x)&&!ids.has(x),'CONTROLLED_ID_COLLISION');ids.add(x);return x}}
// Internal caller is the future exact isolated index/bridge startup closure,
// after actual load+focus and before public listen. No arbitrary provider
// injection. The caller supplies existing actual readCurrent() authority;
// this leaf verifies the live worker's executable and compares its exact raw
// cached publication to the independently reopened native OBSERVE+ACT pair.
export async function qualifyControlledKnownFixtureStartup(options){
 if(!exact(options,['intent','hostConfig','fixtureConfig','readCurrent','signal'])||options.intent!=='QUALIFICATION_ONLY'||
 typeof options.readCurrent!=='function'||!(options.signal instanceof AbortSignal)||options.signal.aborted)return null
 let transport=null,lease=null,child=null,admitted=false,alarm=null
 const qualificationAbort=new AbortController(),signal=AbortSignal.any([options.signal,qualificationAbort.signal])
 const fail=()=>qualificationAbort.abort()
 try{
  if(!exact(options.hostConfig,['configPath','expectedConfigSha256']))return null
  const config=readTrustedLocalHostConfig(options.hostConfig),cfg=trustedHostConfigView(config)
  need(cfg.lane==='TRIANGLE_V1'&&cfg.runtime.buildHash==='6dba84d904e6'&&!localQuarantineStatus(config).blocked,'CONTROLLED_HOST_UNQUALIFIED')
  const fixture=readControlledFixtureDescriptor(options.fixtureConfig,{hostConfigPath:options.hostConfig.configPath}),intent=currentControlledFixtureIntent(fixture)
  // Cross-check existing genuine fixed launcher, NOT any configured hash.
  need(intent.sourceSha256===KNOWN_ARCHIVE_SHA,'CONTROLLED_NOT_NATIVE_FIXED_FIXTURE')
  const runtime=verifyIndependentRuntimes(config),initialRuntime=localRuntimeIntegritySummary(config,runtime)
  const source=captureControlledMainSource(options.readCurrent(),intent)
  need(source,'CONTROLLED_MAIN_SOURCE')
  const main=bindActualPrimaryWorker(config,runtime,source.mainWorker,source.mainWorker)
  const original=originalPin(cfg,intent)
  const admissionAbort=new AbortController(),lifetimeSignal=AbortSignal.any([options.signal,admissionAbort.signal])
  function retire(){admissionAbort.abort()}
  function readLiveSource(){
   if(lifetimeSignal.aborted)return null
   try{
    const fresh=captureControlledMainSource(options.readCurrent(),intent)
    need(currentControlledFixtureIntent(fixture)===intent&&currentPrimaryBinding(config,runtime,main,source.mainWorker,source.mainWorker)&&
     sameControlledMainSource(source,fresh)&&samePin(original,originalPin(cfg,intent)),'CONTROLLED_SOURCE_RETIRED')
    return fresh
   }catch{retire();return null}
  }
  const verify=()=>need(!signal.aborted&&readLiveSource(),'CONTROLLED_SOURCE_RETIRED')
  verify()
  // Exactly one startup attempt per actual main worker in this process.
  // Failed and successful attempts cannot be retried by this leaf.
  need(!attemptedWorkers.has(source.mainWorker),'CONTROLLED_STARTUP_ALREADY_ATTEMPTED');attemptedWorkers.add(source.mainWorker)
  const launcher=createKnownFixtureLinuxLauncher({qualificationScope:QUALIFICATION_SCOPE,archiveRoot:cfg.archiveRoot,privateRoot:cfg.privateRoot,runtimeRoot:cfg.coldRuntimeRoot})
  transport=createDurablyGuardedTransport(config,launcher)
  need(transport.status().blocked===false,'CONTROLLED_DURABLE_BLOCKED')
  const next=reqIDs(),principal={account:next(),workspace:next(),session:next()},op=next()
  const request=fixedKnownFixtureRequest({schema:REQUEST_SCHEMA,revision:source.revision,entry:source.entry,mainGeneration:source.mainGeneration,
   session:principal.session,sequence:1,documentEpoch:0,selectionEpoch:0,renderEpoch:0,focusEpoch:0,action:'SELECT',selected:['A'],active:'A',
   view:{workspace:'layout',mode:'OBJECT',rendered:intent.domain,selectable:intent.domain,local:false,sceneCamera:false,preview:false,tool:'select'}},source,principal)
  need(request,'CONTROLLED_INTERNAL_REQUEST')
  const descriptor=Object.freeze({path:original.path,entry:source.entry,revision:source.revision,sourceSha256:intent.sourceSha256,mainGeneration:source.mainGeneration,writeEpoch:source.writeEpoch})
  // The real helper has bounded watchdog/reaping itself. This stage timer
  // aborts the same guarded lease signal; it never claims reap or cleanup.
  alarm=setTimeout(fail,120000);alarm.unref?.()
  lease=await transport.pinArchive(descriptor,signal);verify()
  const expected={...descriptor,byteLength:intent.byteLength},first=await transport.inspectPin(lease,signal)
  need(validPin(first,expected),'CONTROLLED_PIN_INVALID');verify()
  const generations=new WeakSet()
  async function run(role){
   verify();const before=await transport.inspectPin(lease,signal);need(validPin(before,expected)&&sameJSON(before,first),'CONTROLLED_PIN_DRIFT');verify()
   const r=childRequest(role,next(),op,intent.sourceSha256,request),nonce=next()
   need(r&&fixedCommand(r,source),'CONTROLLED_NATIVE_REQUEST')
   child=transport.startChild({lease,request:r,nonce,signal})
   need(child?.generation&&typeof child.generation==='object'&&!generations.has(child.generation),'CONTROLLED_CHILD_HANDLE')
   generations.add(child.generation)
   const out=await child.result;need(await child.reaped===true&&validFrame(out,nonce),'CONTROLLED_CHILD_NOT_REAPED');child=null
   verify();const after=await transport.inspectPin(lease,signal);need(validPin(after,expected)&&sameJSON(after,first),'CONTROLLED_PIN_DRIFT');verify()
   return {request:r,receipt:out.receipt}
  }
  const observe=await run('OBSERVE')
  need(validateNativeObserve(observe.receipt,observe.request,source.projected),'CONTROLLED_NATIVE_OBSERVE_INVALID')
  verify()
  const act=await run('ACT')
  const native=validateNativePair(act.receipt,observe.receipt,act.request,observe.request,source.projected)
  need(native&&native.nativeStatus==='FINISHED'&&native.active==='A'&&sameJSON(native.selected,intent.domain)&&sameJSON(native.domain,intent.domain),'CONTROLLED_NATIVE_ACT_INVALID')
  verify()
  need(await transport.releasePin(lease)===true,'CONTROLLED_RELEASE_UNPROVEN');lease=null
  verify();need(transport.status().blocked===false&&!localQuarantineStatus(config).blocked,'CONTROLLED_DURABLE_UNCLEARED')
  // Actual separate full runtime reread before qualification is usable.
  const afterRuntime=localRuntimeIntegritySummary(config,verifyIndependentRuntimes(config))
  need(sameJSON(initialRuntime,afterRuntime),'CONTROLLED_RUNTIME_DRIFT');verify()
  const q=captureJSON({schema:'UI30_ARCHIVE_SOURCE_V1',revision:source.revision,entry:source.entry,mainGeneration:source.mainGeneration,
   writeEpoch:source.writeEpoch,sourceSha256:intent.sourceSha256,scene:source.projected.scene,layer:source.projected.nativeLayer,
   frame:source.projected.frame,subframe:source.projected.subframe,workspace:'Layout',screen:'Layout',runtime:[5,3,1],buildHash:'6dba84d904e6',
   originalArchiveOnly:true,completeInventory:true,noExternalResources:true})
  need(q,'CONTROLLED_QUALIFICATION')
  const handle=Object.freeze({})
  const privateView=Object.freeze({source,qualification:q,archivePath:original.path,transport,readLiveSource,lifetimeSignal,retire})
  admissions.set(handle,{claimed:false,view:privateView})
  admitted=true
  return handle
 }catch{return null}
 finally{
  if(alarm!==null)clearTimeout(alarm)
  if(!admitted){
   // Never clear uncertain durable state or claim reap. This abort affects
   // only this actual qualification; launcher/guard retain uncertain lease.
   fail();if(child)try{child.abort()}catch{}
   // Child helper is independently watchdog-bounded; await known reap only
   // through its declared contract. No alternate/retry/forced marker clear.
   if(child)try{await child.reaped}catch{}
  }
 }
}
// Single-use opaque private admission handoff. A separately reviewed request
// facade consumes it; this leaf exposes no broker/readiness or route.
export function claimControlledFixtureAdmission(handle){
 const record=admissions.get(handle)
 if(!record||record.claimed)return null
 record.claimed=true
 const view=record.view
 if(view.lifetimeSignal.aborted||!view.readLiveSource()){view.retire();return null}
 return view
}
