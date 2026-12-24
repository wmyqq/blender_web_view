import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('shrink-fatten-oracle.py',import.meta.url))
const primary='Box positive'
const good={mode:'v',ids:[0,1,2,3,4,5,6,7],distance:.35}

test('native shrink/fatten exact direct oracle, no-write guards and byte-exact undo/redo',{timeout:90000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh31-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
 const outPath=path.join(temp,'saved.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg'),BLENDER_USER_CONFIG:path.join(temp,'config')}
 const native=(mode,args,blend=[])=>execFileSync(blender,[
  '-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
  {timeout:22000,encoding:'utf8',maxBuffer:1024*1024,env})
 let child,closed
 t.after(async()=>{
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),3500);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(temp,{force:true,recursive:true})
 })
 native('create',[source]);native('oracle',[oracle],[source])
 const original=await fs.readFile(source),oracleData=JSON.parse(await fs.readFile(oracle,'utf8'))
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
  BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{
  let stdout='',stderr=''
  const timer=setTimeout(()=>reject(Error('server startup '+stderr)),24000)
  child.stdout.on('data',chunk=>{stdout=(stdout+chunk).slice(-8192);const m=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-8192)})
  child.once('error',error=>{clearTimeout(timer);reject(error)})
  child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+stderr))})
 })
 const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(14000)})
 const state=async object=>{
  const response=await request('/api/state?object='+encodeURIComponent(object)),out=await response.json()
  assert.equal(response.status,200,JSON.stringify(out).slice(0,500));assert.equal(out.mesh.name,object)
  return out
 }
 const download=async()=>{const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())}
 const init=await state(primary)
 const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
 let revision=init.revision
 const edit=(object,data,at=revision,op='shrink_fatten',override={})=>request('/api/edit',{method:'POST',headers:{...headers,...override},
  body:JSON.stringify({op,object,revision:at,data})})
 const seal=async()=>({bytes:await download(),journal:await fs.readFile(path.join(archive,'history.json')),
  files:(await fs.readdir(archive)).filter(n=>n.endsWith('.blend')).sort()})
 const first=await seal()
 assert.equal(init.mesh.shrinkFattenBlock,null);assert.equal(init.mesh.shrinkFattenRange.maxInclusive,.5)
 const refuse=async(object,data,pattern,code=422,at=revision,override={})=>{
  const r=await edit(object,data,at,undefined,override),body=await r.json()
  assert.equal(r.status,code,JSON.stringify(body))
  if(pattern)assert.match(body.error,pattern)
  assert.deepEqual(await seal(),first)
 }
 await refuse(primary,good,null,403,revision,{Origin:'http://example.invalid'})
 await refuse(primary,good,/场景|版本/,409,revision+1)
 for(const data of [{...good,ids:[0]}, {...good,ids:[0,1,2,3,4,5,6,6]},
  {...good,distance:true},{...good,distance:0},{...good,distance:1e-10},{...good,distance:.51},
  {...good,distance:-.51},{...good,extra:true},{...good,mode:'o'}])
  await refuse(primary,data,/法向缩放/)
 for(const [name,reason] of [['Open',/闭合|凸闭壳|小型/],['Hidden',/隐藏/],['Modifier',/修改器/],
  ['Uneven scale',/非均匀/],['Inward',/外向/],['Nonplanar',/平面/],['Shape keys',/独占|形态键/],['Shared',/独占/]]){
  const archived=await state(name);assert.match(archived.mesh.shrinkFattenBlock,reason)
  assert.equal(archived.mesh.shrinkFattenRange,null);await refuse(name,good,reason)
 }
 // A planar, outward source is eligible, but native deformation can bend a quad.
 // The post-native geometric guard must refuse it without changing any archive bytes.
 assert.equal((await state('Skew pyramid')).mesh.shrinkFattenBlock,null)
 await refuse('Skew pyramid',{mode:'v',ids:[0,1,2,3,4],distance:.35},/平面|凸|位移/)
 const frame=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({object:primary,revision,sequence:1,frame:3})})
 assert.equal(frame.status,200);assert.match((await frame.json()).mesh.shrinkFattenBlock,/预览帧/)
 assert.deepEqual(await seal(),first)
 assert.deepEqual((await state(primary)).mesh,init.mesh)

 const checkpoints=[first.bytes]
 for(const [name,mode,n,distance] of [[primary,'v',8,.35],['Box negative','e',12,-.35],['Tetra positive','f',4,.2]]){
  const before=await state(name);assert.equal(before.mesh.shrinkFattenBlock,null)
  const ids=Array.from({length:n},(_,i)=>n-i-1)
  const response=await edit(name,{mode,ids,distance}),out=await response.json()
  assert.equal(response.status,200,JSON.stringify(out));assert.equal(out.revision,++revision)
  assert.equal(out.history.at(-1),'法向缩放');assert.deepEqual(out.objectSelection,init.objectSelection)
  assert.deepEqual(out.mesh.count,before.mesh.count);assert.deepEqual(out.mesh.edges,before.mesh.edges)
  assert.deepEqual(out.mesh.faces,before.mesh.faces);assert.deepEqual(out.mesh.hidden,before.mesh.hidden)
  assert.deepEqual(out.selected,[...ids].reverse())
  assert.deepEqual(out.shrinkFatten,{mode,ids:out.selected,distance,movedCount:before.mesh.count[0]})
  assert.ok(out.mesh.vertices.every((p,i)=>p.every((x,j)=>Math.abs(x-oracleData.data[name].co[i][j])<=1e-7)))
  const bytes=await download();assert.notDeepEqual(bytes,checkpoints.at(-1));checkpoints.push(bytes)
 }
 await fs.writeFile(outPath,checkpoints.at(-1))
 assert.match(native('check',[oracle],[outPath]),/MESH31_DIRECT_NATIVE_ORACLE_AND_ARCHIVE_PASS/)
 assert.deepEqual(await fs.readFile(source),original)
 for(const [op,expected] of [['undo',checkpoints.slice(0,-1).reverse()],['redo',checkpoints.slice(1)]]){
  for(const bytes of expected){
   const r=await edit(primary,{},revision,op);assert.equal(r.status,200);assert.equal((await r.json()).revision,++revision)
   assert.deepEqual(await download(),bytes)
  }
 }
})
