import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {runPreflight, readBlenderVersion} from '../../server/runtime-preflight.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const configured=process.env.BLENDER_BIN||'blender'
const blender=/[\\/]/.test(configured)?path.resolve(configured):configured
process.env.BLENDER_BIN=blender
if(runPreflight()!==0)process.exit(1)
const temp=await fs.mkdtemp(path.join(tmpdir(),'Blender Link 冒烟 '))
let server, phase='fixture'
try{
  const fixture=path.join(root,'qa/viewport-roundtrip.blend')
  const original=await fs.readFile(fixture)
  const source=path.join(temp,'原始 夹具.blend')
  await fs.writeFile(source,original)
  phase='listen'
  server=spawn(process.execPath,['server/index.mjs'],{cwd:root,windowsHide:true,env:{
    ...process.env,BLEND_SOURCE:source,MODELER_DATA:path.join(temp,'工作 副本'),
    XDG_CONFIG_HOME:path.join(temp,'配置 文件'),PORT:'0',
  }})
  const url=await new Promise((resolve,reject)=>{
    let stdout='', stderr=''
    const done=(fn,v)=>{clearTimeout(timer);fn(v)}
    const timer=setTimeout(()=>done(reject,new Error('Local server startup timed out')),30000)
    server.stderr.on('data',b=>{stderr=(stderr+b).slice(-4000)})
    server.once('error',e=>done(reject,e))
    server.once('exit',code=>done(reject,new Error(`Server exited ${code}: ${stderr}`)))
    server.stdout.on('data',b=>{
      stdout=(stdout+b).slice(-4000)
      const match=/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/.exec(stdout)
      if(match)done(resolve,match[1])
    })
  })
  async function get(route){
    const r=await fetch(url+route,{redirect:'error',signal:AbortSignal.timeout(10000)})
    assert.equal(r.status,200,`GET ${route}`)
    return r
  }
  phase='web build'
  const html=await (await get('/')).text()
  const bundle=/src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
  assert.ok(bundle,'Missing production bundle in HTML')
  assert.ok((await (await get(bundle)).arrayBuffer()).byteLength>0)
  phase='Blender worker'
  const state=await (await get('/api/state')).json()
  assert.equal(state.revision,0)
  assert.deepEqual(state.mesh?.count,[8,12,6])
  phase='download'
  const copy=Buffer.from(await (await get('/api/download')).arrayBuffer())
  assert.ok(copy.length>0,'Empty R0 download')
  assert.ok(copy.equals(Buffer.from(await (await get('/api/download')).arrayBuffer())),'R0 downloads differ')
  const reopened=path.join(temp,'原生 回读.blend')
  await fs.writeFile(reopened,copy)
  phase='native reopen'
  const result=execFileSync(blender,['--factory-startup','-b','-Y','-t','2',reopened,'--python-exit-code','2',
    '--python-expr','import bpy; c=bpy.context.scene.objects["Cube"]; assert (len(c.data.vertices),len(c.data.edges),len(c.data.polygons))==(8,12,6); print("CORE04_NATIVE_PASS")'],
    {encoding:'utf8',timeout:25000,windowsHide:true})
  assert.match(result,/CORE04_NATIVE_PASS/)
  assert.ok((await fs.readFile(source)).equals(original),'Source copy changed')
  assert.ok((await fs.readFile(fixture)).equals(original),'Repository fixture changed')
  console.log(`PASS web bundle, R0 download, and Blender ${readBlenderVersion(result)||'native'} reopen; source unchanged.`)
}catch(e){
  console.error(`CORE-04 smoke failed at ${phase}: ${e.message}`)
  process.exitCode=1
}finally{
  if(server?.pid&&server.exitCode===null&&server.signalCode===null){
    const ended=once(server,'exit',{signal:AbortSignal.timeout(5000)})
    server.kill()
    try{await ended}
    catch{server.kill('SIGKILL');process.exitCode=1}
  }
  await fs.rm(temp,{recursive:true,force:true,maxRetries:3,retryDelay:100})
}
