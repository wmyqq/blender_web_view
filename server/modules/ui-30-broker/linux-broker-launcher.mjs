// Detached Linux-only broker qualification launcher, never imported by index.
// The known fixture implementation is independently callable ONLY by trusted
// qualification harnesses. The actual main bridge readiness and source
// admission remain false/null pending product qualification; no env/flag or
// browser assertion can confer authority. No recovery or main-worker import.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomBytes} from 'node:crypto'
import {spawn} from 'node:child_process'
import {TextDecoder} from 'node:util'

export const QUALIFICATION_SCOPE='FIXED_OFFICIAL53_FIXTURE_QUALIFICATION_ONLY'
export const KNOWN_ARCHIVE_SHA='18fe27e9d8b3455bb2759879123c91e7771fb198cf7d8267d4ce8a7df72cba06'
const KNOWN_BYTES=97177
const HELPER_SHA='765e6de36e8ce366809009ab1acbb1b6b3a47bf9690f24806aec17a96fdc80d6'
const PYTHON='/usr/bin/python3.13'
const PYTHON_SHA='889c603f0d17cb54060951bcf4c4f9b8c9ebd9e52b392c70209bbb9755d797d9'
const BINARY_SHA='f2def588f8a4e0e1c3f01216ea705779ea4a033d96714e6e9b6e1d86f8651998'
const LEAF_PINS=Object.freeze({
 'cold_selection_contract.py':'124fff0a076b45cf2544f68af17b917d43d7e174101953d83c224ffdc2af923c',
 'cold_selection_native.py':'6ca604d38a3fa12883059657a3dc7bf47feeb580038c6c0ab48c4f69d89ee8f3'
})
const HELPER=fileURLToPath(new URL('./linux_bwrap_broker.py',import.meta.url))
const LEAF_DIR=fileURLToPath(new URL('../ui-30-cold-selection/',import.meta.url))
const FRAME='UI30_LINUX_BROKER_V1:',RESULT='UI30_LINUX_BROKER_RESULT_V1',NATIVE='UI30_COLD_SELECTION_V1'
const CANARY=Object.freeze({protocol:'UI30_BROKER_CANARY_V1'})
const CANARY_BYTES=Buffer.from('PRIVATE_SYNTHETIC_CANARY_ONLY','ascii')
const MAX_OUTPUT=32*1024*1024+8192,MAX_STDERR=64*1024
const HELPER_WATCHDOG_MS=145000,HELPER_ABORT_GRACE_MS=3000
const uid=()=>process.getuid()
const own=(x,k)=>Object.hasOwn(x,k)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const shape=(x,ks)=>{
 if(!plain(x))return false
 const d=Object.getOwnPropertyDescriptors(x)
 return Reflect.ownKeys(d).length===ks.length&&ks.every(k=>own(d,k)&&own(d[k],'value')&&d[k].enumerable===true)
}
const hex32=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const hex64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const entry=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x)
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER
const same=(a,b)=>{if(Object.is(a,b))return true;if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>same(x,b[i]));return plain(a)&&plain(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>own(b,k)&&same(a[k],b[k]))}
const sha=b=>createHash('sha256').update(b).digest('hex')
const fail=code=>{throw new Error(code)}
const need=(ok,code)=>{if(!ok)fail(code)}
const notAborted=s=>need(!s?.aborted,'BROKER_CANCELLED')
const opaque=()=>randomBytes(16).toString('hex')
const inside=(p,root)=>p!==root&&p.startsWith(root+path.sep)
const knownRole=r=>r==='OBSERVE'||r==='ACT'
const hostileKeys=new Set(['__proto__','constructor','prototype'])

