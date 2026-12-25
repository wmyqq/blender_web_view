import test from 'node:test'
import assert from 'node:assert/strict'
import {captureControlledFixtureIntent,captureControlledMainSource,sameControlledMainSource,fixedKnownFixtureRequest} from '../../../server/modules/ui-30-product-host/controlled-known-fixture-policy.mjs'
import {REQUEST_SCHEMA,childRequest} from '../../../server/modules/ui-30-object-select/selection-contract.mjs'
const entry='01234567-89ab-cdef-0123-456789abcdef',generation='d'.repeat(32)
const principal={account:'a'.repeat(32),workspace:'b'.repeat(32),session:'c'.repeat(32)}
// Invented descriptor and coordinates; no private archive fingerprint or
// native receipt from any previous run. Neither tests nor leaf mints readiness.
const local=()=>({schema:'UI30_LOCAL_CONTROLLED_FIXTURE_V1',intent:'QUALIFICATION_ONLY',lane:'TRIANGLE_V1',runtime:[5,3,1],buildHash:'6dba84d904e6',sourceSha256:'e'.repeat(64),byteLength:42,entry,revision:0,scene:'Synthetic',layer:'Layer',frame:1,subframe:0,initialFocus:'A',domain:['A','B','C'],selected:['A'],active:'A',action:'SELECT'})
function pub(){
 const g=name=>({name,kind:'MESH',surfaceSource:'ORIGINAL',vertices:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],tri:[[0,1,2,0]],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],hidden:{v:[],e:[],f:[]}})
 const objects=['A','B','C'].map(name=>({name,kind:'MESH',hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,editable:true,parent:null,count:[3,3,1]}))
 return {version:'5.3.1',buildHash:'6dba84d904e6',scene:'Synthetic',frame:1,timeline:{frame:1,subframe:0},sceneCamera:null,
 layout:[{name:'Layout',screen:'Layout',areas:[{kind:'VIEW_3D'}],view:{localCamera:null,shading:'SOLID',projection:'PERSP'}}],objects,
 objectSelection:{active:'A',selected:['A']},mesh:{...g('A'),editable:true,objectHidden:false,evaluated:null,modifiers:[],modifierInfo:[]},context:[g('B'),g('C')]}
}
const current=()=>({entry,revision:0,mainWorker:{},mainGeneration:generation,writeEpoch:8,publication:pub(),healthy:true,importing:false,peerPending:false,closing:false})
const req=()=>({schema:REQUEST_SCHEMA,revision:0,entry,mainGeneration:generation,session:principal.session,sequence:1,documentEpoch:1,selectionEpoch:1,renderEpoch:1,focusEpoch:1,action:'SELECT',selected:['A'],active:'A',
 view:{workspace:'layout',mode:'OBJECT',rendered:['A','B','C'],selectable:['A','B','C'],local:false,sceneCamera:false,preview:false,tool:'select'}})
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {createControlledFixtureRouteTestFacade,CONTROLLED_ROUTE_TEST_SCOPE} from '../../../server/modules/ui-30-product-host/controlled-fixture-route-test-facade.mjs'
import {claimControlledFixtureAdmission} from '../../../server/modules/ui-30-product-host/controlled-known-fixture-startup.mjs'
import {createControlledRequestKernel} from '../../../server/modules/ui-30-product-host/controlled-request-fence.mjs'
import {readTrustedLocalHostConfig} from '../../../server/modules/ui-30-product-host/local-runtime.mjs'
import {createDurablyGuardedTransport,localQuarantineStatus} from '../../../server/modules/ui-30-product-host/durable-quarantine.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
function fixture(t){
 const home=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ui30-controlled-test-only-')));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));fs.chmodSync(home,0o700)
 const roots=Object.fromEntries(['primaryRuntimeRoot','coldRuntimeRoot','archiveRoot','privateRoot','quarantineRoot'].map(k=>[k,path.join(home,k==='quarantineRoot'?'ui30-durable-quarantine':k)]))
 const bin=Buffer.from('SYNTHETIC_NOT_EXECUTABLE')
 for(const [k,p]of Object.entries(roots)){const run=k.endsWith('RuntimeRoot');fs.mkdirSync(p,{mode:run?0o755:0o700});fs.chmodSync(p,run?0o755:0o700);if(run){const f=path.join(p,'blender');fs.writeFileSync(f,bin,{mode:0o755});fs.chmodSync(f,0o755)}}
 const cfg={schema:'UI30_LOCAL_HOST_CONFIG_V1',intent:'QUALIFICATION_ONLY',lane:'TRIANGLE_V1',...roots,runtime:{version:[5,3,1],buildHash:'1234abcd',binarySha256:sha(bin),treeSha256:sha(JSON.stringify(['blender',0o755,'file',bin.length,sha(bin)])+'\n'),rows:1,files:1,directories:0,symlinks:0,logicalBytes:bin.length}}
 const raw=Buffer.from(JSON.stringify(cfg)),configPath=path.join(home,'config.json');fs.writeFileSync(configPath,raw,{mode:0o600});fs.chmodSync(configPath,0o600)
 const desc={configPath,expectedConfigSha256:sha(raw)},h=readTrustedLocalHostConfig(desc)
 return {roots,h,read:()=>readTrustedLocalHostConfig(desc),marker:path.join(roots.quarantineRoot,'unresolved-cold-lease.v1.json')}
}
function guardedFixture(t){
 const f=fixture(t),d=current(),intent=captureControlledFixtureIntent(local()),s=captureControlledMainSource(d,intent),ownerSignal=new AbortController(),lifetime=new AbortController(),calls=[],lease={}
 const q=Object.freeze({schema:'UI30_ARCHIVE_SOURCE_V1',revision:0,entry,mainGeneration:generation,writeEpoch:d.writeEpoch,sourceSha256:intent.sourceSha256,scene:intent.scene,layer:intent.layer,frame:intent.frame,subframe:intent.subframe,workspace:'Layout',screen:'Layout',runtime:Object.freeze([5,3,1]),buildHash:'6dba84d904e6',originalArchiveOnly:true,completeInventory:true,noExternalResources:true})
 const archivePath=path.join(f.roots.archiveRoot,entry+'.blend'),pin={path:archivePath,entry,revision:0,sourceSha256:intent.sourceSha256,mainGeneration:generation,writeEpoch:d.writeEpoch}
 const prove={entry,revision:0,sourceSha256:intent.sourceSha256,cloneSha256:intent.sourceSha256,byteLength:42,cloneBytes:42,readOnlySource:true,readOnlyClone:true,noExternalAccess:true,privateDirectory:true,scriptsDisabled:true}
 const launcher={async pinArchive(p,signal){calls.push('pin');assert.deepEqual(p,pin);assert.notEqual(signal,ownerSignal.signal);return lease},async inspectPin(l){assert.equal(l,lease);return prove},startChild(spec){calls.push(spec.request.role);return{generation:{},result:Promise.resolve({nonce:spec.nonce,frameCount:1,exitCode:0,signal:null,receipt:{...spec.request,block:null,archiveWritten:false}}),reaped:Promise.resolve(true),abort:()=>calls.push('abort')}},async releasePin(l){assert.equal(l,lease);calls.push('release');return true}}
 // ACTUAL disk-backed durable ledger, with only invented launcher transport
 // data. This validates persistence/ownership behavior, NOT native selection
 // or actual startup admission. Never enters createControlledFixtureRouteTestFacade.
 const transport=createDurablyGuardedTransport(f.h,launcher),kernel=createControlledRequestKernel({admitted:{source:s,qualification:q,archivePath,transport},readLiveSource:()=>captureControlledMainSource(d,intent),lifetimeSignal:lifetime.signal,retireAdmission:()=>lifetime.abort()})
 const descriptor={...principal,entry,revision:0,mainWorker:d.mainWorker,mainGeneration:generation,writeEpoch:d.writeEpoch,publication:d.publication};assert.equal(kernel.qualificationFor(descriptor),q)
 const ticket=kernel.reserve(req(),principal);assert.ok(ticket)
 const spec=role=>({lease,request:childRequest(role,role==='OBSERVE'?'1'.repeat(32):'2'.repeat(32),'3'.repeat(32),intent.sourceSha256,fixedKnownFixtureRequest(req(),s,principal)),nonce:role==='OBSERVE'?'4'.repeat(32):'5'.repeat(32),signal:ownerSignal.signal})
 return {...f,d,ownerSignal,lifetime,kernel,transport,launcher,lease,pin,calls,q,descriptor,ticket,spec}
}
test('combined route test facade directly uses actual opaque startup claim; every fabricated handle refuses; no DI readiness',()=>{
 let invoked=0
 for(const handle of [null,{},Object.freeze({}),{readiness:()=>{invoked++;return true}},{actualStartupVerified:true,claim:()=>{invoked++;return {}}},new Proxy({},{get(){invoked++;throw Error('private getter')}})]){
  assert.equal(claimControlledFixtureAdmission(handle),null);assert.equal(createControlledFixtureRouteTestFacade(handle,CONTROLLED_ROUTE_TEST_SCOPE),null)
 }
 assert.equal(createControlledFixtureRouteTestFacade({},'ENABLE_PRODUCT'),null);assert.equal(createControlledFixtureRouteTestFacade({},CONTROLLED_ROUTE_TEST_SCOPE,()=>{invoked++;return true}),null);assert.equal(invoked,0)
 const src=fs.readFileSync(new URL('../../../server/modules/ui-30-product-host/controlled-fixture-route-test-facade.mjs',import.meta.url),'utf8')
 assert.ok(src.includes("import {claimControlledFixtureAdmission} from './controlled-known-fixture-startup.mjs'"));assert.equal(src.includes('export function createControlledFixtureRouteTestFacade(handle,qualificationScope)'),true);assert.equal(src.includes('readiness:()=>'),false)
 const index=fs.readFileSync(new URL('../../../server/index.mjs',import.meta.url),'utf8');assert.ok(!index.includes('controlled-fixture-route-test-facade'));assert.ok(!index.includes('controlled-known-fixture-startup'))
})
test('actual durable marker + synthetic launcher: own exact ticket reentry, other instance refused, clean release then terminal no replay',async t=>{
 const x=guardedFixture(t);assert.equal(localQuarantineStatus(x.h).blocked,false);const l=await x.kernel.pinArchive(x.pin,x.ownerSignal.signal);assert.equal(l,x.lease);assert.equal(fs.statSync(x.marker).mode&0o777,0o600);assert.equal(localQuarantineStatus(x.h).blocked,true);assert.equal(x.kernel.allowPublicScope(),false);assert.equal(x.kernel.qualificationFor(x.descriptor),null);assert.equal(x.kernel.qualificationFor(x.descriptor,x.ticket),x.q)
 let otherPins=0;const second=createDurablyGuardedTransport(x.read(),{...x.launcher,pinArchive:async()=>{otherPins++;return {}}});await assert.rejects(second.pinArchive(x.pin,new AbortController().signal),/BLOCKED/);assert.equal(otherPins,0)
 const o=x.kernel.startChild(x.spec('OBSERVE'));assert.equal((await o.result).receipt.role,'OBSERVE');assert.equal(await o.reaped,true);const a=x.kernel.startChild(x.spec('ACT'));assert.equal((await a.result).receipt.role,'ACT');assert.equal(await a.reaped,true)
 assert.equal(await x.kernel.releasePin(l),true);assert.equal(fs.existsSync(x.marker),false);assert.equal(localQuarantineStatus(x.h).blocked,false);assert.equal(x.kernel.qualificationFor(x.descriptor,x.ticket),x.q);assert.equal(x.kernel.finish(x.ticket),true);assert.equal(x.kernel.available(),false);assert.equal(x.kernel.reserve({...req(),sequence:2},principal),null);assert.deepEqual(x.calls,['pin','OBSERVE','ACT','release'])
})
test('actual durable marker + synthetic launcher: cancellation retained across new instance; no ACT or cleanup guessed',async t=>{
 const x=guardedFixture(t),l=await x.kernel.pinArchive(x.pin,x.ownerSignal.signal);await x.kernel.startChild(x.spec('OBSERVE')).result;x.ownerSignal.abort();assert.equal(x.kernel.available(),false);assert.equal(await x.kernel.releasePin(l),false);assert.equal(x.kernel.finish(x.ticket),false);assert.equal(localQuarantineStatus(x.read()).blocked,true);assert.ok(fs.existsSync(x.marker));let n=0;const second=createDurablyGuardedTransport(x.read(),{...x.launcher,pinArchive:async()=>{n++;return {}}});await assert.rejects(second.pinArchive(x.pin,new AbortController().signal),/BLOCKED/);assert.equal(n,0);assert.deepEqual(x.calls,['pin','OBSERVE'])
})
test('actual durable marker tamper before ACT cannot dispatch even if active status is still true',async t=>{
 const x=guardedFixture(t),l=await x.kernel.pinArchive(x.pin,x.ownerSignal.signal);await x.kernel.startChild(x.spec('OBSERVE')).result;fs.writeFileSync(x.marker,'{malformed')
 // Status is a lifecycle hint, never enough by itself; exact real ledger
 // ownership is revalidated at startChild before delegated child spawn.
 assert.throws(()=>x.kernel.startChild(x.spec('ACT')),/LOCAL_LEDGER_LEASE_STALE/);assert.deepEqual(x.calls,['pin','OBSERVE']);assert.equal(await x.kernel.releasePin(l),false);assert.equal(localQuarantineStatus(x.read()).blocked,true);assert.equal(x.kernel.available(),false)
})
