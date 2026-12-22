import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const script=fileURLToPath(new URL('native-transform.py',import.meta.url))
const run=(...args)=>execFileSync(process.env.BLENDER_BIN||'blender',['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',script,'--',...args],{encoding:'utf8',timeout:30000})
const native=(...args)=>JSON.parse(run(...args).split('\n').find(l=>l.startsWith('MESH03 ')).slice(7))
const close=(a,b,label)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-5,`${label}: ${a} != ${b}`))
const ids=[0,1,4]

test('parented negative-scale edit mesh: GLOBAL and LOCAL R/S match native preview, save and reopen', {timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'mesh03-native-'))
  const source=path.join(dir,'fixture.blend')
  run('fixture',source)
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,PORT:'0'}})
  t.after(async()=>{if(child.exitCode===null){child.kill();await once(child,'exit')}await fs.rm(dir,{recursive:true,force:true})})
  const url=await new Promise((resolve,reject)=>{
    let out='',err=''; child.stderr.on('data',b=>err+=b)
    const timer=setTimeout(()=>reject(Error(err||'Server startup timeout')),20000)
    child.stdout.on('data',b=>{
      out+=b
      const match=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(match){clearTimeout(timer);resolve(match[1])}
    })
    child.once('exit',code=>{clearTimeout(timer);reject(Error(`Server exit ${code}: ${err}`))})
  })
  // Synchronous native probes can outlive an idle HTTP connection.
  const get=async route=>{const r=await fetch(url+route,{headers:{connection:'close'}});assert.ok(r.ok);return r}
  const dl=async()=>Buffer.from(await (await get('/api/download')).arrayBuffer())
  const initial=await (await get('/api/state')).json()
  const original=native('read',source)
  const before=await dl()
  const headers={origin:url,'content-type':'application/json','x-modeler-token':initial.token,connection:'close'}
  const object=initial.mesh.name
  const post=async (route,data,status=200)=>{
    const r=await fetch(url+route,{method:'POST',headers,body:JSON.stringify({object,...data})})
    const json=await r.json();assert.equal(r.status,status,JSON.stringify(json).slice(0,300));return json
  }
  const r0={kind:'rotate',axis:'X',value:30,pivot:'MEDIAN_POINT',ids,mode:'v'}
  await post('/api/preview-linear',{revision:0,sequence:1,transform:{...r0,space:'VIEW'}},422)
  await post('/api/edit',{revision:0,op:'mesh_linear',data:{...r0,space:'LOCAL',axis:[1,0,0]}},422)
  assert.equal((await (await get('/api/state')).json()).revision,0)
  assert.deepEqual(await dl(),before)
  let revision=0
  for(const [kind,axis,value,pivot,space] of [['rotate','Z',30,'MEDIAN_POINT','GLOBAL'],['scale','X',.6,'CURSOR','GLOBAL'],['rotate','X',30,'MEDIAN_POINT','LOCAL'],['scale','X',.6,'CURSOR','LOCAL']]){
    const expected=native('native',source,kind,axis,String(value),pivot,space)
    const transform={kind,axis,value,pivot,space,ids,mode:'v'}
    const p=await post('/api/preview-linear',{revision,sequence:revision+1,transform})
    p.vertices.forEach(([i,co])=>close(co,expected.vertices[i],kind+' preview '+i))
    assert.deepEqual(await dl(),before)
    const r=await post('/api/edit',{revision,op:'mesh_linear',data:transform})
    assert.equal(r.revision,revision+1)
    const saved=path.join(dir,kind+'.blend')
    await fs.writeFile(saved,await dl())
    const actual=native('read',saved)
    actual.vertices.forEach((co,i)=>close(co,expected.vertices[i],kind+' vertex '+i))
    actual.world.forEach((co,i)=>close(co,expected.world[i],kind+' world '+i))
    for(const k of ['matrix','parent','parent_matrix','edges','faces'])assert.deepEqual(actual[k],original[k],k)
    for(const i of [2,3,5])assert.deepEqual(actual.vertices[i],original.vertices[i])
    const undo=await post('/api/edit',{revision:r.revision,op:'undo',data:{}})
    assert.deepEqual(await dl(),before)
    revision=undo.revision
  }
})
