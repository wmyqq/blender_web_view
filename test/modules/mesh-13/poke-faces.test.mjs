import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-13: weighted native faces, distinct UV islands, selection and atomic rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh13-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MESH13 ')).slice(7))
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

  const object='Three panels'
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
    const mixed='Mixed planar and nonplanar'
    const generalized=await edit('poke_faces',mixed,{mode:'f',ids:[0,2]})
    assert.deepEqual(generalized.mesh.count,[10,18,9])
    assert.equal(generalized.selected.length,8)
    await edit('undo',mixed,{})
    assert.deepEqual(await archive(),initial)
    await edit('poke_faces',object,{mode:'e',ids:[0,1]},422)
    await edit('poke_faces',object,{mode:'f',ids:[]},422)
    assert.deepEqual(await archive(),initial)
    const good=await edit('poke_faces',object,{mode:'f',ids:[0,1]})
    assert.deepEqual(good.mesh.count,[10,18,9])
    assert.equal(good.selected.length,8)
    const file=path.join(project,'expanded.blend')
    await fs.writeFile(file,await archive())
    const inspected=summarize(native([file,'--python-exit-code','13','--python',fixture,'--','inspect']))
    assert.deepEqual(inspected.counts,[10,18,9])
    assert.deepEqual(inspected.selected,inspected.fanIds)
    assert.deepEqual(inspected.selected,good.selected.toSorted((a,b)=>a-b))
    assert.deepEqual(inspected.materials,[4,4,1])
    assert.deepEqual(inspected.untouched,[2,3,7,6])
    assert.deepEqual(inspected.outer,[[0,0,0],[1,0,0],[3,0,0],[4,0,0],[0,1,0],[1,2,0],[3,1,0],[4,1,0]])
    assert.deepEqual(inspected.seamUVs,[[1,.25],[1,1.25],[5,.25],[5,1.25]])
    assert.deepEqual(inspected.centerUVCounts,[1,1])
    assert.equal(inspected.attrsOK,true)
    for(const [point,ref] of inspected.centers.map((v,i)=>[v,[[.59234959,.85355353,0],[1.86180341,.80901694,0]][i]]))
      assert.ok(point.every((x,i)=>Math.abs(x-ref[i])<1e-6))
    await edit('undo',object,{})
    assert.deepEqual(await archive(),initial)
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
