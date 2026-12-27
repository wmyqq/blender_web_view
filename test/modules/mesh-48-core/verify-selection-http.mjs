import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdtemp,mkdir,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const app=resolve(process.argv[2]),source=resolve(process.argv[3]),out=resolve(process.argv[4])
 await mkdir(out,{recursive:true})
 const dir=await mkdtemp(join(tmpdir(),'m48-source-selection-'))
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env:{...process.env,MODELER_DATA:dir,BLEND_SOURCE:source,BLENDER_BIN:'blender',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit')
 try{
  const base=await new Promise((resolve,reject)=>{let logs='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),65000)
   child.stdout.on('data',b=>{logs+=b;const hit=logs.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/);if(hit){clearTimeout(timer);resolve(hit[1])}})
   child.stderr.on('data',b=>{err+=b});child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})
  })
  let token;const target='01_many_pairs'
  const req=async(path,body,want=200)=>{
   const res=await fetch(base+path,{method:body?'POST':'GET',headers:{Connection:'close',...(token?{'X-Modeler-Token':token}:{}),...(body?{origin:base,'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
   if(res.status!==want)throw Error(path+' '+res.status+' '+await res.text())
   return path==='/api/download'?Buffer.from(await res.arrayBuffer()):res.json()
  }
  const state=()=>req('/api/state?object='+target),initial=await state();token=initial.token
  const selection=initial.objectSelection;assert.equal(selection.active,'SelectionSentinel');assert.deepEqual([...selection.selected].sort(),[target,'SelectionSentinel'])
  assert.deepEqual(initial.mesh.count,[17,20,7])
  const stamp=async()=>[await req('/api/download'),await readFile(join(dir,'history.json')),(await readdir(dir)).sort()]
  const original=await stamp()
  const triangles={mode:'f',ids:[0,1,2,3],faceThreshold:40*Math.PI/180,shapeThreshold:40*Math.PI/180,uvs:false,vcols:false,seam:false,sharp:false,materials:false}
  let revision=initial.revision,sequence=0
  const preview=()=>req('/api/preview-tris-to-quads',{object:target,revision,sequence:++sequence,triangles})
  const p=await preview();assert.deepEqual(p.after,[17,18,5]);assert.deepEqual(await stamp(),original);assert.deepEqual((await state()).objectSelection,selection)
  assert.equal((await req('/api/cancel-tris-to-quads',{object:target,revision,sequence:p.sequence,proof:p.proof})).cancelled,true)
  assert.deepEqual(await stamp(),original);assert.deepEqual((await state()).objectSelection,selection)
  const q=await preview();const done=await req('/api/tris-to-quads',{object:target,revision,op:'tris_to_quads',data:{...triangles,confirm:true,sequence:q.sequence,proof:q.proof}})
  assert.equal(done.revision,++revision);assert.deepEqual(done.mesh.count,[17,18,5]);assert.deepEqual(done.objectSelection,selection);assert.deepEqual((await state()).objectSelection,selection)
  const saved=await req('/api/download');await writeFile(join(out,'before.blend'),original[0]);await writeFile(join(out,'after.blend'),saved)
  const undo=await req('/api/edit',{object:target,revision,op:'undo',data:{}});assert.equal(undo.revision,++revision);assert.deepEqual(await req('/api/download'),original[0]);assert.deepEqual(undo.objectSelection,selection)
  await writeFile(join(out,'result.json'),JSON.stringify({selection,preview:p.after,applied:done.mesh.count,cancelZeroWrite:true,undoByteExact:true},null,2))
  console.log('M48_SOURCE_SELECTION_HTTP_PASS',JSON.stringify({selection,preview:p.after,commit:done.mesh.count,zeroWrite:true,undoByteExact:true}))
 }finally{child.kill();const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited}finally{clearTimeout(timer)}}
}
