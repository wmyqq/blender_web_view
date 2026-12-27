/** Focused real HTTP acceptance for PAIRS with unequal pair sizes.
 * Run after building: node test/modules/mesh-49/verify_http_bridge_pairs_mixed.mjs --app .
 */
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const fixture = fileURLToPath(new URL('verify_native_bridge_pairs_mixed.py',import.meta.url))
const order = a => [...a].sort((x,y)=>x-y)
const rotate = a => {
  const start=a.indexOf(Math.min(...a))
  return [...a.slice(start),...a.slice(0,start)]
}
const incKey = a => a.join(',')
const topo = r => [r.vertices,
  r.edges.map(e=>incKey(order(e))).sort(),
  r.faces.map(f=>incKey(rotate(f))).sort()]

// Independent exact normalization: zero cuts/no merge retains original
// vertices and merely creates bridge incidences. Edge/face/corner storage can
// reorder, but material, attribute, selection and UV data cannot change.
function canonical(mesh) {
  mesh = structuredClone(mesh)
  const eIndices=mesh.edges.map((_,i)=>i).sort((a,b)=>
    incKey(order(mesh.edges[a][0])).localeCompare(incKey(order(mesh.edges[b][0]))))
  const fIndices=mesh.faces.map((_,i)=>i).sort((a,b)=>
    incKey(rotate(mesh.faces[a][0])).localeCompare(incKey(rotate(mesh.faces[b][0]))))
  const eMap=Object.fromEntries(eIndices.map((i,rank)=>[i,rank]))
  const fMap=Object.fromEntries(fIndices.map((i,rank)=>[i,rank]))
  const corners=fIndices.flatMap(i=>{
    const f=mesh.faces[i], vs=f[0]
    return rotate(vs).map(v=>f[1][vs.indexOf(v)])
  })
  let corner=0
  mesh.edges=eIndices.map(i=>[order(mesh.edges[i][0]),...mesh.edges[i].slice(1)])
  mesh.faces=fIndices.map(i=>{
    const f=mesh.faces[i], ring=rotate(f[0])
    return [ring,ring.map(()=>corner++),...f.slice(2)]
  })
  mesh.loops=corners.map(i=>[mesh.loops[i][0],eMap[mesh.loops[i][1]]])
  mesh.selectedDomains.e=order(mesh.selectedDomains.e.map(i=>eMap[i]))
  mesh.selectedDomains.f=order(mesh.selectedDomains.f.map(i=>fMap[i]))
  const ranks={POINT:mesh.verts.map((_,i)=>i),EDGE:eIndices,FACE:fIndices,CORNER:corners}
  for(const [name,[domain,kind,values]] of Object.entries(mesh.attributes)){
    mesh.attributes[name]=[domain,kind,ranks[domain].map(i=>{
      const v=values[i]
      return name==='.edge_verts'?order(v):name==='.corner_edge'?eMap[v]:v
    })]
  }
  return mesh
}

if (!process.env.NODE_TEST_CONTEXT) await run()

