// Actual gated native/HTTP acceptance. Do not run in a pure/source-only gate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {originToSurfaceOp as op,originToSurfaceTarget as target,validateOriginToSurfacePreflight,captureOriginToSurfacePublicBefore,validateOriginToSurfaceCommit} from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/modules/core-24-origin-to-surface/native-http-fixture.py')
const peerFixture=path.join(root,'test/modules/snap-keep-offset/keep-offset-peer-fixture.py')
const peerStockFixture=path.join(root,'test/modules/core-22-stock-angle/peer-stock-fixture.py')
const pre='/api/preflight-origin-to-surface',cancel='/api/cancel-origin-to-surface'
const gate=process.env.MODELER_RUN_DRAFT_ORIGIN_TO_SURFACE==='1'
async function runtime(t){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core24-http-')),bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const config=path.join(tmp,'config')
 const native=(mode,args=[],files=[],script=fixture)=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...files,'--python',script,'--',mode,...args],{encoding:'utf8',timeout:45000,env:{...process.env,BLENDER_USER_CONFIG:config}})
 let child,closed,serial=0
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();if(process.env.MODELER_CORE24_HTTP_KEEP==='1')t.diagnostic('retained '+tmp);else await fs.rm(tmp,{recursive:true,force:true})})
 async function inspect(variant,file,tag){
  const out=path.join(tmp,tag+'.json');native('inspect',[variant,out],[file]);return JSON.parse(await fs.readFile(out,'utf8'))
 }
 async function launch(source,enabled='on',extraEnv={},project=root,observer=null){
  const archive=path.join(tmp,'archive-'+(++serial)),env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,BLENDER_USER_CONFIG:config,PORT:'0'}
  for(const key of Object.keys(env))if(/^MODELER_(?:ENABLE_DRAFT|DISABLE)_/.test(key))delete env[key]
  Object.assign(env,extraEnv)
  if(enabled!=='off')env.MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE='1'
  if(enabled==='kill')env.MODELER_DISABLE_ORIGIN_TO_SURFACE='1'
  child=spawn(process.execPath,[...(observer?['--import',observer]:[]),'server/index.mjs'],{cwd:project,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),60000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(45000)})
  const state=async n=>(await req('/api/state'+(n?'?object='+encodeURIComponent(n):''))).json()
  const init=await state(),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(route,data,h=headers)=>req(route,{method:'POST',headers:h,body:JSON.stringify(data)})
  return {archive,init,state,headers,req,down,stamp,post}
 }
 return {tmp,native,inspect,launch,stop}
}
const selection=object=>({target,object})
const request=(s,object,sequence,revision=s.init.revision)=>({object,revision,sequence,selection:selection(object)})
const confirm=(s,r,p)=>s.post('/api/edit',{op,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof:p.proof,confirm:true}})
const cancelBody=(r,p)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof:p.proof})
async function issue(s,r){
 const response=await s.post(pre,r),p=await response.json();assert.equal(response.status,200,JSON.stringify(p).slice(0,1600))
 const verified=validateOriginToSurfacePreflight(p,r);assert.ok(verified,'actual native plan rejected by independent JS')
 return {p,plan:verified.plan,r}
}
async function reject(p,status){const r=await p;assert.equal(r.status,status,await r.clone().text())}
async function committed(s,stamp){const h=JSON.parse(stamp.journal),file=path.join(s.archive,h.entries[h.cursor]+'.blend');assert.deepEqual(await fs.readFile(file),stamp.bytes);return file}
const rawBits=a=>a.map(x=>x[1])

