import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('planarize-faces-oracle.py',import.meta.url))
const primary='Warped',multi='Multi'
const good={mode:'f',ids:[0]},batch={mode:'f',ids:[2,0,1]}

test('native face planarization exact direct oracle, no-write guards and byte-exact undo/redo',{timeout:90000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh36-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
 const oracleMulti=path.join(temp,'oracle-multi.json'),outPath=path.join(temp,'saved.blend')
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
 native('create',[source]);native('oracle',[oracle,primary],[source]);native('oracle',[oracleMulti,multi],[source])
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
 const edit=(object,data,at=revision,op='planarize_faces',override={})=>request('/api/edit',{method:'POST',headers:{...headers,...override},
  body:JSON.stringify({op,object,revision:at,data})})
 const seal=async()=>({bytes:await download(),journal:await fs.readFile(path.join(archive,'history.json')),
  files:(await fs.readdir(archive)).filter(n=>n.endsWith('.blend')).sort()})
 const first=await seal()
 assert.equal(init.mesh.planarizeFacesBlock,null)
 const refuse=async(object,data,pattern,code=422,at=revision,override={})=>{
  const r=await edit(object,data,at,undefined,override),body=await r.json()
  assert.equal(r.status,code,JSON.stringify(body))
  if(pattern)assert.match(body.error,pattern)
  assert.deepEqual(await seal(),first)
 }
 await refuse(primary,good,null,403,revision,{Origin:'http://example.invalid'})
 await refuse(primary,good,/场景|版本/,409,revision+1)
 for(const data of [{...good,ids:[]},{...good,ids:[0,0]},{...good,ids:[1]},
  {...good,ids:[false]},{...good,mode:'e'},{...good,extra:true}])
  await refuse(primary,data,/面平面化/)
 for(const [name,reason] of [['Modifier',/修改器/],['Shape key',/独占|形态键/],['Shared',/独占/]]){
  const archived=await state(name);assert.match(archived.mesh.planarizeFacesBlock,reason)
  await refuse(name,good,reason)
 }
 for(const [name,reason] of [['Already flat',/已平面化|位移/],['Triangle',/已平面化|位移/],['Hidden',/隐藏/]]){
  assert.equal((await state(name)).mesh.planarizeFacesBlock,null)
  await refuse(name,good,reason)
 }
 await refuse(multi,{...batch,ids:[2,4]},/隐藏/)
 const frame=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({object:primary,revision,sequence:1,frame:3})})
 assert.equal(frame.status,200);assert.match((await frame.json()).mesh.planarizeFacesBlock,/预览帧/)
 assert.deepEqual(await seal(),first)
 assert.deepEqual((await state(primary)).mesh,init.mesh)

 const response=await edit(primary,good),out=await response.json()
 assert.equal(response.status,200,JSON.stringify(out));assert.equal(out.revision,++revision)
 assert.equal(out.history.at(-1),'面平面化');assert.deepEqual(out.objectSelection,init.objectSelection)
 assert.deepEqual(out.mesh.count,[4,4,1]);assert.deepEqual(out.mesh.edges,init.mesh.edges)
 assert.deepEqual(out.mesh.faces,init.mesh.faces);assert.deepEqual(out.mesh.hidden,init.mesh.hidden)
 assert.deepEqual(out.selected,[0]);assert.deepEqual(out.planarizeFaces.ids,[0])
 assert.equal(out.planarizeFaces.movedCount,4)
 assert.ok(out.mesh.vertices.every((p,i)=>p.every((x,j)=>Math.abs(x-oracleData.co[i][j])<=1e-7)))
 const saved=await download();assert.notDeepEqual(saved,first.bytes)
 await fs.writeFile(outPath,saved)
 assert.match(native('check',[oracle,primary],[outPath]),/MESH36_DIRECT_NATIVE_ARCHIVE_PASS/)
 assert.deepEqual(await fs.readFile(source),original)
 const stamp=await seal()
 const noOp=await edit(primary,good);assert.equal(noOp.status,422);assert.deepEqual(await seal(),stamp)
 for(const [op,bytes] of [['undo',first.bytes],['redo',saved]]){
  const r=await edit(primary,{},revision,op);assert.equal(r.status,200);assert.equal((await r.json()).revision,++revision)
  assert.deepEqual(await download(),bytes)
 }
 const beforeMulti=await state(multi),multiBeforeArchive=await download()
 assert.equal(beforeMulti.mesh.planarizeFacesBlock,null)
 const responseMulti=await edit(multi,batch),changed=await responseMulti.json()
 assert.equal(responseMulti.status,200,JSON.stringify(changed));assert.equal(changed.revision,++revision)
 assert.deepEqual(changed.selected,batch.ids);assert.deepEqual(changed.planarizeFaces.ids,batch.ids)
 for(const key of ['count','edges','faces','hidden'])assert.deepEqual(changed.mesh[key],beforeMulti.mesh[key])
 const changedIds=changed.mesh.vertices.flatMap((co,i)=>co.some((x,j)=>x!==beforeMulti.mesh.vertices[i][j])?[i]:[])
 assert.deepEqual(changedIds,[0,1,2,3,4,5,8,9,10,11,12])
 assert.equal(changed.planarizeFaces.movedCount,changedIds.length)
 const multiBytes=await download();await fs.writeFile(outPath,multiBytes)
 assert.match(native('check',[oracleMulti,multi],[outPath]),/MESH36_DIRECT_NATIVE_ARCHIVE_PASS/)
 assert.match(native('check',[oracle,primary],[outPath]),/MESH36_DIRECT_NATIVE_ARCHIVE_PASS/)
 assert.deepEqual(await fs.readFile(source),original)
 const undoMulti=await edit(multi,{},revision,'undo')
 assert.equal(undoMulti.status,200);assert.equal((await undoMulti.json()).revision,++revision)
 assert.deepEqual(await download(),multiBeforeArchive)

})
