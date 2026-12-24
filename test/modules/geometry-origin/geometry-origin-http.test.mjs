import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {geometryOriginOp,geometryOriginTarget,validateGeometryOriginPreflight,validateGeometryOriginCommit} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/modules/geometry-origin/native-fixture.py')
const ownershipFixture=path.join(root,'test/modules/geometry-origin/ownership-fixture.py')
const peerFixture=path.join(root,'test/modules/snap-keep-offset/keep-offset-peer-fixture.py')
const gate=process.env.MODELER_RUN_DRAFT_GEOMETRY_ORIGIN==='1'
const pre='/api/preflight-geometry-to-origin',cancel='/api/cancel-geometry-to-origin'

async function runtime(t){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core20-http-')),bin=process.env.BLENDER_BIN||'blender'
 const blender=/[\\/]/.test(bin)?path.resolve(bin):bin, config=path.join(tmp,'config')
 const native=(mode,args=[],files=[],script=fixture)=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...files,'--python',script,'--',mode,...args],{encoding:'utf8',timeout:45000,env:{...process.env,BLENDER_USER_CONFIG:config}})
 let child,closed,serial=0
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 const read=async(bytes,tag='readback',script=fixture)=>{
  const file=path.join(tmp,tag+'.blend'),out=path.join(tmp,tag+'.json')
  await fs.writeFile(file,bytes);native('read',[out],[file],script);return JSON.parse(await fs.readFile(out,'utf8'))
 }
 async function launch(source,enabled='on',project=root,extraEnv={},testImport=null){
  const archive=path.join(tmp,'archive-'+(++serial)),env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,BLENDER_USER_CONFIG:config,PORT:'0',...extraEnv}
  delete env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN;delete env.MODELER_DISABLE_GEOMETRY_ORIGIN
  delete env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET;delete env.MODELER_DISABLE_OBJECT_KEEP_OFFSET
  delete env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP;delete env.MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP
  delete env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP;delete env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1')env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET='1'
  if(enabled==='on'||enabled==='kill')env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN='1'
  if(enabled==='kill')env.MODELER_DISABLE_GEOMETRY_ORIGIN='1'
  child=spawn(process.execPath,[...(testImport?['--import',testImport]:[]),'server/index.mjs'],{cwd:project,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),60000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(40000)})
  const state=async n=>(await req('/api/state'+(n?'?object='+encodeURIComponent(n):''))).json()
  const init=await state(),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(route,data,h=headers)=>req(route,{method:'POST',headers:h,body:JSON.stringify(data)})
  return {archive,init,state,headers,req,down,stamp,post}
 }
 return {tmp,native,read,launch,stop}
}
const selection=object=>({target:geometryOriginTarget,object})
const request=(s,object,sequence,revision=s.init.revision)=>({object,revision,sequence,selection:selection(object)})
const confirm=(s,r,p)=>s.post('/api/edit',{op:geometryOriginOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof:p.proof,confirm:true}})
const cancelBody=(r,p)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof:p.proof})
async function issue(s,r){
 const response=await s.post(pre,r),p=await response.json();assert.equal(response.status,200,JSON.stringify(p).slice(0,1024))
 const verified=validateGeometryOriginPreflight(p,r);assert.ok(verified,'preflight contract invalid')
 return {p,plan:verified.plan,r}
}
const reject=async(p,status)=>{const r=await p;assert.equal(r.status,status,(await r.clone().text()).slice(0,500))}
test('CORE20 gated true native operator default/explicit archive oracle, raw singleton proof and ownership refusal', {timeout:900000,skip:!gate},async t=>{
 const rt=await runtime(t),variants=['median','bounds','active','individual','cursor-pivot','loose-hidden','cancel-abc','cancel-acb','1024','coincident','saved-selection','shared-material']
 let medianOracle=null
 for(const variant of variants){
  const source=path.join(rt.tmp,variant+'.blend')
  rt.native('create',[variant,source],[],variant==='shared-material'?ownershipFixture:fixture)
  const sourceBytes=await fs.readFile(source),s=await rt.launch(source)
  assert.equal(s.init.geometryOriginEnabled,true)
  const before=await s.stamp(),base=await rt.read(before.bytes,variant+'-base')
  const active='A',r=request(s,active,1),state=await s.state(active)
  assert.equal(state.geometryOriginContext.block,null)
  assert.equal(state.geometryOriginContext.pivot,base.pivot)
  assert.equal(state.mesh.geometryOrigin.block,null,state.mesh.geometryOrigin.block)
  assert.equal(state.mesh.geometryOrigin.actionBlock,null,state.mesh.geometryOrigin.actionBlock)
  let oracle,oracleBytes
  if(variant==='saved-selection'){
   assert.ok(medianOracle);oracle=structuredClone(medianOracle)
   oracle.active=base.active
   for(const [n,o] of Object.entries(oracle.objects))o.selected=base.objects[n].selected
  }else{
   const input=path.join(rt.tmp,variant+'-input.blend'),out=path.join(rt.tmp,variant+'-oracle.blend'),explicit=path.join(rt.tmp,variant+'-explicit.blend')
   await fs.writeFile(input,before.bytes)
   assert.match(rt.native('native',[out],[input]),/OBJECT\/scene editable FINISHED/)
   assert.match(rt.native('native',[explicit,variant==='bounds'?'BOUNDS':'MEDIAN'],[input]),/OBJECT\/scene editable FINISHED/)
   oracleBytes=await fs.readFile(out);oracle=await rt.read(oracleBytes,variant+'-expected')
   assert.deepEqual(await rt.read(await fs.readFile(explicit),variant+'-explicit-read'),oracle)
   if(variant==='median')medianOracle=oracle
  }
  if(variant==='median'){
   await reject(s.post(pre,{...r,revision:r.revision+1}),409)
   for(const bad of [{...r,sequence:0},{...r,object:'D'},{...r,selection:{...r.selection,target:'ORIGIN_GEOMETRY'}},
    {...r,selection:{...r.selection,objects:['A','D']}},{...r,selection:{...r.selection,center:[0,0,0]}}])await reject(s.post(pre,bad),400)
   await reject(s.post(pre,r,{...s.headers,Origin:'http://invalid.example'}),403);await reject(s.post(pre,r,{...s.headers,'X-Modeler-Token':'bad'}),403)
   await reject(confirm(s,r,{proof:'0'.repeat(64)}),422);assert.deepEqual(await s.stamp(),before)
   const one=await issue(s,r),two=await issue(s,{...r,sequence:2})
   assert.deepEqual(await(await s.post(cancel,cancelBody(r,one.p))).json(),{cancelled:false,revision:r.revision})
   assert.deepEqual(await(await s.post(cancel,cancelBody(two.r,two.p))).json(),{cancelled:true,revision:r.revision})
   await reject(confirm(s,two.r,two.p),422)
   const old=await issue(s,{...r,sequence:3});await s.state('D');await reject(confirm(s,old.r,old.p),422)
   const forged=await issue(s,{...r,sequence:4});await reject(confirm(s,{...forged.r,object:'D',selection:selection('D')},forged.p),422)
   const wrong=await issue(s,{...r,sequence:5});await reject(confirm(s,wrong.r,{proof:'a'.repeat(64)}),422)
   assert.deepEqual(await s.stamp(),before)
  }
  const issued=await issue(s,{...r,sequence:10}),plan=issued.plan
  assert.deepEqual(plan.archivedSelection,{active:base.active,selected:base.baseOrder.filter(n=>base.objects[n].selected)})
  assert.deepEqual(plan.positionsBeforeBits,base.mesh[base.objects.A.mesh].vertexBits)
  assert.deepEqual(plan.positionsAfterBits,oracle.mesh[base.objects.A.mesh].vertexBits)
  assert.deepEqual(plan.transform.matrixBits,base.objects.A.matrixBits)
  assert.deepEqual(oracle.objects.A.matrixBits,base.objects.A.matrixBits)
  assert.deepEqual(plan.transform.originBits,base.objects.A.locationBits)
  assert.deepEqual(oracle.objects.A.locationBits,base.objects.A.locationBits)
  assert.equal(plan.centerMode,variant==='bounds'?'BOUNDS':'MEDIAN')
  if(variant==='median')assert.deepEqual(plan.center,[3,1,.5])
  if(variant==='bounds')assert.deepEqual(plan.center,[4,2,1])
  if(variant==='1024')assert.equal(plan.count[0],1024)
  if(variant==='coincident')assert.equal(plan.count[0],1)
  await s.state(active);await s.req('/api/version');assert.deepEqual(await s.stamp(),before)
  const result=await confirm(s,issued.r,issued.p),v=await result.json();assert.equal(result.status,200,JSON.stringify(v).slice(0,1000))
  assert.ok(validateGeometryOriginCommit(v,plan,r.revision))
  if(variant==='saved-selection')assert.equal(v.objectSelection.active,'D')
  const after=await s.stamp(),actual=await rt.read(after.bytes,variant+'-actual')
  assert.deepEqual(actual,oracle,variant+' genuine native archive reopen')
  if(variant==='median'||variant==='shared-material'){
   const ownBefore=await rt.read(before.bytes,variant+'-own-before',ownershipFixture)
   const ownAfter=await rt.read(after.bytes,variant+'-own-after',ownershipFixture)
   assert.deepEqual(ownAfter,ownBefore)
   assert.deepEqual(await rt.read(oracleBytes,variant+'-own-oracle',ownershipFixture),ownAfter)
  }
  await reject(confirm(s,issued.r,issued.p),409)
  if(['median','bounds','active','individual','cursor-pivot','coincident','saved-selection','shared-material'].includes(variant))
   await reject(s.post(pre,{...r,revision:v.revision,sequence:11}),422)
  assert.deepEqual(await s.stamp(),after)
  await reject(s.post('/api/edit',{op:'undo',object:active,revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
  await reject(s.post('/api/edit',{op:'redo',object:active,revision:v.revision+1,data:{}}),200);assert.deepEqual(await s.down(),after.bytes)
  assert.deepEqual(await fs.readFile(source),sourceBytes);await rt.stop();t.diagnostic(variant+' actual native default + explicit archive exact')
 }
 const src=path.join(rt.tmp,'median.blend')
 for(const gateMode of ['off','kill']){
  const s=await rt.launch(src,gateMode,root,gateMode==='kill'?{MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1',MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP:'1'}:{}),before=await s.stamp(),r=request(s,'A',1)
  assert.equal(s.init.geometryOriginEnabled,undefined);assert.equal(s.init.geometryOriginContext,undefined);assert.equal(s.init.mesh.geometryOrigin,undefined)
  await reject(s.post(pre,r),422);await reject(confirm(s,r,{proof:'0'.repeat(64)}),422);await reject(s.post(cancel,cancelBody(r,{proof:'0'.repeat(64)})),422)
  assert.deepEqual(await s.stamp(),before)
  if(gateMode==='kill'){
   for(const [i,route,target] of [[2,'objects-to-cursor-keep-offset','OBJECT_SELECTION_KEEP_OFFSET'],[3,'objects-to-cursor-individual','OBJECT_SELECTION_TO_CURSOR'],[4,'objects-to-active','OBJECT_SELECTION_TO_ACTIVE']]){
    const peer=await s.post('/api/preflight-'+route,{object:'A',revision:r.revision,sequence:i,selection:{target,objects:['A','D'],active:'A'}})
    assert.equal(peer.status,200,await peer.clone().text());const proof=(await peer.json()).proof
    assert.deepEqual(await(await s.post('/api/cancel-'+route,{object:'A',revision:r.revision,sequence:i,proof})).json(),{cancelled:true,revision:r.revision})
   }
   assert.deepEqual(await s.stamp(),before)
  }
  await reject(s.post('/api/preview-origin-to-cursor',{object:'A',revision:r.revision,sequence:5}),200)
  assert.deepEqual(await s.stamp(),before);await rt.stop()
 }
 for(const variant of ['noop','lock-loc','lock-rot','lock-scale','parent','child','constraint','incoming','driver','shared','hidden-object','unselectable','modifier','custom-normals','shape-key','unknown-int2','delta','quaternion','camera','instance','other-scene','empty-mesh','1025','1026','signed-zero','use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']){
  const source=path.join(rt.tmp,'negative-'+variant+'.blend');rt.native('create',[variant,source]);const s=await rt.launch(source)
  const before=await s.stamp()
  if(variant==='signed-zero'){
   const base=await rt.read(before.bytes,'negative-signed-zero')
   if(base.mesh[base.objects.A.mesh].vertexBits[0][0]!=='00000080'){
    t.diagnostic('signed-zero fixture normalized before archive; no raw source refusal proved');await rt.stop();continue
   }
  }
  await reject(s.post(pre,request(s,'A',1)),422);assert.deepEqual(await s.stamp(),before);await rt.stop()
 }
 for(const variant of ['orphan-mesh','orphan-material','orphan-node','fake-mesh','fake-material','fake-node','object-override','complex-node']){
  const source=path.join(rt.tmp,variant+'.blend');rt.native('create',[variant,source],[],ownershipFixture)
  const s=await rt.launch(source),before=await s.stamp(),own=await rt.read(before.bytes,variant+'-owners',ownershipFixture)
  // complex-node is an embedded material tree, not an unowned standalone
  // node group. Prove the actual reopened A DATA slot still owns the
  // authored unsupported Texture Image node before claiming its refusal.
  let probe
  if(variant==='complex-node'){
   assert.equal(own.slots.A?.[0]?.[0],'DATA')
   const tree=own.materials[own.slots.A[0][1]]?.tree
   assert.equal(tree?.embedded,true,'persistent embedded material tree missing')
   assert.ok(tree.nodeRows.some(n=>n.type==='ShaderNodeTexImage'),'persistent unsupported Texture Image node missing')
   probe=tree
  }else probe=variant.endsWith('mesh')?own.meshes['Unowned Mesh Probe']:variant.endsWith('material')?own.materials['Unowned Material Probe']:variant.endsWith('node')?own.nodes['Unowned Node Probe']:true
  if(variant.startsWith('orphan-')&&!probe){t.diagnostic(variant+' normalized before committed archive; no guard claim');await rt.stop();continue}
  assert.ok(probe,'persistent ownership fixture missing')
  const res=await s.post(pre,request(s,'A',1));assert.equal(res.status,422,await res.clone().text())
  assert.match(await res.text(),/Uncertain|CORE14|Archive/)
  assert.deepEqual(await s.stamp(),before);await rt.stop();t.diagnostic(variant+' exact ownership preflight refusal')
 }
})

test('CORE20 gated ninth peer native directed late cancel, stale direct commit, ordinary preflight and legacy preview retirement', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'nine-peer.blend')
 rt.native('create',[source],[],peerFixture);const s=await rt.launch(source,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1',MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP:'1'})
 const initial=await s.stamp(),bare=(await s.state('Bare Wires')).mesh,ring=(await s.state('Ring Peer')).mesh
 const edge=bare.subdivideWireCandidates[0],isolated=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 const peers=[
  {op:'collapse_wire',route:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[edge]}},
  {op:'delete_edge_loop',route:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true}},
  {op:'subdivide_wire',route:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[edge],cuts:1,smoothness:0}},
  {op:'extrude_vertex_wire',route:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[isolated],axis:'X',distance:1.25}},
  {op:'delete_mesh_object_preserve_material',route:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete',field:'selection',object:'Exclusive Donor',data:{mode:'OBJECT',selected:['Exclusive Donor']}},
  {op:'objects_to_active',route:'/api/preflight-objects-to-active',cancel:'/api/cancel-objects-to-active',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_ACTIVE',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_individual',route:'/api/preflight-objects-to-cursor-individual',cancel:'/api/cancel-objects-to-cursor-individual',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_keep_offset',route:'/api/preflight-objects-to-cursor-keep-offset',cancel:'/api/cancel-objects-to-cursor-keep-offset',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['Keep B','Keep A'],active:'Keep B'}}
 ]
 const own={op:geometryOriginOp,route:pre,cancel,field:'selection',object:'Keep B',data:selection('Keep B')}
 const rev=s.init.revision;let sequence=0
 async function open(spec){
  const r=await s.post(spec.route,{object:spec.object,revision:rev,sequence:++sequence,[spec.field]:spec.data}),p=await r.json()
  assert.equal(r.status,200,spec.op+': '+JSON.stringify(p).slice(0,500));assert.equal(p.sequence,sequence);assert.match(p.proof,/^[0-9a-f]{64}$/)
  return {spec,p}
 }
 async function close(x,expected){const r=await s.post(x.spec.cancel,{object:x.spec.object,revision:rev,sequence:x.p.sequence,proof:x.p.proof});assert.equal(r.status,200);assert.deepEqual(await r.json(),{cancelled:expected,revision:rev})}
 function commit(x){
  const data={...x.spec.data,sequence:x.p.sequence,proof:x.p.proof,confirm:true}
  if(x.spec.op==='delete_mesh_object_preserve_material')Object.assign(data,{material:'Five Peer Material',materialDisposition:'PRESERVE_FAKE_USER'})
  return s.post('/api/edit',{op:x.spec.op,object:x.spec.object,revision:rev,data})
 }
 const pairs=peers.flatMap(p=>[[own,p],[p,own]])
 for(const [a,b] of pairs){const old=await open(a),fresh=await open(b);await close(old,false);await close(fresh,true);assert.deepEqual(await s.stamp(),initial)}
 for(const [a,b] of pairs){const old=await open(a),fresh=await open(b);await reject(commit(old),422);await close(fresh,false);assert.deepEqual(await s.stamp(),initial)}
 const ordinary=await open(own);await reject(s.post('/api/preflight-object-delete',{object:'Ordinary Delete',revision:rev,sequence:++sequence,selection:{mode:'OBJECT',selected:['Ordinary Delete']}}),200);await close(ordinary,false)
 const legacy=await open(own);await reject(s.post('/api/preview-delete',{object:'Ordinary Delete',revision:rev,sequence:++sequence,delete:{mode:'f',ids:[0],kind:'faces'}}),200);await close(legacy,false)
 const legacyOrigin=await open(own);await reject(s.post('/api/preview-origin-to-cursor',{object:own.object,revision:rev,sequence:++sequence}),200);await close(legacyOrigin,false)
 const passive=await open(own);await s.state(own.object);await s.req('/api/version');await s.down();await close(passive,true);assert.deepEqual(await s.stamp(),initial)
 const fresh=await open(own),r=await commit(fresh),v=await r.json();assert.equal(r.status,200,JSON.stringify(v).slice(0,500))
 const parsed=validateGeometryOriginPreflight(fresh.p,{object:own.object,revision:rev,sequence:fresh.p.sequence,selection:own.data})
 assert.ok(parsed&&validateGeometryOriginCommit(v,parsed.plan,rev))
 await reject(s.post('/api/edit',{op:'undo',object:own.object,revision:rev+1,data:{}}),200);assert.deepEqual(await s.down(),initial.bytes)
 t.diagnostic('16 directed cancel and 16 stale commit pairs incl same-group CORE17/18/19 and CORE20')
})

test('CORE20 actual native post-apply failure and post-save corrupted receipt roll back archive and live peer state', {timeout:180000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'fault-source.blend');rt.native('create',['median',source])
 const project=path.join(rt.tmp,'fault-project');await fs.mkdir(project);await fs.cp(path.join(root,'server'),path.join(project,'server'),{recursive:true})
 await fs.symlink(path.join(root,'dist'),path.join(project,'dist'),'dir');await fs.symlink(path.join(root,'src'),path.join(project,'src'),'dir')
 const worker=path.join(project,'server/worker.py');let code=await fs.readFile(worker,'utf8')
 const marker="        result=geometry_origin_commit(bpy.context,bpy.data,p.get('object'),data,bpy.app.version,os.environ,snapshot)\n        save(p['output'])"
 assert.equal(code.split(marker).length,2,'exact production commit insertion witness required')
 const fault=path.join(rt.tmp,'before-save-fault'),badReply=path.join(rt.tmp,'after-save-fault')
 code=code.replace(marker,"        result=geometry_origin_commit(bpy.context,bpy.data,p.get('object'),data,bpy.app.version,os.environ,snapshot)\n"+
  "        if os.path.exists(os.environ['TEST_CORE20_BEFORE_SAVE']):\n            os.unlink(os.environ['TEST_CORE20_BEFORE_SAVE'])\n            raise ValueError('TEST ONLY: native apply completed before save')\n        save(p['output'])")
 const reply="        answer = {\"id\": req['id'], \"ok\": True, \"payload\": execute(req)}"
 assert.equal(code.split(reply).length,2,'exact worker reply insertion witness')
 code=code.replace(reply,reply+"\n        if req.get('op')=='geometry_to_origin' and os.path.exists(os.environ['TEST_CORE20_AFTER_SAVE']):\n"+
  "            os.unlink(os.environ['TEST_CORE20_AFTER_SAVE'])\n            receipt=answer['payload']['objectGeometryOrigin']\n            receipt['positionsAfterBits'][0][0]='00000000' if receipt['positionsAfterBits'][0][0]!='00000000' else '0000803f'")
 await fs.writeFile(worker,code)
 const pidFile=path.join(rt.tmp,'worker-pid'),observeFile=path.join(rt.tmp,'observe-worker.mjs')
 // Test-only observer records own synthetic worker PID, never private archive
 // data or authority. No production hook. Kill only that child process.
 await fs.writeFile(observeFile,`import { createRequire, syncBuiltinESMExports } from 'node:module'
import { writeFileSync } from 'node:fs'
const cp=createRequire(import.meta.url)('node:child_process'),spawn=cp.spawn
cp.spawn=function(command,args,...rest){
 const child=spawn.call(this,command,args,...rest)
 if(Array.isArray(args)&&args.some(a=>typeof a==='string'&&a.endsWith('worker.py')))
  writeFileSync(process.env.TEST_CORE20_WORKER_PID,String(child.pid))
 return child
}
syncBuiltinESMExports()
`)
 const s=await rt.launch(source,'on',project,{TEST_CORE20_BEFORE_SAVE:fault,TEST_CORE20_AFTER_SAVE:badReply,TEST_CORE20_WORKER_PID:pidFile},observeFile)
 const before=await s.stamp(),base=await rt.read(before.bytes,'fault-before')
 let sequence=0
 for(const markerFile of [fault,badReply]){
  const r=request(s,'A',++sequence),issued=await issue(s,r)
  await fs.writeFile(markerFile,'one-shot')
  await reject(confirm(s,r,issued.p),422)
  await assert.rejects(fs.access(markerFile)) // fault actually consumed
  const other=await s.state('D');assert.deepEqual(other.mesh.matrix,base.objects.D.matrix)
  const uncached=await s.state('A');assert.deepEqual(uncached.mesh.matrix,base.objects.A.matrix)
  assert.deepEqual(uncached.mesh.geometryOrigin.positionsBits,base.mesh[base.objects.A.mesh].vertexBits)
  assert.deepEqual(other.mesh.geometryOrigin.positionsBits,base.mesh[base.objects.D.mesh].vertexBits)
  assert.deepEqual(uncached.transformPivot.cursorWorld,base.cursor.location)
  assert.deepEqual(await s.stamp(),before)
 }
 // Same entry/revision after an actual worker generation replacement must
 // not inherit the older exact proof. Passive material-library read boots the
 // worker without a browser active-object focus change.
 const old=request(s,'A',++sequence),stale=await issue(s,old)
 const pid=Number(await fs.readFile(pidFile,'utf8'));assert.ok(Number.isSafeInteger(pid)&&pid>1)
 process.kill(pid,'SIGKILL')
 const ended=Date.now()+10000
 while(true){try{process.kill(pid,0)}catch(e){assert.equal(e.code,'ESRCH');break}
  if(Date.now()>ended)assert.fail('Synthetic worker did not exit');await new Promise(r=>setTimeout(r,25))
 }
 const read=await s.req('/api/material-library?object=A&revision='+old.revision+'&q=',{headers:s.headers})
 assert.equal(read.status,200,await read.clone().text())
 assert.notEqual(Number(await fs.readFile(pidFile,'utf8')),pid)
 await reject(confirm(s,old,stale.p),422);assert.deepEqual(await s.stamp(),before)
 const r=request(s,'A',++sequence),issued=await issue(s,r),res=await confirm(s,r,issued.p),v=await res.json()
 assert.equal(res.status,200,JSON.stringify(v).slice(0,500));assert.ok(validateGeometryOriginCommit(v,issued.plan,r.revision))
 await reject(s.post('/api/edit',{op:'undo',object:'A',revision:r.revision+1,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
})