async function run(){
  const arg=process.argv.indexOf('--app'), cwd=path.resolve(arg<0?'.':process.argv[arg+1])
  const keep=process.argv.includes('--keep')
  const temp=await mkdtemp(path.join(tmpdir(),'mesh49-http-pairs-'))
  const source=path.join(temp,'source.blend'), archive=path.join(temp,'archive')
  const nativeJson=path.join(temp,'oracle.json'), current=path.join(temp,'current.blend')
  const sourceConfig=path.join(temp,'config')
  const exe=process.env.BLENDER_BIN||'blender'
  const native=(action,output,blend)=>execFileSync(exe,[
    '-b','-t','2','--factory-startup','-Y',...(blend?[blend]:[]),
    '--python-exit-code','13','--python',fixture,'--',action,output,
  ],{env:{...process.env,BLENDER_USER_CONFIG:sourceConfig},encoding:'utf8',timeout:60000})
  let child, exited
  try {
    native('create',source)
    process.stdout.write(native('oracle',nativeJson,source))
    const oracle=JSON.parse(await readFile(nativeJson,'utf8'))
    const [accept,reject]=oracle.cases
    const env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,
      BLENDER_BIN:exe,BLENDER_USER_CONFIG:sourceConfig,PORT:'0'}
    delete env.MODELER_DISABLE_BRIDGE_EDGE_LOOPS
    child=spawn(process.execPath,['server/index.mjs'],{cwd,env,stdio:['ignore','pipe','pipe']})
    exited=once(child,'exit')
    let error=''
    child.stderr.on('data',x=>{error+=x})
    const origin=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('HTTP startup expired: '+error)),45000)
      let stdout=''
      child.stdout.on('data',x=>{
        stdout+=x
        const m=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
        if(m){clearTimeout(timer);resolve(m[1])}
      })
      child.once('exit',c=>{clearTimeout(timer);reject(Error('early server exit '+c+': '+error))})
    })
    let token
    const req=async(route,data,status=200)=>{
      const options={signal:AbortSignal.timeout(45000),headers:{connection:'close'}}
      if(data!==undefined){
        options.method='POST';options.body=JSON.stringify(data)
        Object.assign(options.headers,{'content-type':'application/json','x-modeler-token':token,origin})
      }
      const r=await fetch(origin+route,options)
      if(route==='/api/download'){assert.equal(r.status,status);return Buffer.from(await r.arrayBuffer())}
      const raw=await r.text();assert.equal(r.status,status,route+' '+raw.slice(0,700))
      return JSON.parse(raw)
    }
    const state=o=>req('/api/state?object='+encodeURIComponent(o))
    const initial=await state(reject.object);token=initial.token
    assert.equal(initial.bridgeEdgeLoopsEnabled,true)
    const stamp=async()=>({bytes:await req('/api/download'),history:await readFile(path.join(archive,'history.json')),
      files:(await readdir(archive)).sort()})
    const start=await stamp(), revision=initial.revision
    let seq=0, checks=0
    const unchanged=async()=>{assert.deepEqual(await stamp(),start);checks++}
    const params=c=>({mode:c.mode,ids:[...c.ids].reverse(),...c.options})
    const preview=(c,status=200)=>req('/api/preview-bridge-edge-loops',
      {object:c.object,revision,sequence:++seq,bridge:params(c)},status)
    const invalid=await preview(reject,422)
    assert.equal(typeof invalid.error,'string')
    await unchanged()
    const invalidCommit=await req('/api/bridge-edge-loops',
      {object:reject.object,revision,op:'bridge_edge_loops_native',data:{...params(reject),confirm:true,sequence:seq,proof:'0'.repeat(64)}},422)
    assert.equal(typeof invalidCommit.error,'string')
    await unchanged()
    await state(accept.object)
    const p=await preview(accept)
    assert.deepEqual(p.before,accept.before);assert.deepEqual(p.after,accept.after)
    const m=accept.mesh
    assert.deepEqual(topo(p),topo({vertices:m.verts.map(x=>x[0]),edges:m.edges.map(x=>x[0]),faces:m.faces.map(x=>x[0])}))
    await unchanged()
    const r=await req('/api/bridge-edge-loops',{
      object:accept.object,revision,op:'bridge_edge_loops_native',
      data:{...params(accept),confirm:true,sequence:p.sequence,proof:p.proof},
    })
    assert.equal(r.revision,revision+1)
    assert.equal(r.bridgeEdgeLoops.previewSignature,p.signature)
    assert.deepEqual(r.mesh.count,accept.after)
    await writeFile(current,await req('/api/download'))
    native('inspect',nativeJson,current)
    const saved=JSON.parse(await readFile(nativeJson,'utf8'))
    const expected=structuredClone(oracle.original)
    expected.objects[accept.object].mesh={...m,activeAttribute:expected.objects[accept.object].mesh.activeAttribute}
    assert.deepEqual(canonical(saved.objects[accept.object].mesh),canonical(expected.objects[accept.object].mesh))
    expected.objects[accept.object].mesh=saved.objects[accept.object].mesh
    expected.mode=[false,true,false]
    assert.deepEqual(saved,expected,'other object, transforms, scene and rejected input must be unchanged')
    const undo=await req('/api/edit',{object:accept.object,revision:r.revision,op:'undo',data:{}})
    assert.equal(undo.revision,r.revision+1)
    assert.deepEqual(await req('/api/download'),start.bytes)
    const result={blender:oracle.blender,accepted:{before:accept.before,after:accept.after},
      rejected:{before:reject.before,after:reject.after},zeroWriteChecks:checks,undo:true}
    if(keep)await writeFile(path.join(temp,'mixed-pairs-result.json'),JSON.stringify(result,null,2))
    console.log('MESH49_MIXED_PAIRS_HTTP_PASS',JSON.stringify(result),keep?temp:'')
  }finally{
    if(child){
      child.kill()
      const timer=setTimeout(()=>child.kill('SIGKILL'),5000)
      try{await exited}finally{clearTimeout(timer)}
    }
    if(!keep)await rm(temp,{recursive:true,force:true})
  }
}
