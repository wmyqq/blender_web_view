import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {activeSnapOp,activeSnapTarget,validateActiveSnapPreflight,validateActiveSnapCommit} from '../../../src/modules/snap-to-active/active-snap-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/modules/snap-to-active/native-fixture.py')
const peerFixture=path.join(root,'test/modules/snap-keep-offset/keep-offset-peer-fixture.py')
const gate=process.env.MODELER_RUN_DRAFT_OBJECT_ACTIVE_SNAP==='1'
const pre='/api/preflight-objects-to-active',cancel='/api/cancel-objects-to-active'

async function runtime(t){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core19-http-')),bin=process.env.BLENDER_BIN||'blender'
 const blender=/[\\/]/.test(bin)?path.resolve(bin):bin, config=path.join(tmp,'config')
 const native=(mode,args=[],files=[],script=fixture)=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...files,'--python',script,'--',mode,...args],{encoding:'utf8',timeout:45000,env:{...process.env,BLENDER_USER_CONFIG:config}})
 let child,closed,serial=0
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 const read=async(bytes,tag='readback')=>{
  const file=path.join(tmp,tag+'.blend'),out=path.join(tmp,tag+'.json')
  await fs.writeFile(file,bytes);native('read',[out],[file]);return JSON.parse(await fs.readFile(out,'utf8'))
 }
 async function launch(source,enabled='on',project=root,extraEnv={},testImport=null){
  const archive=path.join(tmp,'archive-'+(++serial)),env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,BLENDER_USER_CONFIG:config,PORT:'0',...extraEnv}
  delete env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP;delete env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP
  delete env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET;delete env.MODELER_DISABLE_OBJECT_KEEP_OFFSET
  delete env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP;delete env.MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1')env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET='1'
  if(enabled==='on'||enabled==='kill')env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP='1'
  if(enabled==='kill')env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP='1'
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
const selection=(objects,active='C')=>({target:activeSnapTarget,objects,active})
const request=(s,objects,sequence,active='C',revision=s.init.revision)=>({object:active,revision,sequence,selection:selection(objects,active)})
const confirm=(s,r,p)=>s.post('/api/edit',{op:activeSnapOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof:p.proof,confirm:true}})
const cancelBody=(r,p)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof:p.proof})
async function issue(s,r){
 const response=await s.post(pre,r),p=await response.json();assert.equal(response.status,200,JSON.stringify(p).slice(0,1024))
 const verified=validateActiveSnapPreflight(p,r);assert.ok(verified,'preflight contract invalid')
 return {p,plan:verified.plan,r}
}
const reject=async(p,status)=>{const r=await p;assert.equal(r.status,status,(await r.clone().text()).slice(0,500))}
test('CORE19 gated actual native oracle and HTTP receipt, ordered f32, 64 cap, saved selection; no-write proof/cancel/gate cases', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t),variants=['basic','pivot-MEDIAN_POINT','pivot-BOUNDING_BOX_CENTER','pivot-INDIVIDUAL_ORIGINS','pivot-ACTIVE_ELEMENT','pivot-CURSOR','fractional','mixed','64','saved-selection']
 let basicOracle=null
 for(const variant of variants){
  const source=path.join(rt.tmp,variant+'.blend');rt.native('create',[variant,source])
  const sourceBytes=await fs.readFile(source),s=await rt.launch(source)
  assert.equal(s.init.objectActiveSnapEnabled,true)
  const before=await s.stamp(),base=await rt.read(before.bytes,variant+'-base')
  const names=variant==='64'?base.originalBaseOrder.filter(n=>base.objects[n].selected).reverse():['C','B','A']
  const active='C',r=request(s,names,1,active)
  assert.equal(s.init.objectActiveSnapContext.block,null)
  assert.equal(s.init.objectActiveSnapContext.pivot,base.pivot)
  assert.ok(s.init.objects.filter(o=>names.includes(o.name)).every(o=>o.activeSnap?.block===null))
  let oracle
  if(variant==='saved-selection'){
   assert.ok(basicOracle);oracle=structuredClone(basicOracle);oracle.active=base.active
   for(const [n,o] of Object.entries(oracle.objects))o.selected=base.objects[n].selected
  }else{
   const input=path.join(rt.tmp,variant+'-input.blend'),expected=path.join(rt.tmp,variant+'-oracle.blend')
   await fs.writeFile(input,before.bytes);const output=rt.native('native',[expected],[input]);assert.match(output,/VIEW_3D\/WINDOW snap_selected_to_active FINISHED/)
   oracle=await rt.read(await fs.readFile(expected),variant+'-expected')
   if(variant==='basic')basicOracle=oracle
  }
  if(variant==='basic'){
   await reject(s.post(pre,{...r,revision:r.revision+1}),409)
   for(const bad of [{...r,sequence:0},{...r,object:'D'},{...r,selection:selection(['A','A','C'])},
    {...r,selection:selection(['C'])},{...r,selection:{...r.selection,position:[0,0,0]}}])await reject(s.post(pre,bad),400)
   await reject(s.post(pre,r,{...s.headers,Origin:'http://invalid.example'}),403)
   await reject(s.post(pre,r,{...s.headers,'X-Modeler-Token':'bad'}),403)
   await reject(confirm(s,r,{proof:'0'.repeat(64)}),422)
   assert.deepEqual(await s.stamp(),before)
   const one=await issue(s,r),two=await issue(s,{...r,sequence:2})
   assert.deepEqual(await(await s.post(cancel,cancelBody(r,one.p))).json(),{cancelled:false,revision:r.revision})
   assert.deepEqual(await(await s.post(cancel,cancelBody(two.r,two.p))).json(),{cancelled:true,revision:r.revision})
   await reject(confirm(s,two.r,two.p),422)
   const old=await issue(s,{...r,sequence:3});await s.state('D');await reject(confirm(s,old.r,old.p),422)
   const forged=await issue(s,{...r,sequence:4});await reject(confirm(s,{...forged.r,selection:selection([...names].reverse())},forged.p),422)
   const badToken=await issue(s,{...r,sequence:5});await reject(confirm(s,badToken.r,{proof:'a'.repeat(64)}),422)
   const wrongAnchor=await issue(s,{...r,sequence:6})
   await reject(confirm(s,{...wrongAnchor.r,object:'B',selection:selection(names,'B')},wrongAnchor.p),422)
   assert.deepEqual(await s.stamp(),before)
  }
  if(variant==='64')await reject(s.post(pre,{...r,selection:selection([...names,'D'])}),400)
  const issued=await issue(s,{...r,sequence:10})
  assert.deepEqual(issued.plan.nativeOrder,base.originalBaseOrder.filter(n=>names.includes(n)))
  assert.deepEqual(issued.plan.archivedSelection,{active:base.active,selected:base.originalBaseOrder.filter(n=>base.objects[n].selected)})
  assert.deepEqual(issued.plan.changed,issued.plan.nativeOrder.filter(n=>base.objects[n].location.some((v,i)=>v!==oracle.objects[n].location[i])))
  assert.deepEqual(issued.plan.anchorBits,base.objects.C.locationBits)
  assert.notDeepEqual(issued.plan.anchor,issued.plan.cursor)
  assert.ok(!issued.plan.changed.includes('C'))
  const anchorMember=issued.plan.members.find(m=>m.object==='C')
  assert.deepEqual(anchorMember.beforeBits,anchorMember.afterBits)
  assert.deepEqual(anchorMember.matrixBeforeBits,anchorMember.matrixAfterBits)
  assert.deepEqual(oracle.objects.C.matrixBits,base.objects.C.matrixBits)
  if(variant==='basic'||variant==='mixed')assert.ok(issued.plan.members.every(m=>m.after.every((v,i)=>v===issued.plan.anchor[i])))
  if(variant==='mixed')assert.ok(!issued.plan.changed.includes('B'))
  if(variant==='fractional'){assert.equal(issued.plan.members.find(m=>m.object==='A').afterBits[0],'00004039');assert.equal(issued.plan.anchorBits[0],'62be3c39')}
  for(const m of issued.plan.members){
   assert.deepEqual(m.beforeBits,base.objects[m.object].locationBits)
   assert.deepEqual(m.afterBits,oracle.objects[m.object].locationBits)
  }
  await s.state(active);await s.req('/api/version');assert.deepEqual(await s.stamp(),before)
  const result=await confirm(s,issued.r,issued.p),v=await result.json();assert.equal(result.status,200,JSON.stringify(v).slice(0,1024))
  assert.ok(validateActiveSnapCommit(v,issued.plan,r.revision))
  if(variant==='64')assert.ok(v.context.length<64)
  if(variant==='saved-selection')assert.notDeepEqual(v.objectSelection.selected,names)
  const after=await s.stamp(),actual=await rt.read(after.bytes,variant+'-actual')
  assert.deepEqual(actual,oracle,variant+' real independent native archive')
  await reject(confirm(s,issued.r,issued.p),409)
  if(variant!=='fractional')await reject(s.post(pre,{...r,revision:v.revision,sequence:11}),422) // true no-op after exact arrival
  assert.deepEqual(await s.stamp(),after)
  await reject(s.post('/api/edit',{op:'undo',object:active,revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
  await reject(s.post('/api/edit',{op:'redo',object:active,revision:v.revision+1,data:{}}),200);assert.deepEqual(await s.down(),after.bytes)
  assert.deepEqual(await fs.readFile(source),sourceBytes)
  await rt.stop();t.diagnostic(variant+' native archive exact')
 }
 // Native source normalization / subnormal diagnostics. Never claim an
 // unproved signed-zero case a positive merely from numeric equality.
 for(const variant of ['signed-zero-anchor','signed-zero-member','subnormal']){
  const source=path.join(rt.tmp,variant+'.blend');rt.native('create',[variant,source])
  const s=await rt.launch(source),before=await s.stamp(),base=await rt.read(before.bytes,variant+'-base')
  const input=path.join(rt.tmp,variant+'-input.blend'),expected=path.join(rt.tmp,variant+'-native.blend')
  await fs.writeFile(input,before.bytes);assert.match(rt.native('native',[expected],[input]),/VIEW_3D\/WINDOW snap_selected_to_active FINISHED/)
  const oracle=await rt.read(await fs.readFile(expected),variant+'-oracle'),r=request(s,['C','B','A'],1)
  const obj=base.objects[variant==='signed-zero-member'?'B':'C']
  if(variant!=='subnormal')assert.equal(obj.locationBits[0],'00000080','source signed zero not preserved')
  else if(obj.location[0]===0){
   // Runtime may normalize denormal before the archive is saved. This is
   // a blocked source witness, NOT proof of a subnormal endpoint refusal.
   assert.deepEqual(await s.stamp(),before);await rt.stop()
   t.diagnostic('subnormal normalized before archive; no supported source to preflight')
   continue
  }else assert.ok(Math.abs(obj.location[0])<2**-126,'unexpected source subnormal')

  if(variant==='signed-zero-member'&&obj.worldPositionBits[0]===obj.locationBits[0]){
   const issued=await issue(s,r),res=await confirm(s,r,issued.p),v=await res.json()
   assert.equal(res.status,200,JSON.stringify(v).slice(0,500));assert.ok(validateActiveSnapCommit(v,issued.plan,r.revision))
   assert.deepEqual(await rt.read(await s.down(),variant+'-actual'),oracle)
   await reject(s.post('/api/edit',{op:'undo',object:'C',revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
   t.diagnostic(variant+' exact native archive')
  }else{
   const refusal=await s.post(pre,r);assert.equal(refusal.status,422)
   const reason=await refusal.text()
   if(variant==='subnormal')assert.match(reason,/Subnormal|Evaluated origin differs/)
   else if(variant==='signed-zero-anchor')assert.match(reason,/Evaluated origin differs|Active anchor signed-zero normalization/)
   else assert.match(reason,/Evaluated origin differs/)
   assert.deepEqual(await s.stamp(),before)
   t.diagnostic(variant+' exact preflight refusal')
  }
  await rt.stop()
 }
 const src=path.join(rt.tmp,'basic.blend')
 for(const gateMode of ['off','kill']){
  const s=await rt.launch(src,gateMode,root,gateMode==='kill'?{MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1'}:{}),before=await s.stamp(),r=request(s,['C','B','A'],1)
  assert.equal(s.init.objectActiveSnapEnabled,undefined);assert.equal(s.init.objectActiveSnapContext,undefined)
  assert.ok(s.init.objects.every(o=>!Object.hasOwn(o,'activeSnap')))
  await reject(s.post(pre,r),422);await reject(confirm(s,r,{proof:'0'.repeat(64)}),422);await reject(s.post(cancel,cancelBody(r,{proof:'0'.repeat(64)})),422)
  assert.deepEqual(await s.stamp(),before)
  if(gateMode==='kill'){
   assert.equal(s.init.objectKeepOffsetEnabled,true)
   const peer=await s.post('/api/preflight-objects-to-cursor-keep-offset',{object:'C',revision:r.revision,sequence:2,selection:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['C','B','A'],active:'C'}})
   assert.equal(peer.status,200,await peer.clone().text());const proof=(await peer.json()).proof
   assert.deepEqual(await(await s.post('/api/cancel-objects-to-cursor-keep-offset',{object:'C',revision:r.revision,sequence:2,proof})).json(),{cancelled:true,revision:r.revision})
   assert.equal(s.init.objectIndividualSnapEnabled,true)
   const peer2=await s.post('/api/preflight-objects-to-cursor-individual',{object:'C',revision:r.revision,sequence:3,selection:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['C','B','A'],active:'C'}})
   assert.equal(peer2.status,200,await peer2.clone().text());const proof2=(await peer2.json()).proof
   assert.deepEqual(await(await s.post('/api/cancel-objects-to-cursor-individual',{object:'C',revision:r.revision,sequence:3,proof:proof2})).json(),{cancelled:true,revision:r.revision})
   assert.deepEqual(await s.stamp(),before)
  }
  // Previous position-only legacy command is independent of new gate.
  const old=await s.post('/api/edit',{op:'objects_to_cursor',object:'C',revision:r.revision,data:{objects:['C','B','A']}})
  assert.equal(old.status,200,await old.clone().text());assert.equal((await old.json()).objectActiveSnap,undefined)
  await rt.stop()
 }
 for(const variant of ['noop','lock','parent','child','constraint','incoming','driver','hidden','unselectable','shared','modifier','custom-normals','unknown-int2','delta','camera','instance','negative-scale','singular','shape-key','animation','multi-collection','another-scene','use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']){
  const source=path.join(rt.tmp,'negative-'+variant+'.blend');rt.native('create',[variant,source]);const s=await rt.launch(source)
  const before=await s.stamp();await reject(s.post(pre,request(s,['C','B','A'],1)),422);assert.deepEqual(await s.stamp(),before);await rt.stop()
 }
 const srcUnselected=path.join(rt.tmp,'anchor-unselected.blend');rt.native('create',['anchor-unselected',srcUnselected])
 const unselected=await rt.launch(srcUnselected),unselectedBefore=await unselected.stamp(),u=request(unselected,['A','B'],1,'C')
 await reject(unselected.post(pre,u),400);assert.deepEqual(await unselected.stamp(),unselectedBefore)
 await rt.stop()

})

test('CORE19 gated eighth peer native directed late cancel, stale direct commit, ordinary preflight and legacy preview retirement', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'eight-peer.blend')
 rt.native('create',[source],[],peerFixture);const s=await rt.launch(source,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1'})
 const initial=await s.stamp(),bare=(await s.state('Bare Wires')).mesh,ring=(await s.state('Ring Peer')).mesh
 const edge=bare.subdivideWireCandidates[0],isolated=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 const peers=[
  {op:'collapse_wire',route:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[edge]}},
  {op:'delete_edge_loop',route:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true}},
  {op:'subdivide_wire',route:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[edge],cuts:1,smoothness:0}},
  {op:'extrude_vertex_wire',route:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[isolated],axis:'X',distance:1.25}},
  {op:'delete_mesh_object_preserve_material',route:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete',field:'selection',object:'Exclusive Donor',data:{mode:'OBJECT',selected:['Exclusive Donor']}},
  {op:'objects_to_cursor_individual',route:'/api/preflight-objects-to-cursor-individual',cancel:'/api/cancel-objects-to-cursor-individual',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_keep_offset',route:'/api/preflight-objects-to-cursor-keep-offset',cancel:'/api/cancel-objects-to-cursor-keep-offset',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['Keep B','Keep A'],active:'Keep B'}}
 ]
 const own={op:activeSnapOp,route:pre,cancel,field:'selection',object:'Keep B',data:selection(['Keep B','Keep A'],'Keep B')}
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
 const passive=await open(own);await s.state(own.object);await s.req('/api/version');await s.down();await close(passive,true);assert.deepEqual(await s.stamp(),initial)
 const fresh=await open(own),r=await commit(fresh),v=await r.json();assert.equal(r.status,200,JSON.stringify(v).slice(0,500))
 const parsed=validateActiveSnapPreflight(fresh.p,{object:own.object,revision:rev,sequence:fresh.p.sequence,selection:own.data})
 assert.ok(parsed&&validateActiveSnapCommit(v,parsed.plan,rev))
 await reject(s.post('/api/edit',{op:'undo',object:own.object,revision:rev+1,data:{}}),200);assert.deepEqual(await s.down(),initial.bytes)
 t.diagnostic('14 directed cancel and 14 stale commit pairs incl same-group CORE17/18 and CORE19')
})

test('CORE19 actual native post-apply failure and post-save corrupted receipt roll back archive and live peer state', {timeout:180000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'fault-source.blend');rt.native('create',['basic',source])
 const project=path.join(rt.tmp,'fault-project');await fs.mkdir(project);await fs.cp(path.join(root,'server'),path.join(project,'server'),{recursive:true})
 await fs.symlink(path.join(root,'dist'),path.join(project,'dist'),'dir');await fs.symlink(path.join(root,'src'),path.join(project,'src'),'dir')
 const worker=path.join(project,'server/worker.py');let code=await fs.readFile(worker,'utf8')
 const marker="        result=active_snap_commit(bpy.context,bpy.data,p.get('object'),data,bpy.app.version,os.environ,snapshot)\n        save(p['output'])"
 assert.equal(code.split(marker).length,2,'exact production commit insertion witness required')
 const fault=path.join(rt.tmp,'before-save-fault'),badReply=path.join(rt.tmp,'after-save-fault')
 code=code.replace(marker,"        result=active_snap_commit(bpy.context,bpy.data,p.get('object'),data,bpy.app.version,os.environ,snapshot)\n"+
  "        if os.path.exists(os.environ['TEST_CORE19_BEFORE_SAVE']):\n            os.unlink(os.environ['TEST_CORE19_BEFORE_SAVE'])\n            raise ValueError('TEST ONLY: native apply completed before save')\n        save(p['output'])")
 const reply="        answer = {\"id\": req['id'], \"ok\": True, \"payload\": execute(req)}"
 assert.equal(code.split(reply).length,2,'exact worker reply insertion witness')
 code=code.replace(reply,reply+"\n        if req.get('op')=='objects_to_active' and os.path.exists(os.environ['TEST_CORE19_AFTER_SAVE']):\n"+
  "            os.unlink(os.environ['TEST_CORE19_AFTER_SAVE'])\n            receipt=answer['payload']['objectActiveSnap']\n            receipt['anchorBits'][0]='00000000' if receipt['anchorBits'][0]!='00000000' else '0000803f'")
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
  writeFileSync(process.env.TEST_CORE19_WORKER_PID,String(child.pid))
 return child
}
syncBuiltinESMExports()
`)
 const s=await rt.launch(source,'on',project,{TEST_CORE19_BEFORE_SAVE:fault,TEST_CORE19_AFTER_SAVE:badReply,TEST_CORE19_WORKER_PID:pidFile},observeFile)
 const before=await s.stamp(),base=await rt.read(before.bytes,'fault-before')
 let sequence=0
 for(const markerFile of [fault,badReply]){
  const r=request(s,['C','B','A'],++sequence),issued=await issue(s,r)
  await fs.writeFile(markerFile,'one-shot')
  await reject(confirm(s,r,issued.p),422)
  await assert.rejects(fs.access(markerFile)) // fault actually consumed
  const other=await s.state('D');assert.deepEqual(other.mesh.matrix,base.objects.D.matrix)
  const uncached=await s.state('A');assert.deepEqual(uncached.mesh.matrix,base.objects.A.matrix)
  assert.deepEqual(uncached.transformPivot.cursorWorld,base.cursor.location)
  assert.deepEqual(await s.stamp(),before)
 }
 // Same entry/revision after an actual worker generation replacement must
 // not inherit the older exact proof. Passive material-library read boots the
 // worker without a browser active-object focus change.
 const old=request(s,['C','B','A'],++sequence),stale=await issue(s,old)
 const pid=Number(await fs.readFile(pidFile,'utf8'));assert.ok(Number.isSafeInteger(pid)&&pid>1)
 process.kill(pid,'SIGKILL')
 const ended=Date.now()+10000
 while(true){try{process.kill(pid,0)}catch(e){assert.equal(e.code,'ESRCH');break}
  if(Date.now()>ended)assert.fail('Synthetic worker did not exit');await new Promise(r=>setTimeout(r,25))
 }
 const read=await s.req('/api/material-library?object=C&revision='+old.revision+'&q=',{headers:s.headers})
 assert.equal(read.status,200,await read.clone().text())
 assert.notEqual(Number(await fs.readFile(pidFile,'utf8')),pid)
 await reject(confirm(s,old,stale.p),422);assert.deepEqual(await s.stamp(),before)
 const r=request(s,['C','B','A'],++sequence),issued=await issue(s,r),res=await confirm(s,r,issued.p),v=await res.json()
 assert.equal(res.status,200,JSON.stringify(v).slice(0,500));assert.ok(validateActiveSnapCommit(v,issued.plan,r.revision))
 await reject(s.post('/api/edit',{op:'undo',object:'C',revision:r.revision+1,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
})