// Strict duplicate-key JSON parser for an exact nonce-bound terminal frame.
// No eval; JSON.parse is used ONLY for an isolated verified string token.
export function parseUniqueJSON(s,{maxBytes=MAX_OUTPUT,maxNodes=500000,maxDepth=48}={}){
 need(typeof s==='string'&&Buffer.byteLength(s,'utf8')<=maxBytes,'BROKER_JSON_BUDGET')
 let i=0,nodes=0
 const ws=()=>{while(i<s.length&&' \t\n\r'.includes(s[i]))i++}
 function string(){
  need(s[i]==='"','BROKER_JSON_STRING')
  const start=i++
  while(i<s.length){
   let c=s[i++]
   if(c==='"'){const v=JSON.parse(s.slice(start,i));need(Buffer.from(v,'utf8').toString('utf8')===v,'BROKER_JSON_UTF8');return v}
   need(c.charCodeAt(0)>=32,'BROKER_JSON_CONTROL')
   if(c==='\\'){
    need(i<s.length,'BROKER_JSON_ESCAPE');c=s[i++]
    if(c==='u'){need(/^[a-fA-F0-9]{4}$/.test(s.slice(i,i+4)),'BROKER_JSON_ESCAPE');i+=4}
    else need('"\\/bfnrt'.includes(c),'BROKER_JSON_ESCAPE')
   }
  }
  fail('BROKER_JSON_UNTERMINATED')
 }
 function value(depth){
  need(++nodes<=maxNodes&&depth<=maxDepth,'BROKER_JSON_BUDGET');ws()
  if(s[i]==='"')return string()
  if(s[i]==='{'){
   i++;const o=Object.create(null);ws();if(s[i]==='}'){i++;return o}
   while(true){
    ws();const k=string();need(!own(o,k)&&!hostileKeys.has(k),'BROKER_JSON_DUPLICATE_OR_UNSAFE_KEY')
    ws();need(s[i++]===':','BROKER_JSON_OBJECT');o[k]=value(depth+1);ws()
    if(s[i]==='}'){i++;return o}need(s[i++]===',','BROKER_JSON_OBJECT')
   }
  }
  if(s[i]==='['){
   i++;const out=[];ws();if(s[i]===']'){i++;return out}
   while(true){out.push(value(depth+1));ws();if(s[i]===']'){i++;return out}need(s[i++]===',','BROKER_JSON_ARRAY')}
  }
  for(const [token,v]of [['true',true],['false',false],['null',null]])if(s.startsWith(token,i)){i+=token.length;return v}
  const m=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(s.slice(i))
  need(m,'BROKER_JSON_VALUE');i+=m[0].length;const n=Number(m[0]);need(Number.isFinite(n),'BROKER_JSON_NUMBER');return n
 }
 const v=value(0);ws();need(i===s.length,'BROKER_JSON_TRAILING');return v
}

