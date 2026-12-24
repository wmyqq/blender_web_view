// Independent fresh-local no-origin native transaction regression on both
// supported Linux runtimes. The real 5.3.1 factory origin still refuses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('native-oracle.py',import.meta.url))
const negative=fileURLToPath(new URL('negative-fixture.py',import.meta.url))
const fresh=fileURLToPath(new URL('fresh-local-fixture.py',import.meta.url))
const compare=fileURLToPath(new URL('oracle-compare.py',import.meta.url))
const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
const op='delete_mesh_object_preserve_material',policy='PRESERVE_FAKE_USER'
const opts={timeout:240000}
async function setup(t,kind){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core14-material-draft-')),source=path.join(tmp,'source.blend')
 const closers=[];t.after(async()=>{for(const closer of closers)await closer();await fs.rm(tmp,{recursive:true,force:true})})
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,
  '--python',fixture,'--',mode,out,...extra],{timeout:35000,encoding:'utf8',env,maxBuffer:2*1024*1024})
 function invoke(args,blend=[]){
  return execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,
   '--python',fixture,'--',...args],{timeout:35000,encoding:'utf8',env,maxBuffer:2*1024*1024})
 }
 if(kind==='negative'||kind==='fresh-local')execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17','--python',kind==='negative'?negative:fresh,'--',source],
  {timeout:35000,encoding:'utf8',env,maxBuffer:2*1024*1024})
 else native(kind,source)
 return {tmp,source,sourceBytes:await fs.readFile(source),env,closers,native,invoke}
}
async function start(t,f,label,{enabled=true,kill=false}={}){
 const archive=path.join(f.tmp,'archive-'+label)
 const env={...f.env,MODELER_DATA:archive,BLEND_SOURCE:f.source,PORT:'0',BLENDER_BIN:blender}
 // Positive tests truly use defaults; each kill-switch fixture changes only its own named flag.
 delete env.MODELER_DISABLE_MATERIAL_PRESERVE;delete env.MODELER_DISABLE_OBJECT_DELETE
 if(!enabled)env.MODELER_DISABLE_MATERIAL_PRESERVE='1'
 if(kill)env.MODELER_DISABLE_OBJECT_DELETE='1'
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,
  stdio:['ignore','pipe','pipe']})
 const closed=new Promise(resolve=>child.once('close',resolve))
 let stopped=false
 async function close(){
  if(stopped)return;stopped=true
  if(child.exitCode===null&&child.signalCode===null)child.kill()
  const timer=setTimeout(()=>child.kill('SIGKILL'),5000)
  try{await closed}finally{clearTimeout(timer)}
 }
 f.closers.push(close)
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,options={})=>fetch(origin+url,{...options,headers:{...options.headers,Connection:'close'},signal:AbortSignal.timeout(30000)})
 const state=async n=>(await request('/api/state'+(n?'?object='+encodeURIComponent(n):''))).json()
 const initial=await state(),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token}
 const post=(url,body,extra={})=>request(url,{method:'POST',headers:{...headers,...extra},body:JSON.stringify(body)})
 const pre=(n,seq=1,revision=0,extra={})=>post('/api/preflight-material-preserve-delete',
  {object:n,revision,sequence:seq,selection:{mode:'OBJECT',selected:[n]}},extra)
 const edit=(n,data,revision=0,operation=op,extra={})=>post('/api/edit',{op:operation,object:n,revision,data},extra)
 const download=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
 const stamp=async()=>({bytes:await download(),history:await fs.readFile(path.join(archive,'history.json')),
  files:(await fs.readdir(archive)).filter(v=>v.endsWith('.blend')).sort()})
 return {archive,initial,state,pre,edit,post,download,stamp,close}
}
const body=(name,mat,proof,sequence)=>({mode:'OBJECT',selected:[name],confirm:true,material:mat,materialDisposition:policy,sequence,proof})
async function validProof(h,name,mat,sequence){
 const r=await h.pre(name,sequence),p=await r.json()
 assert.equal(r.status,200,JSON.stringify(p))
 assert.equal(p.object,name);assert.equal(p.sequence,sequence);assert.equal(p.revision,0)
 assert.deepEqual(p.material,{name:mat,users:1,fakeUser:false,realUsers:1,disposition:policy})
 assert.match(p.proof,/^[0-9a-f]{64}$/);assert.equal(p.scopeSignature,undefined)
 return p
}
test('CORE14 supported runtime fresh-local explicit consent/cancel, real save failure rollback, native two reopens and exact undo/redo',opts,async t=>{
 const f=await setup(t,'fresh-local'),target='ExclusivePanel',mat='ExclusiveWarmBlue'
 const runtimePath=path.join(f.tmp,'runtime.json');f.invoke(['inspect',runtimePath,target,mat],[f.source])
 const runtime=JSON.parse(await fs.readFile(runtimePath,'utf8')).version.join('.')
 assert.ok(['4.3.2','5.3.1'].includes(runtime),'this regression requires a certified native runtime')
 const selections={active:'Survivor',selected:['Camera','Survivor']}
 for(const [label,options] of [['material-kill',{enabled:false}],['object-kill',{enabled:true,kill:true}]]){
  const off=await start(t,f,label,options),before=await off.stamp()
  assert.equal(off.initial.materialPreserveEnabled,undefined)
  assert.equal(off.initial.objectDeleteEnabled,options.kill?undefined:true)
  const cancel=await off.post('/api/cancel-material-preserve-delete',{object:target,revision:0,sequence:1,proof:'a'.repeat(64)})
  assert.equal(cancel.status,422,await cancel.clone().text());assert.match((await cancel.json()).error,/未启用/)
  let r=await off.pre(target);assert.equal(r.status,422,await r.clone().text());assert.match((await r.json()).error,/未启用/)
  r=await off.edit(target,body(target,mat,'a'.repeat(64),1));assert.equal(r.status,422,await r.clone().text())
  assert.match((await r.json()).error,/未启用/)
  assert.deepEqual(await off.stamp(),before);await off.close()
 }
 const h=await start(t,f,'on'),before=await h.stamp()
 assert.equal(h.initial.materialPreserveEnabled,true)
 let r=await h.edit(target,{mode:'OBJECT',selected:[target],confirm:true},0,'delete_mesh_object')
 assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await h.stamp(),before)
 assert.equal((await h.pre(target,1,0,{Origin:'http://example.invalid'})).status,403)
 assert.equal((await h.pre(target,1,1)).status,409)
 let seq=2
 const cancelled=await validProof(h,target,mat,seq++)
 assert.deepEqual(cancelled.nativeSelection,selections);assert.equal(cancelled.expectedMesh,'Survivor')
 assert.deepEqual(await h.stamp(),before)
 r=await h.post('/api/cancel-material-preserve-delete',{object:target,sequence:cancelled.sequence,revision:0,proof:cancelled.proof})
 assert.equal(r.status,200);assert.equal((await r.json()).cancelled,true)
 assert.equal((await h.edit(target,body(target,mat,cancelled.proof,cancelled.sequence))).status,422)
 assert.deepEqual(await h.stamp(),before)
 for(const patch of [{confirm:false},{confirm:1},{material:'Other'},{materialDisposition:'ALLOW_NATIVE_ORPHAN'},
  {selected:[target,'Survivor']},{extra:1},{sequence:170},{proof:'f'.repeat(64)}]){
  const p=await validProof(h,target,mat,seq++),cmd=body(target,mat,p.proof,p.sequence)
  assert.equal((await h.edit(target,{...cmd,...patch})).status,422)
  assert.equal((await h.edit(target,cmd)).status,422);assert.deepEqual(await h.stamp(),before)
 }
 const stale=await validProof(h,target,mat,seq++),current=await validProof(h,target,mat,seq++)
 assert.equal((await h.edit(target,body(target,mat,stale.proof,stale.sequence))).status,422)
 assert.equal((await h.edit(target,body(target,mat,current.proof,current.sequence))).status,422)
 assert.deepEqual(await h.stamp(),before)
 // Require actual non-root chmod permission witness, not a simulated fault
 // or silently omitted branch. This cloud executor is an ordinary UID.
 assert.notEqual(process.platform,'win32');assert.ok(process.getuid&&process.getuid()!==0)
 const fault=await validProof(h,target,mat,seq++)
 await fs.chmod(h.archive,0o500)
 try{
  r=await h.edit(target,body(target,mat,fault.proof,fault.sequence))
  assert.equal(r.status,422,await r.clone().text())
  assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
 }finally{await fs.chmod(h.archive,0o700)}
 assert.deepEqual(await h.stamp(),before)
 // Independently inspect the retained real archive after failed save. This
 // proves no Fake User landed in old archive and its native owner still exists.
 const original=path.join(f.tmp,'archive-original.blend'),failed=path.join(f.tmp,'failed-archive.blend')
 await fs.writeFile(original,before.bytes);await fs.writeFile(failed,await h.download())
 const originalInfo=path.join(f.tmp,'original.json'),failedInfo=path.join(f.tmp,'failed.json')
 f.invoke(['inspect',originalInfo,target,mat],[original]);f.invoke(['inspect',failedInfo,target,mat],[failed])
 const orig=JSON.parse(await fs.readFile(originalInfo,'utf8')),failedNative=JSON.parse(await fs.readFile(failedInfo,'utf8'))
 assert.deepEqual(failedNative,orig)
 assert.equal(orig.materials[mat].fake,false);assert.equal(orig.materials[mat].users,1)
 assert.equal(orig.materials[mat].owners[0][0][0],'Mesh')
 assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
 const p=await validProof(h,target,mat,seq++)
 r=await h.edit(target,body(target,mat,p.proof,p.sequence))
 const reply=await r.json();assert.equal(r.status,200,JSON.stringify(reply));assert.equal(reply.revision,1)
 assert.equal(reply.mesh.name,'Survivor');assert.equal(reply.objectSelection.active,'Survivor')
 assert.deepEqual([...reply.objectSelection.selected].sort(),selections.selected)
 assert.deepEqual(reply.objectDeletion.material,{name:mat,disposition:policy,fakeUser:true,retainedNow:true,realUsers:0,persistent:true})
 const changed=await h.download();assert.notDeepEqual(changed,before.bytes)
 const actual=path.join(f.tmp,'actual.blend'),second=path.join(f.tmp,'actual-second.blend')
 await fs.writeFile(actual,changed);f.invoke(['resave',second],[actual])
 const firstInfo=path.join(f.tmp,'first.json'),secondInfo=path.join(f.tmp,'second.json')
 f.invoke(['inspect',firstInfo,target,mat],[actual]);f.invoke(['inspect',secondInfo,target,mat],[second])
 t.diagnostic(execFileSync('python3',[compare,'preserve',originalInfo,firstInfo,secondInfo],{encoding:'utf8',timeout:10000}).trim())
 r=await h.edit('Survivor',{},1,'undo');assert.equal(r.status,200,await r.clone().text())
 assert.equal((await r.json()).revision,2);assert.deepEqual(await h.download(),before.bytes)
 r=await h.edit('Survivor',{},2,'redo');assert.equal(r.status,200,await r.clone().text())
 assert.equal((await r.json()).revision,3);assert.deepEqual(await h.download(),changed)
 assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
})
