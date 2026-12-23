import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-15: native edge crease round trip, subdivision and atomic rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh15-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MESH15 ')).slice(7))
  native(['--python-exit-code','13','--python',fixture,'--','create',source,'guards'])
  const sourceBefore=await fs.readFile(source)

  const child=spawn(process.execPath,['server/index.mjs'],{
    cwd:appDir,env:{...process.env,MODELER_DATA:project,BLENDER_BIN:bin,XDG_CONFIG_HOME:config,BLEND_SOURCE:source,PORT:'0'},
    stdio:['ignore','pipe','pipe'],
  })
  const done=once(child,'exit')
  t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();await done})
  const args=await new Promise((resolve,reject)=>{
    let logs='', stderr=''
    child.stderr.on('data',x=>stderr+=x)
    child.stdout.on('data',x=>{logs+=x;const m=logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Startup '+code+': '+stderr))})
    const timer=setTimeout(()=>{child.kill();reject(new Error(stderr||'Startup timed out'))},27000)
  })

  function fetchLocal(url,options={}){
    return fetch(args+url,{...options,headers:{...options.headers,Connection:'close'}})
  }
  const archive=async()=>Buffer.from(await (await fetchLocal('/api/download')).arrayBuffer())

  const object='Crease cube'
  const state=async o=>await (await fetchLocal('/api/state?object='+encodeURIComponent(o))).json()
  const status=await state(object)
  const initial=await archive()
  let revision=status.revision
  async function edit(op,object,data,code=200){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':status.token},body:JSON.stringify({op,object,data,revision})})
    const j=await response.json()
    assert.equal(response.status,code,JSON.stringify(j).slice(0,420))
    if(code===200)assert.equal(j.revision,++revision)
    return j
  }


  try{
    const file=path.join(project,'inspection.blend')
    const inspect=async bytes=>{
      await fs.writeFile(file,bytes)
      return summarize(native([file,'--python-exit-code','13','--python',fixture,'--','inspect']))
    }
    const before=await inspect(initial)
    const ids=before.target
    assert.equal(ids.length,3)
    assert.equal(before.crease,null)
    for(const [target,data,reason] of [
      [object,{mode:'e',ids,value:0},/没有变化/],
      [object,{mode:'v',ids,value:1},/边选择模式/],
      [object,{mode:'e',ids,value:1.1},/0 到 1/],
      ['Hidden edge',{mode:'e',ids:[0,1],value:1},/隐藏/],
      ['Conflicting attribute',{mode:'e',ids,value:1},/属性类型/],
    ]){
      assert.match(JSON.stringify(await edit('edge_crease',target,data,422)),reason)
      assert.equal((await state(target)).revision,revision)
      assert.deepEqual(await archive(),initial)
    }
    const result=await edit('edge_crease',object,{mode:'e',ids,value:1})
    assert.deepEqual(result.selected,ids)
    const sharp=await archive()
    const after=await inspect(sharp)
    assert.deepEqual(after.selected,ids)
    for(const field of ['base','evaluated','coords','edges','faces','uv','mods'])
      assert.deepEqual(after[field],before[field])
    assert.deepEqual(after.attribute,['EDGE','FLOAT'])
    assert.deepEqual(after.crease,Array.from({length:12},(_,i)=>ids.includes(i)?1:0))
    assert.ok(Math.abs(before.minsum+1.5)<1e-5&&Math.abs(after.minsum+3)<1e-5)
    await edit('edge_crease',object,{mode:'e',ids:[ids[0]],value:.3})
    const fraction=await archive()
    assert.match(JSON.stringify(await edit('edge_crease',object,{mode:'e',ids:[ids[0]],value:.3},422)),/没有变化/)
    assert.deepEqual(await archive(),fraction)
    await edit('undo',object,{})
    assert.deepEqual(await archive(),sharp)
    await edit('edge_crease',object,{mode:'e',ids,value:0})
    const reset=await inspect(await archive())
    assert.ok(reset.crease.every(x=>x===0))
    assert.ok(Math.abs(reset.minsum-before.minsum)<1e-5)
    await edit('undo',object,{})
    assert.deepEqual(await archive(),sharp)
    await edit('undo',object,{})
    assert.deepEqual(await archive(),initial)
    assert.deepEqual(await fs.readFile(source),sourceBefore)

    const existing=path.join(project,'existing.blend')
    native(['--python-exit-code','13','--python',fixture,'--','create',existing,'guards','seed'])
    const existingBytes=await fs.readFile(existing)
    const importResponse=await fetchLocal('/api/import',{method:'POST',
      headers:{origin:args,'content-type':'application/octet-stream','x-modeler-token':status.token,
               'x-modeler-revision':String(revision),'x-modeler-filename':'existing.blend'},
      body:existingBytes})
    const imported=await importResponse.json()
    assert.equal(importResponse.status,200,JSON.stringify(imported))
    assert.equal(imported.revision,++revision)
    const preseed=await archive()
    const seed=await inspect(preseed)
    assert.deepEqual(seed.crease.slice(0,3),[Math.fround(.2),Math.fround(.8),.625])
    assert.deepEqual(seed.bevel.slice(0,3),[.125,.375,.75])
    assert.equal(seed.sharp[0],true)
    assert.equal(seed.seam[1],true)
    await edit('edge_crease',object,{mode:'e',ids:[0,1],value:.4})
    const updated=await archive()
    const mixed=await inspect(updated)
    assert.deepEqual(mixed.crease,[Math.fround(.4),Math.fround(.4),...seed.crease.slice(2)])
    for(const field of ['base','evaluated','coords','edges','faces','uv','mods','bevel','seam','sharp'])
      assert.deepEqual(mixed[field],seed[field])
    assert.deepEqual(mixed.selected,[0,1])
    await edit('edge_crease',object,{mode:'e',ids:[0,1],value:.4},422)
    assert.deepEqual(await archive(),updated)
    await edit('undo',object,{})
    assert.deepEqual(await archive(),preseed)
    assert.deepEqual(await fs.readFile(existing),existingBytes)
  } finally{
    child.kill()
    await done
  }
})