export function decodeTerminalFrame(raw,nonce,role){
 need(Buffer.isBuffer(raw)&&raw.length<=MAX_OUTPUT&&hex32(nonce)&&['CANARY','OBSERVE','ACT'].includes(role),'BROKER_FRAME_INPUT')
 const s=new TextDecoder('utf-8',{fatal:true}).decode(raw)
 const p=FRAME+nonce+':'
 need(s.startsWith(p)&&s.endsWith('\n')&&s.indexOf('\n')===s.length-1,'BROKER_FRAME_COUNT_OR_NONCE')
 const d=parseUniqueJSON(s.slice(p.length,-1))
 need(shape(d,['schema','nonce','role','status','reaped','receipt'])&&d.schema===RESULT&&d.nonce===nonce&&d.role===role
  &&typeof d.reaped==='boolean'&&['OK','REFUSED'].includes(d.status),'BROKER_FRAME_SCHEMA')
 if(d.status==='OK')need(d.reaped===true&&plain(d.receipt),'BROKER_FRAME_SUCCESS_INVALID')
 else need(d.receipt===null,'BROKER_FRAME_REFUSAL_INVALID')
 return d
}
function oneA(v){
 if(!Array.isArray(v)||v.length!==1)return false
 const d=Object.getOwnPropertyDescriptors(v)
 return Reflect.ownKeys(d).length===2&&own(d,'0')&&own(d[0],'value')&&d[0].enumerable===true&&d[0].value==='A'
}
export function validateKnownRequest(r,nonce){
 need(shape(r,['protocol','role','requestId','operationId','sourceSha256','seed','action'])&&r.protocol===NATIVE&&knownRole(r.role)
  &&r.sourceSha256===KNOWN_ARCHIVE_SHA&&r.action==='SELECT'&&shape(r.seed,['selectedIds','activeId'])
  &&oneA(r.seed.selectedIds)&&r.seed.activeId==='A',
  'BROKER_NOT_FIXED_FIXTURE_REQUEST')
 need([r.requestId,r.operationId,nonce].every(hex32)&&new Set([r.requestId,r.operationId,nonce]).size===3,
  'BROKER_PRIVATE_REQUEST_ID')
 return r
}
export function validateDescriptor(d,archiveRoot){
 need(shape(d,['path','entry','revision','sourceSha256','mainGeneration','writeEpoch'])
  &&entry(d.entry)&&epoch(d.revision)&&epoch(d.writeEpoch)&&hex32(d.mainGeneration)&&d.sourceSha256===KNOWN_ARCHIVE_SHA
  &&typeof archiveRoot==='string'&&path.isAbsolute(archiveRoot)&&path.normalize(archiveRoot)===archiveRoot
  &&typeof d.path==='string'&&d.path===path.join(archiveRoot,d.entry+'.blend')&&inside(d.path,archiveRoot),
  'BROKER_SOURCE_DESCRIPTOR_UNQUALIFIED')
 return Object.freeze({...d})
}
function fixedNativeReceipt(r,request){
 const keys=['protocol','role','requestId','operationId','sourceSha256','runtime','buildHash','action','seed','block','seedWrites','nativeDispatch','nativeStatus','archiveWritten','before','seeded','after']
 need(shape(r,keys)&&Object.keys(request).every(k=>same(r[k],request[k]))&&same(r.runtime,[5,3,1])&&r.buildHash==='6dba84d904e6'
  &&r.block===null&&r.archiveWritten===false&&Number.isSafeInteger(r.seedWrites)&&Number.isSafeInteger(r.nativeDispatch),
  'BROKER_NATIVE_RESPONSE_IDENTITY')
 const nativeSelected=row=>{
  need(plain(row)&&plain(row.native)&&same(row.native.all,['A','B','C'])&&row.native.active==='A','BROKER_NATIVE_FIXED_DOMAIN')
  return row.native.selected
 }
 need(same(nativeSelected(r.before),['A']),'BROKER_NATIVE_FIXED_BASELINE')
 if(request.role==='OBSERVE')need(r.seedWrites===0&&r.nativeDispatch===0&&r.nativeStatus===null&&r.seeded===null&&same(r.before,r.after),'BROKER_OBSERVE_MUTATED')
 else need(r.seedWrites===4&&r.nativeDispatch===1&&r.nativeStatus==='FINISHED'&&same(r.before,r.seeded)&&same(nativeSelected(r.after),['A','B','C']),'BROKER_NATIVE_FIXED_RESULT')
 return r
}
function fixedCanaryReceipt(r){
 // The exact pinned Python helper performs full mountinfo, syscall, caps,
 // descriptor, RO, archive/runtime/leaf hash and environment verification.
 // The host also checks the essential returned actual facts.
 need(plain(r)&&r.openAlDrivers==='null'&&r.archiveSHA256===KNOWN_ARCHIVE_SHA&&r.leafSHA256===LEAF_PINS['cold_selection_native.py']
  &&r.contractSHA256===LEAF_PINS['cold_selection_contract.py']&&r.runtimeBinarySHA256===BINARY_SHA
  &&r.localMountsReadOnly===true&&typeof r.mountInfo==='string'
  &&r.homeVisible===false&&r.workspaceVisible===false&&r.tmpWritable===true
  &&plain(r.procStatus)&&r.procStatus.CapEff==='0000000000000000'&&r.procStatus.NoNewPrivs==='1'&&r.procStatus.Seccomp==='2'
  &&plain(r.fds)&&same(Object.keys(r.fds).sort(),['0','1','2'])&&!Object.values(r.fds).some(x=>typeof x!=='string'||x.startsWith('socket:'))
  &&['ipv4Socket','ipv6Socket','unixSocket','socketPair'].every(k=>same(r[k],{denied:true,errno:1}))
  &&['runtimeWrite','sourceSiblingNew','leafSiblingNew','runtimeSiblingNew'].every(k=>same(r[k],{denied:true,errno:30}))
  &&['archiveWrite','leafWrite'].every(k=>shape(r[k],['denied','errno'])&&r[k].denied===true&&[13,30].includes(r[k].errno))
  &&same(r.unmountedCanary,{denied:true,errno:2}),'BROKER_CANARY_PROOF_INVALID')
 return r
}

