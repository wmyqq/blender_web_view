import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-11: independent native split criteria, original geometry and atomic guards', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mod11-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MOD11 ')).slice(6))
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
  const fold='Fold Only', flat='Sharp Only'
  const status=await (await fetchLocal('/api/state?object='+encodeURIComponent(fold))).json()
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
  const write=(target,settings,code=200)=>edit('edge_split_modifier',target,{method:'update',modifier:'Web Edge Split',settings},code)
  const add=target=>edit('edge_split_modifier',target,{method:'add'})
  try{
    await edit('edge_split_modifier','Mixed Fold',{method:'add'},422)
    assert.deepEqual(await archive(),initial)
    assert.deepEqual(counts((await add(fold)).mesh.evaluated),[8,8,2])
    const foldAdd=await archive()
    assert.deepEqual(counts((await add(flat)).mesh.evaluated),[8,8,2])
    const bothAdd=await archive()
    const sharpOnly=await write(fold,{useAngle:false})
    assert.deepEqual(sharpOnly.mesh.count,[6,7,2])
    assert.deepEqual(counts(sharpOnly.mesh.evaluated),[6,7,2])
    const foldSharp=await archive()
    assert.deepEqual(counts((await write(flat,{useSharp:false})).mesh.evaluated),[6,7,2])
    const testsState=await archive()
    for(const patch of [{angleDegrees:-1},{angleDegrees:181},{useAngle:1},{useSharp:false},{showRender:false}]){
      await write(flat,patch,422)
      assert.deepEqual(await archive(),testsState)
    }
    assert.deepEqual(counts((await write(fold,{useAngle:true,useSharp:false,angleDegrees:20})).mesh.evaluated),[8,8,2])
    assert.deepEqual(counts((await write(flat,{useAngle:false,useSharp:true,angleDegrees:120})).mesh.evaluated),[8,8,2])
    const destination=path.join(project,'reopened.blend')
    await fs.writeFile(destination,await archive())
    const result=summarize(native([destination,'--python-exit-code','13','--python',fixture,'--','inspect',fold,flat]))
    for(const [i,name] of [fold,flat].entries()){
      const got=result[name]
      assert.deepEqual(got.cage,[6,7,2])
      assert.deepEqual(got.evaluated,[8,8,2])
      assert.equal(new Set(got.seamPairs.map(JSON.stringify)).size,2)
      assert.equal(got.cageMarked,Boolean(i))
      assert.ok(got.material.startsWith('Witness Paint'))
    }
    const bothSplit=await archive()
    const off=await write(flat,{showViewport:false})
    assert.equal(off.mesh.modifierInfo[0].showViewport,false)
    assert.deepEqual(off.mesh.count,[6,7,2])
    await edit('undo',flat,{})
    assert.deepEqual(await archive(),bothSplit)
    await edit('undo',flat,{})
    await edit('undo',fold,{})
    assert.deepEqual(await archive(),testsState)
    for(const expected of [foldSharp,bothAdd,foldAdd,initial]){
      await edit('undo',fold,{})
      assert.deepEqual(await archive(),expected)
    }
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally{
    child.kill()
    await done
  }
})
