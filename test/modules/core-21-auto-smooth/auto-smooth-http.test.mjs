import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {autoSmoothOp,autoSmoothAngleWitness,validateAutoSmoothPreflight,validateAutoSmoothCommit} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/modules/core-21-auto-smooth/native-fixture.py')
const ownershipFixture=path.join(root,'test/modules/core-21-auto-smooth/ownership-fixture.py')
const ownershipReader=path.join(root,'test/modules/geometry-origin/ownership-fixture.py')
const rich='Auto smooth proof',sibling='Archived sibling'
const gate43=process.env.MODELER_RUN_DRAFT_OBJECT_AUTO_SMOOTH_43==='1'
const peerFixture=path.join(root,'test/modules/snap-keep-offset/keep-offset-peer-fixture.py')
const gate=process.env.MODELER_RUN_DRAFT_OBJECT_AUTO_SMOOTH==='1'
const pre='/api/preflight-object-auto-smooth',cancel='/api/cancel-object-auto-smooth'

async function runtime(t){
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core21-http-')),bin=process.env.BLENDER_BIN||'blender'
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
  delete env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET;delete env.MODELER_DISABLE_OBJECT_KEEP_OFFSET
  delete env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP;delete env.MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP
  delete env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP;delete env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP
  delete env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN;delete env.MODELER_DISABLE_GEOMETRY_ORIGIN
  if(extraEnv.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN==='1')env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP==='1')env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP='1'
  if(extraEnv.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1')env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET='1'
  if(enabled==='on'||enabled==='kill')env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH='1'
  if(enabled==='kill')env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH='1'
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
// Download is the actual committed archive bytes; inspect the journal's file
// in its original directory before doing any deliberate relocation.
async function committedFile(s,stamp){
 const journal=JSON.parse(stamp.journal),id=journal.entries[journal.cursor]
 assert.match(id,/^[0-9a-f-]{36}$/)
 assert.ok(stamp.files.includes(id+'.blend'))
 const file=path.join(s.archive,id+'.blend')
 assert.deepEqual(await fs.readFile(file),stamp.bytes)
 return file
}
async function assertOriginalStockPaths(record,file,stock){
 const expected='//'+path.relative(path.dirname(file),stock).split(path.sep).join('/')
 assert.equal(record.libraries.length,2)
 const [parent,child]=record.libraries
 assert.equal(parent.archive,false);assert.equal(child.archive,true)
 assert.equal(child.archiveParent,parent.name);assert.deepEqual(parent.archives,[child.name])
 assert.ok(record.modifier[0].linkedPacked)
 for(const library of record.libraries){
  assert.equal(library.filepath,expected)
  assert.equal(library.resolved,await fs.realpath(stock))
  assert.equal(library.missing,false)
 }
}
// A verbatim download to a different depth preserves raw relative // paths.
// Only the path's interpretation changes; independently derive that exact
// resolution from the stored path and its *new* parent. All native semantic
// fields (including full library relation, missing flags, graph and normals)
// must remain identical to the original-depth inspection.
function assertRelocatedStock(record,original,destination){
 const expected={...original,libraries:original.libraries.map(l=>{
  assert.ok(l.filepath.startsWith('//'))
  const resolved=path.resolve(path.dirname(destination),l.filepath.slice(2))
  assert.notEqual(resolved,l.resolved,'relocation must exercise different resolution')
  assert.equal(l.missing,false)
  return {...l,resolved}
 })}
 assert.deepEqual(record,expected,'relocated download: only exact relative resolution differs')
}
const selection=(object,angleDegrees=30)=>({mode:'OBJECT',selected:[object],angleDegrees})
const request=(s,object,sequence,angleDegrees=30,revision=s.init.revision)=>({object,revision,sequence,selection:selection(object,angleDegrees)})
const confirm=(s,r,p)=>s.post('/api/edit',{op:autoSmoothOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof:p.proof,confirm:true}})
const cancelBody=(r,p)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof:p.proof})
async function issue(s,r){
 const response=await s.post(pre,r),p=await response.json();assert.equal(response.status,200,JSON.stringify(p).slice(0,1024))
 const verified=validateAutoSmoothPreflight(p,r);assert.ok(verified,'preflight contract invalid')
 return {p,plan:verified.plan,r}
}
const reject=async(p,status)=>{const r=await p;assert.equal(r.status,status,(await r.clone().text()).slice(0,500))}
test('CORE21 gated official 5.3 native stock first-add archived oracle, actual raw settings, ownership and no-write refusal', {timeout:900000,skip:!gate},async t=>{
 const rt=await runtime(t),variants=[... [0,10,30,60,90,180].map(d=>['rich',d]),['all-smooth',30],['no-uv',30],['absent',30]]
 let thirtyArchive,lowWitness,highWitness
 for(const [variant,deg] of variants){
  const tag=variant+'-'+deg,source=path.join(rt.tmp,tag+'.blend');rt.native('create',[variant,source])
  const original=await fs.readFile(source),s=await rt.launch(source),before=await s.stamp(),state=await s.state(rich),r=request(s,rich,1,deg)
  assert.equal(state.objectAutoSmoothEnabled,true);assert.equal(state.objectAutoSmoothCapability.block,null,state.objectAutoSmoothCapability.block)
  assert.equal(state.mesh.objectAutoSmooth.block,null,state.mesh.objectAutoSmooth.block);assert.equal(state.mesh.objectAutoSmooth.canAdd,true)
  assert.deepEqual(state.mesh.modifiers,[]);assert.equal(state.mesh.evaluated,null)
  const base=await rt.read(before.bytes,tag+'-base')
  const oracleDir=path.join(rt.tmp,'oracle-'+tag)
  await fs.mkdir(oracleDir)
  const input=path.join(oracleDir,'input.blend'),native=path.join(oracleDir,'native.blend')
  // Independent native oracle saves at the same relative depth as the
  // committed server archive; neither oracle nor readback remaps the path.
  await fs.writeFile(input,before.bytes);assert.match(rt.native('native',[deg,native],[input]),/NATIVE_ORACLE.*FINISHED/)
  const oracleBytes=await fs.readFile(native),oracle=await rt.inspectFile(native,tag+'-oracle')
  const stock=path.join(path.dirname(rt.blender),'5.3/datafiles/assets/nodes/geometry_nodes_essentials.blend')
  assert.equal(createHash('sha256').update(await fs.readFile(stock)).digest('hex'),'4271f315f5703d26ab412888a4212303ce3fb667b87c48538c1c0960e391611c')
  await assertOriginalStockPaths(oracle,native,stock)
  if(variant==='rich'&&deg===30){
   await reject(s.post(pre,{...r,revision:r.revision+1}),409)
   for(const bad of [{...r,sequence:0},{...r,object:sibling},{...r,selection:{...r.selection,angleDegrees:181}},
    {...r,selection:{...r.selection,selected:[rich,sibling]}},{...r,selection:{...r.selection,assetPath:'fake.blend'}},
    {...r,selection:{...r.selection,ignoreSharpness:true}}])await reject(s.post(pre,bad),400)
   await reject(s.post(pre,r,{...s.headers,Origin:'http://invalid.example'}),403);await reject(s.post(pre,r,{...s.headers,'X-Modeler-Token':'bad'}),403)
   await reject(confirm(s,r,{proof:'0'.repeat(64)}),422);assert.deepEqual(await s.stamp(),before)
   const one=await issue(s,r),two=await issue(s,{...r,sequence:2})
   assert.deepEqual(await(await s.post(cancel,cancelBody(r,one.p))).json(),{cancelled:false,revision:r.revision})
   assert.deepEqual(await(await s.post(cancel,cancelBody(two.r,two.p))).json(),{cancelled:true,revision:r.revision})
   await reject(confirm(s,two.r,two.p),422)
   const old=await issue(s,{...r,sequence:3});await s.state(sibling);await reject(confirm(s,old.r,old.p),422)
   const changed=await issue(s,{...r,sequence:4});await reject(confirm(s,{...changed.r,selection:selection(rich,31)},changed.p),422)
   const wrong=await issue(s,{...r,sequence:5});await reject(confirm(s,wrong.r,{proof:'a'.repeat(64)}),422)
   assert.deepEqual(await s.stamp(),before)
  }
  const issued=await issue(s,{...r,sequence:10}),p=issued.plan
  assert.equal(p.angleBits,autoSmoothAngleWitness(deg).angleBits)
  assert.equal(p.smoothBefore,base.source[rich].smooth.filter(Boolean).length)
  assert.equal(p.faceCount,base.source[rich].faces.length);assert.deepEqual(p.sharpEdgesBefore,base.source[rich].sharp.flatMap((s,i)=>s?[i]:[]))
  assert.equal(p.archivedSelection.active,base.sourceSelection.active);assert.deepEqual([...p.archivedSelection.selected].sort(),base.sourceSelection.selected)
  await s.state(rich);await s.req('/api/version');assert.deepEqual(await s.stamp(),before)
  const res=await confirm(s,issued.r,issued.p),v=await res.json();assert.equal(res.status,200,JSON.stringify(v).slice(0,1600))
  assert.ok(validateAutoSmoothCommit(v,p,r.revision))
  const actualMod=v.objectAutoSmooth
  assert.equal(actualMod.stock.graphSha256,oracle.modifier[0].graphSha256);assert.equal(actualMod.angleBits,oracle.modifier[0].angleBits)
  assert.equal(actualMod.evaluated.cornerNormalsSha256,oracle.evaluated.cornerNormalsSha256)
  assert.deepEqual(actualMod.evaluated.sharpEdges,oracle.evaluated.sharp.flatMap((x,i)=>x?[i]:[]))
  const after=await s.stamp(),file=await committedFile(s,after),actual=await rt.inspectFile(file,tag+'-actual')
  await assertOriginalStockPaths(actual,file,stock)
  assert.deepEqual(actual,oracle,tag+' actual stock native archive exact at original relative depth')
  if(variant==='rich'&&deg===30){
   // Relocate deeper, not shallower: a shallow /tmp path may clamp ../ at filesystem root and resolve to the same stock.
   const relocatedTag='relocation/deeper/'+tag+'-relocated',relocated=await rt.read(after.bytes,relocatedTag)
   assertRelocatedStock(relocated,actual,path.join(rt.tmp,relocatedTag+'.blend'))
   thirtyArchive=after.bytes
   const ownBefore=await rt.read(before.bytes,tag+'-own-before',ownershipReader),ownAfter=await rt.read(after.bytes,tag+'-own-after',ownershipReader)
   for(const key of ['meshes','materials','slots'])assert.deepEqual(ownAfter[key],ownBefore[key])
   assert.deepEqual(await rt.read(oracleBytes,tag+'-own-oracle',ownershipReader),ownAfter)
  }
  if(variant==='rich'&&deg===10)lowWitness=cloneEval(actual.evaluated)
  if(variant==='rich'&&deg===60)highWitness=cloneEval(actual.evaluated)
  await reject(confirm(s,issued.r,issued.p),409)
  await reject(s.post(pre,{...r,revision:v.revision,sequence:11}),422)
  const readback=await s.state(rich)
  assert.equal(readback.mesh.objectAutoSmooth.canAdd,false);assert.ok(readback.mesh.objectAutoSmoothStock)
  assert.equal(readback.mesh.evaluated.nativeNormalDigest,actualMod.evaluated.cornerNormalsSha256)
  assert.deepEqual(await s.stamp(),after)
  await reject(s.post('/api/edit',{op:'undo',object:rich,revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
  await reject(s.post('/api/edit',{op:'redo',object:rich,revision:v.revision+1,data:{}}),200);assert.deepEqual(await s.down(),after.bytes)
  assert.deepEqual(await fs.readFile(source),original);await rt.stop();t.diagnostic(tag+' actual native archive exact')
 }
 assert.ok(lowWitness&&highWitness);assert.notDeepEqual(lowWitness.sharp,highWitness.sharp);assert.notDeepEqual(lowWitness.normals,highWitness.normals)
 const src=path.join(rt.tmp,'rich-30.blend')
 for(const gateMode of ['off','kill']){
  const s=await rt.launch(src,gateMode,root,{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'}),before=await s.stamp(),r=request(s,rich,1)
  assert.equal(s.init.objectAutoSmoothEnabled,undefined);assert.equal(s.init.objectAutoSmoothCapability,undefined)
  await reject(s.post(pre,r),422);await reject(confirm(s,r,{proof:'0'.repeat(64)}),422);await reject(s.post(cancel,cancelBody(r,{proof:'0'.repeat(64)})),422)
  assert.deepEqual(await s.stamp(),before)
  await reject(s.post('/api/edit',{op:'object_shading',object:rich,revision:r.revision,data:{mode:'OBJECT',selected:[rich],smooth:true,keepSharpEdges:true}}),200)
  await rt.stop()
 }
 for(const variant of ['stack','fake-group','unrelated-group','custom','shared','hidden-face','hidden-object','shape-key','parent','incoming','partial-shared','malformed-shared','role-drift']){
  const source=path.join(rt.tmp,'negative-'+variant+'.blend');rt.native('create',[variant,source]);const s=await rt.launch(source),before=await s.stamp()
  if(variant==='role-drift'){
   const r=request(s,rich,1),preflight=await s.post(pre,r)
   if(preflight.status===200){const proof=await preflight.json();assert.ok(validateAutoSmoothPreflight(proof,r));await reject(confirm(s,r,proof),422)}
   else assert.equal(preflight.status,422,await preflight.text())
  }else await reject(s.post(pre,request(s,rich,1)),422)
  assert.deepEqual(await s.stamp(),before);await rt.stop()
 }
 const existing=path.join(rt.tmp,'oracle-rich-30','existing-stock.blend');await fs.writeFile(existing,thirtyArchive)
 const existingStock=path.join(path.dirname(rt.blender),'5.3/datafiles/assets/nodes/geometry_nodes_essentials.blend')
 const existingWitness=await rt.inspectFile(existing,'existing-stock-source')
 await assertOriginalStockPaths(existingWitness,existing,existingStock)
 const s=await rt.launch(existing,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'}),before=await s.stamp()
 const existingFile=await committedFile(s,before),existingRead=await rt.inspectFile(existingFile,'existing-stock-committed')
 await assertOriginalStockPaths(existingRead,existingFile,existingStock)
 assert.deepEqual(existingRead,existingWitness)
 const existingState=await s.state(rich)
 assert.equal(existingState.objectAutoSmoothCapability.block,null)
 assert.equal(existingState.mesh.objectAutoSmooth.canAdd,false)
 assert.ok(existingState.mesh.objectAutoSmoothStock,'existing exact stock must be certified before duplicate refusal')
 assert.equal(existingState.mesh.evaluated.nativeNormalDigest,existingWitness.evaluated.cornerNormalsSha256)
 await reject(s.post(pre,request(s,rich,1)),422)
 await reject(s.post('/api/edit',{op:'object_shading',object:rich,revision:s.init.revision,data:{mode:'OBJECT',selected:[rich],smooth:false,keepSharpEdges:true}}),422)
 assert.deepEqual(await s.stamp(),before);await rt.stop()
 for(const variant of ['orphan-mesh','fake-mesh','orphan-material','fake-material','object-override','complex-node']){
  const pathSource=path.join(rt.tmp,variant+'.blend');rt.native('create',[variant,pathSource],[],ownershipFixture)
  const s=await rt.launch(pathSource),before=await s.stamp(),own=await rt.read(before.bytes,variant+'-ownership',ownershipReader)
  let probe
  if(variant==='complex-node'){
   assert.equal(own.slots[rich]?.[0]?.[0],'DATA')
   const tree=own.materials[own.slots[rich][0][1]]?.tree;assert.equal(tree?.embedded,true);assert.ok(tree.nodeRows.some(n=>n.type==='ShaderNodeTexImage'));probe=tree
  }else if(variant==='object-override'){assert.equal(own.slots[rich]?.[0]?.[0],'OBJECT');probe=true}
  else probe=variant.endsWith('mesh')?own.meshes['Unowned Mesh Probe']:own.materials['Unowned Material Probe']
  if(variant.startsWith('orphan-')&&!probe){t.diagnostic(variant+' normalized before committed archive; no guard claim');await rt.stop();continue}
  assert.ok(probe,'persistent ownership source fixture missing')
  const refusal=await s.post(pre,request(s,rich,1));assert.equal(refusal.status,422,await refusal.clone().text())
  assert.deepEqual(await s.stamp(),before)
  if(variant==='object-override')
   assert.deepEqual(await refusal.json(),{error:'物体着色首版仅支持本地数据材质槽'})
  else assert.match(await refusal.text(),/Uncertain|Unknown|CORE14/)
  await rt.stop();t.diagnostic(variant+' exact native ownership refusal')
 }
})
function cloneEval(e){return {sharp:[...e.sharp],normals:e.normals}}

test('CORE21 gated tenth peer native directed late cancel, stale direct commit, ordinary preflight and legacy preview retirement', {timeout:600000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'ten-peer.blend')
 rt.native('create',[source],[],peerFixture);const s=await rt.launch(source,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET:'1',MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP:'1',MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP:'1',MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN:'1',MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'})
 const initial=await s.stamp(),bare=(await s.state('Bare Wires')).mesh,ring=(await s.state('Ring Peer')).mesh
 const edge=bare.subdivideWireCandidates[0],isolated=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 const peers=[
  {op:'collapse_wire',route:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[edge]}},
  {op:'delete_edge_loop',route:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true}},
  {op:'subdivide_wire',route:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[edge],cuts:1,smoothness:0}},
  {op:'extrude_vertex_wire',route:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[isolated],axis:'X',distance:1.25}},
  {op:'delete_mesh_object_preserve_material',route:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete',field:'selection',object:'Exclusive Donor',data:{mode:'OBJECT',selected:['Exclusive Donor']}},
  {op:'geometry_to_origin',route:'/api/preflight-geometry-to-origin',cancel:'/api/cancel-geometry-to-origin',field:'selection',object:'Keep B',data:{target:'GEOMETRY_ORIGIN',object:'Keep B'}},
  {op:'objects_to_active',route:'/api/preflight-objects-to-active',cancel:'/api/cancel-objects-to-active',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_ACTIVE',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_individual',route:'/api/preflight-objects-to-cursor-individual',cancel:'/api/cancel-objects-to-cursor-individual',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_TO_CURSOR',objects:['Keep B','Keep A'],active:'Keep B'}},
  {op:'objects_to_cursor_keep_offset',route:'/api/preflight-objects-to-cursor-keep-offset',cancel:'/api/cancel-objects-to-cursor-keep-offset',field:'selection',object:'Keep B',data:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:['Keep B','Keep A'],active:'Keep B'}}
 ]
 const own={op:autoSmoothOp,route:pre,cancel,field:'selection',object:'Keep B',data:selection('Keep B')}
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
 const oldShade=await open(own);await reject(s.post('/api/edit',{op:'object_shading',object:'Ordinary Delete',revision:rev,data:{mode:'OBJECT',selected:['Ordinary Delete'],smooth:true,keepSharpEdges:false}}),422);await close(oldShade,false);assert.deepEqual(await s.stamp(),initial)
 const passive=await open(own);await s.state(own.object);await s.req('/api/version');await s.down();await close(passive,true);assert.deepEqual(await s.stamp(),initial)
 const fresh=await open(own),r=await commit(fresh),v=await r.json();assert.equal(r.status,200,JSON.stringify(v).slice(0,500))
 const parsed=validateAutoSmoothPreflight(fresh.p,{object:own.object,revision:rev,sequence:fresh.p.sequence,selection:own.data})
 assert.ok(parsed&&validateAutoSmoothCommit(v,parsed.plan,rev))
 await reject(s.post('/api/edit',{op:'undo',object:own.object,revision:rev+1,data:{}}),200);assert.deepEqual(await s.down(),initial.bytes)
 t.diagnostic('18 directed cancel and 18 stale commit pairs incl same-group CORE17–20 and CORE21')
})

test('CORE21 actual native post-apply failure and post-save corrupted receipt roll back archive and live peer state', {timeout:180000,skip:!gate},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'fault-source.blend');rt.native('create',['rich',source])
 const project=path.join(rt.tmp,'fault-project');await fs.mkdir(project);await fs.cp(path.join(root,'server'),path.join(project,'server'),{recursive:true})
 await fs.symlink(path.join(root,'dist'),path.join(project,'dist'),'dir');await fs.symlink(path.join(root,'src'),path.join(project,'src'),'dir')
 const worker=path.join(project,'server/worker.py');let code=await fs.readFile(worker,'utf8')
 const marker="        result=auto_smooth_commit(bpy,ob,p.get('object'),data,os.environ,snapshot,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)\n        save(p['output'])"
 assert.equal(code.split(marker).length,2,'exact production commit insertion witness required')
 const fault=path.join(rt.tmp,'before-save-fault'),badReply=path.join(rt.tmp,'after-save-fault')
 code=code.replace(marker,"        result=auto_smooth_commit(bpy,ob,p.get('object'),data,os.environ,snapshot,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)\n"+
  "        if os.path.exists(os.environ['TEST_CORE21_BEFORE_SAVE']):\n            os.unlink(os.environ['TEST_CORE21_BEFORE_SAVE'])\n            raise ValueError('TEST ONLY: native apply completed before save')\n        save(p['output'])")
 const reply="        answer = {\"id\": req['id'], \"ok\": True, \"payload\": execute(req)}"
 assert.equal(code.split(reply).length,2,'exact worker reply insertion witness')
 code=code.replace(reply,reply+"\n        if req.get('op')=='object_auto_smooth' and os.path.exists(os.environ['TEST_CORE21_AFTER_SAVE']):\n"+
  "            os.unlink(os.environ['TEST_CORE21_AFTER_SAVE'])\n            receipt=answer['payload']['objectAutoSmooth']\n            receipt['stock']['relation']['childArchive']=False")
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
  writeFileSync(process.env.TEST_CORE21_WORKER_PID,String(child.pid))
 return child
}
syncBuiltinESMExports()
`)
 const s=await rt.launch(source,'on',project,{TEST_CORE21_BEFORE_SAVE:fault,TEST_CORE21_AFTER_SAVE:badReply,TEST_CORE21_WORKER_PID:pidFile},observeFile)
 const before=await s.stamp(),base=await rt.read(before.bytes,'fault-before')
 let sequence=0
 for(const markerFile of [fault,badReply]){
  const r=request(s,rich,++sequence),issued=await issue(s,r)
  await fs.writeFile(markerFile,'one-shot')
  await reject(confirm(s,r,issued.p),422)
  await assert.rejects(fs.access(markerFile)) // fault actually consumed
  const other=await s.state(sibling);assert.deepEqual(other.mesh.modifiers,[])
  const uncached=await s.state(rich);assert.deepEqual(uncached.mesh.modifiers,[])
  assert.equal(uncached.mesh.objectAutoSmooth.smoothBefore,base.source[rich].smooth.filter(Boolean).length)
  assert.equal(uncached.mesh.objectAutoSmooth.canAdd,true)
  assert.deepEqual(uncached.mesh.sharpEdges,base.source[rich].sharp.flatMap((x,i)=>x?[i]:[]))
  assert.deepEqual(await s.stamp(),before)
 }
 // Same entry/revision after an actual worker generation replacement must
 // not inherit the older exact proof. Passive material-library read boots the
 // worker without a browser active-object focus change.
 const old=request(s,rich,++sequence),stale=await issue(s,old)
 const pid=Number(await fs.readFile(pidFile,'utf8'));assert.ok(Number.isSafeInteger(pid)&&pid>1)
 process.kill(pid,'SIGKILL')
 const ended=Date.now()+10000
 while(true){try{process.kill(pid,0)}catch(e){assert.equal(e.code,'ESRCH');break}
  if(Date.now()>ended)assert.fail('Synthetic worker did not exit');await new Promise(r=>setTimeout(r,25))
 }
 const read=await s.req('/api/material-library?object='+encodeURIComponent(rich)+'&revision='+old.revision+'&q=',{headers:s.headers})
 assert.equal(read.status,200,await read.clone().text())
 assert.notEqual(Number(await fs.readFile(pidFile,'utf8')),pid)
 await reject(confirm(s,old,stale.p),422);assert.deepEqual(await s.stamp(),before)
 const r=request(s,rich,++sequence),issued=await issue(s,r),res=await confirm(s,r,issued.p),v=await res.json()
 assert.equal(res.status,200,JSON.stringify(v).slice(0,500));assert.ok(validateAutoSmoothCommit(v,issued.plan,r.revision))
 await reject(s.post('/api/edit',{op:'undo',object:rich,revision:r.revision+1,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
})

test('CORE21 actual downloaded stock archive portable reopen with only disposable exact stock removed', {timeout:240000,skip:!gate},async t=>{
 const rt=await runtime(t),original=path.resolve(rt.blender),sourceRoot=path.dirname(original),isolatedRuntime=path.join(rt.tmp,'isolated-runtime')
 const stockRel='5.3/datafiles/assets/nodes/geometry_nodes_essentials.blend',globalStock=path.join(sourceRoot,stockRel)
 const hash=b=>createHash('sha256').update(b).digest('hex'),globalHash=hash(await fs.readFile(globalStock))
 assert.equal(globalHash,'4271f315f5703d26ab412888a4212303ce3fb667b87c48538c1c0960e391611c')
 await fs.mkdir(isolatedRuntime);const binary=path.join(isolatedRuntime,'blender');await fs.copyFile(original,binary);await fs.chmod(binary,0o755)
 assert.equal(hash(await fs.readFile(binary)),hash(await fs.readFile(original)))
 async function siblings(from,to,excluded){
  await fs.mkdir(to,{recursive:true})
  for(const item of await fs.readdir(from,{withFileTypes:true}))if(!excluded.includes(item.name))
   await fs.symlink(path.join(from,item.name),path.join(to,item.name),item.isDirectory()?'dir':'file')
 }
 await siblings(sourceRoot,isolatedRuntime,[path.basename(original),'5.3'])
 await siblings(path.join(sourceRoot,'5.3'),path.join(isolatedRuntime,'5.3'),['datafiles'])
 await siblings(path.join(sourceRoot,'5.3/datafiles'),path.join(isolatedRuntime,'5.3/datafiles'),['assets'])
 await siblings(path.join(sourceRoot,'5.3/datafiles/assets'),path.join(isolatedRuntime,'5.3/datafiles/assets'),['nodes'])
 await siblings(path.join(sourceRoot,'5.3/datafiles/assets/nodes'),path.join(isolatedRuntime,'5.3/datafiles/assets/nodes'),['geometry_nodes_essentials.blend'])
 const localStock=path.join(isolatedRuntime,stockRel);await fs.copyFile(globalStock,localStock);assert.equal(hash(await fs.readFile(localStock)),globalHash)
 const env={BLENDER_BIN:binary,BLENDER_SYSTEM_DATAFILES:path.join(isolatedRuntime,'5.3/datafiles')}
 const source=path.join(rt.tmp,'portable-rich.blend');rt.native('create',['rich',source],[],fixture,binary,env)
 const s=await rt.launch(source,'on',root,env),before=await s.stamp(),r=request(s,rich,1,30),issued=await issue(s,r)
 const res=await confirm(s,r,issued.p),v=await res.json();assert.equal(res.status,200,JSON.stringify(v).slice(0,1200));assert.ok(validateAutoSmoothCommit(v,issued.plan,r.revision))
 const after=await s.stamp(),bytes=after.bytes,archive=path.join(rt.tmp,'relocation','deeper','portable-downloaded.blend')
 await fs.mkdir(path.dirname(archive),{recursive:true});await fs.writeFile(archive,bytes)
 const file=await committedFile(s,after),present=await rt.inspectFile(file,'portable-original-depth',fixture,binary,env)
 await assertOriginalStockPaths(present,file,localStock)
 // Keep a byte-identical matched-depth download outside the server archive,
 // plus the deliberately deeper relocated download written above.  Reopen both
 // while the stock exists and after removing the disposable source.
 const matchedTag='portable-matched/present',matched=await rt.read(bytes,matchedTag,fixture,binary,env)
 assert.deepEqual(matched,present)
 const relocated=await rt.inspectFile(archive,'portable-relocated-present',fixture,binary,env)
 assertRelocatedStock(relocated,present,archive)
 await reject(s.post('/api/edit',{op:'undo',object:rich,revision:v.revision,data:{}}),200);assert.deepEqual(await s.down(),before.bytes)
 await rt.stop()
 await fs.unlink(localStock);await assert.rejects(fs.access(localStock));assert.equal(hash(await fs.readFile(globalStock)),globalHash)
 for(let i=1;i<=2;i++){
  assert.deepEqual(await rt.inspectFile(path.join(rt.tmp,matchedTag+'.blend'),'portable-matched-absent-'+i,fixture,binary,env),present)
  const absentRelocated=await rt.inspectFile(archive,'portable-relocated-absent-'+i,fixture,binary,env)
  assertRelocatedStock(absentRelocated,present,archive)
 }
 assert.deepEqual(await fs.readFile(path.join(rt.tmp,matchedTag+'.blend')),bytes)
 assert.deepEqual(await fs.readFile(archive),bytes)
 const absent=await rt.launch(archive,'on',root,env),absentBefore=await absent.stamp(),state=await absent.state(rich)
 assert.match(state.objectAutoSmoothCapability.block,/missing|hash mismatch/);assert.equal(state.mesh.objectAutoSmoothStock,undefined)
 assert.equal(state.mesh.evaluated,null);await reject(absent.post(pre,request(absent,rich,1)),422)
 assert.deepEqual(await absent.stamp(),absentBefore);assert.equal(hash(await fs.readFile(globalStock)),globalHash)
})

test('CORE21 actual Blender4.3 unsupported runtime preflight/confirm/cancel, legacy shading independent', {timeout:180000,skip:!gate43},async t=>{
 const rt=await runtime(t),source=path.join(rt.tmp,'unsupported43.blend')
 rt.native('create',['rich',source]);const s=await rt.launch(source,'on',root,{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'}),before=await s.stamp(),r=request(s,rich,1)
 const state=await s.state(rich);assert.match(state.objectAutoSmoothCapability.block,/requires exact official Blender/)
 await reject(s.post(pre,r),422);await reject(confirm(s,r,{proof:'a'.repeat(64)}),422);const cancelled=await s.post(cancel,cancelBody(r,{proof:'a'.repeat(64)}));assert.equal(cancelled.status,200);assert.deepEqual(await cancelled.json(),{cancelled:false,revision:r.revision})
 assert.deepEqual(await s.stamp(),before)
 await reject(s.post('/api/edit',{op:'object_shading',object:rich,revision:r.revision,data:{mode:'OBJECT',selected:[rich],smooth:true,keepSharpEdges:true}}),200)
})
