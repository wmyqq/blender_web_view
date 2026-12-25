// Gated ACTUAL Blender/HTTP acceptance. Do not run from the pure contract gate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {autoSmoothAngleOp,validateAutoSmoothAngleCommit,validateAutoSmoothAnglePreflight,captureAutoSmoothAnglePublicBefore} from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs'
import {autoSmoothAngleWitness} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/modules/core-22-stock-angle/native-oracle.py')
const peerFixture=path.join(root,'test/modules/snap-keep-offset/keep-offset-peer-fixture.py')
const peerStockFixture=path.join(root,'test/modules/core-22-stock-angle/peer-stock-fixture.py')
const rich='Auto smooth proof',sibling='Archived sibling'
const pre='/api/preflight-object-auto-smooth-angle',cancel='/api/cancel-object-auto-smooth-angle'
const gate=process.env.MODELER_RUN_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE==='1'
const gate43=process.env.MODELER_RUN_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE_43==='1'
async function runtime(t){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core22-http-')),bin=process.env.BLENDER_BIN||'blender'
 const blender=/[\\/]/.test(bin)?path.resolve(bin):bin, config=path.join(tmp,'config')
 const native=(mode,args=[],files=[],script=fixture,binOverride=blender,extraEnv={})=>execFileSync(binOverride,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...files,'--python',script,'--',mode,...args],{encoding:'utf8',timeout:45000,env:{...process.env,BLENDER_USER_CONFIG:config,...extraEnv}})
 let child,closed,serial=0
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 const inspectFile=async(file,tag='readback',script=fixture,binOverride=blender,extraEnv={})=>{
  const out=path.join(tmp,tag+'.json')
  await fs.mkdir(path.dirname(out),{recursive:true})
  native(script===fixture?'inspect':'read',[out],[file],script,binOverride,extraEnv);return JSON.parse(await fs.readFile(out,'utf8'))
 }
 const read=async(bytes,tag='readback',script=fixture,binOverride=blender,extraEnv={})=>{
  const file=path.join(tmp,tag+'.blend')
  await fs.mkdir(path.dirname(file),{recursive:true})
  await fs.writeFile(file,bytes);return inspectFile(file,tag,script,binOverride,extraEnv)
 }
 async function launch(source,enabled='on',project=root,extraEnv={},testImport=null){
  const archive=path.join(tmp,'archive-'+(++serial)),env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,BLENDER_USER_CONFIG:config,PORT:'0',...extraEnv}
  delete env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH;delete env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH
  delete env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE;delete env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE
  delete env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET;delete env.MODELER_DISABLE_OBJECT_KEEP_OFFSET
  delete env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP;delete env.MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP
  delete env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP;delete env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP
  delete env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN;delete env.MODELER_DISABLE_GEOMETRY_ORIGIN
  if(extraEnv.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN==='1')env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1')env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET='1'
  if(enabled!=='both-off')env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH='1'
  if(enabled==='on'||enabled==='kill'||enabled==='base-kill')env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE='1'
  if(enabled==='kill')env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE='1'
  if(enabled==='base-kill')env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH='1'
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
 return {tmp,native,read,inspectFile,launch,stop,blender}
}
const selection=(name,angleDegrees)=>({mode:'OBJECT',selected:[name],angleDegrees})
const request=(name,revision,sequence,angleDegrees)=>({object:name,revision,sequence,selection:selection(name,angleDegrees)})
const confirm=(s,r,p)=>s.post('/api/edit',{op:autoSmoothAngleOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof:p.proof,confirm:true}})
const cancelBody=(r,p)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof:p.proof})
async function reject(p,status){const r=await p;assert.equal(r.status,status,(await r.clone().text()).slice(0,1200))}
async function issue(s,r){
 const response=await s.post(pre,r),p=await response.json()
 assert.equal(response.status,200,JSON.stringify(p).slice(0,1500))
 const verified=validateAutoSmoothAnglePreflight(p,r)
 assert.ok(verified)
 return {p,plan:verified.plan,r}
}
async function committed(s,stamp){
 const h=JSON.parse(stamp.journal),file=path.join(s.archive,h.entries[h.cursor]+'.blend')
 assert.deepEqual(await fs.readFile(file),stamp.bytes)
 return file
}
async function sourceStock(rt,variant='rich'){
 const raw=path.join(rt.tmp,variant+'-raw.blend'),stock=path.join(rt.tmp,variant+'-stock.blend')
 rt.native('create',[variant,raw])
 rt.native('add-stock',[stock],[raw])
 return stock
}
function fixed(report){
 const v=structuredClone(report);delete v.evaluated
 for(const m of v.modifier){delete m.angle;delete m.angleBits}
 delete v.inputs.Angle.value;delete v.inputs.Angle.bits
 if(Object.hasOwn(v.inputs.Angle.storage,'value'))v.inputs.Angle.storage.value='AUTHORIZED_TARGET'
 return v
}
test('CORE22 actual official 5.3.1 existing stock Angle readback; independent direct RNA and fresh archive 30→10→180→10, same-derived Angle, exact undo/redo and refusal', {timeout:450000,skip:!gate},async t=>{
 const rt=await runtime(t),source=await sourceStock(rt),sourceBytes=await fs.readFile(source)
 const s=await rt.launch(source),initial=await s.stamp()
 let before=initial,state=await s.state(rich),sequence=0
 assert.equal(state.version,'5.3.1');assert.equal(state.buildHash,'6dba84d904e6')
 assert.equal(state.objectAutoSmoothAngleEnabled,true)
 assert.equal(state.mesh.objectAutoSmoothAngleStock.block,null,state.mesh.objectAutoSmoothAngleStock.block)
 assert.equal(state.mesh.objectAutoSmooth.canAdd,false)
 assert.equal(state.mesh.objectAutoSmoothStock.angleBits,autoSmoothAngleWitness(30).angleBits)
 const exactBefore=await rt.inspectFile(await committed(s,before),'initial-native')
 assert.equal(exactBefore.inputs.Geometry.type.value,'FALLBACK')
 assert.equal(exactBefore.inputs.Ignore.layerMetadata.value,'')
 for(const value of [30,30.000000001])await reject(s.post(pre,request(rich,state.revision,++sequence,value)),422)
 const r0=request(rich,state.revision,++sequence,10)
 await reject(s.post(pre,r0,{...s.headers,'X-Modeler-Token':'wrong'}),403)
 await reject(s.post(pre,{...r0,selection:{...r0.selection,ignoreSharpness:true}}),400)
 const first=await issue(s,r0),second=await issue(s,{...r0,sequence:++sequence})
 assert.deepEqual(await(await s.post(cancel,cancelBody(first.r,first.p))).json(),{cancelled:false,revision:state.revision})
 assert.deepEqual(await(await s.post(cancel,cancelBody(second.r,second.p))).json(),{cancelled:true,revision:state.revision})
 await reject(confirm(s,second.r,second.p),422)
 const aba=await issue(s,request(rich,state.revision,++sequence,10))
 await s.state(sibling);await s.state(rich)
 await reject(confirm(s,aba.r,aba.p),422)
 assert.deepEqual(await s.stamp(),initial)
 let low,high
 const oracleDir=path.join(rt.tmp,'oracle-same-depth');await fs.mkdir(oracleDir)
 for(const [i,deg] of [10,180,10,0,29.99,30,30.01].entries()){
  state=await s.state(rich);before=await s.stamp()
  const opened=await issue(s,request(rich,state.revision,++sequence,deg))
  const localBefore=captureAutoSmoothAnglePublicBefore(state,opened.plan);assert.ok(localBefore)
  await s.state(rich);await s.req('/api/version');assert.deepEqual(await s.stamp(),before)
  const base=await committed(s,before)
  const oracleFile=path.join(oracleDir,'native-'+i+'.blend'),oracleJSON=path.join(oracleDir,'receipt-'+i+'.json')
  rt.native('direct',[deg,oracleFile,oracleJSON],[base])
  const oracle=await rt.inspectFile(oracleFile,'oracle-'+i)
  const independent=JSON.parse(await fs.readFile(oracleJSON,'utf8'))
  assert.deepEqual(independent.after,oracle);assert.deepEqual(fixed(independent.before),fixed(oracle))
  assert.equal(oracle.inputs.Angle.bits,autoSmoothAngleWitness(deg).angleBits)
  const res=await confirm(s,opened.r,opened.p),v=await res.json()
  assert.equal(res.status,200,JSON.stringify(v).slice(0,1800))
  assert.ok(validateAutoSmoothAngleCommit(v,opened.plan,state.revision,localBefore))
  assert.equal(v.mesh.objectAutoSmooth.canAdd,false)
  assert.equal(v.mesh.evaluated.nativeNormalDigest,oracle.evaluated.cornerNormalsSha256)
  const after=await s.stamp(),file=await committed(s,after)
  const actual=await rt.inspectFile(file,'actual-'+i)
  assert.deepEqual(actual,oracle,'same-depth native saved oracle, including material ownership and raw socket storage')
  assert.deepEqual(await rt.inspectFile(file,'actual-reopen-'+i),actual)
  if(i===0)low=actual.evaluated.cornerNormalsSha256
  if(i===1)high=actual.evaluated.cornerNormalsSha256
  if(i===2)assert.equal(actual.evaluated.cornerNormalsSha256,low)
  if(i===3)assert.equal(actual.evaluated.cornerNormalsSha256,low,'different Angle, equal genuine derived normals')
  await reject(confirm(s,opened.r,opened.p),409)
  await reject(s.post('/api/edit',{op:'undo',object:rich,revision:v.revision,data:{}}),200)
  assert.deepEqual(await s.down(),before.bytes)
  await reject(s.post('/api/edit',{op:'redo',object:rich,revision:v.revision+1,data:{}}),200)
  assert.deepEqual(await s.down(),after.bytes)
 }
 assert.notEqual(low,high);assert.deepEqual(await fs.readFile(source),sourceBytes)
 await rt.stop()
 for(const mode of ['off','kill','base-kill','both-off']){
  const x=await rt.launch(source,mode),state=await x.state(rich),stamp=await x.stamp()
  assert.equal(state.objectAutoSmoothAngleEnabled,undefined)
  const r=request(rich,state.revision,1,10)
  await reject(x.post(pre,r),422);await reject(confirm(x,r,{proof:'0'.repeat(64)}),422);await reject(x.post(cancel,cancelBody(r,{proof:'0'.repeat(64)})),422)
  assert.deepEqual(await x.stamp(),stamp);await rt.stop()
 }
})
// Peer scopes with a stock modifier on Keep B: destructive-preserve and
// add-only/geometry-origin global-scope preflights correctly refuse. Test
// actual accepted peer previews where both predicates can coexist, and the
// rejected preflight's retirement in each incompatible direction/scope.
test('CORE22 eleven-family actual peer retirement, late exact cancellation, stale direct edits and incompatible native scope refusal', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t),plain=path.join(rt.tmp,'peers-plain.blend'),stock=path.join(rt.tmp,'peers-stock.blend')
 rt.native('create',[plain],[],peerFixture);rt.native('add',[stock],[plain],peerStockFixture)
 const flags={MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1',MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP:'1',MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1'}
 let s=await rt.launch(stock,'on',root,flags),rev=s.init.revision,sequence=0,initial=await s.stamp()
 const bare=(await s.state('Bare Wires')).mesh,ring=(await s.state('Ring Peer')).mesh
 const e=bare.subdivideWireCandidates[0],v=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 const peers=[
  {op:'collapse_wire',route:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[e]}},
  {op:'delete_edge_loop',route:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true}},
  {op:'subdivide_wire',route:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[e],cuts:1,smoothness:0}},
  {op:'extrude_vertex_wire',route:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[v],axis:'X',distance:1.25}},
  {op:'delete_mesh_object_preserve_material',route:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete',field:'selection',object:'Exclusive Donor',data:{mode:'OBJECT',selected:['Exclusive Donor']},incompatible:true},
  {op:'geometry_to_origin',route:'/api/preflight-geometry-to-origin',cancel:'/api/cancel-geometry-to-origin',field:'selection',object:'Keep A',data:{target:'GEOMETRY_ORIGIN',object:'Keep A'},incompatible:true},
  {op:'objects_to_active',route:'/api/preflight-objects-to-active',cancel:'/api/cancel-objects-to-active',field:'selection',object:'Keep A',data:{target:'OBJECT_SELECTION_TO_ACTIVE',objects:['Keep A','Ordinary Delete'],active:'Keep A'}},
  {op:'objects_to_cursor_individual',route:'/api/preflight-objects-to-cursor-individual',cancel:'/api/cancel-objects-to-cursor-individual',field:'selection',object:'Keep A',data:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['Keep A','Ordinary Delete'],active:'Keep A'}},
  {op:'objects_to_cursor_keep_offset',route:'/api/preflight-objects-to-cursor-keep-offset',cancel:'/api/cancel-objects-to-cursor-keep-offset',field:'selection',object:'Keep A',data:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['Keep A','Ordinary Delete'],active:'Keep A'}},
  {op:'object_auto_smooth',route:'/api/preflight-object-auto-smooth',cancel:'/api/cancel-object-auto-smooth',field:'selection',object:'Keep A',data:selection('Keep A',10),incompatible:true}
 ]
 const own={op:autoSmoothAngleOp,route:pre,cancel,field:'selection',object:'Keep B',data:selection('Keep B',10)}
 async function open(spec,status=200){
  const r=await s.post(spec.route,{object:spec.object,revision:rev,sequence:++sequence,[spec.field]:spec.data}),p=await r.json()
  assert.equal(r.status,status,spec.op+': '+JSON.stringify(p).slice(0,500))
  if(status===200){assert.equal(p.sequence,sequence);assert.match(p.proof,/^[a-f0-9]{64}$/)}
  return {spec,p}
 }
 async function close(x,value){
  const r=await s.post(x.spec.cancel,{object:x.spec.object,revision:rev,sequence:x.p.sequence,proof:x.p.proof})
  assert.equal(r.status,200);assert.deepEqual(await r.json(),{cancelled:value,revision:rev})
 }
 function edit(x){
  const data={...x.spec.data,sequence:x.p.sequence,proof:x.p.proof,confirm:true}
  if(x.spec.op==='delete_mesh_object_preserve_material')Object.assign(data,{material:'Five Peer Material',materialDisposition:'PRESERVE_FAKE_USER'})
  return s.post('/api/edit',{op:x.spec.op,object:x.spec.object,revision:rev,data})
 }
 for(const peer of peers){
  if(peer.incompatible){
   const old=await open(own);await open(peer,422);await close(old,false);await reject(edit(old),422)
  }else{
   for(const [a,b] of [[own,peer],[peer,own]]){
    const old=await open(a),fresh=await open(b);await close(old,false);await close(fresh,true)
    const old2=await open(a),fresh2=await open(b);await reject(edit(old2),422);await close(fresh2,false)
   }
  }
  assert.deepEqual(await s.stamp(),initial)
 }
 await rt.stop()
 s=await rt.launch(plain,'on',root,flags);rev=s.init.revision;initial=await s.stamp()
 for(const peer of peers.filter(p=>p.incompatible)){
  const old=await open(peer);await open(own,422);await close(old,false);await reject(edit(old),422)
  assert.deepEqual(await s.stamp(),initial)
 }
})
test('CORE22 actual mutation-before-save and coherent forged post-save display refuse; reload bytes and worker generation ABA', {timeout:240000,skip:!gate},async t=>{
 const rt=await runtime(t),src=await sourceStock(rt),project=path.join(rt.tmp,'fault-project')
 await fs.mkdir(project);await fs.cp(path.join(root,'server'),path.join(project,'server'),{recursive:true})
 await fs.symlink(path.join(root,'src'),path.join(project,'src'),'dir');await fs.symlink(path.join(root,'dist'),path.join(project,'dist'),'dir')
 const workflow=path.join(project,'server/modules/core-22-stock-angle/stock_angle_workflow.py'),worker=path.join(project,'server/worker.py')
 const beforeFault=path.join(rt.tmp,'before-save'),afterFault=path.join(rt.tmp,'after-save'),pidFile=path.join(rt.tmp,'worker-pid'),observer=path.join(rt.tmp,'observe.mjs')
 let py=await fs.readFile(workflow,'utf8'),mark='    save(output)'
 assert.equal(py.split(mark).length,2)
 py=py.replace(mark,"    import os\n    if os.path.exists(os.environ['TEST_CORE22_BEFORE']):\n        os.unlink(os.environ['TEST_CORE22_BEFORE'])\n        raise ValueError('TEST ONLY: native Angle applied before save')\n"+mark)
 await fs.writeFile(workflow,py)
 py=await fs.readFile(worker,'utf8');mark='        answer = {"id": req[\'id\'], "ok": True, "payload": execute(req)}'
 assert.equal(py.split(mark).length,2)
 py=py.replace(mark,mark+"\n        if req.get('op')=='object_auto_smooth_angle' and os.path.exists(os.environ['TEST_CORE22_AFTER']):\n            os.unlink(os.environ['TEST_CORE22_AFTER'])\n            mesh=answer['payload']['mesh']\n            mesh['vertices'][0][0]+=0.125\n            mesh['evaluated']['vertices'][0][0]=mesh['vertices'][0][0]")
 await fs.writeFile(worker,py)
 await fs.writeFile(observer,`import {createRequire,syncBuiltinESMExports} from 'node:module'
import {writeFileSync} from 'node:fs'
const cp=createRequire(import.meta.url)('node:child_process'),spawn=cp.spawn
cp.spawn=function(cmd,args,...rest){const child=spawn.call(this,cmd,args,...rest);if(args?.some(a=>typeof a==='string'&&a.endsWith('worker.py')))writeFileSync(process.env.TEST_CORE22_PID,String(child.pid));return child}
syncBuiltinESMExports()`)
 const s=await rt.launch(src,'on',project,{TEST_CORE22_BEFORE:beforeFault,TEST_CORE22_AFTER:afterFault,TEST_CORE22_PID:pidFile},observer)
 const state=await s.state(rich),stamp=await s.stamp();let seq=0
 for(const fault of [beforeFault,afterFault]){
  const old=await issue(s,request(rich,state.revision,++seq,10));await fs.writeFile(fault,'once')
  await reject(confirm(s,old.r,old.p),422);await assert.rejects(fs.access(fault))
  await s.state(sibling);const live=await s.state(rich)
  assert.equal(live.mesh.objectAutoSmoothStock.angleBits,autoSmoothAngleWitness(30).angleBits)
  assert.deepEqual(await s.stamp(),stamp)
  await reject(confirm(s,old.r,old.p),422)
 }
 const stale=await issue(s,request(rich,state.revision,++seq,10))
 const pid=Number(await fs.readFile(pidFile,'utf8'));assert.ok(Number.isSafeInteger(pid)&&pid>1)
 process.kill(pid,'SIGKILL')
 const deadline=Date.now()+10000
 while(true){try{process.kill(pid,0)}catch(e){assert.equal(e.code,'ESRCH');break}
  if(Date.now()>deadline)assert.fail('Synthetic worker did not exit');await new Promise(r=>setTimeout(r,25))}
 const read=await s.req('/api/material-library?object='+encodeURIComponent(rich)+'&revision='+state.revision+'&q=',{headers:s.headers})
 assert.equal(read.status,200,await read.clone().text());assert.notEqual(Number(await fs.readFile(pidFile,'utf8')),pid)
 await reject(confirm(s,stale.r,stale.p),422);assert.deepEqual(await s.stamp(),stamp)
 const fresh=await issue(s,request(rich,state.revision,++seq,10));await reject(confirm(s,fresh.r,fresh.p),200)
 assert.notDeepEqual(await s.down(),stamp.bytes)
})
test('CORE22 explicit 4.3.2 unsupported capability/no-write; first-add disabled and legacy native shading independent', {timeout:120000,skip:!gate43},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'43.blend');rt.native('create',['rich',source])
 const s=await rt.launch(source,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'}),state=await s.state(rich),stamp=await s.stamp()
 assert.equal(state.version,'4.3.2');assert.match(state.objectAutoSmoothCapability.block,/4.3 unsupported/)
 const r=request(rich,state.revision,1,10)
 await reject(s.post(pre,r),422);await reject(confirm(s,r,{proof:'0'.repeat(64)}),422)
 assert.deepEqual(await s.stamp(),stamp)
 await reject(s.post('/api/edit',{op:'object_shading',object:rich,revision:state.revision,data:{mode:'OBJECT',selected:[rich],smooth:true,keepSharpEdges:true}}),200)
})
