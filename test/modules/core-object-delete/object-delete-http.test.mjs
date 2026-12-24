import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('native-fixture.py',import.meta.url))
test('CORE13 native object deletion: explicit singleton, structural user-map, survivor archive and no-write refusals',
 {timeout:240000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-object-delete-native-')),source=path.join(tmp,'source.blend'),archive=path.join(tmp,'archive')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 delete env.MODELER_DISABLE_OBJECT_DELETE
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,'--python',fixture,'--',mode,out,...extra],
  {timeout:30000,encoding:'utf8',env,maxBuffer:1024*1024})
 native('create',source)
 const originalSource=await fs.readFile(source),inspection=path.join(tmp,'source.json')
 native('inspect',inspection,[source])
 const witness=JSON.parse(await fs.readFile(inspection,'utf8'))
 t.diagnostic('Native ownership: '+JSON.stringify(witness.nativeOwnership))
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(tmp,{recursive:true,force:true})})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,opts={})=>fetch(origin+url,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
 const state=async object=>(await request('/api/state?object='+encodeURIComponent(object??'Target'))).json()
 const download=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
 const initial=await state(),original=await download(),journal=await fs.readFile(path.join(archive,'history.json'))
 let revision=0
 const headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token}
 const edit=(data,object='Target',op='delete_mesh_object',rev=revision,patch={})=>request('/api/edit',{method:'POST',headers:{...headers,...patch},body:JSON.stringify({op,data,object,revision:rev})})
 const good={mode:'OBJECT',selected:['Target'],confirm:true}
 const preflight=(object='Target',selection={mode:'OBJECT',selected:[object]},rev=revision,sequence=1,patch={})=>
   request('/api/preflight-object-delete',{method:'POST',headers:{...headers,...patch},
     body:JSON.stringify({object,revision:rev,sequence,selection})})
 assert.equal(initial.objectDeleteEnabled,true)
 const ready=await preflight(),proof=await ready.json()
 assert.equal(ready.status,200,JSON.stringify(proof));assert.equal(proof.revision,0);assert.equal(proof.sequence,1)
 assert.deepEqual([proof.object,proof.data,proof.collection,proof.count,proof.expectedMesh],
   ['Target','TargetMesh','Collection',[4,4,1],'Survivor'])
 assert.deepEqual(proof.nativeSelection,{active:'Survivor',selected:['Camera','Survivor']})
 assert.deepEqual(await download(),original)
 assert.equal((await preflight('ShaderReferenced')).status,422)
 assert.equal((await preflight('Target',{mode:'OBJECT',selected:['Survivor']})).status,400)
 assert.equal((await preflight('Target',{mode:'OBJECT',selected:['Target']},1)).status,409)
 assert.equal((await preflight('Target',{mode:'OBJECT',selected:['Target']},0,1,{Origin:'http://example.invalid'})).status,403)
 assert.deepEqual(await download(),original)

 for(const d of [{...good,confirm:false},{...good,confirm:1},{...good,mode:'EDIT'},{...good,selected:['Survivor']},
  {...good,selected:['Target','Survivor']},{...good,global:true},{...good,extra:0}]){
  const r=await edit(d);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 for(const n of ['Parent','Child','Referenced','Shared','Modified','Hidden','MaterialTarget','CustomTarget','InstancedTarget','ShaderReferenced','SurvivorCustomReferenced','SameOwnerReferenced','Camera','Absent']){
  const r=await edit({...good,selected:[n]},n);assert.equal(r.status,422,n+': '+await r.clone().text())
  assert.equal((await state()).revision,0);assert.deepEqual(await download(),original)
 }
 assert.equal((await edit(good,'Target','delete_mesh_object',1)).status,409)
 assert.equal((await edit(good,'Target','delete_mesh_object',0,{Origin:'http://example.invalid'})).status,403)
 assert.deepEqual(await fs.readFile(path.join(archive,'history.json')),journal)
 const r=await edit(good),reply=await r.json()
 assert.equal(r.status,200,JSON.stringify(reply));assert.equal(reply.revision,++revision)
 assert.equal(reply.objectDeletion.object,'Target')
 assert.equal(reply.objectDeletion.remainingObjectCount,initial.objects.length-1)
 assert.equal(reply.objectSelection.active,'Survivor')
 // Selection order follows native layer order; compare sets separately.
 assert.deepEqual([...reply.objectSelection.selected].sort(),['Camera','Survivor'])
 assert.ok(!reply.objects.some(o=>o.name==='Target'))
 const actual=path.join(tmp,'actual.blend'),oracle=path.join(tmp,'oracle.blend'),a=path.join(tmp,'a.json'),b=path.join(tmp,'b.json')
 const changed=await download();assert.notDeepEqual(changed,original);await fs.writeFile(actual,changed)
 native('oracle',oracle,[source],['Target'])
 native('inspect',a,[actual]);native('inspect',b,[oracle])
 assert.deepEqual(JSON.parse(await fs.readFile(a,'utf8')),JSON.parse(await fs.readFile(b,'utf8')))
 const undo=await edit({},'Target','undo')
 assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision);assert.deepEqual(await download(),original)
 const redo=await edit({},'Target','redo')
 assert.equal(redo.status,200);assert.equal((await redo.json()).revision,++revision);assert.deepEqual(await download(),changed)
 assert.deepEqual(await fs.readFile(source),originalSource)
})

