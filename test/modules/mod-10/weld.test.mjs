import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-10: native Weld visibility, original geometry and atomic guards', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mod10-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MOD10 ')).slice(6))
  native(['--python-exit-code','13','--python',fixture,'--','create',source])
  const sourceBefore=await fs.readFile(source)

  const child=spawn(process.execPath,['server/index.mjs'],{
    cwd:appDir,env:{...process.env,MODELER_DATA:project,BLENDER_BIN:bin,XDG_CONFIG_HOME:config,BLEND_SOURCE:source,PORT:'0'},
    stdio:['ignore','pipe','pipe'],
  })
  const done=once(child,'exit')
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
  const name='Split Plate'
  const status=await (await fetchLocal('/api/state?object='+encodeURIComponent(name))).json()
  const initial=await archive()
  let revision=status.revision
  async function edit(op,object,data,code=200){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':status.token},body:JSON.stringify({op,object,data,revision})})
    const j=await response.json()
    assert.equal(response.status,code,JSON.stringify(j).slice(0,360))
    if(code===200)assert.equal(j.revision,++revision)
    return j
  }
  const counts=m=>[m.vertices.length,m.edges.length,m.faces.length]
  const write=(settings,code=200)=>edit('weld_modifier',name,{method:'update',modifier:'Web Weld',settings},code)
  try{
    await edit('weld_modifier','Mixed Plate',{method:'add'},422)
    assert.deepEqual(await archive(),initial)
    const added=await edit('weld_modifier',name,{method:'add'})
    assert.deepEqual(counts(added.mesh.evaluated),[8,8,2])
    const addArchive=await archive()
    const all=await write({mergeThreshold:.25})
    assert.deepEqual(all.mesh.count,[8,8,2])
    assert.deepEqual(counts(all.mesh.evaluated),[6,7,2])
    const allArchive=await archive()
    const dest=path.join(project,'reopened.blend')
    await fs.writeFile(dest,allArchive)
    const result=summarize(native([dest,'--python-exit-code','13','--python',fixture,'--','read']))
    assert.deepEqual(result,{original:[8,8,2],evaluated:[6,7,2],mode:'ALL',distance:.25,render:true,viewport:true})
    for(const patch of [{mergeThreshold:-1},{mergeThreshold:.25},{mode:'wrong'},{showViewport:0},{showRender:false}]){
      await write(patch,422)
      assert.deepEqual(await archive(),allArchive)
    }
    assert.deepEqual(counts((await write({mode:'CONNECTED'})).mesh.evaluated),[8,8,2])
    const connectedArchive=await archive()
    const off=await write({showViewport:false})
    assert.equal(off.mesh.modifierInfo[0].showViewport,false)
    assert.deepEqual(off.mesh.count,[8,8,2])
    for(const expected of [connectedArchive,allArchive,addArchive,initial]){
      await edit('undo',name,{})
      assert.deepEqual(await archive(),expected)
    }
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
