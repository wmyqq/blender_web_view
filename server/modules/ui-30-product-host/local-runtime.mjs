// Detached trusted-host provisioning checks. No child spawn or HTTP.
// All paths/hashes come from explicit LOCAL operator config + independent
// deployment review, never browser/HTTP/env. Digest match is integrity, not
// official-source provenance or Blender/native capability qualification.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {TextDecoder} from 'node:util'
import {parseUniqueJSON} from '../ui-30-broker/linux-broker-launcher.mjs'
const CONFIG=new WeakMap(),RUNTIME=new WeakMap(),MAIN=new WeakMap()
const need=(v,c)=>{if(!v)throw Error(c)}
const sha=b=>createHash('sha256').update(b).digest('hex')
const hex64=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const exact=(x,keys)=>plain(x)&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return !!d&&Object.hasOwn(d,'value')&&d.enumerable===true})
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const safeInt=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max
const inRoot=(p,root)=>p!==root&&p.startsWith(root+path.sep)
const stamp=s=>[s.dev,s.ino,s.mode,s.nlink,s.size,s.mtimeNs,s.ctimeNs,s.uid,s.gid].map(String)
const identity=s=>[s.dev,s.ino,s.mode,s.uid,s.gid].map(String)
const inode=s=>[s.dev,s.ino].map(String).join(':')
const MAX_CONFIG=16384,MAX_ROWS=20000,MAX_FILE=512*1024*1024,MAX_TOTAL=4*1024*1024*1024
const MAX_PATH=4096
const LANES=Object.freeze({
 TRIANGLE_V1:Object.freeze({childProtocol:'UI30_COLD_SELECTION_V1',geometryProfile:'TRIANGLE_V1',publicSchema:'UI30_SELECT_SCOPE_V1'}),
 CONVEX_PLANAR_TRI_QUAD_V1:Object.freeze({childProtocol:'UI30_COLD_SELECTION_V2_QUADS',geometryProfile:'CONVEX_PLANAR_TRI_QUAD_V1',publicSchema:'UI30_SELECT_SCOPE_V2_QUADS'})
})
export function laneProfile(name){return typeof name==='string'&&Object.hasOwn(LANES,name)?LANES[name]:null}
const uid=()=>BigInt(process.getuid())
function canonical(p){
 need(typeof p==='string'&&p.length<=MAX_PATH&&path.isAbsolute(p)&&path.normalize(p)===p&&fs.realpathSync(p)===p,'LOCAL_HOST_PATH')
 return p
}
function directory(p,privateDir){
 canonical(p);const s=fs.lstatSync(p,{bigint:true})
 need(s.isDirectory()&&!s.isSymbolicLink()&&(privateDir?s.uid===uid()&&(s.mode&0o777n)===0o700n:(s.mode&0o022n)===0n),'LOCAL_HOST_DIRECTORY')
 return s
}
function readConfig(p,want){
 need(process.platform==='linux'&&typeof process.getuid==='function'&&process.getuid()!==0&&hex64(want),'LOCAL_HOST_PLATFORM_OR_CONFIG_PIN')
 canonical(p);directory(path.dirname(p),true)
 const a=fs.lstatSync(p,{bigint:true})
 need(a.isFile()&&!a.isSymbolicLink()&&a.nlink===1n&&a.uid===uid()&&(a.mode&0o777n)===0o600n&&a.size>0n&&a.size<=BigInt(MAX_CONFIG),'LOCAL_HOST_CONFIG_METADATA')
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);let b
 try{need(eq(stamp(a),stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_HOST_CONFIG_DRIFT');b=fs.readFileSync(fd);need(eq(stamp(a),stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_HOST_CONFIG_DRIFT')}finally{fs.closeSync(fd)}
 need(eq(stamp(a),stamp(fs.lstatSync(p,{bigint:true})))&&sha(b)===want,'LOCAL_HOST_CONFIG_DIGEST')
 return {data:parseUniqueJSON(new TextDecoder('utf-8',{fatal:true}).decode(b),{maxBytes:MAX_CONFIG,maxNodes:128,maxDepth:6}),stamp:stamp(a)}
}
const configKeys=['schema','intent','lane','primaryRuntimeRoot','coldRuntimeRoot','archiveRoot','privateRoot','quarantineRoot','runtime']
export function readTrustedLocalHostConfig({configPath,expectedConfigSha256}){
 const r=readConfig(configPath,expectedConfigSha256),x=r.data
 need(exact(x,configKeys)&&x.schema==='UI30_LOCAL_HOST_CONFIG_V1'&&x.intent==='QUALIFICATION_ONLY'&&laneProfile(x.lane),'LOCAL_HOST_CONFIG_SCHEMA')
 const rt=x.runtime
 need(exact(rt,['version','buildHash','binarySha256','treeSha256','rows','files','directories','symlinks','logicalBytes'])&&eq(rt.version,[5,3,1])&&typeof rt.buildHash==='string'&&/^[0-9a-f]{7,40}$/.test(rt.buildHash)&&hex64(rt.binarySha256)&&hex64(rt.treeSha256)&&safeInt(rt.rows,MAX_ROWS)&&rt.rows>0&&safeInt(rt.files,MAX_ROWS)&&rt.files>0&&safeInt(rt.directories,MAX_ROWS)&&safeInt(rt.symlinks,MAX_ROWS)&&rt.files+rt.directories+rt.symlinks===rt.rows&&safeInt(rt.logicalBytes,MAX_TOTAL)&&rt.logicalBytes>0,'LOCAL_HOST_RUNTIME_DECLARATION')
 // Quarantine is anchored to a stable service-owned local config directory,
 // not relocatable via a new config version or runtime/lane selection.
 // A different service/config parent is a different deployment and is not a
 // supported automatic recovery path for an unresolved previous service.
 need(x.quarantineRoot===path.join(path.dirname(configPath),'ui30-durable-quarantine'),'LOCAL_HOST_QUARANTINE_ANCHOR')
 const roots=['primaryRuntimeRoot','coldRuntimeRoot','archiveRoot','privateRoot','quarantineRoot'].map(k=>x[k])
 need(roots.every((p,i)=>roots.every((q,j)=>i===j||p!==q&&!inRoot(p,q)&&!inRoot(q,p)))&&!roots.some(root=>root===configPath||inRoot(configPath,root)),'LOCAL_HOST_ROOT_OVERLAP')
 const rootIds=roots.map((p,i)=>identity(directory(p,i>=2)))
 const handle=Object.freeze({})
 CONFIG.set(handle,{x,configPath,expectedConfigSha256,configStamp:r.stamp,roots,rootIds})
 return handle
}
function configCurrent(h){
 const c=CONFIG.get(h);need(c,'LOCAL_HOST_UNKNOWN_CONFIG')
 const r=readConfig(c.configPath,c.expectedConfigSha256)
 need(eq(r.stamp,c.configStamp)&&eq(r.data,c.x),'LOCAL_HOST_CONFIG_DRIFT')
 for(const [i,p]of c.roots.entries())need(eq(identity(directory(p,i>=2)),c.rootIds[i]),'LOCAL_HOST_ROOT_DRIFT')
 return c
}
// This private-host accessor is intentionally not a browser-facing descriptor.
// It only works with the module-owned config reference.
export function trustedHostConfigView(h){
 const c=configCurrent(h),x=c.x
 return Object.freeze({configSha256:c.expectedConfigSha256,lane:x.lane,profile:laneProfile(x.lane),
  primaryRuntimeRoot:x.primaryRuntimeRoot,coldRuntimeRoot:x.coldRuntimeRoot,archiveRoot:x.archiveRoot,privateRoot:x.privateRoot,quarantineRoot:x.quarantineRoot,runtime:Object.freeze({...x.runtime,version:Object.freeze([...x.runtime.version])})})
}
function fileHash(p,s){
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n&&s.size>=0n&&s.size<=BigInt(MAX_FILE),'LOCAL_RUNTIME_FILE')
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW),a=stamp(s),h=createHash('sha256'),buf=Buffer.allocUnsafe(1024*1024);let size=0
 try{need(eq(a,stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_RUNTIME_FD_DRIFT')
  while(true){const n=fs.readSync(fd,buf,0,buf.length,null);if(!n)break;size+=n;if(size>MAX_FILE)throw Error('LOCAL_RUNTIME_FILE_BUDGET');h.update(buf.subarray(0,n))}
  need(BigInt(size)===s.size&&eq(a,stamp(fs.fstatSync(fd,{bigint:true}))),'LOCAL_RUNTIME_FD_DRIFT')
 }finally{fs.closeSync(fd)}
 need(eq(a,stamp(fs.lstatSync(p,{bigint:true}))),'LOCAL_RUNTIME_FILE_DRIFT');return h.digest('hex')
}
function scan(root){
 const rootStat=directory(root,false),items=[],seen=new Set(),counts={files:0,directories:0,symlinks:0};let total=0,scanned=0
 function walk(dir){
  for(const n of fs.readdirSync(dir)){
   need(typeof n==='string'&&n!=='.'&&n!=='..'&&!n.includes(path.sep)&&!n.includes('\0')&&Buffer.from(n).toString()===n,'LOCAL_RUNTIME_ENTRY_NAME')
   const p=path.join(dir,n),rel=path.relative(root,p).split(path.sep).join('/');need(++scanned<=MAX_ROWS&&p.length<=MAX_PATH&&inRoot(p,root),'LOCAL_RUNTIME_TREE_BUDGET')
   const s=fs.lstatSync(p,{bigint:true}),mode=Number(s.mode&0o7777n),a=stamp(s)
   let row
   if(s.isSymbolicLink()){
    const t=fs.readlinkSync(p);need(typeof t==='string'&&!path.isAbsolute(t)&&inRoot(fs.realpathSync(p),root)&&!fs.statSync(p).isDirectory(),'LOCAL_RUNTIME_SYMLINK')
    need(mode===0o777,'LOCAL_RUNTIME_LINK_MODE');row=[rel,mode,'symlink',t];counts.symlinks++
   }else if(s.isDirectory()){
    need(mode===0o755&&fs.realpathSync(p)===p,'LOCAL_RUNTIME_DIRECTORY_MODE');row=[rel,mode,'directory'];counts.directories++;walk(p)
   }else if(s.isFile()){
    need((mode===0o644||mode===0o755)&&fs.realpathSync(p)===p&&!seen.has(inode(s))&&s.nlink===1n,'LOCAL_RUNTIME_FILE_MODE_OR_HARDLINK')
    seen.add(inode(s));total+=Number(s.size);need(total<=MAX_TOTAL,'LOCAL_RUNTIME_BYTE_BUDGET');row=[rel,mode,'file',Number(s.size),fileHash(p,s)];counts.files++
   }else throw Error('LOCAL_RUNTIME_SPECIAL_FILE')
   need(eq(a,stamp(fs.lstatSync(p,{bigint:true}))),'LOCAL_RUNTIME_ENTRY_DRIFT')
   items.push({path:p,row,stamp:a,inode:inode(s)})
  }
 }
 walk(root)
 items.sort((a,b)=>Buffer.compare(Buffer.from(a.row[0]),Buffer.from(b.row[0])))
 const hash=createHash('sha256')
 for(const it of items){need(eq(it.stamp,stamp(fs.lstatSync(it.path,{bigint:true}))),'LOCAL_RUNTIME_POST_DRIFT');hash.update(JSON.stringify(it.row)+'\n')}
 need(eq(stamp(rootStat),stamp(fs.lstatSync(root,{bigint:true})))&&Number(rootStat.mode&0o7777n)===0o755,'LOCAL_RUNTIME_ROOT_DRIFT')
 const binary=items.find(it=>it.row[0]==='blender')
 need(binary?.row[2]==='file'&&binary.row[1]===0o755,'LOCAL_RUNTIME_EXECUTABLE')
 return {root,rootStamp:stamp(rootStat),rootInode:inode(rootStat),items,counts,treeSha256:hash.digest('hex'),logicalBytes:total,binary}
}
function scanMatches(s,rt){
 return s.treeSha256===rt.treeSha256&&s.items.length===rt.rows&&s.counts.files===rt.files&&s.counts.directories===rt.directories&&s.counts.symlinks===rt.symlinks&&s.logicalBytes===rt.logicalBytes&&s.binary.row[4]===rt.binarySha256
}
// Actual whole-runtime integrity proof from independent local scans.
// Call during provisioning/startup only; not normal main HTTP queue.
export function verifyIndependentRuntimes(config){
 const c=configCurrent(config),x=c.x,a=scan(x.primaryRuntimeRoot),b=scan(x.coldRuntimeRoot)
 need(scanMatches(a,x.runtime)&&scanMatches(b,x.runtime)&&a.rootInode!==b.rootInode,'LOCAL_RUNTIME_TREE_MISMATCH')
 const first=new Set(),second=new Set()
 for(let i=0;i<a.items.length;i++){
  const p=a.items[i],q=b.items[i];need(eq(p.row,q.row)&&p.inode!==q.inode,'LOCAL_RUNTIME_COPY_MISMATCH')
  if(p.row[2]==='file'){first.add(p.inode);second.add(q.inode)}
 }
 need(first.size===second.size&&[...first].every(v=>!second.has(v)),'LOCAL_RUNTIME_CROSS_HARDLINK')
 const handle=Object.freeze({});RUNTIME.set(handle,{config,a,b});return handle
}
function runtimeCurrent(config,h){
 const r=RUNTIME.get(h);need(r&&r.config===config,'LOCAL_RUNTIME_UNKNOWN_PROOF');configCurrent(config)
 // Recheck metadata of all entries before trusted host use. Full scan is
 // required at startup and before/after actual deployment qualification;
 // metadata checks alone do not assert fresh content hash.
 for(const s of [r.a,r.b]){
  need(eq(s.rootStamp,stamp(fs.lstatSync(s.root,{bigint:true}))),'LOCAL_RUNTIME_ROOT_DRIFT')
  for(const it of s.items)need(eq(it.stamp,stamp(fs.lstatSync(it.path,{bigint:true}))),'LOCAL_RUNTIME_ENTRY_DRIFT')
 }
 return r
}
export function localRuntimeIntegritySummary(config,h){
 const r=runtimeCurrent(config,h)
 return Object.freeze({runtimeTreeIntegrityVerified:true,allRegularInodesIndependent:true,rows:r.a.items.length,logicalBytes:r.a.logicalBytes,treeSha256:r.a.treeSha256,binarySha256:r.a.binary.row[4],officialProvenanceAttested:false,nativeCapabilityAttested:false})
}
// Actual trusted worker object supplied from private index closure, not any
// browser request. A fresh process is identified by the actual /proc exe
// inode; no cached process ID or actual machine inode embedded in source.
export function bindActualPrimaryWorker(config,h,worker,generation){
 const r=runtimeCurrent(config,h),child=worker?.child,pid=child?.pid
 const live=()=>worker?.retired===false&&worker?.child===child&&child?.pid===pid&&child?.exitCode===null&&child?.signalCode===null&&!child?.killed
 need(worker&&typeof worker==='object'&&generation&&typeof generation==='object'&&Number.isSafeInteger(pid)&&pid>=2&&live(),'LOCAL_MAIN_WORKER_UNAVAILABLE')
 const proc='/proc/'+pid+'/exe',p0=fs.statSync(proc,{bigint:true}),p1=fs.statSync(proc,{bigint:true})
 need(live()&&p0.isFile()&&p1.isFile()&&eq(stamp(p0),stamp(p1))&&inode(p0)===r.a.binary.inode&&inode(p0)!==r.b.binary.inode,'LOCAL_MAIN_EXECUTABLE_IDENTITY')
 const bound=Object.freeze({});MAIN.set(bound,{config,h,worker,generation,child,pid,proc,exeStamp:stamp(p0)});return bound
}
export function currentPrimaryBinding(config,h,bound,worker,generation){
 try{
  const b=MAIN.get(bound);if(!b||b.config!==config||b.h!==h||b.worker!==worker||b.generation!==generation||worker?.retired!==false||worker.child!==b.child||b.child.pid!==b.pid||b.child.exitCode!==null||b.child.signalCode!==null||b.child.killed)return false
  const r=runtimeCurrent(config,h),s=fs.statSync(b.proc,{bigint:true}),s2=fs.statSync(b.proc,{bigint:true})
  return eq(stamp(s),b.exeStamp)&&eq(stamp(s2),b.exeStamp)&&inode(s)===r.a.binary.inode&&inode(s)!==r.b.binary.inode
 }catch{return false}
}
