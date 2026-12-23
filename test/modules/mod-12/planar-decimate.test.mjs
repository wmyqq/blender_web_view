import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-12: native planar simplification preserves delimiters, cages and archive history', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mod12-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MOD12 ')).slice(6))
  native(['--python-exit-code','13','--python',fixture,'--','create',source,'protected'])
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
  const seam='Material Seam', flat='Flat', kink='Kink Outline'
  const status=await (await fetchLocal('/api/state?object='+encodeURIComponent(seam))).json()
  const initial=await archive()
  let revision=status.revision
  async function edit(op,object,data,code=200){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':status.token},body:JSON.stringify({op,object,data,revision})})
    const j=await response.json()
    assert.equal(response.status,code,JSON.stringify(j).slice(0,420))
    if(code===200)assert.equal(j.revision,++revision)
    return j
  }
  const op='planar_decimate_modifier'
  const write=(target,settings,code=200)=>edit(op,target,{method:'update',modifier:target===seam?'Imported Planar':'Web Planar Decimate',settings},code)
  const count=m=>[m.vertices.length,m.edges.length,m.faces.length,m.tri.length]
  try{
    const protectedSeam=(await write(seam,{angleDegrees:6})).mesh
    assert.deepEqual(count(protectedSeam),[9,12,4,8])
    assert.deepEqual(count(protectedSeam.evaluated),[6,7,2,4])
    assert.deepEqual(protectedSeam.modifierInfo[0].planarDecimate.delimit,['MATERIAL'])
    const afterSeam=await archive()
    for(const settings of [{angleDegrees:-1},{angleDegrees:181},{allBoundaries:1},{angleDegrees:6},{delimit:[]}]){
      await write(seam,settings,422)
      assert.deepEqual(await archive(),afterSeam)
    }
    await edit(op,seam,{method:'add'},422)
    assert.deepEqual(await archive(),afterSeam)
    const flatAdd=(await edit(op,flat,{method:'add'})).mesh
    assert.deepEqual(count(flatAdd.evaluated),[4,4,1,2])
    assert.deepEqual(flatAdd.modifierInfo[0].planarDecimate,{angleDegrees:5,allBoundaries:false,delimit:[]})
    const afterFlat=await archive()
    assert.deepEqual(count((await edit(op,kink,{method:'add'})).mesh.evaluated),[5,5,1,3])
    const afterKink=await archive()
    const collapsed=(await write(kink,{allBoundaries:true})).mesh
    assert.deepEqual(count(collapsed.evaluated),[2,1,0,0])
    assert.deepEqual(count(collapsed),[9,12,4,8])
    const afterCollapsed=await archive()
    const destination=path.join(project,'reopened.blend')
    await fs.writeFile(destination,afterCollapsed)
    const result=summarize(native([destination,'--python-exit-code','13','--python',fixture,'--','inspect']))
    assert.deepEqual(result[seam],{cage:[9,12,4,16],evaluated:[6,7,2,8],triangles:4,delimit:['MATERIAL'],render:false,view:true})
    assert.deepEqual(result[kink],{cage:[9,12,4,16],evaluated:[2,1,0,0],triangles:0,delimit:[],render:true,view:true})
    const off=(await write(kink,{showViewport:false})).mesh
    assert.equal(off.modifierInfo[0].showViewport,false)
    assert.deepEqual(count(off),[9,12,4,8])
    assert.equal(off.evaluated,null)
    for(const expected of [afterCollapsed,afterKink,afterFlat,afterSeam,initial]){
      await edit('undo',kink,{})
      assert.deepEqual(await archive(),expected)
    }
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
