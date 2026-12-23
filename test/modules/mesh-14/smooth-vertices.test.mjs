import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-14: native smooth, fixed boundary, retained topology and atomic rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh14-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MESH14 ')).slice(7))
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

  const object='Asymmetric fan'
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

  try {
    const initialFile=path.join(project,'initial.blend')
    await fs.writeFile(initialFile,initial)
    const inspect=file=>summarize(native([file,'--python-exit-code','13','--python',fixture,'--','inspect']))
    const before=inspect(initialFile)
    for(const [target,data,reason] of [
      ['Hidden neighbour',{mode:'v',ids:[1,4]},/隐藏/],
      ['Mirror clipped',{mode:'v',ids:[4]},/镜像锁缝/],
      ['Mesh symmetry',{mode:'v',ids:[4]},/编辑对称/],
      [object,{mode:'v',ids:[5]},/没有变化/],
      [object,{mode:'f',ids:[0]},/顶点选择模式/],
      [object,{mode:'v',ids:[]},null],
    ]){
      const rejected=await edit('smooth_vertices',target,data,422)
      if(reason)assert.match(JSON.stringify(rejected),reason)
      assert.equal((await state(target)).revision,revision)
      assert.deepEqual(await archive(),initial)
    }
    const good=await edit('smooth_vertices',object,{mode:'v',ids:[4,5]})
    assert.deepEqual(good.selected,[4,5])
    assert.deepEqual(good.mesh.count,[6,8,4])
    const file=path.join(project,'smoothed.blend')
    await fs.writeFile(file,await archive())
    const after=inspect(file)
    assert.deepEqual(after.counts,[6,8,4])
    assert.deepEqual(after.selected,[4,5])
    assert.deepEqual(after.faces,before.faces)
    assert.deepEqual(after.attrs,before.attrs)
    assert.deepEqual(after.positions.filter((_,i)=>i!==4),before.positions.filter((_,i)=>i!==4))
    assert.ok(after.positions[4].every((v,i)=>Math.abs(v-[1.6,1.25,.8][i])<1e-6))
    await edit('undo',object,{})
    assert.deepEqual(await archive(),initial)
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