// The trusted helper writes one exact terminal frame only after it has
// reaped its actual bwrap process, checked both pipe EOF and reverified pins.
// Do NOT infer reaped from a timeout frame, partial output, or forced kill.
export function bindTrustedHelperProcess(child,{nonce,role,request,signal,watchdogMs=HELPER_WATCHDOG_MS,abortGraceMs=HELPER_ABORT_GRACE_MS}){
 need(child&&typeof child.once==='function'&&typeof child.kill==='function'&&child.stdout&&child.stderr&&hex32(nonce)
  &&['CANARY','OBSERVE','ACT'].includes(role)&&epoch(watchdogMs)&&watchdogMs>0&&epoch(abortGraceMs)&&abortGraceMs>0,'BROKER_HANDLE_INPUT')
 let settled=false,aborted=false,overflow=false,spawnError=false,forceTimer=null,watchdog=null
 let total=0,stderrBytes=0;const chunks=[]
 let resolve,reject,resolveReaped
 const result=new Promise((res,rej)=>{resolve=res;reject=rej})
 result.catch(()=>{})  // caller may await reap first; still returns rejection
 const reaped=new Promise(res=>{resolveReaped=res})
 const abort=()=>{
  if(settled||aborted)return
  aborted=true
  try{child.kill('SIGTERM')}catch{}
  forceTimer=setTimeout(()=>{if(!settled){try{child.kill('SIGKILL')}catch{}}},abortGraceMs)
  forceTimer.unref?.()
 }
 const overflowAbort=()=>{overflow=true;abort()}
 child.stdout.on('data',x=>{
  if(settled)return
  const b=Buffer.from(x);total+=b.length
  if(total>MAX_OUTPUT){overflowAbort();return}
  if(!overflow)chunks.push(b)
 })
 child.stderr.on('data',x=>{
  if(settled)return
  stderrBytes+=Buffer.byteLength(x)
  if(stderrBytes>MAX_STDERR)overflowAbort()
 })
 child.stdout.on('error',overflowAbort)
 child.stderr.on('error',overflowAbort)
 child.stdin?.on('error',overflowAbort)
 child.once('error',()=>{spawnError=true;abort()})
 const onAbort=()=>abort()
 signal?.addEventListener('abort',onAbort,{once:true})
 watchdog=setTimeout(abort,watchdogMs);watchdog.unref?.()
 child.once('close',(code,sig)=>{
  if(settled)return
  settled=true;clearTimeout(watchdog);clearTimeout(forceTimer);signal?.removeEventListener('abort',onAbort)
  let frame=null
  try{if(!overflow&&!spawnError&&code===0&&sig===null)frame=decodeTerminalFrame(Buffer.concat(chunks),nonce,role)}catch{}
  const safelyReaped=frame?.reaped===true
  resolveReaped(safelyReaped)
  if(aborted||!safelyReaped||frame.status!=='OK'){reject(Error('BROKER_HELPER_REFUSED_OR_REAP_UNPROVEN'));return}
  try{
   if(role==='CANARY')resolve(fixedCanaryReceipt(frame.receipt))
   else{const receipt=fixedNativeReceipt(frame.receipt,request);resolve(Object.freeze({nonce,frameCount:1,exitCode:0,signal:null,receipt}))}
  }catch(e){reject(e)}
 })
 if(signal?.aborted)abort()
 return Object.freeze({generation:Object.freeze({}),result,reaped,abort})
}

