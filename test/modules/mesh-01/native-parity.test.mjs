import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))

test('MESH-01 native defaults match Blender after HTTP commit and native reopen', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh-01-native-'))
  const exe=process.env.BLENDER_BIN||'blender'
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,BLEND_SOURCE:'',MODELER_DATA:dir,PORT:'0'}})
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){const wait=once(child,'exit');child.kill();await wait}
    await fs.rm(dir,{recursive:true,force:true})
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

  const state=async()=>await(await fetch(url+'/api/state')).json()
  let current=await state()
  const token=current.token
  const download=async()=>Buffer.from(await(await fetch(url+'/api/download')).arrayBuffer())
  const edit=async(data,status)=>{
    const r=await fetch(url+'/api/edit',{method:'POST',
      headers:{origin:url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op:'primitive',data,object:current.mesh.name,revision:current.revision})})
    const result=await r.json()
    assert.equal(r.status,status,JSON.stringify(result).slice(0,200))
    if(r.ok)current=result
  }
  for(const [kind,counts,bad] of [
    ['cube',[8,12,6],{size:0}],
    ['plane',[4,4,1],{uv:'false'}],
    ['cylinder',[64,96,34],{vertices:3.5}],
    ['uv_sphere',[482,992,512],{ring_count:65}]
  ]){
    const prior=await download(), revision=current.revision, total=current.objects.length
    await edit({kind,params:bad},422)
    const unchanged=await state()
    assert.equal(unchanged.revision,revision)
    assert.deepEqual(unchanged.objects,current.objects)
    assert.deepEqual(await download(),prior)
    await edit({kind,geometryMode:'object'},200)
    assert.equal(current.revision,revision+1)
    assert.equal(current.objects.length,total+1)
    assert.deepEqual(current.mesh.count,counts)
    const file=path.join(dir,kind+'.blend')
    await fs.writeFile(file,await download())
    const result=execFileSync(exe,['--factory-startup','-b','-Y','-t','2',file,'--python-exit-code','13',
      '--python',fileURLToPath(new URL('verify_saved.py',import.meta.url)),'--',kind,current.mesh.name],
      {cwd:root,timeout:25000,encoding:'utf8'})
    assert.ok(result.includes('MESH01_READBACK_OK '+kind))
  }
})
