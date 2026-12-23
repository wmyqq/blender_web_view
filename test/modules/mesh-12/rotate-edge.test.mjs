import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-12: directional native rotation, corner UVs and atomic rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh12-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MESH12 ')).slice(7))
  native(['--python-exit-code','13','--python',fixture,'--','create',source])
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

  const state=async object=>await (await fetchLocal('/api/state?object='+encodeURIComponent(object))).json()
  const status=await state('Quads')
  const initial=await archive()
  let revision=status.revision
  async function edit(op,object,data,code=200){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':status.token},body:JSON.stringify({op,object,data,revision})})
    const j=await response.json()
    assert.equal(response.status,code,JSON.stringify(j).slice(0,420))
    if(code===200)assert.equal(j.revision,++revision)
    return j
  }
  const edgeId=(mesh,ends)=>mesh.edges.findIndex(e=>String(e.toSorted((a,b)=>a-b))===String(ends))
  const op='rotate_edge'
  try{
    for(const [object,ends,message] of [
      ['Degenerate',[0,1],/退化/],['Double Material',[0,2],/材质/],
      ['UV Seam',[0,2],/UV/],['Duplicate Edge',[0,2],/目标/],
      ['Quads',[0,1],/流形/],
    ]){
      const id=edgeId((await state(object)).mesh,ends)
      assert.ok(id>=0)
      const refusal=await edit(op,object,{mode:'e',ids:[id],ccw:false},422)
      assert.match(JSON.stringify(refusal),message)
      assert.equal((await state(object)).revision,revision)
      assert.deepEqual(await archive(),initial)
    }
    const id=edgeId(status.mesh,[1,4])
    assert.ok(id>=0)
    for(const [object,idx,ccw,expected,size] of [
      ['Quads',id,false,[0,3],4],['Quads',id,true,[2,5],4],
      ['Triangles',edgeId((await state('Triangles')).mesh,[0,2]),false,[1,3],3],
    ]){
      const response=await edit(op,object,{mode:'e',ids:[idx],ccw})
      assert.deepEqual(response.selected,[edgeId(response.mesh,expected)])
      assert.ok(response.selected[0]>=0)
      const save=path.join(project,'reopened.blend')
      await fs.writeFile(save,await archive())
      const nativeResult=summarize(native([save,'--python-exit-code','13','--python',fixture,'--','inspect',object]))
      assert.deepEqual(nativeResult.interior,[expected])
      assert.deepEqual(nativeResult.selected,[expected])
      assert.deepEqual(nativeResult.faceSizes,[size,size])
      assert.deepEqual(nativeResult.materials,[0,0])
      assert.ok(nativeResult.areas.every(a=>a>0))
      assert.equal(nativeResult.uvOK,true)
      await edit('undo',object,{})
      assert.deepEqual(await archive(),initial)
    }
    await edit(op,'Quads',{mode:'e',ids:[id],ccw:0},422)
    await edit(op,'Quads',{mode:'f',ids:[0],ccw:false},422)
    assert.deepEqual(await archive(),initial)
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