function canonicalDirectory(p,{privateDir=false}={}){
 need(typeof p==='string'&&path.isAbsolute(p)&&path.normalize(p)===p&&fs.realpathSync(p)===p,'BROKER_DIRECTORY_PATH')
 const st=fs.lstatSync(p)
 need(st.isDirectory()&&!st.isSymbolicLink()&&(!privateDir||(st.uid===uid()&&(st.mode&0o777)===0o700)),'BROKER_DIRECTORY_METADATA')
 return p
}
function stamp(st){return [st.dev,st.ino,st.mode,st.nlink,st.size,st.mtimeNs,st.ctimeNs,st.uid].map(String)}
function actualFile(p,want,{privateFile=false,sourceOwner=false,size=null,retain=false,maxBytes=16*1024*1024}={}){
 need(typeof p==='string'&&path.isAbsolute(p)&&path.normalize(p)===p&&fs.realpathSync(p)===p&&hex64(want),'BROKER_FILE_PATH')
 const before=fs.lstatSync(p,{bigint:true})
 need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1n&&before.size>0n&&before.size<=BigInt(maxBytes)
  &&(size===null||before.size===BigInt(size))
  &&(!privateFile||(before.mode&0o777n)===0o400n&&before.uid===BigInt(uid()))
  &&(!sourceOwner||(before.mode&0o022n)===0n&&before.uid===BigInt(uid())),'BROKER_FILE_METADATA')
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW)
 let data
 try{
  need(same(stamp(fs.fstatSync(fd,{bigint:true})),stamp(before)),'BROKER_FD_DRIFT')
  data=fs.readFileSync(fd)
  need(same(stamp(fs.fstatSync(fd,{bigint:true})),stamp(before)),'BROKER_FD_DRIFT')
 }finally{fs.closeSync(fd)}
 need(same(stamp(fs.lstatSync(p,{bigint:true})),stamp(before))&&sha(data)===want,'BROKER_FILE_DIGEST')
 const pin=Object.freeze({sha256:want,stamp:stamp(before),size:data.length})
 return retain?{pin,data}:pin
}
function writePrivate(p,data){
 const fd=fs.openSync(p,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_NOFOLLOW,0o600)
 try{fs.writeFileSync(fd,data);fs.fchmodSync(fd,0o400);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
}
function actualOriginal(p){
 // Server original is never opened for write nor mounted in child. Its
 // host mode may be 0600 or 0400; require owner/non-group-writable.
 return actualFile(p,KNOWN_ARCHIVE_SHA,{size:KNOWN_BYTES,retain:true,sourceOwner:true})
}
function verifyDeploymentFiles(runtimeRoot){
 canonicalDirectory(runtimeRoot)
 actualFile(PYTHON,PYTHON_SHA,{maxBytes:64*1024*1024})
 actualFile(HELPER,HELPER_SHA)
 // Full extracted Blender runtime tree and binary are pinned independently
 // in the trusted helper before/after each bwrap child, not by a caller bool.
 for(const [n,h]of Object.entries(LEAF_PINS))actualFile(path.join(LEAF_DIR,n),h)
}
function makePrivatePaths(leaseRoot){
 const lease=fs.mkdtempSync(path.join(leaseRoot,'ui30-cold-'))
 return {lease,cloneDir:path.join(lease,'clone'),leafDir:path.join(lease,'leaf-copy')}
}
function populatePrivatePaths(paths,source){
 const {lease,cloneDir,leafDir}=paths
 fs.chmodSync(lease,0o700);fs.mkdirSync(cloneDir,{mode:0o700});fs.mkdirSync(leafDir,{mode:0o700})
 writePrivate(path.join(cloneDir,'immutable.blend'),source)
 writePrivate(path.join(lease,'benign-unmounted-canary.bin'),CANARY_BYTES)
 for(const[n,h]of Object.entries(LEAF_PINS)){
  const x=actualFile(path.join(LEAF_DIR,n),h,{retain:true})
  writePrivate(path.join(leafDir,n),x.data)
 }
 return paths
}
function pinnedLease(d,paths){
 canonicalDirectory(paths.lease,{privateDir:true});canonicalDirectory(paths.cloneDir,{privateDir:true});canonicalDirectory(paths.leafDir,{privateDir:true})
 need(same(fs.readdirSync(paths.lease).sort(),['benign-unmounted-canary.bin','clone','leaf-copy'])
  &&same(fs.readdirSync(paths.cloneDir),['immutable.blend'])&&same(fs.readdirSync(paths.leafDir).sort(),Object.keys(LEAF_PINS).sort()),'BROKER_PRIVATE_CONTENTS')
 const all={
  original:actualOriginal(d.path).pin,
  clone:actualFile(path.join(paths.cloneDir,'immutable.blend'),KNOWN_ARCHIVE_SHA,{size:KNOWN_BYTES,privateFile:true}),
  canary:actualFile(path.join(paths.lease,'benign-unmounted-canary.bin'),sha(CANARY_BYTES),{size:CANARY_BYTES.length,privateFile:true})
 }
 for(const[n,h]of Object.entries(LEAF_PINS))all[n]=actualFile(path.join(paths.leafDir,n),h,{privateFile:true})
 return Object.freeze(all)
}
function removeOwnedLease(paths){
 // Never recursive rm, never original path; only fixed lease file names.
 for(const n of Object.keys(LEAF_PINS))fs.unlinkSync(path.join(paths.leafDir,n))
 fs.unlinkSync(path.join(paths.cloneDir,'immutable.blend'))
 fs.unlinkSync(path.join(paths.lease,'benign-unmounted-canary.bin'))
 fs.rmdirSync(paths.leafDir);fs.rmdirSync(paths.cloneDir);fs.rmdirSync(paths.lease)
}
function helperEnv(config,paths,role,nonce){
 need(hex32(nonce)&&['CANARY','OBSERVE','ACT'].includes(role),'BROKER_ENV_ID')
 return Object.freeze({
  PATH:'/usr/bin',LANG:'C.UTF-8',LC_ALL:'C.UTF-8',
  MODELER_UI30_BROKER_SCOPE:QUALIFICATION_SCOPE,MODELER_UI30_BROKER_MODE:role==='CANARY'?'CANARY':'NATIVE',
  MODELER_UI30_BROKER_NONCE:nonce,MODELER_UI30_BROKER_RUNTIME:config.runtimeRoot,
  MODELER_UI30_BROKER_PRIVATE_ROOT:config.privateRoot,MODELER_UI30_BROKER_LEASE:paths.lease
 })
}
function launchHelper(config,paths,role,request,nonce,signal){
 notAborted(signal)
 // Exact system interpreter and checked module, no shell. Trusted Python
 // helper adds the previously qualified bwrap restrictions, not a substitute.
 actualFile(PYTHON,PYTHON_SHA,{maxBytes:64*1024*1024});actualFile(HELPER,HELPER_SHA)
 const env=helperEnv(config,paths,role,nonce)
 const input=JSON.stringify(request)+'\n'
 need(Buffer.byteLength(input)<4096,'BROKER_REQUEST_BUDGET')
 const child=spawn(PYTHON,['-I','-B',HELPER],{env,cwd:paths.lease,stdio:['pipe','pipe','pipe'],shell:false,detached:true})
 try{
  const handle=bindTrustedHelperProcess(child,{nonce,role,request,signal})
  child.stdin.end(input);return handle
 }catch(e){
  // Never claim reap after an unexpected launch-handle setup failure.
  try{child.kill('SIGTERM')}catch{}throw e
 }
}

const disabledReadiness=Object.freeze({runtime:'5.3.1',buildHash:'6dba84d904e6',
 sandboxActuallyVerified:false,nativeBrokerActuallyVerified:false,archiveQualificationActuallyVerified:false})
// Main integration remains OFF. Caller-issued booleans or history cache
// are not qualification. Explicitly do not expose a fake activation API.
export function createLinuxColdSelectionBroker(){
 return Object.freeze({readiness:()=>disabledReadiness,qualification:()=>null,
  pinArchive:async()=>fail('BROKER_ACTUAL_PRODUCT_QUALIFICATION_REQUIRED'),
  inspectPin:async()=>fail('BROKER_ACTUAL_PRODUCT_QUALIFICATION_REQUIRED'),
  startChild:()=>fail('BROKER_ACTUAL_PRODUCT_QUALIFICATION_REQUIRED'),
  releasePin:async()=>false})
}

// Separate internal qualification harness launcher. This does not implement
// bridge readiness or sourceQualification. Exact known fixture only; the
// product candidate must qualify this module itself before integration.
export function createKnownFixtureLinuxLauncher(config){
 need(shape(config,['qualificationScope','archiveRoot','privateRoot','runtimeRoot'])
  &&config.qualificationScope===QUALIFICATION_SCOPE&&process.platform==='linux'&&uid()!==0,'BROKER_INTERNAL_QUALIFICATION_CONFIG')
 const c=Object.freeze({...config})
 canonicalDirectory(c.archiveRoot,{privateDir:true});canonicalDirectory(c.privateRoot,{privateDir:true});canonicalDirectory(c.runtimeRoot)
 need([c.archiveRoot,c.privateRoot,c.runtimeRoot].every((p,i,a)=>a.every((q,j)=>i===j||p!==q&&!inside(p,q)&&!inside(q,p))),'BROKER_ROOT_OVERLAP')
 verifyDeploymentFiles(c.runtimeRoot)
 const leases=new WeakMap(),quarantined=new Set()
 function state(lease){
  const s=leases.get(lease)
  need(s&&!s.released&&!s.quarantined,'BROKER_LEASE_UNAVAILABLE');return s
 }
 function quarantine(s){s.quarantined=true;quarantined.add(s)}
 function assertPins(s){need(same(s.pins,pinnedLease(s.descriptor,s.paths)),'BROKER_PRIVATE_PIN_DRIFT')}
 async function pinArchive(descriptor,signal){
  notAborted(signal);need(quarantined.size===0,'BROKER_QUARANTINE_ACTIVE')
  const d=validateDescriptor(descriptor,c.archiveRoot)
  const orig=actualOriginal(d.path)
  let paths,s
  try{
   paths=makePrivatePaths(c.privateRoot);populatePrivatePaths(paths,orig.data)
   s={descriptor:d,paths,pins:pinnedLease(d,paths),canary:null,phase:'CANARY_PENDING',child:null,released:false,
      quarantined:false,identities:new Set(),operationId:null}
   need(same(orig.pin,s.pins.original),'BROKER_SOURCE_PIN_DRIFT')
   const nonce=opaque();s.identities.add(nonce)
   s.child=launchHelper(c,paths,'CANARY',CANARY,nonce,signal)
   let proof,problem
   try{proof=await s.child.result}catch(e){problem=e}
   const reaped=await s.child.reaped;s.child=null
   if(!reaped){quarantine(s);fail('BROKER_REAP_UNPROVEN')}
   assertPins(s);if(problem)throw problem
   notAborted(signal);s.canary=fixedCanaryReceipt(proof);s.phase='READY_OBSERVE'
   const lease=Object.freeze({});leases.set(lease,s);return lease
  }catch(e){
   // Never remove after uncertain process ownership/reap, pin drift, or
   // partially created lease with no complete identity. Quarantine instead.
   if(s){
    if(s.child||s.quarantined){quarantine(s)}
    else try{assertPins(s);removeOwnedLease(s.paths)}catch{quarantine(s)}
   }else if(paths)quarantine({paths,quarantined:true})
   throw e
  }
 }
 async function inspectPin(lease,signal){
  notAborted(signal);const s=state(lease);need(s.canary&&!s.child,'BROKER_CANARY_REQUIRED')
  assertPins(s)
  // The source-original is never mounted in child or opened for writes.
  return Object.freeze({entry:s.descriptor.entry,revision:s.descriptor.revision,sourceSha256:KNOWN_ARCHIVE_SHA,
   cloneSha256:KNOWN_ARCHIVE_SHA,byteLength:KNOWN_BYTES,cloneBytes:KNOWN_BYTES,
   readOnlySource:true,readOnlyClone:true,noExternalAccess:true,privateDirectory:true,scriptsDisabled:true})
 }
 function startChild({lease,request,nonce,signal}){
  notAborted(signal);const s=state(lease);assertPins(s);validateKnownRequest(request,nonce)
  need(s.canary&&!s.child&&!s.identities.has(nonce)&&!s.identities.has(request.requestId)
    &&(request.role==='OBSERVE'?s.phase==='READY_OBSERVE'&&s.operationId===null&& !s.identities.has(request.operationId)
       :s.phase==='READY_ACT'&&s.operationId===request.operationId),'BROKER_ROLE_OR_ID_SEQUENCE')
  if(request.role==='OBSERVE'){s.operationId=request.operationId;s.identities.add(request.operationId)}
  s.identities.add(nonce);s.identities.add(request.requestId)
  s.phase=request.role==='OBSERVE'?'OBSERVING':'ACTING'
  let inner
  try{inner=launchHelper(c,s.paths,request.role,request,nonce,signal)}
  catch(e){quarantine(s);throw e} // uncertain spawn; never claim reap
  s.child=inner
  const reaped=inner.reaped.then(ok=>{if(ok!==true)quarantine(s);if(s.child===inner)s.child=null;return ok===true})
  const result=inner.result.then(async out=>{
   need(await reaped,'BROKER_REAP_UNPROVEN');assertPins(s);notAborted(signal)
   s.phase=request.role==='OBSERVE'?'READY_ACT':'DONE';return out
  },async e=>{
   await reaped;s.phase='FAILED';throw e
  }).catch(e=>{s.phase='FAILED';throw e})
  result.catch(()=>{})
  return Object.freeze({generation:inner.generation,result,reaped,abort:inner.abort})
 }
 async function releasePin(lease){
  let s
  try{s=state(lease);need(!s.child,'BROKER_CHILD_UNREAPED');assertPins(s);removeOwnedLease(s.paths);s.released=true;return true}
  catch{if(s)quarantine(s);return false}
 }
 return Object.freeze({
  // Fixed diagnostic launcher must never make the main bridge ready.
  readiness:()=>disabledReadiness,qualification:()=>null,
  pinArchive,inspectPin,startChild,releasePin,
  status:()=>Object.freeze({qualificationScope:QUALIFICATION_SCOPE,quarantined:quarantined.size>0})
 })
}
