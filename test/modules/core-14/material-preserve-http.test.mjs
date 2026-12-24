// Ordinary native release regression: default-on independent capability;
// both explicit kill switches must refuse without an archive change.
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
test('CORE14 explicit preserve only: factory Cube, preflight/cancel/proof, genuine two reopen certificates, history and source',opts,async t=>{
 const f=await setup(t,'factory'),target='Cube',mat='Material'
 const originalInfo=path.join(f.tmp,'factory-runtime.json');f.invoke(['inspect',originalInfo,target,mat],[f.source])
 const runtime=JSON.parse(await fs.readFile(originalInfo,'utf8')).version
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
 assert.equal(h.initial.materialPreserveEnabled,true) // default-on, no enable flag
 // Normal materialless operation must stay isolated.
 let r=await h.edit(target,{mode:'OBJECT',selected:[target],confirm:true},0,'delete_mesh_object')
 assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await h.stamp(),before)
 assert.equal((await h.pre(target,1,0,{Origin:'http://example.invalid'})).status,403)
 assert.equal((await h.pre(target,1,1)).status,409)
 if(runtime.join('.')==='5.3.1'){
  // Actual factory Material carries nonempty native LibraryWeakReference.
  // This is a genuine origin, not the empty local scope. Refuse, no hidden fix.
  const refused=await h.pre(target,2)
  assert.equal(refused.status,422,await refused.clone().text())
  assert.match((await refused.json()).error,/库来源弱引用/)
  assert.deepEqual(await h.stamp(),before);assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
  return
 }
 const cancelled=await validProof(h,target,mat,2)
 assert.deepEqual(await h.stamp(),before)
 r=await h.post('/api/cancel-material-preserve-delete',{object:target,sequence:2,revision:0,proof:cancelled.proof})
 assert.equal(r.status,200);assert.equal((await r.json()).cancelled,true)
 assert.equal((await h.edit(target,body(target,mat,cancelled.proof,2))).status,422)
 assert.deepEqual(await h.stamp(),before)
 let seq=3
 for(const patch of [{confirm:false},{material:'Other'},{materialDisposition:'ALLOW_NATIVE_ORPHAN'},
  {selected:[target,'Other']},{extra:1},{sequence:170},{proof:'f'.repeat(64)}]){
  const p=await validProof(h,target,mat,seq),c=body(target,mat,p.proof,seq)
  assert.equal((await h.edit(target,{...c,...patch})).status,422)
  assert.equal((await h.edit(target,c)).status,422) // always one shot
  assert.deepEqual(await h.stamp(),before);seq++
 }
 const stale=await validProof(h,target,mat,seq++)
 const current=await validProof(h,target,mat,seq++)
 assert.equal((await h.edit(target,body(target,mat,stale.proof,stale.sequence))).status,422)
 assert.equal((await h.edit(target,body(target,mat,current.proof,current.sequence))).status,422)
 assert.deepEqual(await h.stamp(),before)
 // Actual permission-induced save failure after verified native preflight.
 // The test is independent of production fault hooks; root cannot exercise
 // chmod permission errors, so it does not claim this witness there.
 if(process.platform!=='win32'&&process.getuid?.()!==0){
  const p=await validProof(h,target,mat,seq++)
  await fs.chmod(h.archive,0o500)
  try{
   r=await h.edit(target,body(target,mat,p.proof,p.sequence))
   assert.equal(r.status,422,await r.clone().text())
   assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
  }finally{await fs.chmod(h.archive,0o700)}
  assert.deepEqual(await h.stamp(),before)
  // Reopen downloaded original to verify no hidden Fake User change in file.
 }
 const p=await validProof(h,target,mat,seq++)
 r=await h.edit(target,body(target,mat,p.proof,p.sequence))
 const reply=await r.json();assert.equal(r.status,200,JSON.stringify(reply));assert.equal(reply.revision,1)
 assert.equal(reply.mesh,null);assert.deepEqual(reply.objectSelection,{active:null,selected:[]})
 assert.deepEqual(reply.objectDeletion.material,{name:mat,disposition:policy,fakeUser:true,retainedNow:true,realUsers:0,persistent:true})
 assert.deepEqual(reply.objects.map(o=>o.name).sort(),['Camera','Light'])
 const actual=path.join(f.tmp,'actual.blend'),original=path.join(f.tmp,'archive-original.blend'),second=path.join(f.tmp,'actual-second.blend')
 const changed=await h.download();await fs.writeFile(actual,changed);await fs.writeFile(original,before.bytes)
 f.invoke(['resave',second],[actual])
 const outputs=['original','first','second'].map(n=>path.join(f.tmp,n+'.json'))
 for(const [idx,file] of [original,actual,second].entries())f.invoke(['inspect',outputs[idx],target,mat],[file])
 t.diagnostic(execFileSync('python3',[compare,'preserve',...outputs],{encoding:'utf8',timeout:10000}).trim())
 r=await h.edit(null,{},1,'undo');assert.equal(r.status,200,await r.clone().text());assert.deepEqual(await h.download(),before.bytes)
 r=await h.edit(null,{},2,'redo');assert.equal(r.status,200,await r.clone().text());assert.deepEqual(await h.download(),changed)
 assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
})
test('CORE14 nondefault exclusive material and unrelated survivor/material/archived selection retained',opts,async t=>{
 const f=await setup(t,'fresh-local'),target='ExclusivePanel',mat='ExclusiveWarmBlue',h=await start(t,f,'synthetic')
 const original=await h.stamp(),p=await validProof(h,target,mat,1)
 assert.deepEqual(p.nativeSelection,{active:'Survivor',selected:['Camera','Survivor']})
 assert.equal(p.expectedMesh,'Survivor')
 assert.deepEqual(await h.stamp(),original)
 const r=await h.edit(target,body(target,mat,p.proof,1)),reply=await r.json()
 assert.equal(r.status,200,JSON.stringify(reply));assert.equal(reply.mesh.name,'Survivor')
 assert.equal(reply.objectSelection.active,'Survivor');assert.deepEqual([...reply.objectSelection.selected].sort(),['Camera','Survivor'])
 assert.equal(reply.objectDeletion.material.fakeUser,true)
 const old=path.join(f.tmp,'archive-original.blend'),actual=path.join(f.tmp,'actual.blend'),second=path.join(f.tmp,'actual-second.blend')
 await fs.writeFile(old,original.bytes);await fs.writeFile(actual,await h.download());f.invoke(['resave',second],[actual])
 const outputs=['original','first','second'].map(n=>path.join(f.tmp,n+'.json'))
 for(const [i,file] of [old,actual,second].entries())f.invoke(['inspect',outputs[i],target,mat],[file])
 t.diagnostic(execFileSync('python3',[compare,'preserve',...outputs],{encoding:'utf8',timeout:10000}).trim())
 assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
})
test('CORE14 shared/fake/complex/invalid material preflight refuses without archive or revision writes',opts,async t=>{
 const f=await setup(t,'negative'),h=await start(t,f,'negative'),before=await h.stamp()
 let seq=1
 for(const n of ['Shared','FakeUser','SecondSlot','ObjectLink','Group','Image','CustomID','Asset','Animated','LinkedMesh','EmptySlot','Absent']){
  const r=await h.pre(n,seq++);assert.equal(r.status,422,n+': '+await r.clone().text())
  assert.deepEqual(await h.stamp(),before);assert.equal((await h.state()).revision,0)
 }
 assert.deepEqual(await fs.readFile(f.source),f.sourceBytes)
})