test('CORE24 actual identity Surface direct archive oracle, raw/public proof, exact world, reopen and undo/redo', {timeout:900000,skip:!gate},async t=>{
 const rt=await runtime(t)
 for(const variant of ["loose-triangle-median", "disjoint-cubes-bounds", "disjoint-cubes-median", "loose-triangle-bounds", "rich-protected-median", "small-shared-peer-median", "unequal-area-bounds", "unequal-area-median", "unequal-reversed-bounds", "unequal-reversed-median"]){
  const source=path.join(rt.tmp,variant+'.blend');rt.native('create',[variant,source]);const sourceBytes=await fs.readFile(source)
  const s=await rt.launch(source),initial=await s.stamp(),state=await s.state('A')
  assert.ok(['4.3.2','5.3.1'].includes(state.version));assert.equal(state.buildHash,state.version==='4.3.2'?null:'6dba84d904e6')
  assert.equal(state.originToSurfaceEnabled,true);assert.equal(state.originToSurfaceContext.block,null)
  assert.equal(state.mesh.originToSurface.block,null,state.mesh.originToSurface.block)
  assert.equal(state.mesh.originToSurface.actionBlock,null,state.mesh.originToSurface.actionBlock)
  const base=await committed(s,initial),before=await rt.inspect(variant,base,variant+'-base')
  assert.equal(before.active,'D');assert.equal(before.objects.A.selected,false)
  if(variant==='loose-triangle-median'){
   const r=request(s,'A',1)
   await reject(s.post(pre,{...r,revision:r.revision+1}),409)
   await reject(s.post(pre,{...r,selection:{...r.selection,target:'GEOMETRY_ORIGIN'}}),400)
   await reject(s.post(pre,{...r,selection:{...r.selection,center:[0,0,0]}}),400)
   await reject(s.post(pre,r,{...s.headers,'X-Modeler-Token':'wrong'}),403)
   const first=await issue(s,r),second=await issue(s,request(s,'A',2))
   assert.deepEqual(await(await s.post(cancel,cancelBody(first.r,first.p))).json(),{cancelled:false,revision:r.revision})
   assert.deepEqual(await(await s.post(cancel,cancelBody(second.r,second.p))).json(),{cancelled:true,revision:r.revision})
   await reject(confirm(s,second.r,second.p),422)
   const stale=await issue(s,request(s,'A',3));await s.state('D');await s.state('A');await reject(confirm(s,stale.r,stale.p),422)
   const nofocus=await issue(s,request(s,'A',4));await s.state();await reject(confirm(s,nofocus.r,nofocus.p),422)
   assert.deepEqual(await s.stamp(),initial)
  }
  const r=request(s,'A',10),opened=await issue(s,r),local=captureOriginToSurfacePublicBefore(await s.state('A'),opened.plan)
  assert.ok(local);await s.req('/api/version');await s.down();assert.deepEqual(await s.stamp(),initial)
  const directFile=path.join(rt.tmp,variant+'-native.blend'),directJSON=path.join(rt.tmp,variant+'-native-receipt.json')
  rt.native('direct',[variant,directFile,directJSON],[base])
  const native=JSON.parse(await fs.readFile(directJSON,'utf8')),oracle=await rt.inspect(variant,directFile,variant+'-oracle')
  assert.deepEqual(oracle,native.after);assert.deepEqual(before,native.before)
  assert.deepEqual(oracle.objects.A.worldVerts,before.objects.A.worldVerts)
  assert.notDeepEqual(oracle.objects.A.loc,before.objects.A.loc)
  assert.deepEqual(opened.plan.transformAfterExpected.originBits,rawBits(oracle.objects.A.loc))
  const res=await confirm(s,r,opened.p),v=await res.json();assert.equal(res.status,200,JSON.stringify(v).slice(0,1600))
  assert.ok(validateOriginToSurfaceCommit(v,opened.plan,state.revision,local))
  assert.deepEqual(v.objectOriginToSurface.native.worldBits,before.objects.A.worldVerts.map(rawBits))
  const after=await s.stamp(),actual=await committed(s,after)
  assert.deepEqual(await rt.inspect(variant,actual,variant+'-actual'),oracle)
  assert.deepEqual(await rt.inspect(variant,actual,variant+'-actual-reopen'),oracle)
  await reject(confirm(s,r,opened.p),409)
  await reject(s.post('/api/edit',{op:'undo',object:'A',revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),initial.bytes)
  await reject(s.post('/api/edit',{op:'redo',object:'A',revision:v.revision+1,data:{}}),200);assert.deepEqual(await s.down(),after.bytes)
  assert.deepEqual(await fs.readFile(source),sourceBytes);await rt.stop()
 }
})

test('CORE24 actual native ineligible/precision and explicit off/kill refuse without writes; legacy opposite operation remains independent', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t)
 const reasons={"animated": "Unsupported dependency, custom property or locked transform", "auto-key": "Native origin/child/auto-key flags unsupported", "centered-surface": "Geometry already centered; no change", "child": "Unsupported dependency, custom property or locked transform", "custom-id": "Unsupported dependency, custom property or locked transform", "degenerate": "Degenerate native triangle unsupported", "face-cap4097": "Surface requires 1–4096 original triangular faces", "fma": "Surface source multiply-add rounding disagreement", "group-cap65": "Unsupported native vertex group inventory", "hidden-object": "Selected object not native selectable", "incoming": "Incoming object ID reference", "linked-mesh": "Only visible selectable independent local ordinary meshes", "loc-lock": "Unsupported dependency, custom property or locked transform", "local-precision": "Native local compensation is not exactly representable", "mixed-degenerate": "Degenerate native triangle unsupported", "modifier": "Unsupported dependency, custom property or locked transform", "negative-zero-position": "Negative-zero raw mesh coordinate unsupported", "no-faces": "Surface requires 1–4096 original triangular faces", "nondyadic": "Surface mathematical center is not exact binary32", "nonidentity": "Only witnessed zero XYZ rotation and unit scale", "normal-fallback": "Surface triangle normal would use native fallback", "origin-only": "Native origin/child/auto-key flags unsupported", "origin-precision": "Native origin compensation is not exactly representable", "parent": "Unsupported dependency, custom property or locked transform", "quad": "First Origin to Geometry draft supports triangle faces only", "rot-lock": "Only ordinary unlocked Euler transform", "scale-lock": "Only ordinary unlocked Euler transform", "shape-key": "Only visible selectable independent local ordinary meshes", "shared-mesh": "Only visible selectable independent local ordinary meshes", "skip-children": "Native origin/child/auto-key flags unsupported", "source-order": "Surface source-order center differs from mathematical center", "tilted": "Only axis-aligned original Surface triangles supported", "unknown-string": "Unsupported generic mesh attribute type", "vertex-cap1025": "Geometry to Origin requires 1–1024 original vertices"}
 for(const variant of Object.keys(reasons)){
  const source=path.join(rt.tmp,variant,'source.blend');rt.native('create',[variant,source]);const s=await rt.launch(source),initial=await s.stamp()
  const before=await rt.inspect(variant,await committed(s,initial),variant+'-negative-before')
  assert.ok(before.objects.A);const response=await s.post(pre,request(s,'A',1));assert.equal(response.status,422,await response.clone().text())
  const body=await response.json();assert.equal(body.error,reasons[variant],'actual native refusal must be the independently witnessed exact guard, not an import/fixture failure')
  assert.deepEqual(await s.stamp(),initial);assert.deepEqual(await rt.inspect(variant,await committed(s,initial),variant+'-negative-after'),before);await rt.stop()
 }
 const source=path.join(rt.tmp,'disabled.blend');rt.native('create',['loose-triangle-median',source])
 for(const mode of ['off','kill']){
  const s=await rt.launch(source,mode,{MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1'}),state=await s.state('A'),initial=await s.stamp()
  assert.equal(state.originToSurfaceEnabled,undefined);assert.equal(state.mesh.originToSurface,undefined)
  const r=request(s,'A',1),token={proof:'0'.repeat(64)}
  await reject(s.post(pre,r),422);await reject(s.post(cancel,cancelBody(r,token)),422);await reject(confirm(s,r,token),422)
  assert.deepEqual(await s.stamp(),initial)
  const opposite={object:'A',revision:r.revision,sequence:2,selection:{target:'GEOMETRY_ORIGIN',object:'A'}}
  const response=await s.post('/api/preflight-geometry-to-origin',opposite),proof=await response.json();assert.equal(response.status,200,JSON.stringify(proof))
  await reject(s.post('/api/edit',{op:'geometry_to_origin',object:'A',revision:r.revision,data:{...opposite.selection,sequence:2,proof:proof.proof,confirm:true}}),200)
  assert.notDeepEqual(await s.down(),initial.bytes);await rt.stop()
 }
})

test('CORE24 actual thirteen-family directed proof retirement, late cancel, stale write and incompatible native stock scope', {timeout:900000,skip:!gate},async t=>{
 const rt=await runtime(t),plain=path.join(rt.tmp,'peers-plain.blend'),prior=path.join(rt.tmp,'peers-prior.blend')
 rt.native('create',[prior],[],peerFixture);rt.native('peer',[plain],[prior])
 const flags={MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1',
  MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP:'1',MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1',
  MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH:'1',MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE:'1',MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY:'1'}
 let s=await rt.launch(plain,'on',flags),rev=s.init.revision,seq=0,initial=await s.stamp()
 const bare=(await s.state('Bare Wires')).mesh,ring=(await s.state('Ring Peer')).mesh
 const e=bare.subdivideWireCandidates[0],v=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 const own={op,route:pre,cancel,field:'selection',object:'Surface Peer',data:selection('Surface Peer')}
 const peers=[
  {op:'origin_to_geometry',route:'/api/preflight-origin-to-geometry',cancel:'/api/cancel-origin-to-geometry',field:'selection',object:'Surface Peer',data:{target:'ORIGIN_GEOMETRY',object:'Surface Peer'}},
  {op:'collapse_wire',route:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[e]}},
  {op:'delete_edge_loop',route:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true}},
  {op:'subdivide_wire',route:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[e],cuts:1,smoothness:0}},
  {op:'extrude_vertex_wire',route:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[v],axis:'X',distance:1.25}},
  {op:'delete_mesh_object_preserve_material',route:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete',field:'selection',object:'Exclusive Donor',data:{mode:'OBJECT',selected:['Exclusive Donor']}},
  {op:'geometry_to_origin',route:'/api/preflight-geometry-to-origin',cancel:'/api/cancel-geometry-to-origin',field:'selection',object:'Keep B',data:{target:'GEOMETRY_ORIGIN',object:'Keep B'}},
  {op:'objects_to_active',route:'/api/preflight-objects-to-active',cancel:'/api/cancel-objects-to-active',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_ACTIVE',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_individual',route:'/api/preflight-objects-to-cursor-individual',cancel:'/api/cancel-objects-to-cursor-individual',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_keep_offset',route:'/api/preflight-objects-to-cursor-keep-offset',cancel:'/api/cancel-objects-to-cursor-keep-offset',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'object_auto_smooth',route:'/api/preflight-object-auto-smooth',cancel:'/api/cancel-object-auto-smooth',field:'selection',object:'Keep A',data:{mode:'OBJECT',selected:['Keep A'],angleDegrees:10}}
 ]
 const angle={op:'object_auto_smooth_angle',route:'/api/preflight-object-auto-smooth-angle',cancel:'/api/cancel-object-auto-smooth-angle',field:'selection',object:'Keep B',data:{mode:'OBJECT',selected:['Keep B'],angleDegrees:10}}
 const is53=s.init.version==='5.3.1'
 async function open(spec,status=200){
  const r=await s.post(spec.route,{object:spec.object,revision:rev,sequence:++seq,[spec.field]:spec.data}),p=await r.json()
  assert.equal(r.status,status,spec.op+': '+JSON.stringify(p).slice(0,1000));if(status===200){assert.equal(p.sequence,seq);assert.match(p.proof,/^[a-f0-9]{64}$/)}return {spec,p}
 }
 async function close(x,value){const r=await s.post(x.spec.cancel,{object:x.spec.object,revision:rev,sequence:x.p.sequence,proof:x.p.proof});assert.equal(r.status,200);assert.deepEqual(await r.json(),{cancelled:value,revision:rev})}
 function edit(x){const data={...x.spec.data,sequence:x.p.sequence,proof:x.p.proof,confirm:true}
  if(x.spec.op==='delete_mesh_object_preserve_material')Object.assign(data,{material:'Five Peer Material',materialDisposition:'PRESERVE_FAKE_USER'})
  return s.post('/api/edit',{op:x.spec.op,object:x.spec.object,revision:rev,data})
 }
 for(const peer of peers){
  if(!is53&&peer.op==='object_auto_smooth'){const old=await open(own);await open(peer,422);await close(old,false);await reject(edit(old),422);continue}
  for(const [a,b] of [[own,peer],[peer,own]]){
   const old=await open(a),fresh=await open(b);await close(old,false);await close(fresh,true)
   const old2=await open(a),fresh2=await open(b);await reject(edit(old2),422);await close(fresh2,false)
  }
  assert.deepEqual(await s.stamp(),initial)
 }
 const old=await open(own);await open(angle,422);await close(old,false);await reject(edit(old),422)
 const passive=await open(own);await s.state(own.object);await s.req('/api/version');await s.down();await close(passive,true)
 const ordinary=await open(own);await reject(s.post('/api/preflight-object-delete',{object:'Ordinary Delete',revision:rev,sequence:++seq,selection:{mode:'OBJECT',selected:['Ordinary Delete']}}),200);await close(ordinary,false)
 const legacy=await open(own);await reject(s.post('/api/preview-origin-to-cursor',{object:own.object,revision:rev,sequence:++seq}),200);await close(legacy,false)
 assert.deepEqual(await s.stamp(),initial)
 const fresh=await open(own);await reject(edit(fresh),200);await reject(s.post('/api/edit',{op:'undo',object:own.object,revision:rev+1,data:{}}),200);assert.deepEqual(await s.down(),initial.bytes)
 await rt.stop()
 if(is53){
  const stock=path.join(rt.tmp,'peers-stock.blend');rt.native('add',[stock],[plain],peerStockFixture)
  s=await rt.launch(stock,'on',flags);rev=s.init.revision;initial=await s.stamp()
  const stockProof=await open(angle);await open(own,422);await close(stockProof,false);await reject(edit(stockProof),422);assert.deepEqual(await s.stamp(),initial);await rt.stop()
 }
})

