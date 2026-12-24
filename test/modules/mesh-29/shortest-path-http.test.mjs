import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {shortestPathScope,validateShortestPathReceipt} from '../../../src/modules/mesh-29/shortest-path-selection.mjs'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('shortest-path-fixture.py',import.meta.url))
const name='Two routes'
test('Shortest path read-only HTTP matches native vertex/edge selector, rejects hidden/disconnected/stale, keeps original bytes',
  {timeout:90000},async t=>{
    const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh29-'))
    const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),out=path.join(temp,'oracle.json')
    const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
    const env={...process.env,BLENDER_USER_CONFIG:path.join(temp,'config')}
    const run=(mode,out,blend=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','17',
      ...blend,'--python',fixture,'--',mode,out],{timeout:25000,encoding:'utf8',maxBuffer:1024*1024,env})
    let child,closed
    t.after(async()=>{
      if(child?.exitCode===null&&child.signalCode===null)child.kill()
      if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
      await fs.rm(temp,{force:true,recursive:true})
    })
    run('create',source)
    const sourceBefore=await fs.readFile(source)
    run('oracle',out,[source])
    const oracle=JSON.parse(await fs.readFile(out,'utf8'))
    child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
      BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
    closed=new Promise(resolve=>child.once('close',resolve))
    const origin=await new Promise((resolve,reject)=>{
      let logs='',errors=''
      const timer=setTimeout(()=>reject(Error('server startup '+errors)),28000)
      child.stdout.on('data',b=>{logs=(logs+b).slice(-8192);const m=logs.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
      child.stderr.on('data',b=>{errors=(errors+b).slice(-8192)})
      child.once('error',error=>{clearTimeout(timer);reject(error)})
      child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+errors))})
    })
    const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
    const state=async()=>{
      const response=await request('/api/state?object='+encodeURIComponent(name)),json=await response.json()
      assert.equal(response.status,200,JSON.stringify(json).slice(0,500));return json
    }
    const stamp=async()=>{
      const response=await request('/api/download');assert.equal(response.status,200)
      return {journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).sort(),
        bytes:Buffer.from(await response.arrayBuffer())}
    }
    const initial=await state(),first=await stamp(),revision=initial.revision
    const select=(selection,object=name,patch={})=>request('/api/select-region',{method:'POST',
      headers:{Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token,...patch.headers},
      body:JSON.stringify({object,revision:patch.revision??revision,selection:{kind:'SHORTEST_PATH',...selection}})})
    assert.equal(revision,0)
    assert.deepEqual(oracle[0].ids,[0,1,2,4]) // Weighted native distance excludes the shorter by edge count route.
    assert.deepEqual(oracle[2].ids,[])
    for(const {mode,seeds,ids} of oracle){
      const response=await select({mode,ids:seeds}),payload=await response.json()
      if(ids.length===1){assert.equal(response.status,422,JSON.stringify(payload));assert.match(payload.error,/没有可见路径/);continue}
      assert.equal(response.status,200,JSON.stringify(payload))
      assert.equal(payload.toggledOff,ids.length===0)
      assert.deepEqual(payload.ids,ids)
      const scope=shortestPathScope({enabled:true,object:name,mode,ids:seeds,revision,mesh:initial.mesh})
      assert.ok(validateShortestPathReceipt(payload,scope),JSON.stringify(payload))
    }
    const good={mode:'v',ids:[0,4]}
    for(const raw of [{...good,mode:'f'},{...good,mode:[]},{...good,ids:[0,0]},{...good,ids:[1]},{...good,ids:[0,1,2]},
      {...good,ids:[0,true]},{...good,ids:[0,99]},{...good,ids:[0,9]},{...good,useFaceStep:true},{mode:'e',ids:[0,7]}]){
      const response=await select(raw);assert.equal(response.status,422,await response.clone().text())
    }
    for(const ob of ['Hidden bridge','Locked object','Hidden object']){
      const response=await select({mode:'v',ids:[0,2]},ob)
      assert.equal(response.status,422,await response.clone().text())
      assert.match((await response.json()).error,/路径|隐藏|不可选/)
    }
    assert.equal((await select(good,name,{revision:revision+1})).status,409)
    assert.equal((await select(good,name,{headers:{Origin:'https://example.invalid'}})).status,403)
    assert.equal((await select(good,name,{headers:{'X-Modeler-Token':'bad'}})).status,403)
    const after=await state()
    assert.equal(after.revision,revision)
    assert.deepEqual(after.mesh,initial.mesh)
    assert.deepEqual(after.objectSelection,initial.objectSelection)
    assert.deepEqual(after.objects,initial.objects)
    assert.deepEqual(await stamp(),first)
    assert.deepEqual(await fs.readFile(source),sourceBefore)
    const saved=path.join(temp,'reopened.blend'),nativeAfter=path.join(temp,'saved.json')
    await fs.writeFile(saved,first.bytes)
    run('read',out,[source]);run('read',nativeAfter,[saved])
    assert.deepEqual(JSON.parse(await fs.readFile(nativeAfter,'utf8')),JSON.parse(await fs.readFile(out,'utf8')))
})