test('CORE13 final mesh deletion: null original cage, retained camera/light, native undo/redo',
 {timeout:180000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-object-delete-final-native-')),source=path.join(tmp,'source.blend'),archive=path.join(tmp,'archive')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 delete env.MODELER_DISABLE_OBJECT_DELETE
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,'--python',fixture,'--',mode,out,...extra],
  {timeout:30000,encoding:'utf8',env,maxBuffer:1024*1024})
 native('create',source,[],['final'])
 const sourceBytes=await fs.readFile(source)
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(tmp,{recursive:true,force:true})})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,opts={})=>fetch(origin+url,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
 const state=async()=>(await request('/api/state')).json()
 const download=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
 const initial=await state(),original=await download()
 assert.equal(initial.mesh.name,'Target')
 const headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token}
 const edit=async (op,data,revision,object='Target')=>{
  const r=await request('/api/edit',{method:'POST',headers,body:JSON.stringify({op,data,object,revision})})
  const reply=await r.json();assert.equal(r.status,200,JSON.stringify(reply))
  return reply
 }
 const pre=await request('/api/preflight-object-delete',{method:'POST',headers,body:JSON.stringify({
  object:'Target',revision:0,sequence:1,selection:{mode:'OBJECT',selected:['Target']}})})
 const proof=await pre.json();assert.equal(pre.status,200,JSON.stringify(proof));assert.equal(proof.expectedMesh,null)
 assert.deepEqual(proof.nativeSelection,{active:null,selected:['Camera']});assert.deepEqual(await download(),original)
 const reply=await edit('delete_mesh_object',{mode:'OBJECT',selected:['Target'],confirm:true},0)
 assert.equal(reply.mesh,null);assert.deepEqual(reply.objectSelection,{active:null,selected:['Camera']})
 assert.deepEqual(reply.objects.map(o=>o.name).sort(),['Camera','Light'])
 assert.equal(reply.objectDeletion.remainingObjectCount,2)
 const changed=await download(),actual=path.join(tmp,'actual.blend'),oracle=path.join(tmp,'oracle.blend'),a=path.join(tmp,'a.json'),b=path.join(tmp,'b.json')
 await fs.writeFile(actual,changed)
 native('oracle',oracle,[source],['Target'])
 native('inspect',a,[actual]);native('inspect',b,[oracle])
 assert.deepEqual(JSON.parse(await fs.readFile(a,'utf8')),JSON.parse(await fs.readFile(b,'utf8')))
 const undo=await edit('undo',{},1,null)
 assert.equal(undo.mesh.name,'Target');assert.deepEqual(await download(),original)
 const redo=await edit('redo',{},2,null)
 assert.equal(redo.mesh,null);assert.deepEqual(await download(),changed)
 assert.deepEqual(await fs.readFile(source),sourceBytes)
})

test('CORE13 explicit kill switch refuses valid delete and preflight without archive or revision change',
 {timeout:90000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-object-delete-off-native-')),source=path.join(tmp,'source.blend'),archive=path.join(tmp,'archive')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 delete env.MODELER_DISABLE_OBJECT_DELETE
 execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17','--python',fixture,'--','create',source,'final'],
  {timeout:30000,encoding:'utf8',env,maxBuffer:1024*1024})
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(tmp,{recursive:true,force:true})})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender,MODELER_DISABLE_OBJECT_DELETE:'1'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const get=async p=>fetch(origin+p,{headers:{Connection:'close'},signal:AbortSignal.timeout(23000)})
 const initial=await(await get('/api/state')).json(),original=Buffer.from(await(await get('/api/download')).arrayBuffer())
 const journal=await fs.readFile(path.join(archive,'history.json'))
 const r=await fetch(origin+'/api/edit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
  'X-Modeler-Token':initial.token,Connection:'close'},body:JSON.stringify({op:'delete_mesh_object',object:'Target',
  revision:initial.revision,data:{mode:'OBJECT',selected:['Target'],confirm:true}})})
 assert.equal(r.status,422,await r.clone().text())
 assert.match((await r.json()).error,/未启用/)
 assert.notEqual(initial.objectDeleteEnabled,true)
 const pre=await fetch(origin+'/api/preflight-object-delete',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
  'X-Modeler-Token':initial.token,Connection:'close'},body:JSON.stringify({object:'Target',revision:initial.revision,
  sequence:1,selection:{mode:'OBJECT',selected:['Target']}})})
 assert.equal(pre.status,422,await pre.clone().text())

 assert.equal((await(await get('/api/state')).json()).revision,initial.revision)
 assert.deepEqual(Buffer.from(await(await get('/api/download')).arrayBuffer()),original)
 assert.deepEqual(await fs.readFile(path.join(archive,'history.json')),journal)
})
