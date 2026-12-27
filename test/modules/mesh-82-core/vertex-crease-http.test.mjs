import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH82 actual HTTP native vertex crease, exact archive reopen and undo', {timeout:95000}, async t=>{
 const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
 const project=await mkdtemp(path.join(tmpdir(),'blender-mesh82-'))
 const source=path.join(project,'source.blend'),saved=path.join(project,'inspect.blend')
 const bin=process.env.BLENDER_BIN||'blender'
 const env={...process.env,MODELER_DATA:project,BLEND_SOURCE:source,BLENDER_BIN:bin,XDG_CONFIG_HOME:path.join(project,'xdg'),PORT:'0'}
 const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
 native([],['create',source])
 const original=await readFile(source)
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit')
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();await exited;await rm(project,{recursive:true,force:true})})
 const origin=await new Promise((resolve,reject)=>{
  let logs='',errors=''
  const timer=setTimeout(()=>reject(new Error(errors||'Startup timed out')),27000)
  child.stderr.on('data',s=>errors+=s)
  child.stdout.on('data',s=>{logs+=s;const m=logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.once('exit',code=>{clearTimeout(timer);reject(new Error('Startup '+code+': '+errors))})
 })
 const request=async (url,options={})=>fetch(origin+url,{...options,headers:{...options.headers,Connection:'close'}})
 const state=async()=>{const res=await request('/api/state?object=Cube');assert.ok(res.ok);return res.json()}
 const archive=async()=>{const res=await request('/api/download');assert.ok(res.ok);return Buffer.from(await res.arrayBuffer())}
 const inspect=async bytes=>{
  await writeFile(saved,bytes)
  const result=native([saved],['inspect']).split('\n').find(s=>s.startsWith('MESH82_CORE '))
  assert.ok(result);return JSON.parse(result.slice(12))
 }
 const initial=await state(),beforeBytes=await archive(),before=await inspect(beforeBytes)
 const enabled=env.MODELER_DISABLE_VERTEX_CREASE!=='1'
 assert.equal(initial.vertexCreaseEnabled,enabled?true:undefined)
 let revision=initial.revision
 async function edit(data,status=200,op='vertex_crease',rev=revision){
  const res=await request('/api/edit',{method:'POST',headers:{origin,'content-type':'application/json','x-modeler-token':initial.token},body:JSON.stringify({op,object:'Cube',data,revision:rev})})
  const j=await res.json();assert.equal(res.status,status,JSON.stringify(j).slice(0,500))
  if(status===200)assert.equal(j.revision,++revision)
  return j
 }
 const command=(ids,value,mode='v')=>({mode,ids,value})
 if(!enabled){
  await edit(command([0],.25),422)
  assert.equal((await state()).revision,revision)
  assert.deepEqual(await archive(),beforeBytes)
  return
 }
 for(const illegal of [command([],0.3),command([0,0],0.3),command([0,7],0.3),command([0],1.1),command([0],true),command([0],.3,'e')]){
  await edit(illegal,422);assert.deepEqual(await archive(),beforeBytes)
 }
 assert.equal((await state()).revision,revision)
 const first=await edit(command([2,0],.137))
 assert.deepEqual(first.selected,[2,0])
 assert.deepEqual(first.mesh.vertexCreases,[[0,Math.fround(.137)],[2,Math.fround(.137)],[3,.625]])
 const firstBytes=await archive(),after=await inspect(firstBytes)
 assert.deepEqual(after,{...before,vertexCrease:before.vertexCrease.map((v,i)=>[0,2].includes(i)?Math.fround(.137):v)})
 await edit(command([2,0],.137),422)
 await edit(command([2],0),409,'vertex_crease',revision-1)
 assert.deepEqual(await archive(),firstBytes)
 const cleared=await edit(command([0],0))
 assert.deepEqual(cleared.mesh.vertexCreases,[[2,Math.fround(.137)],[3,.625]])
 const clearedBytes=await archive()
 assert.deepEqual(await inspect(clearedBytes),{...after,vertexCrease:after.vertexCrease.map((v,i)=>i===0?0:v)})
 await edit({},200,'undo');assert.deepEqual(await archive(),firstBytes)
 await edit({},200,'undo');assert.deepEqual(await archive(),beforeBytes)
 await edit({},200,'redo');assert.deepEqual(await archive(),firstBytes)
 assert.deepEqual(await readFile(source),original)
})
