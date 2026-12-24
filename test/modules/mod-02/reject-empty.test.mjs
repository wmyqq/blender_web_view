import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
test('MOD-02: Boolean with an absent or zero-face operand never writes a revision', {timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mod-02-boolean-empty-'))
  let child
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null){const wait=once(child,'exit');child.kill();await wait}
    await fs.rm(dir,{recursive:true,force:true})
  })
  const fixture=path.join(dir,'source.blend')
  execFileSync(process.env.BLENDER_BIN||'blender',['--factory-startup','-b','-Y','-t','2',
    '--python-exit-code','13','--python',fileURLToPath(new URL('empty_fixture.py',import.meta.url)),'--',
    path.join(root,'qa/workflow-100-twin-hole.blend'),fixture],{cwd:root,timeout:25000})
  const source=await fs.readFile(fixture)
  child=spawn(process.execPath,['server/index.mjs'],{
    cwd:root,env:{...process.env,BLEND_SOURCE:fixture,MODELER_DATA:path.join(dir,'work'),PORT:'0'}
  })
  const url=await new Promise((resolve,reject)=>{
    let s='',err=''
    const timer=setTimeout(()=>reject(Error(err||'startup expired')),25000)
    child.stderr.on('data',x=>{err=(err+x).slice(-2500)})
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('worker closed: '+code+' '+err))})
    child.stdout.on('data',x=>{
      s=(s+x).slice(-2500);const m=s.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
  })
  const state=async()=>await(await fetch(url+'/api/state?object=Mount_Plate')).json()
  const initial=await state()
  const download=async()=>Buffer.from(await(await fetch(url+'/api/download')).arrayBuffer())
  const baseline=await download()
  const request=async(route,body,status)=>{
    const r=await fetch(url+route,{method:'POST',headers:{origin:url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({revision:0,object:'Mount_Plate',...body})})
    const reply=await r.json()
    assert.equal(r.status,status,JSON.stringify(reply).slice(0,300))
    assert.equal((await state()).revision,0)
    assert.deepEqual(await download(),baseline)
  }
  const operation='DIFFERENCE'
  for(const [operand,previewStatus] of [['',400],['Missing Cutter',422],['Empty Cutter',422]]){
    await request('/api/preview-boolean',{sequence:1,operand,operation},previewStatus)
    await request('/api/edit',{op:'boolean',data:{method:'configure',operation,operand}},422)
  }
  assert.deepEqual((await state()).mesh.modifierInfo,initial.mesh.modifierInfo)
  assert.deepEqual(await fs.readFile(fixture),source)
})
