import {test} from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {parseLocalOperatorConfigArgs,createFormalUI30Bootstrap} from '../../../server/modules/ui-30-product-host/formal-bootstrap.mjs'
import {createUI30MainBridge,UI30_ROUTES} from '../../../server/modules/ui-30-object-select/main-server-bridge.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const enabled={MODELER_ENABLE_DRAFT_OBJECT_SELECT_NATIVE:'1'}
const args=(p='/synthetic/local/config.json',digest='a'.repeat(64))=>['--port','0','--ui30-host-config',p,'--ui30-host-config-sha256',digest]
const common={argv:args(),env:enabled,archiveRoot:'/synthetic/archive',binary:'/synthetic/primary/blender',hasImportSource:false}
const view={archiveRoot:common.archiveRoot,primaryRuntimeRoot:'/synthetic/primary',lane:'TRIANGLE_V1',profile:{childProtocol:'UI30_COLD_SELECTION_V1',publicSchema:'UI30_SELECT_SCOPE_V1'}}
const diag={schema:'UI30_LOCAL_HOST_PREREQUISITES_V1',lane:view.lane,childProtocol:view.profile.childProtocol,proposedPublicScopeSchema:view.profile.publicSchema,localRuntimeIntegrityVerified:true,independentRuntimeInodesVerified:true,primaryWorkerIdentityVerified:false,durableQuarantineBlocked:false,nativeProductQualificationVerified:false,archiveSourceQualificationVerified:false,productEnabled:false}
function deps(opts={}){
 const calls=[],worker={}
 const h={broker:{readiness:()=>({runtime:'5.3.1',buildHash:'6dba84d904e6',sandboxActuallyVerified:true,nativeBrokerActuallyVerified:true,archiveQualificationActuallyVerified:true})},
 observeMain:(w,g)=>{calls.push('observe');assert.equal(w,g);return opts.observe??true},retireMain:()=>calls.push('retire'),
 localDiagnostics:w=>({...diag,primaryWorkerIdentityVerified:!!w,...opts.diag})}
 return {calls,worker,h,impl:{read:x=>{calls.push('read');if(opts.error)throw Error('PRIVATE_SECRET_OPERATOR_PATH');return {}},view:()=>{calls.push('view');return {...view,...opts.view}},prepare:()=>{calls.push('prepare');return h}}}
}
test('exact operator args, duplicate/invalid/equals-style/after separator rejected',()=>{
 assert.deepEqual(parseLocalOperatorConfigArgs(args()),{configPath:'/synthetic/local/config.json',expectedConfigSha256:'a'.repeat(64)})
 for(const a of [[],['--ui30-host-config','/synthetic/local/config.json'],args('relative'),args('/synthetic/../other'),args(undefined,'UPPER_SECRET'),[...args(),'--ui30-host-config','/another'],[...args(),'--ui30-host-config-sha256','a'.repeat(64)],['--',...args()],['--ui30-host-config=/synthetic/local/config.json','--ui30-host-config-sha256='+'a'.repeat(64)]])assert.equal(parseLocalOperatorConfigArgs(a),null)
})
test('absent flag/kill-switch/flag only/untrusted env path do not even read local config',()=>{
 for(const options of [{...common,env:{}},{...common,env:{...enabled,MODELER_DISABLE_OBJECT_SELECT_NATIVE:'1'}},{...common,argv:[]},{...common,argv:['--ui30-host-config','relative']},{...common,argv:[],env:{...enabled,MODELER_UI30_HOST_CONFIG:'/not-trusted',MODELER_UI30_HOST_CONFIG_SHA256:'a'.repeat(64)}}]){
  const d=deps(),b=createFormalUI30Bootstrap(options,d.impl);assert.deepEqual(d.calls,[]);assert.deepEqual(b.bridgeOptions(),{});assert.equal(b.privateStatus().productEnabled,false);assert.equal(b.observePrimary(d.worker),false)
 }
})
test('invalid service archive/binary/import and quarantined/unproved local state never attach any broker',()=>{
 for(const [opts,changes]of [[{archiveRoot:'/wrong'},{}],[{binary:'blender'},{}],[{hasImportSource:true},{}],[{}, {view:{archiveRoot:'/wrong'}}],[{}, {view:{primaryRuntimeRoot:'/wrong'}}],[{}, {diag:{durableQuarantineBlocked:true}}],[{}, {diag:{nativeProductQualificationVerified:true}}],[{}, {diag:{archiveSourceQualificationVerified:true}}],[{}, {diag:{productEnabled:true}}],[{}, {diag:{localRuntimeIntegrityVerified:false}}]]){
  const d=deps(changes),b=createFormalUI30Bootstrap({...common,...opts},d.impl);assert.deepEqual(b.bridgeOptions(),{});assert.equal(b.privateStatus().productEnabled,false)
 }
})
test('valid local prerequisites attach ONLY module-disabled broker, even malicious injected prepared broker, never disclose local data',()=>{
 const d=deps(),b=createFormalUI30Bootstrap(common,d.impl),broker=b.bridgeOptions().broker
 assert.ok(broker);assert.notEqual(broker,d.h.broker);assert.equal(broker.readiness().sandboxActuallyVerified,false);assert.equal(broker.readiness().nativeBrokerActuallyVerified,false);assert.equal(broker.readiness().archiveQualificationActuallyVerified,false);assert.equal(broker.qualification({}),null);assert.equal(broker.capability(),null)
 assert.equal(b.observePrimary(d.worker),true);assert.equal(b.privateStatus().phase,'PRIMARY_BOUND_ONLY');assert.equal(b.privateStatus().productEnabled,false);assert.equal(b.observePrimary({}),true)
 b.retirePrimary(d.worker);assert.equal(b.privateStatus().phase,'PRIMARY_BOUND_ONLY') // stale worker cannot retire current
 b.close();assert.deepEqual(b.bridgeOptions(),{});assert.equal(b.observePrimary(d.worker),false);assert.ok(!JSON.stringify(b.privateStatus()).includes('/synthetic/'))
})
test('prepare exception containing private uppercase/path text is not output; disabled result',()=>{
 const d=deps({error:true}),logs=[],old=console.error;console.error=(...x)=>logs.push(x)
 try{const b=createFormalUI30Bootstrap(common,d.impl);assert.deepEqual(b.bridgeOptions(),{});assert.ok(!JSON.stringify(b.privateStatus()).includes('PRIVATE_SECRET'))}finally{console.error=old}
 assert.deepEqual(logs,[])
})
test('actual bridge routes remain 503 even when private local prerequisites or mocked actual readiness true',async()=>{
 for(const argv of [[],args()]){
  const d=deps(),b=createFormalUI30Bootstrap({...common,argv},d.impl);let queued=0
  const bridge=createUI30MainBridge({env:enabled,token:'local',archivePath:()=>{throw Error('no archive')},enqueue:async f=>{queued++;return f()},...{broker:null},...b.bridgeOptions(),readCurrent:()=>{throw Error('no source proof')}})
  for(const p of UI30_ROUTES){
   const input={path:p,method:'POST',host:'127.0.0.1:8765',origin:'http://127.0.0.1:8765',token:'local'}
   const got=await bridge.route(input,{schema:'UI30_SELECT_SCOPE_REQUEST_V1',session:null});assert.deepEqual(got,{status:503,body:{ok:false,code:'UI30_NATIVE_QUALIFICATION_REQUIRED'}})
  }
  assert.equal(queued,0)
 }
})
// Real synthetic local files, not real Blender or product admission.
test('actual bounded local config/read-only independent runtime preflight in formal bootstrap never enables',t=>{
 const home=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ui30-formal-bootstrap-pure-')));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));fs.chmodSync(home,0o700)
 const roots=Object.fromEntries(['primaryRuntimeRoot','coldRuntimeRoot','archiveRoot','privateRoot','quarantineRoot'].map(k=>[k,path.join(home,k==='quarantineRoot'?'ui30-durable-quarantine':k)]))
 for(const [k,p]of Object.entries(roots)){const rt=k.endsWith('RuntimeRoot');fs.mkdirSync(p,{mode:rt?0o755:0o700});fs.chmodSync(p,rt?0o755:0o700);if(rt){fs.writeFileSync(path.join(p,'blender'),'SYNTHETIC_NOT_EXECUTABLE',{mode:0o755});fs.chmodSync(path.join(p,'blender'),0o755)}}
 const bytes=Buffer.from('SYNTHETIC_NOT_EXECUTABLE'),tree=sha(JSON.stringify(['blender',0o755,'file',bytes.length,sha(bytes)])+'\n')
 const cfg={schema:'UI30_LOCAL_HOST_CONFIG_V1',intent:'QUALIFICATION_ONLY',lane:'CONVEX_PLANAR_TRI_QUAD_V1',...roots,runtime:{version:[5,3,1],buildHash:'1234abcd',binarySha256:sha(bytes),treeSha256:tree,rows:1,files:1,directories:0,symlinks:0,logicalBytes:bytes.length}}
 const p=path.join(home,'config.json'),raw=Buffer.from(JSON.stringify(cfg));fs.writeFileSync(p,raw,{mode:0o600});fs.chmodSync(p,0o600)
 const opts={env:enabled,argv:args(p,sha(raw)),archiveRoot:roots.archiveRoot,binary:path.join(roots.primaryRuntimeRoot,'blender'),hasImportSource:false}
 const b=createFormalUI30Bootstrap(opts);assert.equal(b.privateStatus().phase,'LOCAL_PREREQUISITES_ONLY');assert.equal(b.bridgeOptions().broker.readiness().sandboxActuallyVerified,false);assert.equal(b.bridgeOptions().broker.capability(),null)
 const worker={retired:false,child:{pid:process.pid,exitCode:null,signalCode:null,killed:false}};assert.equal(b.observePrimary(worker),false);assert.equal(b.privateStatus().phase,'PRIMARY_UNQUALIFIED')
 fs.writeFileSync(path.join(roots.quarantineRoot,'unresolved-cold-lease.v1.json'),'{unknown',{mode:0o600});const blocked=createFormalUI30Bootstrap(opts);assert.deepEqual(blocked.bridgeOptions(),{});assert.equal(blocked.privateStatus().phase,'LOCAL_PREREQUISITES_UNQUALIFIED')
})
test('formal index reversible bytes and no new public route/capability',()=>{
 let s=fs.readFileSync(new URL('../../../server/index.mjs',import.meta.url),'utf8');const original=s
 function remove(x){assert.equal(s.split(x).length,2);s=s.replace(x,'')}
 remove("import {createFormalUI30Bootstrap} from './modules/ui-30-product-host/formal-bootstrap.mjs';\n")
 remove('// Local operator prerequisites alone can only attach a disabled broker.\n')
 remove('const ui30HostBootstrap=createFormalUI30Bootstrap({argv:process.argv.slice(2),env:process.env,archiveRoot:dir,binary,hasImportSource:!!source});\n')
 remove('...ui30HostBootstrap.bridgeOptions(),')
 remove('  if(client===worker)ui30HostBootstrap.retirePrimary(worker);\n')
 remove('  ui30HostBootstrap.observePrimary(worker);\n')
 remove('  ui30HostBootstrap.close();\n')
 assert.equal(sha(s),'03f5d106ad5f47bf6d1e95b572cadf3c1675b210572e79a36d66fa95bd4c0d2f')
 assert.ok(original.includes('broker:null,...ui30HostBootstrap.bridgeOptions()'))
 assert.ok(!original.includes('UI30_SELECT_SCOPE_V2_QUADS')&&!original.includes('ui30-select-capability')&&!original.includes('createKnownFixtureLinuxLauncher'))
})
