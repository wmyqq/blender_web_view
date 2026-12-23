import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Matrix4,Vector3} from 'three'
import {localAxisDirection} from '../../../src/mesh-transform-axis.mjs'
const fixture=fileURLToPath(new URL('./proportional-axis-extra-fixture.py',import.meta.url))
const root=fileURLToPath(new URL('../../../',import.meta.url))
const POS='Positive rotated nonuniform local',DOUBLE='Two negative axes rotate with nonuniform magnitude',SINGLE='One negative scale native reflection',PARENT='True parent and rotated child matrix'
const names=[POS,DOUBLE,SINGLE,PARENT]
const ids=[0,5],radius=3.4,amount=.55
test('Native proportional G handles signed nonuniform local/world axes and rejects unsupported parent and reflected matrices',
 {timeout:120000},async t=>{
const dir=await fs.mkdtemp(path.join(tmpdir(),'m23-independent-')),work=path.join(dir,'archive')
const source=path.join(dir,'source.blend'),file=path.join(work,'inspection.blend')
const binArg=process.env.BLENDER_BIN||'blender'
const bin=/[\\/]/.test(binArg)?path.resolve(binArg):binArg
const env={...process.env,MODELER_DATA:work,BLENDER_BIN:bin,BLEND_SOURCE:source,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg'),BLENDER_USER_CONFIG:path.join(dir,'config')}
const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:30000})
const witness=(load,args)=>{
 const output=native([load],args)
 const prefix='M23_INDEPENDENT '
 const row=output.split('\n').find(x=>x.startsWith(prefix))
 assert.ok(row,output)
 return JSON.parse(row.slice(prefix.length))
}
const near=(a,b,tol=1e-6)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol)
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
 const initial=await state(POS),headers={'x-modeler-token':initial.token,'content-type':'application/json',origin}
 let revision=initial.revision
 const post=async(route,body,status)=>{
  const r=await req(route,{method:'POST',headers,body:JSON.stringify({revision,...body})}),v=await r.json()
  assert.equal(r.status,status,JSON.stringify(v).slice(0,500));return v
 }
 const edit=async(object,op,data,status=200)=>{
  const v=await post('/api/edit',{object,op,data},status)
  if(status===200)assert.equal(v.revision,++revision);return v
 }
 const archive=async()=>{const r=await req('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())}
 const stamp=async()=>({bytes:await archive(),journal:await fs.readFile(path.join(work,'history.json')),
   files:(await fs.readdir(work)).sort(),revision:(await state(POS)).revision})
 const inspect=async bytes=>{await fs.writeFile(file,bytes);try{return witness(file,['inspect'])}finally{await fs.rm(file)}}
 const initialBytes=await archive()
 assert.deepEqual(await inspect(initialBytes),raw)
 for(const [object,pattern] of [[PARENT,/父级/],[SINGLE,/反射/]]){
  const before=await stamp(),s=await state(object)
  assert.match(s.mesh.proportionalMoveBlock,pattern)
  await post('/api/proportional-preview',{object,ids,radius,connected:true},422)
  await edit(object,'proportional_move',{ids,radius,connected:true,delta:[.5,0,0]},422)
  assert.deepEqual(await stamp(),before)
  t.diagnostic('scope rejected: '+object+' ('+s.mesh.proportionalMoveBlock+')')
 }
 // invalid request variants specifically not covered by the built-in fixtures.
 for(const data of [
  {ids,radius,connected:true,delta:[1e-80,0,0]},
  {ids,radius,connected:true,delta:[10000,0,0]},
  {ids,radius,connected:true,delta:[0,0,0],space:'LOCAL'},
 ]){
  const before=await stamp()
  await edit(POS,'proportional_move',data,422)
  assert.deepEqual(await stamp(),before)
 }
 // Matrix conversion matches viewport group's Blender→Three basis conversion.
 const toBlender=v=>[v.x,-v.z,v.y]
 const c=new Matrix4().makeRotationX(-Math.PI/2)
 const cinv=c.clone().invert()
 function uiLocalDelta(mesh){
  const original=new Matrix4().set(...mesh.matrix)
  const three=c.clone().multiply(original).multiply(cinv)
  const axis=localAxisDirection(three,new Vector3(1,0,0))
  assert.ok(axis)
  return toBlender(axis.multiplyScalar(amount))
 }
 let n=0
 for(const [object,space,connected] of [
  [POS,'LOCAL',false],[POS,'WORLD',true],
  [DOUBLE,'LOCAL',true],[DOUBLE,'WORLD',false]
 ]){
  const before=await stamp(),s=await state(object),base=raw[object]
  assert.equal(s.mesh.proportionalMoveBlock,null)
  const delta=space==='LOCAL'?uiLocalDelta(s.mesh):[amount,0,0]
  const oracle=witness(source,['oracle',object,space,connected?'CONNECTED':'ALL',String(amount)])
  assert.ok(near(delta,oracle.delta,2e-6),JSON.stringify({delta,expected:oracle.delta,object}))
  const prev=await post('/api/proportional-preview',{object,ids,radius,connected},200)
  assert.deepEqual(await stamp(),before)
  const result=await edit(object,'proportional_move',{ids,radius,connected,delta})
  const after=await archive()
  const nativeAfter=await inspect(after)
  const expected=oracle.vertices
  const errors=result.mesh.vertices.map((v,i)=>Math.max(...v.map((x,j)=>Math.abs(x-expected[i][j]))))
  const maxError=Math.max(...errors)
  assert.ok(maxError<1e-6,JSON.stringify({object,space,connected,maxError,errors}))
  assert.ok(nativeAfter[object].verts.every((v,i)=>near(v,result.mesh.vertices[i],1e-7)))
  assert.ok(nativeAfter[object].verts.every((v,i)=>near(v,expected[i],1e-6)))
  assert.deepEqual({...nativeAfter[object],verts:base.verts},base)
  for(const name of names.filter(n=>n!==object))assert.deepEqual(nativeAfter[name],raw[name])
  if(connected)assert.deepEqual(nativeAfter[object].verts.slice(6),base.verts.slice(6))
  await edit(object,'undo',{})
  assert.deepEqual(await archive(),initialBytes)
  await edit(object,'redo',{})
  assert.deepEqual(await archive(),after)
  await edit(object,'undo',{})
  assert.deepEqual(await archive(),initialBytes)
  t.diagnostic(JSON.stringify({object,space,connected,delta,weights:prev.weights,maxError,moved:result.proportionalMove.movedCount,undoAndRedoByteEqual:true}))
  n++
 }
 assert.equal(n,4)
 assert.deepEqual(await fs.readFile(source),originalBytes)
})
