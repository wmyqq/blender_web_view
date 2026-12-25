import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {readControlledFixtureDescriptor,currentControlledFixtureIntent,qualifyControlledKnownFixtureStartup,claimControlledFixtureAdmission} from '../../../server/modules/ui-30-product-host/controlled-known-fixture-startup.mjs'
const sha=x=>createHash('sha256').update(x).digest('hex')
const intent=()=>({schema:'UI30_LOCAL_CONTROLLED_FIXTURE_V1',intent:'QUALIFICATION_ONLY',lane:'TRIANGLE_V1',runtime:[5,3,1],buildHash:'6dba84d904e6',
 sourceSha256:'e'.repeat(64),byteLength:42,entry:'01234567-89ab-cdef-0123-456789abcdef',revision:0,scene:'Synthetic',layer:'Layer',frame:1,subframe:0,initialFocus:'A',domain:['A','B','C'],selected:['A'],active:'A',action:'SELECT'})
function fixture(t){
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ui30-fixed-policy-only-')));fs.chmodSync(root,0o700)
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const hostConfigPath=path.join(root,'host-only.json'),configPath=path.join(root,'fixture-only.json')
 fs.writeFileSync(hostConfigPath,'SYNTHETIC_NOT_HOST_CONFIG',{mode:0o600})
 const write=(body=JSON.stringify(intent()))=>{fs.writeFileSync(configPath,body,{mode:0o600});fs.chmodSync(configPath,0o600);return {configPath,expectedConfigSha256:sha(body)}}
 return {root,hostConfigPath,configPath,write,descriptor:write()}
}
test('synthetic local descriptor real FD/digest, opaque config handle and private immutable content only',t=>{
 const f=fixture(t),h=readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.hostConfigPath})
 assert.ok(h);assert.deepEqual(Object.keys(h),[]);const v=currentControlledFixtureIntent(h);assert.equal(v.sourceSha256,'e'.repeat(64));assert.equal(Object.isFrozen(v),true)
 assert.throws(()=>currentControlledFixtureIntent({...h}),/CONTROLLED_CONFIG_HANDLE/);assert.equal(claimControlledFixtureAdmission(h),null)
 assert.equal(claimControlledFixtureAdmission({source:v,qualification:{completeInventory:true},transport:{}}),null)
})
test('config digest/mode/path/symlink/duplicate/extra or general input refuse before any runtime',t=>{
 const f=fixture(t)
 assert.throws(()=>readControlledFixtureDescriptor({...f.descriptor,expectedConfigSha256:'f'.repeat(64)},{hostConfigPath:f.hostConfigPath}),/CONTROLLED_DIGEST/)
 fs.chmodSync(f.configPath,0o644);assert.throws(()=>readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.hostConfigPath}),/CONTROLLED_FILE/);fs.chmodSync(f.configPath,0o600)
 const link=path.join(f.root,'link.json');fs.symlinkSync(f.configPath,link)
 assert.throws(()=>readControlledFixtureDescriptor({...f.descriptor,configPath:link},{hostConfigPath:f.hostConfigPath}),/CONTROLLED_CONFIG_PATH/)
 assert.throws(()=>readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.configPath}),/CONTROLLED_CONFIG_PATH/)
 for(const bad of [{...intent(),intent:'ENABLE_PRODUCT'},{...intent(),lane:'CONVEX_PLANAR_TRI_QUAD_V1'},{...intent(),extra:true},{...intent(),sourceSha256:'bad'}]){
  assert.throws(()=>readControlledFixtureDescriptor(f.write(JSON.stringify(bad)),{hostConfigPath:f.hostConfigPath}))
 }
 const duplicate=JSON.stringify(intent()).replace('"byteLength":42','"byteLength":42,"byteLength":42')
 assert.throws(()=>readControlledFixtureDescriptor(f.write(duplicate),{hostConfigPath:f.hostConfigPath}),/DUPLICATE/)
})
test('identical byte replacement and descriptor or enclosing owner identity drift invalidates handle',t=>{
 const f=fixture(t),h=readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.hostConfigPath})
 const replaced=f.configPath+'.tmp';fs.writeFileSync(replaced,JSON.stringify(intent()),{mode:0o600});fs.renameSync(replaced,f.configPath)
 assert.throws(()=>currentControlledFixtureIntent(h),/CONTROLLED_CONFIG_DRIFT/)
 const h2=readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.hostConfigPath})
 fs.chmodSync(f.root,0o755);assert.throws(()=>currentControlledFixtureIntent(h2),/CONTROLLED_CONFIG_PARENT_DRIFT/);fs.chmodSync(f.root,0o700)
 const h3=readControlledFixtureDescriptor(f.descriptor,{hostConfigPath:f.hostConfigPath})
 f.write(JSON.stringify({...intent(),frame:2}));assert.throws(()=>currentControlledFixtureIntent(h3),/CONTROLLED_DIGEST/)
})
test('synthetic/missing config or caller attempts to supply readiness, launcher, native receipts or source do not enable/start',async t=>{
 const f=fixture(t);let reads=0
 const signal=new AbortController().signal,base={intent:'QUALIFICATION_ONLY',hostConfig:{configPath:f.hostConfigPath,expectedConfigSha256:sha('SYNTHETIC_NOT_HOST_CONFIG')},fixtureConfig:f.descriptor,readCurrent:()=>{reads++;throw Error('should not reach actual read')},signal}
 assert.equal(await qualifyControlledKnownFixtureStartup(),null)
 assert.equal(await qualifyControlledKnownFixtureStartup(base),null)
 for(const extra of [{enabled:true},{broker:{}},{nativeReceipt:{}},{qualification:{}},{launcher:{}},{archivePath:'/tmp/arbitrary.blend'}])
  assert.equal(await qualifyControlledKnownFixtureStartup({...base,...extra}),null)
 assert.equal(await qualifyControlledKnownFixtureStartup({...base,intent:'ENABLE_PRODUCT'}),null)
 const abort=new AbortController();abort.abort();assert.equal(await qualifyControlledKnownFixtureStartup({...base,signal:abort.signal}),null)
 assert.equal(reads,0)
})
test('source-only static sequence keeps actual startup private, native pair before one-use handle and no formal imports',()=>{
 const url=n=>new URL('../../../'+n,import.meta.url),read=n=>fs.readFileSync(url(n),'utf8')
 const p='server/modules/ui-30-product-host/controlled-known-fixture-startup.mjs',s=read(p)
 for(const token of ['bindActualPrimaryWorker(','verifyIndependentRuntimes(config)','currentPrimaryBinding(','createKnownFixtureLinuxLauncher(','createDurablyGuardedTransport(','await transport.pinArchive(','await run(\'OBSERVE\')','validateNativeObserve(','await run(\'ACT\')','validateNativePair(','await transport.releasePin(','!localQuarantineStatus(config).blocked','admissions.set(handle'])
  assert.ok(s.includes(token),token)
 const start=s.indexOf('const launcher='),obs=s.indexOf("await run('OBSERVE')",start),act=s.indexOf("await run('ACT')",obs),release=s.indexOf('await transport.releasePin(',act),issued=s.indexOf('admissions.set(handle',release)
 assert.ok(start<obs&&obs<act&&act<release&&release<issued)
 assert.match(s,/need\(!attemptedWorkers.has\(source.mainWorker\)/)
 assert.match(s,/record.claimed=true/)
 assert.doesNotMatch(read('server/index.mjs'),/controlled-known-fixture-startup/)
 assert.doesNotMatch(read('server/modules/ui-30-product-host/formal-bootstrap.mjs'),/controlled-known-fixture-startup/)
 assert.doesNotMatch(read('src/App.vue'),/controlled-known-fixture-startup/)
})
