import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readTrustedLocalHostConfig,verifyIndependentRuntimes,localRuntimeIntegritySummary,trustedHostConfigView,bindActualPrimaryWorker,currentPrimaryBinding,laneProfile} from '../../../server/modules/ui-30-product-host/local-runtime.mjs'
import {createDurablyGuardedTransport,localQuarantineStatus} from '../../../server/modules/ui-30-product-host/durable-quarantine.mjs'
import {createDetachedProductHost,prepareTrustedLocalHost} from '../../../server/modules/ui-30-product-host/host-attestation.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
function fixture(t,lane='TRIANGLE_V1'){
 const home=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ui30-test-only-')));t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 fs.chmodSync(home,0o700)
 const roots=Object.fromEntries(['primaryRuntimeRoot','coldRuntimeRoot','archiveRoot','privateRoot','quarantineRoot'].map(k=>[k,path.join(home,k==='quarantineRoot'?'ui30-durable-quarantine':k)]))
 for(const [k,p]of Object.entries(roots)){
  const isRun=k.endsWith('RuntimeRoot');fs.mkdirSync(p,{mode:isRun?0o755:0o700});fs.chmodSync(p,isRun?0o755:0o700)
  if(isRun){
   fs.writeFileSync(path.join(p,'blender'),'SYNTHETIC_NOT_EXECUTABLE',{mode:0o755});fs.chmodSync(path.join(p,'blender'),0o755)
   fs.mkdirSync(path.join(p,'lib'),{mode:0o755});fs.chmodSync(path.join(p,'lib'),0o755)
   fs.writeFileSync(path.join(p,'lib','data.bin'),'synthetic', {mode:0o644});fs.chmodSync(path.join(p,'lib','data.bin'),0o644)
   fs.symlinkSync('data.bin',path.join(p,'lib','lib.so'))
  }
 }
 // Independent synthetic expected manifest, no use of production scanner.
 const binary=Buffer.from('SYNTHETIC_NOT_EXECUTABLE'),data=Buffer.from('synthetic'),
 rows=[['blender',0o755,'file',binary.length,sha(binary)],['lib',0o755,'directory'],['lib/data.bin',0o644,'file',data.length,sha(data)],['lib/lib.so',0o777,'symlink','data.bin']]
 const cfg={schema:'UI30_LOCAL_HOST_CONFIG_V1',intent:'QUALIFICATION_ONLY',lane,...roots,runtime:{version:[5,3,1],buildHash:'1234abcd',binarySha256:sha(binary),treeSha256:sha(rows.map(x=>JSON.stringify(x)+'\n').join('')),rows:4,files:2,directories:1,symlinks:1,logicalBytes:binary.length+data.length}}
 const configPath=path.join(home,'config.json');let descriptor
 function write(x=cfg){const b=Buffer.from(JSON.stringify(x));fs.writeFileSync(configPath,b,{mode:0o600});fs.chmodSync(configPath,0o600);descriptor={configPath,expectedConfigSha256:sha(b)};return descriptor}
 write()
 const controller=new AbortController();return {home,roots,cfg,configPath,write,controller,signal:controller.signal,get descriptor(){return descriptor},read:()=>readTrustedLocalHostConfig(descriptor)}
}
test('default-off host is not enabled by fake flags, readiness or arbitrary inputs',async()=>{
 const b=createDetachedProductHost({enabled:true,sandboxActuallyVerified:true,archiveQualificationActuallyVerified:true})
 assert.deepEqual(b.readiness(),{runtime:'5.3.1',buildHash:null,sandboxActuallyVerified:false,nativeBrokerActuallyVerified:false,archiveQualificationActuallyVerified:false});assert.equal(b.qualification({}),null);assert.equal(b.capability(),null);await assert.rejects(b.pinArchive({}));await assert.rejects(b.inspectPin({}));assert.throws(()=>b.startChild({}));assert.equal(await b.releasePin({}),false)
})
test('actual synthetic on-disk config and independent runtime integrity only; native/official provenance still false',t=>{
 const f=fixture(t),h=f.read(),r=verifyIndependentRuntimes(h),s=localRuntimeIntegritySummary(h,r)
 assert.equal(s.runtimeTreeIntegrityVerified,true);assert.equal(s.allRegularInodesIndependent,true);assert.equal(s.rows,4);assert.equal(s.treeSha256,f.cfg.runtime.treeSha256);assert.equal(s.officialProvenanceAttested,false);assert.equal(s.nativeCapabilityAttested,false)
 const local=prepareTrustedLocalHost(f.descriptor),diag=local.localDiagnostics();assert.equal(diag.localRuntimeIntegrityVerified,true);assert.equal(diag.primaryWorkerIdentityVerified,false);assert.equal(diag.productEnabled,false);assert.equal(diag.durableQuarantineBlocked,false);assert.ok(!JSON.stringify(diag).includes(f.home))
 const fake={retired:false,child:{pid:process.pid,exitCode:null,signalCode:null,killed:false}},gen={}
 assert.equal(local.observeMain(fake,gen),false);assert.equal(local.localDiagnostics(fake,gen).primaryWorkerIdentityVerified,false);assert.throws(()=>bindActualPrimaryWorker(h,r,fake,gen),/EXECUTABLE_IDENTITY/)
 assert.equal(currentPrimaryBinding(h,r,{},fake,gen),false);assert.equal(local.broker.capability(),null);assert.equal(local.broker.readiness().sandboxActuallyVerified,false)
})
test('trusted local file/digest/mode/root overlap/schema strict; forged config/proof refused',t=>{
 const f=fixture(t)
 assert.throws(()=>readTrustedLocalHostConfig({...f.descriptor,expectedConfigSha256:'0'.repeat(64)}),/DIGEST/)
 fs.chmodSync(f.configPath,0o644);assert.throws(()=>f.read(),/METADATA/);fs.chmodSync(f.configPath,0o600)
 for(const bad of [{...f.cfg,intent:'ENABLE_PRODUCT'},{...f.cfg,lane:'UNKNOWN'},{...f.cfg,privateRoot:f.cfg.archiveRoot},{...f.cfg,quarantineRoot:path.join(f.home,'alternate-ledger')},{...f.cfg,runtime:{...f.cfg.runtime,version:[4,3,2]}},{...f.cfg,clientPath:'/arbitrary'}]){
  f.write(bad);assert.throws(()=>f.read())
 }
 const raw=Buffer.from(JSON.stringify(f.cfg).replace('"intent":"QUALIFICATION_ONLY"','"intent":"QUALIFICATION_ONLY","intent":"QUALIFICATION_ONLY"'));fs.writeFileSync(f.configPath,raw);assert.throws(()=>readTrustedLocalHostConfig({configPath:f.configPath,expectedConfigSha256:sha(raw)}),/DUPLICATE/)
 f.write();const h=f.read();assert.throws(()=>verifyIndependentRuntimes({}),/UNKNOWN_CONFIG/);assert.throws(()=>localRuntimeIntegritySummary(h,{}),/UNKNOWN_PROOF/)
})
test('actual tree bytes/mode, cross-hardlink, outside symlink and config drift refuse',t=>{
 for(const mutation of [
  f=>fs.writeFileSync(path.join(f.roots.coldRuntimeRoot,'lib/data.bin'),'SYNTHETIC_ALTERED'),
  f=>fs.chmodSync(path.join(f.roots.coldRuntimeRoot,'blender'),0o644),
  f=>{const p=path.join(f.roots.coldRuntimeRoot,'blender');fs.unlinkSync(p);fs.linkSync(path.join(f.roots.primaryRuntimeRoot,'blender'),p)},
  f=>{const p=path.join(f.roots.coldRuntimeRoot,'lib/lib.so');fs.unlinkSync(p);fs.symlinkSync(f.configPath,p)}
 ]){const f=fixture(t),h=f.read();mutation(f);assert.throws(()=>verifyIndependentRuntimes(h))}
 const f=fixture(t),h=f.read(),r=verifyIndependentRuntimes(h);fs.writeFileSync(path.join(f.roots.coldRuntimeRoot,'lib/data.bin'),'different');assert.throws(()=>localRuntimeIntegritySummary(h,r),/DRIFT/)
 f.write({...f.cfg,intent:'ENABLE_PRODUCT'});assert.throws(()=>trustedHostConfigView(h),/DIGEST|DRIFT/)
})
test('quad profile proposed distinct V2, no scope activation',t=>{
 const f=fixture(t,'CONVEX_PLANAR_TRI_QUAD_V1'),h=f.read()
 assert.equal(laneProfile('TRIANGLE_V1').childProtocol,'UI30_COLD_SELECTION_V1')
 assert.equal(laneProfile('CONVEX_PLANAR_TRI_QUAD_V1').childProtocol,'UI30_COLD_SELECTION_V2_QUADS')
 assert.equal(trustedHostConfigView(h).profile.publicSchema,'UI30_SELECT_SCOPE_V2_QUADS')
 assert.equal(prepareTrustedLocalHost(f.descriptor).localDiagnostics().productEnabled,false)
})
const entry='12345678-1234-1234-1234-123456789abc',source='a'.repeat(64),mainGeneration='b'.repeat(32)
function descriptor(f){return {path:path.join(f.roots.archiveRoot,entry+'.blend'),entry,revision:0,sourceSha256:source,mainGeneration,writeEpoch:0}}
function makeFake(f,options={}){
 const l={},calls=[],generations=[]
 const p={entry,revision:0,sourceSha256:source,cloneSha256:source,byteLength:10,cloneBytes:10,readOnlySource:true,readOnlyClone:true,noExternalAccess:true,privateDirectory:true,scriptsDisabled:true}
 const launcher={pinArchive:async()=>{calls.push('pin');if(options.pinReject)throw Error('mock pin failed');return l},inspectPin:async()=>{calls.push('inspect');return options.pinDrift?{...p,cloneSha256:'f'.repeat(64)}:p},
 startChild:s=>{calls.push(s.request.role);const generation={};generations.push(generation)
  const out={nonce:s.nonce,frameCount:1,exitCode:0,signal:null,receipt:{...s.request,block:null,archiveWritten:false}}
  if(options.transportMismatch)out.nonce='f'.repeat(32)
  return{generation,result:options.resultReject?Promise.reject(Error('mock result fail')):Promise.resolve(out),reaped:Promise.resolve(!options.reapFalse),abort:()=>calls.push('abort')}
 },releasePin:async()=>{calls.push('release');return !options.releaseFalse}}
 return {launcher,l,calls}
}
function req(role,protocol='UI30_COLD_SELECTION_V1'){return{protocol,role,requestId:(role==='OBSERVE'?'1':'2').repeat(32),operationId:'3'.repeat(32),sourceSha256:source,seed:{selectedIds:['A'],activeId:'A'},action:'SELECT'}}
function spec(l,role,signal,protocol){return{lease:l,request:req(role,protocol),nonce:(role==='OBSERVE'?'4':'5').repeat(32),signal}}
test('durable marker blocks second instance before any new launcher pin, successful exact cleanup clears only own marker',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher)
 const l=await a.pinArchive(descriptor(f),f.signal);assert.equal(l,m.l);assert.equal(localQuarantineStatus(h).blocked,true)
 const entries=fs.readdirSync(f.roots.quarantineRoot);assert.equal(entries.length,1);const mark=path.join(f.roots.quarantineRoot,entries[0]);assert.equal(fs.statSync(mark).mode&0o777,0o600);assert.ok(!fs.readFileSync(mark,'utf8').includes(f.home))
 const other=makeFake(f),b=createDurablyGuardedTransport(h,other.launcher);await assert.rejects(b.pinArchive(descriptor(f),f.signal),/BLOCKED/);assert.deepEqual(other.calls,[])
 for(const role of ['OBSERVE','ACT']){const child=a.startChild(spec(l,role,f.signal));assert.equal(await child.reaped,true);assert.equal((await child.result).receipt.role,role)}
 assert.equal(await a.releasePin(l),true);assert.deepEqual(fs.readdirSync(f.roots.quarantineRoot),[]);assert.equal(localQuarantineStatus(h).blocked,false);assert.equal(m.calls.filter(x=>x==='release').length,1)
})
test('pin refusal or wrong immutable clone proof persists durable block across instances and config handle recreation',async t=>{
 for(const options of [{pinReject:true},{pinDrift:true}]){
  const f=fixture(t),h=f.read(),m=makeFake(f,options),a=createDurablyGuardedTransport(h,m.launcher);await assert.rejects(a.pinArchive(descriptor(f),f.signal));assert.equal(localQuarantineStatus(f.read()).blocked,true)
  const b=createDurablyGuardedTransport(f.read(),makeFake(f).launcher);await assert.rejects(b.pinArchive(descriptor(f),f.signal),/BLOCKED/);assert.equal(m.calls.includes('release'),false)
 }
})
test('actual-reap false/transport mismatch/result rejection preserves unresolved marker, no automatic release or new instance',async t=>{
 for(const options of [{reapFalse:true},{transportMismatch:true},{resultReject:true}]){
  const f=fixture(t),h=f.read(),m=makeFake(f,options),a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal);const z=a.startChild(spec(l,'OBSERVE',f.signal))
  await assert.rejects(z.result);await z.reaped.catch(()=>false);assert.equal(await a.releasePin(l),false);assert.equal(m.calls.includes('release'),false)
  assert.equal(localQuarantineStatus(f.read()).blocked,true);const next=makeFake(f);await assert.rejects(createDurablyGuardedTransport(f.read(),next.launcher).pinArchive(descriptor(f),f.signal),/BLOCKED/);assert.deepEqual(next.calls,[])
 }
})
test('release refusal and unknown/malformed persisted marker are fail-stop',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f,{releaseFalse:true}),a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal);assert.equal(await a.releasePin(l),false);assert.equal(localQuarantineStatus(f.read()).blocked,true)
 const z=fixture(t),k=z.read();fs.writeFileSync(path.join(z.roots.quarantineRoot,'unresolved-cold-lease.v1.json'),'{bad',{mode:0o600});assert.equal(localQuarantineStatus(k).blocked,true);await assert.rejects(createDurablyGuardedTransport(k,makeFake(z).launcher).pinArchive(descriptor(z),z.signal),/BLOCKED/)
})
test('descriptor path/admission lane/role rejects before child; wrong quad protocol cannot dispatch triangle or vice versa',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher)
 await assert.rejects(a.pinArchive({...descriptor(f),path:'/unknown.blend'},f.signal),/SOURCE_DESCRIPTOR/);assert.equal(localQuarantineStatus(h).blocked,false);assert.deepEqual(m.calls,[])
 const l=await a.pinArchive(descriptor(f),f.signal);assert.throws(()=>a.startChild(spec(l,'ACT',f.signal)),/CHILD_ROLE/);assert.equal(m.calls.includes('ACT'),false);assert.equal(localQuarantineStatus(h).blocked,true)
 const q=fixture(t,'CONVEX_PLANAR_TRI_QUAD_V1'),qh=q.read(),qm=makeFake(q),qa=createDurablyGuardedTransport(qh,qm.launcher),ql=await qa.pinArchive(descriptor(q),q.signal);assert.throws(()=>qa.startChild(spec(ql,'OBSERVE',q.signal)),/CHILD_REQUEST/);assert.equal(qm.calls.includes('OBSERVE'),false)
})
test('cancel or stale ledger marker leaves durable unresolved; no second child/release',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal);const z=a.startChild(spec(l,'OBSERVE',f.signal));z.abort();await assert.rejects(z.result);await z.reaped;assert.equal(await a.releasePin(l),false);assert.ok(m.calls.includes('abort'));assert.equal(localQuarantineStatus(h).blocked,true)
})
test('durable marker survives actual benign Node process exit and new config generation, no native child',async t=>{
 const f=fixture(t);const module=String(new URL('../../../server/modules/ui-30-product-host/local-runtime.mjs',import.meta.url)),ledger=String(new URL('../../../server/modules/ui-30-product-host/durable-quarantine.mjs',import.meta.url))
 const d=descriptor(f)
 // Isolated BENIGN Node test process (no Blender, network, browser, or
 // launcher subprocess). A synthetic pin returns then host exits, mimicking
 // lost connection/generation after durable marker creation.
 const script=`
 import {readTrustedLocalHostConfig} from ${JSON.stringify(module)};
 import {createDurablyGuardedTransport} from ${JSON.stringify(ledger)};
 const config=readTrustedLocalHostConfig(${JSON.stringify(f.descriptor)}),d=${JSON.stringify(d)}
 const l={},p={entry:d.entry,revision:d.revision,sourceSha256:d.sourceSha256,cloneSha256:d.sourceSha256,byteLength:10,cloneBytes:10,readOnlySource:true,readOnlyClone:true,noExternalAccess:true,privateDirectory:true,scriptsDisabled:true}
 const a=createDurablyGuardedTransport(config,{pinArchive:async()=>l,inspectPin:async()=>p,startChild:()=>{throw Error('NO CHILD')},releasePin:async()=>false})
 await a.pinArchive(d,new AbortController().signal);process.exit(73)
 `
 const exited=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',timeout:10000,env:{PATH:process.env.PATH??'/usr/bin:/bin',LANG:'C.UTF-8'},shell:false})
 assert.equal(exited.status,73);assert.equal(exited.signal,null);assert.equal(localQuarantineStatus(f.read()).blocked,true)
 f.write({...f.cfg,lane:'CONVEX_PLANAR_TRI_QUAD_V1'})
 const next=f.read(),fake=makeFake(f);assert.equal(localQuarantineStatus(next).blocked,true)
 await assert.rejects(createDurablyGuardedTransport(next,fake.launcher).pinArchive(d,f.signal),/BLOCKED/);assert.deepEqual(fake.calls,[])
 const alternate=path.join(f.home,'alternate-quarantine');fs.mkdirSync(alternate,{mode:0o700});f.write({...f.cfg,quarantineRoot:alternate});assert.throws(()=>f.read(),/QUARANTINE_ANCHOR/)
})
test('malformed child handle aborts only declared handle, retains unresolved marker, no delegate release',async t=>{
 const f=fixture(t),h=f.read(),a0=makeFake(f);let aborts=0
 a0.launcher.startChild=()=>({generation:{},result:Promise.resolve({}),abort:()=>{aborts++}})
 const a=createDurablyGuardedTransport(h,a0.launcher),l=await a.pinArchive(descriptor(f),f.signal)
 assert.throws(()=>a.startChild(spec(l,'OBSERVE',f.signal)),/CHILD_HANDLE/);assert.equal(aborts,1)
 assert.equal(await a.releasePin(l),false);assert.equal(a0.calls.includes('release'),false);assert.equal(localQuarantineStatus(h).blocked,true)
})
test('release is one-shot even while delegate disposal is pending, no second delegate release',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f);let finish,releases=0
 m.launcher.releasePin=()=>{releases++;return new Promise(r=>finish=r)}
 const a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal)
 const pending=a.releasePin(l)
 while(!finish)await new Promise(r=>setImmediate(r))
 assert.equal(await a.releasePin(l),false);assert.equal(releases,1);finish(true);assert.equal(await pending,true);assert.equal(localQuarantineStatus(h).blocked,false)
})
test('actual host signal idle-after-CANARY cancellation preserves durable marker across new connection, no cleanup or stock',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal)
 // Independent review reproduction: no child is live yet, but cancelling
 // the owner must not silently clear the durable unresolved lease marker.
 f.controller.abort()
 assert.equal(await a.releasePin(l),false);assert.equal(m.calls.includes('release'),false);assert.ok(!m.calls.includes('OBSERVE'))
 assert.equal(localQuarantineStatus(f.read()).blocked,true);const next=makeFake(f)
 await assert.rejects(createDurablyGuardedTransport(f.read(),next.launcher).pinArchive(descriptor(f),new AbortController().signal),/BLOCKED/);assert.deepEqual(next.calls,[])
})
test('signal held through pin wait or final release; cancelled unknown transition never clears marker',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f);let finish
 m.launcher.pinArchive=()=>new Promise(r=>finish=r)
 const a=createDurablyGuardedTransport(h,m.launcher),pending=a.pinArchive(descriptor(f),f.signal)
 while(!finish)await new Promise(r=>setImmediate(r));f.controller.abort();finish(m.l)
 await assert.rejects(pending);assert.equal(localQuarantineStatus(f.read()).blocked,true);assert.ok(!m.calls.includes('release'))
 const g=fixture(t),j=g.read(),n=makeFake(g);let release
 n.launcher.releasePin=()=>new Promise(r=>release=r)
 const b=createDurablyGuardedTransport(j,n.launcher),l=await b.pinArchive(descriptor(g),g.signal),clean=b.releasePin(l)
 while(!release)await new Promise(r=>setImmediate(r));g.controller.abort();release(true)
 assert.equal(await clean,false);assert.equal(localQuarantineStatus(g.read()).blocked,true)
})
test('same genuine signal required on inspect and child; absent/already cancelled refuses before marker',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher)
 await assert.rejects(a.pinArchive(descriptor(f)),/OWNER_SIGNAL/)
 const aborted=new AbortController();aborted.abort();await assert.rejects(a.pinArchive(descriptor(f),aborted.signal),/OWNER_SIGNAL/)
 assert.equal(localQuarantineStatus(h).blocked,false);assert.deepEqual(m.calls,[])
 const l=await a.pinArchive(descriptor(f),f.signal);await assert.rejects(a.inspectPin(l,new AbortController().signal),/OWNER_SIGNAL/);assert.equal(localQuarantineStatus(h).blocked,true)
 const g=fixture(t),j=g.read(),n=makeFake(g),b=createDurablyGuardedTransport(j,n.launcher),q=await b.pinArchive(descriptor(g),g.signal)
 assert.throws(()=>b.startChild(spec(q,'OBSERVE',new AbortController().signal)),/CHILD_REQUEST/);assert.ok(!n.calls.includes('OBSERVE'));assert.equal(localQuarantineStatus(j).blocked,true)
})
test('OBSERVE to ACT same operation ID alone cannot change exact action/ordered selected seed/active seed',async t=>{
 for(const mutate of [r=>r.action='INVERT',r=>r.seed.selectedIds=['B'],r=>r.seed.selectedIds=['B','A'],r=>r.seed.activeId=null,r=>r.seed.activeId='B']){
  const f=fixture(t),h=f.read(),m=makeFake(f),a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal)
  const ob=spec(l,'OBSERVE',f.signal);ob.request.seed.selectedIds=['A','B']
  const z=a.startChild(ob);assert.equal(await z.reaped,true);await z.result
  const act=spec(l,'ACT',f.signal);act.request.seed.selectedIds=['A','B'];mutate(act.request)
  assert.equal(act.request.operationId,ob.request.operationId)
  assert.throws(()=>a.startChild(act),/PHASE_IDENTITY/);assert.ok(!m.calls.includes('ACT'));assert.equal(await a.releasePin(l),false);assert.equal(localQuarantineStatus(h).blocked,true)
 }
})
test('fresh native receipt identity mismatch with same transport nonce fails before next phase',async t=>{
 for(const mutate of [r=>r.action='INVERT',r=>r.seed={selectedIds:['B'],activeId:'B'},r=>r.operationId='9'.repeat(32),r=>r.requestId='8'.repeat(32),r=>r.sourceSha256='f'.repeat(64)]){
  const f=fixture(t),h=f.read(),m=makeFake(f),orig=m.launcher.startChild
  m.launcher.startChild=s=>{const h=orig(s);return {...h,result:h.result.then(o=>{const r={...o.receipt,seed:{...o.receipt.seed}};mutate(r);return {...o,receipt:r}})}}
  const a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal),z=a.startChild(spec(l,'OBSERVE',f.signal))
  assert.equal(await z.reaped,true);await assert.rejects(z.result,/CHILD_TRANSPORT/);assert.throws(()=>a.startChild(spec(l,'ACT',f.signal)));assert.ok(!m.calls.includes('ACT'));assert.equal(await a.releasePin(l),false);assert.equal(localQuarantineStatus(h).blocked,true)
 }
})
test('historical Python sorted seed key order accepted without weakening ordered IDs/active identity (synthetic receipt only)',async t=>{
 const f=fixture(t),h=f.read(),m=makeFake(f),orig=m.launcher.startChild
 m.launcher.startChild=s=>{const child=orig(s);return {...child,result:child.result.then(o=>({...o,receipt:{...o.receipt,seed:{activeId:o.receipt.seed.activeId,selectedIds:[...o.receipt.seed.selectedIds]}}}))}}
 const a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal)
 for(const role of ['OBSERVE','ACT']){
  const x=spec(l,role,f.signal);x.request.seed.selectedIds=['synthetic-first','synthetic-second'];x.request.seed.activeId='synthetic-first'
  const child=a.startChild(x);assert.equal(await child.reaped,true)
  const native=await child.result;assert.deepEqual(Object.keys(native.receipt.seed),['activeId','selectedIds']);assert.deepEqual(native.receipt.seed.selectedIds,x.request.seed.selectedIds);assert.equal(native.receipt.seed.activeId,x.request.seed.activeId)
 }
 assert.equal(await a.releasePin(l),true);assert.equal(localQuarantineStatus(h).blocked,false)
})
test('seed fields remain exact and ordered despite key order tolerance',async t=>{
 for(const mutate of [
  s=>({...s,unexpected:'synthetic'}),
  s=>({activeId:s.activeId,selectedIds:[...s.selectedIds].reverse()}),
  s=>({activeId:null,selectedIds:s.selectedIds}),
  s=>({activeId:s.activeId,selectedIds:Object.assign([...s.selectedIds],{extra:'synthetic'})}),
  s=>({activeId:s.activeId,selectedIds:[s.selectedIds[0],,]}),
  s=>({selectedIds:s.selectedIds})
 ]){
  const f=fixture(t),h=f.read(),m=makeFake(f),orig=m.launcher.startChild
  m.launcher.startChild=x=>{const child=orig(x);return {...child,result:child.result.then(o=>({...o,receipt:{...o.receipt,seed:mutate(o.receipt.seed)}}))}}
  const a=createDurablyGuardedTransport(h,m.launcher),l=await a.pinArchive(descriptor(f),f.signal),x=spec(l,'OBSERVE',f.signal)
  x.request.seed.selectedIds=['synthetic-first','synthetic-second'];x.request.seed.activeId='synthetic-first'
  const child=a.startChild(x);assert.equal(await child.reaped,true);await assert.rejects(child.result,/CHILD_TRANSPORT/);assert.equal(await a.releasePin(l),false);assert.equal(localQuarantineStatus(f.read()).blocked,true);assert.ok(!m.calls.includes('ACT'))
 }
})
