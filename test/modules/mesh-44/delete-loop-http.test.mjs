import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {deleteLoopEligibility,deleteLoopPreviewCommand,validDeleteLoopPreview,deleteLoopCommand,cancelDeleteLoopCommand,validDeleteLoopReceipt} from '../../../src/modules/mesh-44/delete-loop-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('delete-loop-fixture.py',import.meta.url))
test('native one closed box ring Delete Edge Loops, true preview proof, exact native oracle and archive rollback',
 {timeout:240000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh44-')),archive=path.join(tmp,'archive'),source=path.join(tmp,'source.blend'),actual=path.join(tmp,'actual.blend'),oraclePath=path.join(tmp,'oracle.json')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const native=(mode,args,blend=[])=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
  {encoding:'utf8',timeout:35000,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}})
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(tmp,{recursive:true,force:true})})
 native('create',[source]);native('oracle',[oraclePath],[source])
 const original=await fs.readFile(source),oracle=JSON.parse(await fs.readFile(oraclePath,'utf8'))
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config'),
  MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',MODELER_DISABLE_DELETE_EDGE_LOOP:'0'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(25000)})
 const state=async n=>(await req('/api/state?object='+encodeURIComponent(n??'Bare Box'))).json()
 const init=await state('Bare Box'),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
 assert.equal(init.deleteEdgeLoopEnabled,true);assert.equal(init.mesh.deleteEdgeLoopBlock,null);assert.deepEqual(init.mesh.count,[12,20,10])
 let revision=init.revision,sequence=0
 const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
 const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
 const initial=await stamp(),versions=[initial.bytes]
 const post=(name,data,rev=revision,op='delete_edge_loop')=>req('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:name,revision:rev,data})})
 const preview=(name,data,rev=revision,h=headers)=>req('/api/preview-edge-loop',{method:'POST',headers:h,body:JSON.stringify({object:name,revision:rev,sequence:++sequence,edgeLoop:data})})
 const originalIds=init.mesh.deleteEdgeLoopCandidates,base={mode:'e',ids:originalIds,faceSplit:true}
 for(const data of [{...base,ids:originalIds.slice(0,3)},{...base,ids:[...originalIds,originalIds[0]]},{...base,ids:[0,1,2,99]},{...base,mode:'v'},{...base,faceSplit:false}]){
  const r=await preview('Bare Box',data);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await stamp(),initial)
 }
 for(const name of ['Open','Taper','Winding','Extra','Hidden','Ring Seam','UV','Material','Smooth','Mixed Rail','Attribute','Modifier']){
  const s=await state(name);assert.notEqual(s.mesh.deleteEdgeLoopBlock,null,name)
  const r=await preview(name,base);assert.equal(r.status,422,name+': '+await r.clone().text());assert.deepEqual(await stamp(),initial)
 }
 assert.equal((await preview('Bare Box',base,revision-1)).status,409)
 assert.equal((await preview('Bare Box',base,revision,{...headers,Origin:'http://invalid.example'})).status,403)
 assert.equal((await post('Bare Box',base)).status,422);assert.deepEqual(await stamp(),initial)
 for(const [i,name] of ['Bare Box','Rich X Box'].entries()){
  const source=await state(name),live={enabled:true,mesh:source.mesh,object:name,mode:'e',ids:[...source.mesh.deleteEdgeLoopCandidates].reverse(),revision,epoch:1,generation:1,workspace:'layout'}
  const scope=deleteLoopEligibility(live);assert.ok(scope,name+': '+source.mesh.deleteEdgeLoopBlock)
  const before=await stamp()
  async function issue(){
   const n=++sequence,packet=deleteLoopPreviewCommand(scope,live,n)
   const r=await req('/api/preview-edge-loop',{method:'POST',headers,body:JSON.stringify(packet)})
   const pv=await r.json();assert.equal(r.status,200,JSON.stringify(pv));assert.ok(validDeleteLoopPreview(pv,scope,n))
   assert.deepEqual(await stamp(),before);assert.equal(deleteLoopCommand(scope,live,pv,n,false),null)
   const command=deleteLoopCommand(scope,live,pv,n,true);assert.ok(command)
   return {pv,n,command}
  }
  let issued=await issue()
  const cancel=cancelDeleteLoopCommand(scope,issued.pv,issued.n)
  let r=await req('/api/cancel-edge-loop',{method:'POST',headers,body:JSON.stringify(cancel)})
  assert.deepEqual(await r.json(),{cancelled:true,revision})
  r=await post(name,issued.command.data);assert.equal(r.status,422);assert.deepEqual(await stamp(),before)
  issued=await issue()
  r=await post(name,{...issued.command.data,proof:'0'.repeat(64)});assert.equal(r.status,422);assert.deepEqual(await stamp(),before)
  issued=await issue()
  await state('Unrelated') // explicit other context forces native state and retires proof.
  r=await post(name,issued.command.data);assert.equal(r.status,422);assert.deepEqual(await stamp(),before)
  issued=await issue()
  if(i===0&&process.platform!=='win32'&&process.getuid?.()!==0){
   await fs.chmod(archive,0o500)
   try{r=await post(name,issued.command.data);assert.equal(r.status,422);assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)}
   finally{await fs.chmod(archive,0o700)}
   assert.deepEqual(await stamp(),before);issued=await issue()
  }
  r=await post(name,issued.command.data);const result=await r.json()
  assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision)
  assert.ok(validDeleteLoopReceipt(result,scope,issued.pv,issued.n));assert.deepEqual(result.mesh.count,[8,12,6])
  const want=oracle.states[i].rows[name]
  assert.deepEqual(result.selected,want.selectedEdges)
  assert.deepEqual(result.deleteEdgeLoop.selectedDomains,{v:want.selectedVertices,e:want.selectedEdges,f:want.selectedFaces})
  versions.push(await down());await fs.writeFile(actual,versions.at(-1));assert.match(native('check',[oraclePath,String(i)],[actual]),/MESH44_NATIVE_ORACLE_ARCHIVE_PASS/)
  r=await post(name,issued.command.data);assert.equal(r.status,422);assert.deepEqual(await down(),versions.at(-1))
 }
 for(let i=versions.length-2;i>=0;i--){
  const r=await post('Bare Box',{},revision,'undo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await down(),versions[i])
 }
 for(let i=1;i<versions.length;i++){
  const r=await post('Bare Box',{},revision,'redo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await down(),versions[i])
 }
 assert.deepEqual(await fs.readFile(source),original)
 // No concurrent native workers. Exercise real default-capable source with explicit opt-out.
 child.kill();await closed
 await t.test('kill switch refuses preview, confirm and cancel; archive bytes and journal unchanged',async()=>{
  const disabledArchive=path.join(tmp,'disabled-archive')
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config'),
    MODELER_DATA:disabledArchive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',MODELER_DISABLE_DELETE_EDGE_LOOP:'1'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const disabledOrigin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const get=async route=>fetch(disabledOrigin+route,{signal:AbortSignal.timeout(25000),headers:{Connection:'close'}})
  const read=async()=>await(await get('/api/state?object=Bare%20Box')).json()
  const cap=await read(),old=Buffer.from(await(await get('/api/download')).arrayBuffer()),journal=await fs.readFile(path.join(disabledArchive,'history.json'))
  assert.equal(cap.deleteEdgeLoopEnabled,false);assert.equal(cap.mesh.deleteEdgeLoopBlock,null)
  const object='Bare Box',revision=cap.revision,sequence=1,proof='a'.repeat(64),edgeLoop={mode:'e',ids:cap.mesh.deleteEdgeLoopCandidates,faceSplit:true}
  for(const [route,packet] of [['/api/preview-edge-loop',{object,revision,sequence,edgeLoop}],
    ['/api/edit',{op:'delete_edge_loop',object,revision,data:{...edgeLoop,confirm:true,sequence,proof}}],
    ['/api/cancel-edge-loop',{object,revision,sequence,proof}]]){
   const response=await fetch(disabledOrigin+route,{method:'POST',signal:AbortSignal.timeout(25000),headers:{Origin:disabledOrigin,'X-Modeler-Token':cap.token,'Content-Type':'application/json',Connection:'close'},body:JSON.stringify(packet)})
   assert.equal(response.status,422);assert.match(await response.text(),/删除边循环已禁用/)
   assert.equal((await read()).revision,revision);assert.deepEqual(Buffer.from(await(await get('/api/download')).arrayBuffer()),old)
   assert.deepEqual(await fs.readFile(path.join(disabledArchive,'history.json')),journal)
  }
  child.kill();await closed
 })
 assert.deepEqual(await fs.readFile(source),original)
})
