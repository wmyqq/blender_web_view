import assert from 'node:assert/strict'
import {execFile,spawn} from 'node:child_process'
import {once} from 'node:events'
import {promisify} from 'node:util'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {test} from 'node:test'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=path.join(root,'test/fixture.py')
const startPath=pathToFileURL(path.join(root,'server/index.mjs')).href
const native=async (...args)=>await promisify(execFile)(process.env.BLENDER_BIN||'blender',
  ['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',...args],{timeout:45000})
const sameVec=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-6))
const bootstrap=`
import fs from 'node:fs/promises'
import path from 'node:path'
const rename=fs.rename.bind(fs)
const dir=process.env.MODELER_DATA, marker=path.join(dir,'test-fail-publication')
fs.rename=async (from,to,...rest)=>{
  if(to===path.join(dir,'history.json')&&String(from).startsWith(to+'.')){
    let armed=false
    try{await fs.unlink(marker);armed=true}catch(e){if(e.code!=='ENOENT')throw e}
    if(armed){
      await fs.writeFile(path.join(dir,'test-publication-fault-observed'),'before history rename')
      throw Object.assign(new Error('CORE-06 simulated pre-publication failure'),{code:'EIO'})
    }
  }
  return rename(from,to,...rest)
}
await import(${JSON.stringify(startPath)})
`

test('edit and download retain the confirmed native checkpoint across a pre-publication failure and restart',{timeout:150000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-core06-route-'))
  const dir=path.join(tmp,'work'),source=path.join(tmp,'source.blend')
  let child
  async function stop(){
    if(child&&child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit')}
  }
  t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
  await native('--python',fixture,'--',source)
  const sourceBytes=await fs.readFile(source)
  let url,token
  async function boot(inject){
    const args=inject?['--input-type=module','--eval',bootstrap]:['server/index.mjs']
    child=spawn(process.execPath,args,{cwd:root,env:{...process.env,MODELER_DATA:dir,BLEND_SOURCE:source,PORT:'0'}})
    url=await new Promise((resolve,reject)=>{
      let out='',err=''
      const timer=setTimeout(()=>reject(new Error(err||'server startup timeout')),35000)
      child.stdout.on('data',buf=>{out+=buf;const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
      child.stderr.on('data',buf=>err+=buf)
      child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${err}`))})
    })
    const s=await state()
    token=s.token
    return s
  }
  async function req(route,status=200,body){
    const headers={connection:'close',...(body?{origin:url,'content-type':'application/json','x-modeler-token':token}:{})}
    const r=await fetch(url+route,{headers,...(body?{method:'POST',body:JSON.stringify(body)}:{})})
    if(r.status!==status)assert.equal(r.status,status,await r.text())
    return r
  }
  const state=async()=>await (await req('/api/state')).json()
  const download=async revision=>Buffer.from(await (await req('/api/download?rev='+revision)).arrayBuffer())
  const edit=async (object,revision,delta,status)=>await (await req('/api/edit',status,{object,revision,op:'move',data:{mode:'v',ids:[0],delta:[delta,0,0]}})).json()
  const journal=path.join(dir,'history.json')
  const before=await boot(true),object=before.mesh.name
  assert.equal(before.revision,0)
  const r1=await edit(object,0,.25)
  assert.equal(r1.revision,1)
  const expected=[before.mesh.vertices[0][0]+.25,...before.mesh.vertices[0].slice(1)]
  sameVec(r1.mesh.vertices[0],expected)
  const bytes=await download(1), manifest=await fs.readFile(journal)
  const files=(await fs.readdir(dir)).filter(p=>p.endsWith('.blend')).sort()
  const marker=path.join(dir,'test-fail-publication')
  await fs.writeFile(marker,'once',{flag:'wx'})
  await edit(object,1,9,500)
  assert.equal(await fs.readFile(path.join(dir,'test-publication-fault-observed'),'utf8'),'before history rename')
  assert.deepEqual(await fs.readFile(journal),manifest)
  assert.deepEqual(await download(1),bytes)
  assert.deepEqual((await fs.readdir(dir)).filter(p=>p.endsWith('.blend')).sort(),files)
  assert.equal((await state()).revision,1)
  const probe=await (await req('/api/preview-linear',200,{object,revision:1,sequence:1,
    transform:{kind:'scale',axis:'X',value:2,pivot:'MEDIAN_POINT',space:'GLOBAL',ids:[0,1],mode:'v'}})).json()
  const pivotX=(expected[0]+r1.mesh.vertices[1][0])/2
  sameVec(probe.vertices.find(([i])=>i===0)[1],[2*expected[0]-pivotX,...expected.slice(1)])
  await stop()
  const reopened=await boot(false)
  assert.equal(reopened.revision,1)
  sameVec(reopened.mesh.vertices[0],expected)
  assert.deepEqual(await download(1),bytes)
  const archive=path.join(tmp,'confirmed.blend')
  await fs.writeFile(archive,await download(1))
  await native(archive,'--python-expr',`import bpy; o=bpy.data.objects[${JSON.stringify(object)}]; assert all(abs(a-b)<1e-6 for a,b in zip(o.data.vertices[0].co,${JSON.stringify(expected)}))`)
  const r2=await edit(object,1,.5)
  assert.equal(r2.revision,2)
  sameVec(r2.mesh.vertices[0],[expected[0]+.5,...expected.slice(1)])
  const latest=await download(2)
  assert.notDeepEqual(latest,bytes)
  await fs.writeFile(archive,latest)
  await native(archive,'--python-expr',`import bpy; o=bpy.data.objects[${JSON.stringify(object)}]; assert all(abs(a-b)<1e-6 for a,b in zip(o.data.vertices[0].co,${JSON.stringify([expected[0]+.5,...expected.slice(1)])}))`)
  assert.deepEqual(await fs.readFile(source),sourceBytes)
})
