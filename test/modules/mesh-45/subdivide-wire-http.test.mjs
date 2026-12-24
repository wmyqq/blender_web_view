import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('subdivide-wire-fixture.py',import.meta.url))
test('Actual native Subdivide one cut on independent bare edges, one-shot preview and exact archive oracle',
 {timeout:240000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh45-')),source=path.join(tmp,'source.blend'),oraclePath=path.join(tmp,'oracle.json'),actual=path.join(tmp,'actual.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const native=(mode,args,blend=[])=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
  {encoding:'utf8',timeout:35000,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}})
 let child,closed
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 native('create',[source]);native('oracle',[oraclePath],[source])
 const original=await fs.readFile(source),oracle=JSON.parse(await fs.readFile(oraclePath,'utf8'))
 async function launch(enabled){
  const archive=path.join(tmp,enabled?'archive':'disabled')
  const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config'),MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'}
  for(const flag of ['MODELER_DISABLE_COLLAPSE','MODELER_DISABLE_DELETE_EDGE_LOOP','MODELER_DISABLE_SUBDIVIDE_WIRE','MODELER_DISABLE_EXTRUDE_VERTEX'])delete env[flag]
  // Real default path: flag absent, never explicitly set to '0'.
  if(!enabled)env.MODELER_DISABLE_SUBDIVIDE_WIRE='1'
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(25000)})
  const state=async name=>(await req('/api/state?object='+encodeURIComponent(name))).json()
  const init=await state('Bare Wires'),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(route,data,h=headers)=>req(route,{method:'POST',headers:h,body:JSON.stringify(data)})
  return {archive,state,init,down,stamp,post,headers}
 }
 let sequence=0
 const s=await launch(true)
 assert.equal(s.init.subdivideWireEnabled,true);assert.equal(s.init.mesh.subdivideWireBlock,null)
 assert.deepEqual(s.init.mesh.count,[8,4,0]);assert.equal(s.init.mesh.subdivideWireCandidates.length,2)
 let revision=s.init.revision,initial=await s.stamp(),versions=[initial.bytes],used=[]
 const base={mode:'e',ids:s.init.mesh.subdivideWireCandidates,cuts:1,smoothness:0}
 const ringIds=(await s.state('Ring Peer')).mesh.deleteEdgeLoopCandidates
 const preview=(object,subdivide,rev=revision,h=s.headers)=>s.post('/api/preview-subdivide-wire',{object,revision:rev,sequence:++sequence,subdivide},h)
 const edit=(object,data,rev=revision,op='subdivide_wire')=>s.post('/api/edit',{op,object,revision:rev,data})
 const assertSame=async before=>assert.deepEqual(await s.stamp(),before)
 for(const data of [{...base,ids:[]},{...base,ids:[base.ids[0],base.ids[0]]},{...base,ids:[99]},{...base,mode:'v'},
   {...base,cuts:2},{...base,smoothness:.1},{...base,ids:[...base.ids,2]}]){
  const r=await preview('Bare Wires',data);assert.equal(r.status,422,await r.clone().text());await assertSame(initial)
 }
 for(const object of ['Hidden','Seam','Sharp','Attribute','Material','Modifier','Shared','Degenerate','Mirrored','Path Only','Branch','Closed Wire','Overlapping Bounds','Face']){
  const x=await s.state(object);assert.notEqual(x.mesh.subdivideWireBlock,null,object)
  const r=await preview(object,base);assert.equal(r.status,422,object+': '+await r.clone().text());await assertSame(initial)
 }
 const many=await s.state('Many Edges');assert.equal(many.mesh.subdivideWireCandidates.length,17)
 const tooMany=await preview('Many Edges',{...base,ids:many.mesh.subdivideWireCandidates});assert.equal(tooMany.status,422);await assertSame(initial)
 assert.equal((await preview('Bare Wires',base,revision-1)).status,409)
 assert.equal((await preview('Bare Wires',base,revision,{...s.headers,Origin:'http://invalid.example'})).status,403)
 assert.equal((await edit('Bare Wires',base)).status,422);await assertSame(initial)
 for(const [i,object]of ['Bare Wires','Fractional Wires'].entries()){
  const state=await s.state(object),data={...base,ids:i===0?[...state.mesh.subdivideWireCandidates].reverse():state.mesh.subdivideWireCandidates.slice(0,1)},before=await s.stamp(),n=data.ids.length
  async function issue(){
   const r=await preview(object,data),p=await r.json();assert.equal(r.status,200,JSON.stringify(p))
   assert.equal(p.kind,'SUBDIVIDE_WIRE');assert.equal(p.object,object);assert.equal(p.revision,revision);assert.equal(p.sequence,sequence)
   assert.match(p.proof,/^[0-9a-f]{64}$/);assert.deepEqual(p.before,[8,4,0]);assert.deepEqual(p.after,[8+n,4+n,0])
   assert.deepEqual(p.sourceIds,[...data.ids].sort((a,b)=>a-b));assert.equal(p.splits.length,n)
   assert.deepEqual(p.selected,p.selectedDomains.e);assert.equal(p.selected.length,2*n)
   await assertSame(before)
   return {p,command:{...data,confirm:true,sequence:p.sequence,proof:p.proof}}
  }
  let issued=await issue()
  const cancelled=await s.post('/api/cancel-subdivide-wire',{object,revision,sequence:issued.p.sequence,proof:issued.p.proof})
  assert.deepEqual(await cancelled.json(),{cancelled:true,revision})
  assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  issued=await issue();assert.equal((await edit(object,{...issued.command,proof:'0'.repeat(64)})).status,422);await assertSame(before)
  issued=await issue();await s.state('Unrelated');assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  // A different native preview also retires the proof even at the same revision.
  issued=await issue()
  const selectedVertices=state.mesh.edges[data.ids[0]]
  const peer=await s.post('/api/preview-collapse',{object,revision,sequence:++sequence,collapse:{mode:'v',ids:selectedVertices}})
  assert.equal(peer.status,200,await peer.clone().text())
  assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  issued=await issue()
  const ringPreview=await s.post('/api/preview-edge-loop',{object:'Ring Peer',revision,sequence:++sequence,edgeLoop:{mode:'e',ids:ringIds,faceSplit:true}})
  assert.equal(ringPreview.status,200,await ringPreview.clone().text())
  assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  issued=await issue()
  if(i===0&&process.platform!=='win32'&&process.getuid?.()!==0){
   await fs.chmod(s.archive,0o500)
   try{const r=await edit(object,issued.command);assert.equal(r.status,422);assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)}
   finally{await fs.chmod(s.archive,0o700)}
   await assertSame(before);issued=await issue()
  }
  const r=await edit(object,issued.command),result=await r.json();used.push({object,data:issued.command})
  assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision);assert.deepEqual(result.mesh.count,[8+n,4+n,0])
  const product=result.subdivideWire
  for(const field of ['kind','sourceIds','cuts','smoothness','before','after','vertices','edges','outerMap','splits','selected','selectedDomains'])assert.deepEqual(product[field],issued.p[field],field)
  const expected=oracle.states[i].rows[object]
  assert.deepEqual(result.selected,expected.selectedEdges)
  assert.deepEqual(product.selectedDomains,{v:expected.selectedVertices,e:expected.selectedEdges,f:expected.selectedFaces})
  versions.push(await s.down());await fs.writeFile(actual,versions.at(-1));assert.match(native('check',[oraclePath,String(i)],[actual]),/MESH45_NATIVE_ORACLE_ARCHIVE_PASS/)
  assert.equal((await edit(object,issued.command)).status,422);assert.deepEqual(await s.down(),versions.at(-1))
 }
 for(let i=versions.length-2;i>=0;i--){
  const r=await edit('Bare Wires',{},revision,'undo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await s.down(),versions[i])
  assert.equal((await edit(used[i].object,used[i].data)).status,422);assert.deepEqual(await s.down(),versions[i])
 }
 for(let i=1;i<versions.length;i++){
  const r=await edit('Bare Wires',{},revision,'redo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await s.down(),versions[i])
 }
 assert.deepEqual(await fs.readFile(source),original);await stop()
 await t.test('explicit kill-switch separate archive refuses native preview/confirm/cancel and never advertises scope',async()=>{
  const x=await launch(false),before=await x.stamp(),object='Bare Wires',revision=x.init.revision,sequence=1,proof='a'.repeat(64)
  assert.equal(x.init.subdivideWireEnabled,undefined);assert.equal(x.init.mesh.subdivideWireBlock,undefined);assert.equal(x.init.mesh.subdivideWireCandidates,undefined)
  assert.equal(x.init.extrudeVertexEnabled,true);assert.equal(x.init.collapseWireEnabled,true);assert.equal(x.init.deleteEdgeLoopEnabled,true)
  for(const [route,body]of [['/api/preview-subdivide-wire',{object,revision,sequence,subdivide:base}],
   ['/api/edit',{op:'subdivide_wire',object,revision,data:{...base,confirm:true,sequence,proof}}],
   ['/api/cancel-subdivide-wire',{object,revision,sequence,proof}]]){
   const r=await x.post(route,body);assert.equal(r.status,422);assert.match(await r.text(),/已禁用/);assert.deepEqual(await x.stamp(),before)
  }
  await stop()
 })
 assert.deepEqual(await fs.readFile(source),original)
})
