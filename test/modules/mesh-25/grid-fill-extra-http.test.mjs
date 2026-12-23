import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const fixture=fileURLToPath(new URL('./grid-fill-extra-fixture.py',import.meta.url))
const root=fileURLToPath(new URL('../../../',import.meta.url))
const A='Four arbitrary planar corners',B='Six convex irregular ring',C='Twelve oblique asymmetric ellipse',D='Twelve same ellipse, distinct native anchor',E='Oblique cap from native boundary with original attributes',F='Unrelated far original loose edge',G='Unrelated component reversed original wire'
const names=[A,B,C,D,E,F,G]
test('Grid Fill native nonzero anchor, wrapped offset, oblique geometry and generic attributes survive archive and redo',
 {timeout:150000},async t=>{
const dir=await fs.mkdtemp(path.join(tmpdir(),'m25-independent-')),work=path.join(dir,'archive')
const source=path.join(dir,'source.blend'),file=path.join(work,'inspection.blend')
const binArg=process.env.BLENDER_BIN||'blender'
const bin=/[\\/]/.test(binArg)?path.resolve(binArg):binArg
const env={...process.env,MODELER_DATA:work,BLENDER_BIN:bin,BLEND_SOURCE:source,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg'),BLENDER_USER_CONFIG:path.join(dir,'config')}
const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:30000})
const witness=(load,args)=>{
 const output=native([load],args),prefix='M25_EXTRA '
 const row=output.split('\n').find(x=>x.startsWith(prefix))
 assert.ok(row,output)
 return JSON.parse(row.slice(prefix.length))
}
const near=(a,b,tol=1e-6)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol)
const geom=o=>({coords:o.coords,edges:o.edges,faces:o.faces,loops:o.loops})
let child,done
t.after(async()=>{
 if(child&&child.exitCode===null&&child.signalCode===null)child.kill()
 if(done){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await done}finally{clearTimeout(timer)}}
 await fs.rm(dir,{recursive:true,force:true})
})

 native([],['create',source])
 const originalBytes=await fs.readFile(source),raw=witness(source,['inspect'])
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 done=once(child,'close')
 const origin=await new Promise((resolve,reject)=>{
  let out='',err=''
  const timer=setTimeout(()=>reject(Error(err)),25000)
  child.stderr.on('data',b=>err=(err+b).slice(-4096))
  child.stdout.on('data',b=>{out=(out+b).slice(-4096);const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.once('error',error=>{clearTimeout(timer);reject(error)})
  child.once('exit',()=>{clearTimeout(timer);reject(Error(err))})
 })
 const req=(u,o={})=>fetch(origin+u,{...o,signal:AbortSignal.timeout(25000),headers:{...o.headers,Connection:'close'}})
 const state=async object=>{
  const r=await req('/api/state?object='+encodeURIComponent(object));assert.equal(r.status,200)
  const s=await r.json();assert.equal(s.mesh.name,object);return s
 }
 const initial=await state(A),headers={'x-modeler-token':initial.token,'content-type':'application/json',origin}
 let revision=initial.revision
 const edit=async(object,op,data,at=revision)=>{
  const response=await req('/api/edit',{method:'POST',headers,body:JSON.stringify({object,op,revision:at,data})})
  const body=await response.json()
  if(response.status===200)assert.equal(body.revision,++revision)
  return {status:response.status,body}
 }
 const archive=async()=>{const r=await req('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())}
 const stamp=async()=>({bytes:await archive(),journal:await fs.readFile(path.join(work,'history.json')),
   files:(await fs.readdir(work)).sort(),revision:(await state(A)).revision})
 const inspect=async bytes=>{await fs.writeFile(file,bytes);try{return witness(file,['inspect'])}finally{await fs.rm(file)}}
 const initialBytes=await archive()
 assert.deepEqual(await inspect(initialBytes),raw)
 const filled=[]
 const anchoredTopology=new Map()
 for(const [object,n,anchor,span,offset,simple] of [
 [A,4,2,1,-1000,true],[B,6,3,2,1000,false],[C,12,5,3,-997,false],
 [D,12,1,3,-997,false],[E,12,7,3,0,true],[F,8,0,2,0,false],[G,8,0,2,0,false]
 ]){
   const before=await stamp(),s=await state(object),base=raw[object]
   assert.equal(s.mesh.gridFillBlock,null)
   const ids=Array.from({length:n},(_,i)=>s.mesh.edges.findIndex(e=>e.includes(i)&&e.includes((i+1)%n))).reverse()
   assert.ok(ids.every(i=>i>=0))
   const data={mode:'e',ids,anchorVertex:anchor,span,offset,simple}
   const oracle=witness(source,['oracle',object,String(anchor),String(span),String(offset),simple?'1':'0'])
   const canonical=(offset%n+n)%n
   const directCanonical=offset===canonical?oracle:witness(source,['oracle',object,String(anchor),String(span),String(canonical),simple?'1':'0'])
   assert.deepEqual(geom(oracle.after),geom(directCanonical.after),'native modal offset normalization')
   const reply=await edit(object,'grid_fill',data)
   assert.deepEqual(oracle.result,['FINISHED'])
   assert.equal(reply.status,200,JSON.stringify({object,reply}))
   const result=reply.body,after=await archive(),saved=await inspect(after),expected=oracle.after,actual=saved[object]
   assert.deepEqual(geom(actual),geom(expected))
   assert.deepEqual(actual.attrs,expected.attrs)
   assert.equal(actual.focus,base.focus)
   assert.equal(actual.active,base.active)
   assert.deepEqual(actual.objectsSelected,base.objectsSelected)
   assert.deepEqual(actual.mode,[false,false,true])
   const idsNew=Array.from({length:span*(n/2-span)},(_,i)=>base.faces.length+i)
   assert.deepEqual(result.gridFill,{faces:idsNew,vertices:Array.from({length:(span-1)*(n/2-span-1)},(_,i)=>base.coords.length+i),
     edges:Array.from({length:2*span*(n/2-span)-span-(n/2-span)},(_,i)=>base.edges.length+i),
     span,offset:canonical,anchorVertex:anchor,simple})
   assert.deepEqual(actual.selectedFaces,idsNew)
   const selectedVerts=[...new Set(idsNew.flatMap(i=>actual.faces[i]))].sort((a,b)=>a-b)
   const selectedEdges=[...new Set(idsNew.flatMap(i=>actual.faces[i].map((v,j)=>{
     const next=actual.faces[i][(j+1)%actual.faces[i].length]
     return actual.edges.findIndex(e=>e.includes(v)&&e.includes(next))
   })))].sort((a,b)=>a-b)
   assert.ok(selectedEdges.every(i=>i>=0))
   assert.deepEqual(actual.selectedEdges,selectedEdges)
   assert.deepEqual(actual.selectedVerts,selectedVerts)
   if(object===C||object===D)anchoredTopology.set(object,actual.faces)

   assert.deepEqual(result.selected,idsNew)
   for(const name of names.filter(x=>x!==object)){
     const others=saved[name]
     assert.deepEqual({...others,mode:raw[name].mode},raw[name])
   }
   assert.ok(result.mesh.vertices.every((v,i)=>near(v,actual.coords[i])))
   assert.deepEqual(result.mesh.faces,actual.faces)
   assert.equal((await edit(object,'undo',{})).status,200)
   assert.deepEqual(await archive(),initialBytes)
   assert.equal((await edit(object,'redo',{})).status,200)
   assert.deepEqual(await archive(),after)
   assert.equal((await edit(object,'undo',{})).status,200)
   assert.deepEqual(await archive(),initialBytes)
   const beforeStale=await stamp()
   const stale=await edit(object,'grid_fill',data,revision-1)
   assert.equal(stale.status,409)
   assert.deepEqual(await stamp(),beforeStale)
   t.diagnostic(JSON.stringify({object,anchor,span,offset,status:200,nativeResult:oracle.result,nativeCounts:[actual.coords.length,actual.edges.length,actual.faces.length],faces:actual.faces.slice(base.faces.length),undoRedoBytes:true}))
   filled.push(object)
 }
 assert.deepEqual(filled,names)
 assert.notDeepEqual(anchoredTopology.get(C),anchoredTopology.get(D),'nonzero anchor must alter actual native topology')
 t.diagnostic(JSON.stringify({filled}))
 assert.deepEqual(await fs.readFile(source),originalBytes)
})
