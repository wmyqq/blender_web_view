import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('./five-peer-fixture.py',import.meta.url))

// The existing four-peer matrix covers those twelve ordered pairs. Here
// addition of material preservation introduces exactly eight new pairs.
// Both directions use the genuine native preview RPC, not mocked receipts.
test('DRAFT five-peer native CORE14 directed retirement/cancel/stale edit + CORE13 plain preflight + fresh preserve undo',
 {timeout:600000,skip:process.env.MODELER_RUN_DRAFT_CORE14_PEERS!=='1'},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core14-five-peer-')),source=path.join(tmp,'source.blend'),archive=path.join(tmp,'archive')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 // M45/M46 now use their verified release defaults, not old draft flags.
 for(const name of ['MODELER_DISABLE_SUBDIVIDE_WIRE','MODELER_DISABLE_EXTRUDE_VERTEX','MODELER_ENABLE_DRAFT_SUBDIVIDE_WIRE','MODELER_ENABLE_DRAFT_EXTRUDE_VERTEX'])delete env[name]
 let child,closed
 t.after(async()=>{if(child){if(child.exitCode===null&&child.signalCode===null)child.kill();const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}await fs.rm(tmp,{recursive:true,force:true})})
 execFileSync(blender,['-b','-t','1','--factory-startup','-Y','--python-exit-code','13','--python',fixture,'--',source],
  {encoding:'utf8',timeout:60000,env})
 const original=await fs.readFile(source)
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',
  MODELER_DISABLE_COLLAPSE:'0',MODELER_DISABLE_DELETE_EDGE_LOOP:'0',MODELER_DISABLE_OBJECT_DELETE:'0',
  MODELER_ENABLE_DRAFT_MATERIAL_PRESERVE:'1'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),60000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(35000)})
 const state=async n=>(await req('/api/state'+(n?'?object='+encodeURIComponent(n):''))).json()
 const init=await state('Bare Wires'),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
 const download=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
 const stamp=async()=>({bytes:await download(),journal:await fs.readFile(path.join(archive,'history.json')),
  files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
 const post=(route,data)=>req(route,{method:'POST',headers,body:JSON.stringify(data)})
 assert.equal(init.collapseWireEnabled,true);assert.equal(init.deleteEdgeLoopEnabled,true)
 assert.equal(init.subdivideWireEnabled,true);assert.equal(init.extrudeVertexEnabled,true);assert.equal(init.materialPreserveEnabled,true);assert.equal(init.objectDeleteEnabled,true)
 const bare=init.mesh,ring=(await state('Ring Peer')).mesh
 assert.equal(bare.subdivideWireBlock,null);assert.equal(bare.extrudeVertexBlock,null);assert.equal(bare.collapseWireBlock,null);assert.equal(ring.deleteEdgeLoopBlock,null)
 const edge=bare.subdivideWireCandidates[0],isolated=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 assert.ok(Number.isSafeInteger(edge)&&Number.isSafeInteger(isolated));assert.equal(ring.deleteEdgeLoopCandidates.length,4)
 const prior=[
  {name:'M43',op:'collapse_wire',preview:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[edge]},before:[8,4,0],after:[7,3,0]},
  {name:'M44',op:'delete_edge_loop',preview:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true},before:[12,20,10],after:[8,12,6]},
  {name:'M45',op:'subdivide_wire',preview:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[edge],cuts:1,smoothness:0},before:[8,4,0],after:[9,5,0]},
  {name:'M46',op:'extrude_vertex_wire',preview:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[isolated],axis:'X',distance:1.25},before:[8,4,0],after:[9,5,0]}
 ]
 const target='Exclusive Donor',material='Five Peer Material',policy='PRESERVE_FAKE_USER'
 const retained={name:'CORE14',op:'delete_mesh_object_preserve_material',preview:'/api/preflight-material-preserve-delete',
  cancel:'/api/cancel-material-preserve-delete',field:'selection',object:target,data:{mode:'OBJECT',selected:[target]}}
 let revision=init.revision,sequence=0
 const base=await stamp()
 async function issue(spec){
  const seq=++sequence,r=await post(spec.preview,{object:spec.object,revision,sequence:seq,[spec.field]:spec.data}),p=await r.json()
  assert.equal(r.status,200,spec.name+': '+JSON.stringify(p))
  assert.equal(p.object,spec.object);assert.equal(p.revision,revision);assert.equal(p.sequence,seq);assert.match(p.proof,/^[0-9a-f]{64}$/)
  if(spec===retained){
   assert.deepEqual(p.material,{name:material,users:1,fakeUser:false,realUsers:1,disposition:policy})
   assert.deepEqual(p.count,[4,4,1]);assert.equal(p.scopeSignature,undefined)
  }else {assert.deepEqual(p.before,spec.before);assert.deepEqual(p.after,spec.after)}
  return {spec,p}
 }
 async function cancel({spec,p},expected){
  const r=await post(spec.cancel,{object:p.object,revision:p.revision,sequence:p.sequence,proof:p.proof})
  assert.equal(r.status,200,spec.name);assert.deepEqual(await r.json(),{cancelled:expected,revision})
 }
 function confirm({spec,p}){
  const data={...spec.data,confirm:true,sequence:p.sequence,proof:p.proof}
  if(spec===retained)Object.assign(data,{material,materialDisposition:policy})
  return post('/api/edit',{op:spec.op,object:spec.object,revision:p.revision,data})
 }
 // Late cancellation of the first proof must be harmless to the new peer.
 const pairs=prior.flatMap(x=>[[retained,x],[x,retained]])
 for(const [a,b] of pairs){
  const first=await issue(a),latest=await issue(b)
  await cancel(first,false);await cancel(latest,true)
  assert.deepEqual(await stamp(),base,a.name+'→'+b.name+' no write')
 }
 // Stale write intent fails and retires even the newest *other* context.
 for(const [a,b] of pairs){
  const first=await issue(a),latest=await issue(b)
  const response=await confirm(first)
  assert.equal(response.status,422,a.name+' stale after '+b.name+': '+await response.clone().text())
  await cancel(latest,false)
  assert.deepEqual(await stamp(),base,a.name+' stale commit no write')
 }
 // CORE13 ordinary preflight has no opaque token and remains a separate
 // native checked confirmation route. It retires each true proof.
 for(const spec of [...prior,retained]){
  const issued=await issue(spec),r=await post('/api/preflight-object-delete',{object:'Ordinary Delete',revision,sequence:++sequence,
   selection:{mode:'OBJECT',selected:['Ordinary Delete']}}),body=await r.json()
  assert.equal(r.status,200,JSON.stringify(body));assert.equal(body.object,'Ordinary Delete');assert.deepEqual(body.count,[3,3,1]);assert.equal(body.proof,undefined)
  await cancel(issued,false);assert.deepEqual(await stamp(),base)
 }
 // Proof-free intentional mesh preview retires all pending proofs; mere
 // passive same-object read/download/version does not.
 for(const spec of [...prior,retained]){
  const issued=await issue(spec)
  await state(spec.object);await download();await req('/api/version')
  const r=await post('/api/preview-delete',{object:'Ordinary Delete',revision,sequence:++sequence,delete:{mode:'f',ids:[0],kind:'faces'}})
  assert.equal(r.status,200,await r.clone().text())
  await cancel(issued,false);assert.deepEqual(await stamp(),base)
  const fresh=await issue(spec)
  await state(spec.object);await download();await req('/api/version')
  await cancel(fresh,true);assert.deepEqual(await stamp(),base)
 }
 // A fresh preserve preview is still actionable after matrix churn. Native
 // worker itself certifies the actual output reopened before publication.
 const issued=await issue(retained),r=await confirm(issued),result=await r.json()
 assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision)
 assert.equal(result.objects.some(x=>x.name===target),false);assert.equal(result.objects.some(x=>x.name==='Ordinary Delete'),true)
 assert.deepEqual(result.objectDeletion.material,{name:material,disposition:policy,fakeUser:true,retainedNow:true,realUsers:0,persistent:true})
 assert.equal((await confirm(issued)).status,409)
 const undo=await post('/api/edit',{op:'undo',object:target,revision,data:{}})
 assert.equal(undo.status,200,await undo.clone().text());revision++
 assert.deepEqual(await download(),base.bytes)
 assert.deepEqual(await fs.readFile(source),original)
 console.log('CORE14_FIVE_PEER_NATIVE_PASS',JSON.stringify({directedCancel:pairs.length,staleCommit:pairs.length,ordinaryPreflight:5,legacyPreview:5,
  passiveRead:5,preserveRevision:revision-1,undoRevision:revision}))
})
