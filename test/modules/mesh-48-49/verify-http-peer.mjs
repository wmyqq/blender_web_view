// Functional-only direct HTTP cross-tool proof retirement on disjoint native
// regions, always isolated archive and explicit CLI; no normal-discovery side effects.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,readdir,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const app=resolve(process.argv[2]??'.'),source=resolve(process.argv[3]),archive=await mkdtemp(join(tmpdir(),'mesh48-49-peer-'))
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env:{...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:'blender',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit')
 try{
  const base=await new Promise((resolve,reject)=>{let logs='',err='';const timer=setTimeout(()=>reject(Error('startup timeout '+err)),45000)
   child.stdout.on('data',b=>{logs+=b;const hit=logs.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/);if(hit){clearTimeout(timer);resolve(hit[1])}})
   child.stderr.on('data',b=>{err+=b});child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})
  })
  let token,revision,sequence=0,n=0
  async function req(route,data=null,expect=200){
   const res=await fetch(base+route,{method:data?'POST':'GET',headers:{...(token?{'X-Modeler-Token':token}:{}),...(data?{'Content-Type':'application/json',origin:base}:{})},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(45000)})
   if(res.status!==expect)throw Error(route+' '+res.status+' '+await res.text())
   return route==='/api/download'?Buffer.from(await res.arrayBuffer()):res.json()
  }
  const initial=await req('/api/state?object=Cube');token=initial.token;revision=initial.revision
  assert.equal(initial.trisToQuadsEnabled,true);assert.equal(initial.bridgeEdgeLoopsEnabled,true)
  const stamp=async()=>[await req('/api/download'),await readFile(join(archive,'history.json')),(await readdir(archive)).sort()]
  const before=await stamp(),same=async()=>{assert.deepEqual(await stamp(),before);n++}
  const quads={mode:'f',ids:initial.mesh.faces.flatMap((f,i)=>f.length===3?[i]:[]),faceThreshold:40*Math.PI/180,shapeThreshold:40*Math.PI/180,uvs:false,vcols:false,seam:false,sharp:false,materials:false}
  const bridge={mode:'e',ids:initial.mesh.edges.flatMap((e,i)=>e.every(v=>v<8)?[i]:[]),type:'SINGLE',useMerge:false,mergeFactor:.5,twistOffset:0,numberCuts:1,interpolation:'LINEAR',smoothness:1,profileShapeFactor:0,profileShape:'SMOOTH'}
  assert.equal(quads.ids.length,2);assert.equal(bridge.ids.length,8)
  const qPrev=()=>req('/api/preview-tris-to-quads',{object:'Cube',revision,sequence:++sequence,triangles:quads})
  const bPrev=()=>req('/api/preview-bridge-edge-loops',{object:'Cube',revision,sequence:++sequence,bridge})
  const qApply=(p,status=200)=>req('/api/tris-to-quads',{object:'Cube',revision,op:'tris_to_quads',data:{...quads,confirm:true,sequence:p.sequence,proof:p.proof}},status)
  const bApply=(p,status=200)=>req('/api/bridge-edge-loops',{object:'Cube',revision,op:'bridge_edge_loops_native',data:{...bridge,confirm:true,sequence:p.sequence,proof:p.proof}},status)
  const oldQ=await qPrev();await bPrev();await qApply(oldQ,422);await same()
  const oldB=await bPrev();await qPrev();await bApply(oldB,422);await same()
  const q=await qPrev();assert.deepEqual(q.after,[12,12,3]);const qSaved=await qApply(q);assert.equal(qSaved.revision,++revision);assert.deepEqual(qSaved.mesh.count,q.after)
  let u=await req('/api/edit',{object:'Cube',revision,op:'undo',data:{}});assert.equal(u.revision,++revision);assert.deepEqual(await req('/api/download'),before[0])
  const b=await bPrev();const bSaved=await bApply(b);assert.equal(bSaved.revision,++revision);assert.deepEqual(bSaved.mesh.count,b.after)
  u=await req('/api/edit',{object:'Cube',revision,op:'undo',data:{}});assert.equal(u.revision,++revision);assert.deepEqual(await req('/api/download'),before[0])
  console.log('M48_M49_PEER_PASS',JSON.stringify({nativeBothDirections:true,zeroWriteChecks:n,quads:q.after,bridge:b.after,undoExact:2,archive}))
 }finally{child.kill();const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited}finally{clearTimeout(timer)}}
}
