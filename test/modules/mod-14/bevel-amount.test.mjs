import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-14: native Bevel Affect and Amount Type preserve units, attributes, cage and stack', {timeout:150000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod14-'))
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'saved.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,BLENDER_BIN:bin,
    XDG_CONFIG_HOME:path.join(dir,'xdg'),PORT:'0'}
  const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
  const inspect=(file,patch)=>{
    const output=native(file,['inspect',...(patch?[JSON.stringify(patch)]:[])])
    const line=output.split('\n').find(line=>line.startsWith('MOD14 '))
    assert.ok(line,output)
    return JSON.parse(line.slice(6))
  }
  let child,exited
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill()
    if(exited)await exited
    await fs.rm(dir,{recursive:true,force:true})
  })
  native(null,['create',source])
  const original=await fs.readFile(source)
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  exited=once(child,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let logs='',errors=''
    const timer=setTimeout(()=>reject(new Error(errors||'Startup timed out')),27000)
    child.stderr.on('data',s=>errors+=s)
    child.stdout.on('data',s=>{
      logs+=s
      const match=logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(match){clearTimeout(timer);resolve(match[1])}
    })
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Startup '+code+': '+errors))})
  })
  const object='Limit Workpiece', modifier='Limit Bevel'
  const fetchLocal=(route,options={})=>fetch(origin+route,{...options,headers:{...options.headers,Connection:'close'}})
  async function state(){
    const response=await fetchLocal('/api/state?object='+encodeURIComponent(object))
    assert.equal(response.status,200)
    return response.json()
  }
  async function archive(){
    const response=await fetchLocal('/api/download')
    assert.equal(response.status,200)
    return Buffer.from(await response.arrayBuffer())
  }
  async function readback(bytes){
    await fs.writeFile(saved,bytes)
    return inspect(saved)
  }
  const initial=await state(),initialBytes=await archive(),before=await readback(initialBytes)
  const headers={origin,'content-type':'application/json','x-modeler-token':initial.token}
  let revision=initial.revision
  async function post(patch,status=200,op='bevel_modifier',requestRevision=revision,name=modifier){
    const data=op==='bevel_modifier'?{method:'update',modifier:name,settings:patch}:{}
    const response=await fetchLocal('/api/edit',{method:'POST',headers,
      body:JSON.stringify({op,object,revision:requestRevision,data})})
    const json=await response.json()
    assert.equal(response.status,status,JSON.stringify(json).slice(0,500))
    if(status===200)assert.equal(json.revision,++revision)
    return json
  }
  function contract(state,actual){
    const [sibling,target]=state.mesh.modifierInfo,[nativeSibling,nativeMod]=actual.mods
    const fields=target.bevel
    assert.deepEqual(sibling,initial.mesh.modifierInfo[0])
    assert.deepEqual(nativeSibling,before.mods[0])
    assert.equal(target.name,modifier)
    assert.deepEqual([fields.affect,fields.offsetType,fields.limitMethod,fields.edgeWeight,fields.vertexWeight],
      [nativeMod.affect,nativeMod.offset_type,nativeMod.limit_method,nativeMod.edge_weight,nativeMod.vertex_weight])
    assert.equal(fields.edgeWeight,'Imported edge weights')
    assert.equal(fields.vertexWeight,'Imported vertex weights')
    assert.equal(fields.width,fields.offsetType==='PERCENT'?nativeMod.width_pct:nativeMod.width)
    assert.deepEqual(state.mesh.count,[8,12,6])
    assert.deepEqual(actual.base,before.base)
    const evaluation=state.mesh.evaluated
    assert.deepEqual([evaluation.vertices.length,evaluation.edges.length,evaluation.faces.length],actual.evaluated.counts)
  }
  const snapshots=[initialBytes]
  const cumulative={}
  async function apply(patch){
    const response=await post(patch)
    const bytes=await archive(),actual=await readback(bytes)
    Object.assign(cumulative,patch)
    const expected=inspect(source,cumulative)
    assert.deepEqual(actual,expected,'downloaded .blend must match independent direct RNA operation')
    contract(response,actual)
    snapshots.push(bytes)
    return actual
  }
  async function refused(patch,bytes=snapshots.at(-1),name=modifier){
    await post(patch,422,'bevel_modifier',revision,name)
    assert.equal((await state()).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }

  contract(initial,before)
  await post({offsetType:'WIDTH'},409,'bevel_modifier',revision+1)
  for(const patch of [
    {offsetType:'PERCENT'}, {offsetType:'PERCENT',width:101}, {offsetType:'PERCENT',width:'14'},
    {offsetType:'PERCENT',width:true}, {offsetType:'PERCENT',width:null}, {offsetType:'PERCENT',width:-.001},
    {offsetType:'WIDTH',width:1000.001}, {offsetType:'OFFSET',width:.18}, {offsetType:'DEPTH',segments:13},
    {offsetType:'INVALID'}, {offsetType:'offset'}, {offsetType:['OFFSET']}, {affect:'FACE'},
    {affect:false}, {affect:'EDGES'}, {affect:'VERTICES',angleLimit:24}, {affect:'VERTICES',limitMethod:'ANGLE',angleLimit:35},
  ])await refused(patch)
  await refused({offsetType:'DEPTH'},initialBytes,'Missing')

  const width=await apply({offsetType:'WIDTH'})
  const depth=await apply({offsetType:'DEPTH'})
  await apply({offsetType:'ABSOLUTE'})
  assert.notDeepEqual(width.evaluated.coords,before.evaluated.coords,'Width and Offset must be different geometry')
  assert.notDeepEqual(depth.evaluated.coords,width.evaluated.coords,'Depth and Width must be different geometry')
  const sameNumber=await apply({offsetType:'PERCENT',width:.18})
  assert.equal(sameNumber.mods[1].width_pct,before.mods[1].width)
  assert.notDeepEqual(sameNumber.evaluated.coords,before.evaluated.coords,'do not reinterpret .18 object units as percent silently')
  await refused({offsetType:'PERCENT',width:.18})
  await apply({width:12.5})
  await refused({offsetType:'DEPTH'})
  await refused({offsetType:'WIDTH',width:1000.001})

  const vertexAngular=await apply({affect:'VERTICES'})
  assert.equal(vertexAngular.mods[1].angle_limit,before.mods[1].angle_limit)
  await refused({angleLimit:120})
  const vertexWeighted=await apply({limitMethod:'WEIGHT'})
  assert.ok(vertexWeighted.evaluated.counts[0]<vertexAngular.evaluated.counts[0],
    'custom point weight should bevel fewer vertices than mode without angle filtering')
  await refused({affect:'EDGES',angleLimit:120}) // Still Weight: effective method invalidates an angle write.
  const edgeAngular=await apply({affect:'EDGES',limitMethod:'ANGLE',angleLimit:120,offsetType:'OFFSET',width:101})
  assert.equal(edgeAngular.mods[1].width,101,'use target object-units cap, not prior PERCENT cap')
  assert.deepEqual(edgeAngular.evaluated.counts,[8,12,6])
  await refused({width:1000.001})
  await apply({width:.24,angleLimit:35})
  await refused({width:.24,angleLimit:35})

  for(const bytes of snapshots.slice(0,-1).reverse()){
    await post({},200,'undo')
    assert.deepEqual(await archive(),bytes)
  }
  await post({},200,'redo')
  assert.deepEqual(await archive(),snapshots[1])
  assert.deepEqual(await fs.readFile(source),original)
})
