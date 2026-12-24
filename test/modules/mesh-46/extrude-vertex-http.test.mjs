import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('extrude-vertex-fixture.py',import.meta.url))
test('Actual native Extrude Only Vertices and Move, one point/endpoint, one-shot preview and exact archive oracle',
 {timeout:240000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh46-')),source=path.join(tmp,'source.blend'),oraclePath=path.join(tmp,'oracle.json'),actual=path.join(tmp,'actual.blend')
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
  if(!enabled)env.MODELER_DISABLE_EXTRUDE_VERTEX='1'
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(25000)})
  const state=async name=>(await req('/api/state?object='+encodeURIComponent(name))).json()
  const init=await state('Single Point'),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(route,data,h=headers)=>req(route,{method:'POST',headers:h,body:JSON.stringify(data)})
  return {archive,state,init,down,stamp,post,headers}
 }
 let sequence=0
 const s=await launch(true)
 assert.equal(s.init.extrudeVertexEnabled,true);assert.equal(s.init.mesh.extrudeVertexBlock,null)
 assert.deepEqual(s.init.mesh.count,[1,0,0]);assert.deepEqual(s.init.mesh.extrudeVertexCandidates,[0])
 let revision=s.init.revision,initial=await s.stamp(),versions=[initial.bytes],used=[]
 const base={mode:'v',ids:[0],axis:'X',distance:1.25}
 const ringIds=(await s.state('Ring Peer')).mesh.deleteEdgeLoopCandidates
 const preview=(object,extrudeVertex,rev=revision,h=s.headers)=>s.post('/api/preview-extrude-vertex',{object,revision:rev,sequence:++sequence,extrudeVertex},h)
 const edit=(object,data,rev=revision,op='extrude_vertex_wire')=>s.post('/api/edit',{op,object,revision:rev,data})
 const assertSame=async before=>assert.deepEqual(await s.stamp(),before)
 for(const data of [{...base,ids:[]},{...base,ids:[0,0]},{...base,ids:[99]},{...base,mode:'e'},
   {...base,axis:'WORLD_X'},{...base,axis:'XY'},{...base,distance:0},{...base,distance:1e-12},{...base,distance:1001},{...base,distance:'1'}]){
  const r=await preview('Single Point',data);assert.equal(r.status,422,await r.clone().text());await assertSame(initial)
 }
 for(const object of ['Hidden','Seam','Sharp','Attribute','Material','Modifier','Shared','Coincident','Mirrored','Branch','Closed Wire','Face']){
  const x=await s.state(object);assert.notEqual(x.mesh.extrudeVertexBlock,null,object)
  const r=await preview(object,base);assert.equal(r.status,422,object+': '+await r.clone().text());await assertSame(initial)
 }
 for(const [object,data]of [['Vertex Collision',{...base,distance:2}],['Edge Collision',{...base,distance:2}],
  ['Incident Overlap',{...base,distance:.5}],['Fractional Endpoint',{...base,ids:[1]}]]){
  const x=await s.state(object);assert.equal(x.mesh.extrudeVertexBlock,null,object)
  const r=await preview(object,data);assert.equal(r.status,422,object+': '+await r.clone().text());await assertSame(initial)
 }
 assert.equal((await preview('Single Point',base,revision-1)).status,409)
 assert.equal((await preview('Single Point',base,revision,{...s.headers,Origin:'http://invalid.example'})).status,403)
 assert.equal((await edit('Single Point',base)).status,422);await assertSame(initial)
 for(const [i,[object,data,count]]of [['Single Point',base,[1,0,0]],['Fractional Endpoint',{...base,ids:[2],axis:'Z',distance:-.75},[6,3,0]]].entries()){
  const state=await s.state(object),before=await s.stamp()
  assert.equal(state.mesh.extrudeVertexBlock,null);assert.ok(state.mesh.extrudeVertexCandidates.includes(data.ids[0]))
  async function issue(){
   const r=await preview(object,data),p=await r.json();assert.equal(r.status,200,JSON.stringify(p))
   assert.equal(p.kind,'EXTRUDE_VERTEX');assert.equal(p.object,object);assert.equal(p.revision,revision);assert.equal(p.sequence,sequence)
   assert.match(p.proof,/^[0-9a-f]{64}$/);assert.deepEqual(p.before,count);assert.deepEqual(p.after,[count[0]+1,count[1]+1,0])
   assert.deepEqual(p.sourceIds,data.ids);assert.equal(p.axis,data.axis);assert.equal(p.distance,data.distance)
   assert.deepEqual(p.newCo,p.vertices[p.newVertex]);assert.deepEqual(p.selected,[p.newVertex])
   assert.deepEqual(p.selectedDomains,{v:[p.newVertex],e:[],f:[]})
   await assertSame(before)
   return {p,command:{...data,confirm:true,sequence:p.sequence,proof:p.proof}}
  }
  let issued=await issue()
  const cancelled=await s.post('/api/cancel-extrude-vertex',{object,revision,sequence:issued.p.sequence,proof:issued.p.proof})
  assert.deepEqual(await cancelled.json(),{cancelled:true,revision})
  assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  issued=await issue();assert.equal((await edit(object,{...issued.command,proof:'0'.repeat(64)})).status,422);await assertSame(before)
  issued=await issue();assert.equal((await edit(object,{...issued.command,distance:data.distance*.5})).status,422);await assertSame(before)
  issued=await issue();await s.state('Unrelated');assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  if(i===1){
   issued=await issue()
   const peer=await s.post('/api/preview-collapse',{object,revision,sequence:++sequence,collapse:{mode:'v',ids:[0,1,2]}})
   assert.equal(peer.status,200,await peer.clone().text())
   assert.equal((await edit(object,issued.command)).status,422);await assertSame(before)
  }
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
  assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision);assert.deepEqual(result.mesh.count,[count[0]+1,count[1]+1,0])
  const product=result.extrudeVertex
  for(const field of ['kind','sourceIds','axis','distance','before','after','vertices','edges','outerMap','newVertex','newCo','newEdge','selected','selectedDomains'])assert.deepEqual(product[field],issued.p[field],field)
  const expected=oracle.states[i].rows[object]
  assert.deepEqual(result.selected,expected.selectedVertices)
  assert.deepEqual(product.selectedDomains,{v:expected.selectedVertices,e:expected.selectedEdges,f:expected.selectedFaces})
  versions.push(await s.down());await fs.writeFile(actual,versions.at(-1));assert.match(native('check',[oraclePath,String(i)],[actual]),/MESH46_NATIVE_ORACLE_ARCHIVE_PASS/)
  assert.equal((await edit(object,issued.command)).status,422);assert.deepEqual(await s.down(),versions.at(-1))
 }
 for(let i=versions.length-2;i>=0;i--){
  const r=await edit('Single Point',{},revision,'undo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await s.down(),versions[i])
  assert.equal((await edit(used[i].object,used[i].data)).status,422);assert.deepEqual(await s.down(),versions[i])
 }
 for(let i=1;i<versions.length;i++){
  const r=await edit('Single Point',{},revision,'redo');assert.equal(r.status,200,await r.clone().text());revision++;assert.deepEqual(await s.down(),versions[i])
 }
 assert.deepEqual(await fs.readFile(source),original);await stop()
 await t.test('explicit kill-switch separate archive refuses native preview/confirm/cancel and never advertises scope',async()=>{
  const x=await launch(false),before=await x.stamp(),object='Single Point',revision=x.init.revision,sequence=1,proof='a'.repeat(64)
  assert.equal(x.init.extrudeVertexEnabled,undefined);assert.equal(x.init.mesh.extrudeVertexBlock,undefined);assert.equal(x.init.mesh.extrudeVertexCandidates,undefined)
  assert.equal(x.init.subdivideWireEnabled,true);assert.equal(x.init.collapseWireEnabled,true);assert.equal(x.init.deleteEdgeLoopEnabled,true)
  for(const [route,body]of [['/api/preview-extrude-vertex',{object,revision,sequence,extrudeVertex:base}],
   ['/api/edit',{op:'extrude_vertex_wire',object,revision,data:{...base,confirm:true,sequence,proof}}],
   ['/api/cancel-extrude-vertex',{object,revision,sequence,proof}]]){
   const r=await x.post(route,body);assert.equal(r.status,422);assert.match(await r.text(),/已禁用/);assert.deepEqual(await x.stamp(),before)
  }
  await stop()
 })
 assert.deepEqual(await fs.readFile(source),original)
})
