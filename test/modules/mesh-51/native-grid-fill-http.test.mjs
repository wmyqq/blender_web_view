import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('native-grid-fill-generalized.py',import.meta.url))
const names=['MESH51 Concave','MESH51 Nonplanar']
const negative='MESH51 MultiLoop'
const close=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Array.isArray(x)?close(x,b[i]):Math.abs(Number(x)-Number(b[i]))<1e-5)

test('MESH-51 native Grid Fill accepts concave and non-planar rims with atomic rejection/undo', {timeout:120000}, async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh51-'))
  const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
  const blender=process.env.BLENDER_BIN||'blender'
  const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg'),BLENDER_USER_CONFIG:path.join(temp,'config')}
  const native=(mode,args=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13','--python',fixture,'--',mode,...args],{cwd:root,env,encoding:'utf8',timeout:30000,maxBuffer:1024*1024})
  let child,closed
  t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill();if(closed)await closed;await fs.rm(temp,{recursive:true,force:true})})
  native('create',[source]); native('oracle',[source,oracle])
  const truth=JSON.parse(await fs.readFile(oracle,'utf8'))
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''; const timer=setTimeout(()=>reject(Error('server startup '+err)),30000)
    child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code+': '+err))})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(25000)})
  const state=async name=>{const r=await request('/api/state?object='+encodeURIComponent(name));const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j}
  const download=async()=>{const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())}
  const first=await download(); let initRevision=null
  const originalSelection=(await state(names[0])).objectSelection
  const edit=async(name,data,revision,op='grid_fill')=>{
    const s=await state(name); const rev=revision??s.revision; initRevision??=rev
    const r=await request('/api/edit',{method:'POST',headers:{Origin:origin,'x-modeler-token':s.token,'Content-Type':'application/json'},body:JSON.stringify({op,object:name,revision:rev,data})})
    return {r,body:await r.json()}
  }
  for(const name of names){
    const before=await state(name); const ids=before.mesh.edges.map((_,i)=>i)
    assert.equal(ids.length,8)
    const data={mode:'e',ids,anchorVertex:0,span:2,offset:0,simple:false}
    const {r,body}=await edit(name,data,before.revision)
    assert.equal(r.status,200,JSON.stringify(body)); assert.equal(body.revision,before.revision+1)
    assert.deepEqual(body.mesh.count,truth.new[name].counts)
    assert.deepEqual(body.objectSelection,originalSelection)
    assert.ok(close(body.mesh.vertices,truth.new[name].coords),name+' vertices differ from native oracle')
    assert.deepEqual(body.mesh.edges,truth.new[name].edges)
    assert.deepEqual(body.mesh.faces,truth.new[name].faces)
    assert.equal(body.gridFill.span,2); assert.equal(body.gridFill.offset,0)
    const saved=await download(); assert.notDeepEqual(saved,first)
    const undo=await edit(name,{},body.revision,'undo'); assert.equal(undo.r.status,200,JSON.stringify(undo.body))
    assert.deepEqual(await download(),first)
  }
  const multi=await state(negative); const multiBefore=await download();
  const multiData={mode:'e',ids:multi.mesh.edges.map((_,i)=>i),anchorVertex:0,span:2,offset:0,simple:false}
  const multiEdit=await edit(negative,multiData,multi.revision); assert.equal(multiEdit.r.status,422,JSON.stringify(multiEdit.body)); assert.deepEqual(await download(),multiBefore)
  const fresh=await state(names[0]); const valid={mode:'e',ids:fresh.mesh.edges.map((_,i)=>i),anchorVertex:0,span:2,offset:0,simple:false}
  for(const data of [{...valid,mode:'f'},{...valid,span:0},{...valid,ids:[0,1,2,3,4,5,6]}]){
    const before=await download(); const {r,body}=await edit(names[0],data,fresh.revision)
    assert.equal(r.status,422,JSON.stringify(body)); assert.deepEqual(await download(),before)
  }
})