test('CORE24 actual native mutation-before-save fault, correlated forged post-save receipt and live Worker ABA rollback', {timeout:300000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'fault-source.blend'),project=path.join(rt.tmp,'fault-project')
 rt.native('create',['loose-triangle-median',source]);await fs.mkdir(project)
 await fs.cp(path.join(root,'server'),path.join(project,'server'),{recursive:true})
 await fs.symlink(path.join(root,'src'),path.join(project,'src'),'dir');await fs.symlink(path.join(root,'dist'),path.join(project,'dist'),'dir')
 const adapter=path.join(project,'server/modules/core-24-origin-to-surface/origin_to_surface_worker_adapter.py'),worker=path.join(project,'server/worker.py')
 const staleSelection=path.join(rt.tmp,'stale-native-selection'),beforeFault=path.join(rt.tmp,'before-save'),afterFault=path.join(rt.tmp,'after-save'),pidFile=path.join(rt.tmp,'worker-pid'),observer=path.join(rt.tmp,'observe.mjs')
 let py=await fs.readFile(adapter,'utf8'),mark='    save(output)'
 assert.equal(py.split(mark).length,2)
 py=py.replace(mark,"    import os\n    if os.path.exists(os.environ['TEST_CORE24_BEFORE']):\n        os.unlink(os.environ['TEST_CORE24_BEFORE'])\n        raise ValueError('TEST ONLY: authentic native origin changed before save')\n"+mark);await fs.writeFile(adapter,py)
 py=await fs.readFile(worker,'utf8');mark='        answer = {"id": req[\'id\'], "ok": True, "payload": execute(req)}'
 assert.equal(py.split(mark).length,2)
 // Test-only live native selection mutation before execute, after the
 // original proof. The native adapter must refuse before origin_set, then
 // the server restores the original archived selection and bytes.
 py=py.replace(mark,"        if req.get('op')=='origin_to_surface' and os.path.exists(os.environ['TEST_CORE24_STALE']):\n            os.unlink(os.environ['TEST_CORE24_STALE'])\n            layer=bpy.context.view_layer\n            active=layer.objects['A']\n            for o in layer.objects:o.select_set(o==active,view_layer=layer)\n            layer.objects.active=active\n            layer.update()\n"+mark+
  "\n        if req.get('op')=='origin_to_surface' and os.path.exists(os.environ['TEST_CORE24_AFTER']):\n            os.unlink(os.environ['TEST_CORE24_AFTER'])\n            import struct\n            enc=lambda x:struct.pack('<f',x).hex()\n            dec=lambda x:struct.unpack('<f',bytes.fromhex(x))[0]\n            payload=answer['payload'];mesh=payload['mesh'];meta=mesh['originToSurface'];receipt=payload['objectOriginToSurface'];raw=receipt['native']\n            for key in ('positionsBeforeBits','positionsAfterBits'):\n                for row in raw[key]:row[0]=enc(dec(row[0])-1.0)\n            for key in ('originBeforeBits','originAfterBits'):raw[key][0]=enc(dec(raw[key][0])+1.0)\n            for row in mesh['vertices']:row[0]-=1.0\n            mesh['position'][0]+=1.0;mesh['matrix'][3]+=1.0\n            meta['positionsBits']=[list(row) for row in raw['positionsAfterBits']]\n            for transform in (meta['transform'],receipt['actualTransform']):\n                transform['origin'][0]=mesh['position'][0];transform['originBits'][0]=raw['originAfterBits'][0]\n                transform['matrix'][3]=mesh['matrix'][3];transform['matrixBits'][3]=raw['originAfterBits'][0]\n")
 await fs.writeFile(worker,py)
 await fs.writeFile(observer,`import {createRequire,syncBuiltinESMExports} from 'node:module'
import {writeFileSync} from 'node:fs'
const cp=createRequire(import.meta.url)('node:child_process'),spawn=cp.spawn
cp.spawn=function(cmd,args,...rest){const child=spawn.call(this,cmd,args,...rest);if(args?.some(a=>typeof a==='string'&&a.endsWith('worker.py')))writeFileSync(process.env.TEST_CORE24_PID,String(child.pid));return child}
syncBuiltinESMExports()`)
 const s=await rt.launch(source,'on',{TEST_CORE24_STALE:staleSelection,TEST_CORE24_BEFORE:beforeFault,TEST_CORE24_AFTER:afterFault,TEST_CORE24_PID:pidFile},project,observer)
 const state=await s.state('A'),stamp=await s.stamp(),native=await rt.inspect('loose-triangle-median',await committed(s,stamp),'fault-base');let seq=0
 for(const fault of [staleSelection,beforeFault,afterFault]){
  const old=await issue(s,request(s,'A',++seq));await fs.writeFile(fault,'once')
  await reject(confirm(s,old.r,old.p),422);await assert.rejects(fs.access(fault))
  await s.state('D');const read=await s.state('A');assert.deepEqual(read.mesh.originToSurface.positionsBits,state.mesh.originToSurface.positionsBits)
  assert.deepEqual(await s.stamp(),stamp);assert.deepEqual(await rt.inspect('loose-triangle-median',await committed(s,stamp),'fault-reopen-'+seq),native)
  await reject(confirm(s,old.r,old.p),422)
 }
 const stale=await issue(s,request(s,'A',++seq)),pid=Number(await fs.readFile(pidFile,'utf8'));assert.ok(Number.isSafeInteger(pid)&&pid>1)
 process.kill(pid,'SIGKILL')
 const deadline=Date.now()+10000
 while(true){try{process.kill(pid,0)}catch(e){assert.equal(e.code,'ESRCH');break}
  if(Date.now()>deadline)assert.fail('Worker did not exit');await new Promise(r=>setTimeout(r,25))}
 const read=await s.req('/api/material-library?object=A&revision='+state.revision+'&q=',{headers:s.headers})
 assert.equal(read.status,200,await read.clone().text());assert.notEqual(Number(await fs.readFile(pidFile,'utf8')),pid)
 await reject(confirm(s,stale.r,stale.p),422);assert.deepEqual(await s.stamp(),stamp)
 const fresh=await issue(s,request(s,'A',++seq));await reject(confirm(s,fresh.r,fresh.p),200);assert.notDeepEqual(await s.down(),stamp.bytes)
})
