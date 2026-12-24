import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('../mesh-45/subdivide-wire-fixture.py',import.meta.url))
// Draft only: use one actual disposable project and its existing native
// geometry fixture. Source fixture is unchanged; no synthetic preview response.
test('Combined native HTTP four-peer retirement matrix, exact stale cancellation, no-write and fresh subdivide/extrude round trips',
 {timeout:600000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-four-peer-')),source=path.join(tmp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13','--python',fixture,'--','create',source],
  {encoding:'utf8',timeout:60000,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}})
 const original=await fs.readFile(source)
 let child,closed
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  child=null;closed=null
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 async function launch(enabled){
  const archive=path.join(tmp,enabled?'enabled':'disabled')
  const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config'),MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'}
  for(const flag of ['MODELER_DISABLE_COLLAPSE','MODELER_DISABLE_DELETE_EDGE_LOOP','MODELER_DISABLE_SUBDIVIDE_WIRE','MODELER_DISABLE_EXTRUDE_VERTEX'])delete env[flag]
  // Default path deliberately has neither M45 nor M46 flag set.
  if(!enabled){env.MODELER_DISABLE_SUBDIVIDE_WIRE='1';env.MODELER_DISABLE_EXTRUDE_VERTEX='1'}
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),60000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(35000)})
  const state=async name=>(await req('/api/state?object='+encodeURIComponent(name))).json()
  const init=await state('Bare Wires'),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(route,data)=>req(route,{method:'POST',headers,body:JSON.stringify(data)})
  return {archive,state,init,down,stamp,post}
 }
 const s=await launch(true)
 assert.equal(s.init.collapseWireEnabled,true);assert.equal(s.init.deleteEdgeLoopEnabled,true)
 assert.equal(s.init.subdivideWireEnabled,true);assert.equal(s.init.extrudeVertexEnabled,true)
 const bare=s.init.mesh,ring=(await s.state('Ring Peer')).mesh
 assert.equal(bare.subdivideWireBlock,null);assert.equal(bare.extrudeVertexBlock,null);assert.equal(bare.collapseWireBlock,null);assert.equal(ring.deleteEdgeLoopBlock,null)
 const edge=bare.subdivideWireCandidates[0],isolated=bare.extrudeVertexCandidates.find(i=>!bare.edges.some(e=>e.includes(i)))
 assert.ok(Number.isSafeInteger(edge)&&Number.isSafeInteger(isolated));assert.equal(ring.deleteEdgeLoopCandidates.length,4)
 const specs=[
  {name:'M43',op:'collapse_wire',preview:'/api/preview-collapse',cancel:'/api/cancel-collapse',field:'collapse',object:'Bare Wires',data:{mode:'v',ids:bare.edges[edge]},before:[8,4,0],after:[7,3,0],receipt:'collapseWire'},
  {name:'M44',op:'delete_edge_loop',preview:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop',field:'edgeLoop',object:'Ring Peer',data:{mode:'e',ids:ring.deleteEdgeLoopCandidates,faceSplit:true},before:[12,20,10],after:[8,12,6],receipt:'deleteEdgeLoop'},
  {name:'M45',op:'subdivide_wire',preview:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire',field:'subdivide',object:'Bare Wires',data:{mode:'e',ids:[edge],cuts:1,smoothness:0},before:[8,4,0],after:[9,5,0],receipt:'subdivideWire'},
  {name:'M46',op:'extrude_vertex_wire',preview:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex',field:'extrudeVertex',object:'Bare Wires',data:{mode:'v',ids:[isolated],axis:'X',distance:1.25},before:[8,4,0],after:[9,5,0],receipt:'extrudeVertex'}
 ]
 let revision=s.init.revision,sequence=0
 const initial=await s.stamp()
 const issue=async(spec)=>{
  const seq=++sequence,r=await s.post(spec.preview,{object:spec.object,revision,sequence:seq,[spec.field]:spec.data}),p=await r.json()
  assert.equal(r.status,200,spec.name+': '+JSON.stringify(p))
  assert.equal(p.object,spec.object);assert.equal(p.revision,revision);assert.equal(p.sequence,seq)
  assert.match(p.proof,/^[0-9a-f]{64}$/);assert.deepEqual(p.before,spec.before);assert.deepEqual(p.after,spec.after)
  return {spec,p}
 }
 const cancel=async({spec,p},expected)=>{const r=await s.post(spec.cancel,{object:p.object,revision:p.revision,sequence:p.sequence,proof:p.proof})
  assert.equal(r.status,200,spec.name);assert.deepEqual(await r.json(),{cancelled:expected,revision})}
 const confirm=({spec,p})=>s.post('/api/edit',{op:spec.op,object:spec.object,revision:p.revision,data:{...spec.data,confirm:true,sequence:p.sequence,proof:p.proof}})
 // Twelve directed pair cases: old peer late cancel cannot revoke a new
 // peer token, even on different objects/same revision. No write in matrix.
 for(const a of specs)for(const b of specs)if(a!==b){
  const first=await issue(a),latest=await issue(b)
  await cancel(first,false);await cancel(latest,true)
  assert.deepEqual(await s.stamp(),initial,a.name+'→'+b.name)
 }
 // Stale commit is deliberately fail-closed: it retires the newer peer too.
 // Fresh preview required before any subsequent valid commit.
 for(const [a,b] of [[specs[2],specs[3]],[specs[3],specs[2]],[specs[0],specs[2]],[specs[1],specs[3]]]){
  const first=await issue(a),latest=await issue(b)
  assert.equal((await confirm(first)).status,422,a.name+' stale')
  await cancel(latest,false);assert.deepEqual(await s.stamp(),initial)
 }
 // Both new APIs genuinely write from a fresh proof onto a disposable
 // archive, return the certified raw native result, and undo byte-for-byte.
 for(const spec of specs.slice(2)){
  const before=await s.stamp(),issued=await issue(spec)
  assert.deepEqual(await s.stamp(),before)
  const res=await confirm(issued),body=await res.json()
  assert.equal(res.status,200,JSON.stringify(body));assert.equal(body.revision,++revision)
  assert.deepEqual(body.mesh.count,spec.after)
  const receipt=body[spec.receipt]
  for(const field of ['kind','sourceIds','before','after','vertices','edges','outerMap','selected','selectedDomains'])assert.deepEqual(receipt[field],issued.p[field],field)
  assert.equal((await confirm(issued)).status,409)
  const undo=await s.post('/api/edit',{op:'undo',object:spec.object,revision,data:{}})
  assert.equal(undo.status,200,await undo.clone().text());revision++
  assert.deepEqual(await s.down(),initial.bytes)
 }
 assert.deepEqual(await fs.readFile(source),original);await stop()
 await t.test('both explicit kill switches remove capabilities and independently reject each preview/edit/cancel without archive change',async()=>{
  const off=await launch(false),before=await off.stamp(),rev=off.init.revision
  assert.equal(off.init.collapseWireEnabled,true);assert.equal(off.init.deleteEdgeLoopEnabled,true)
  assert.equal(off.init.subdivideWireEnabled,undefined);assert.equal(off.init.extrudeVertexEnabled,undefined)
  assert.equal(off.init.mesh.subdivideWireBlock,undefined);assert.equal(off.init.mesh.extrudeVertexBlock,undefined)
  assert.equal(off.init.mesh.subdivideWireCandidates,undefined);assert.equal(off.init.mesh.extrudeVertexCandidates,undefined)
  for(const spec of specs.slice(2)){
   const proof='a'.repeat(64),common={object:spec.object,revision:rev,sequence:1}
   for(const [route,packet] of [[spec.preview,{...common,[spec.field]:spec.data}],[spec.cancel,{...common,proof}],['/api/edit',{op:spec.op,object:spec.object,revision:rev,data:{...spec.data,confirm:true,sequence:1,proof}}]]){
    const r=await off.post(route,packet);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await off.stamp(),before)
   }
  }
  await stop()
 })
 assert.deepEqual(await fs.readFile(source),original)
})
