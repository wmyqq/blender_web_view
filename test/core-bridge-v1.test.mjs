import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
test('CORE current bridge: previews do not publish and two intents on one revision have exactly one winner', {timeout:60_000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-core-contract-'))
  const child=spawn(process.execPath,['server/index.mjs'],{
    cwd:root,env:{...process.env,MODELER_DATA:dir,BLEND_SOURCE:'',PORT:'0'},
    stdio:['ignore','pipe','pipe']
  })
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){const stopped=once(child,'exit');child.kill();await stopped}
    await fs.rm(dir,{recursive:true,force:true})
  })
  const url=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error(err||'No startup response')),30_000)
    child.stderr.on('data',b=>{err=(err+b).slice(-3000)})
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server closed '+code+': '+err))})
    child.stdout.on('data',b=>{
      out=(out+b).slice(-3000)
      const match=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(match){clearTimeout(timer);resolve(match[1])}
    })
  })
  async function read(route){
    const r=await fetch(url+route);assert.equal(r.status,200);return r.json()
  }
  async function download(route='/api/download'){
    const r=await fetch(url+route)
    return {status:r.status,bytes:Buffer.from(await r.arrayBuffer())}
  }
  const initial=await read('/api/state')
  const headers={origin:url,'content-type':'application/json','x-modeler-token':initial.token}
  const send=(route,body)=>fetch(url+route,{method:'POST',headers,body:JSON.stringify(body)})
  const base=await download('/api/download?rev=0')
  assert.equal(base.status,200)
  const preview=await send('/api/preview-frame',{revision:0,sequence:3,frame:11,object:null})
  assert.equal(preview.status,200)
  assert.deepEqual((({revision,sequence,frame})=>[revision,sequence,frame])(await preview.json()),[0,3,11])
  assert.equal((await read('/api/state')).frame,initial.frame)
  assert.deepEqual(await read('/api/version'),{revision:0})
  assert.deepEqual((await download()).bytes,base.bytes)
  const moves=[[1,2,3],[-2,3,4]]
  const replies=await Promise.all(moves.map(position=>send('/api/edit',{op:'cursor_place',data:{position},object:null,revision:0})))
  assert.deepEqual(replies.map(r=>r.status).sort((a,b)=>a-b),[200,409])
  const winner=replies.findIndex(r=>r.status===200)
  const after=await replies[winner].json()
  await replies[1-winner].text()
  assert.equal(after.revision,1)
  assert.equal(after.cursor,1)
  assert.equal(after.history.length,2)
  assert.deepEqual(after.transformPivot.cursorWorld,moves[winner])
  assert.deepEqual((await read('/api/state')).transformPivot.cursorWorld,moves[winner])
  assert.equal((await download('/api/download?rev=0')).status,409)
  const committed=await download('/api/download?rev=1')
  assert.equal(committed.status,200)
  assert.notDeepEqual(committed.bytes,base.bytes)
  const history=await download('/api/download?rev=1&slot=0')
  assert.equal(history.status,200)
  assert.deepEqual(history.bytes,base.bytes)
  const undone=await send('/api/edit',{op:'undo',data:{},object:null,revision:1})
  assert.equal(undone.status,200)
  const state=await undone.json()
  assert.equal(state.revision,2)
  assert.equal(state.cursor,0)
  assert.strictEqual(state.redo,true)
  assert.deepEqual((await download('/api/download?rev=2')).bytes,base.bytes)
})
