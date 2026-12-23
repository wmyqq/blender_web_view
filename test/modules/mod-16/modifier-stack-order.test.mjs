import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-16: native Array/Subsurf stack moves preserve geometry data, guards, and history', {timeout:150000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./stack-order-fixture.py',import.meta.url))
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod16-'))
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'saved.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,BLENDER_BIN:bin,
    XDG_CONFIG_HOME:path.join(dir,'xdg'),PORT:'0'}
  const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
  const inspect=(file,action='inspect')=>{
    const output=native(file,[action])
    const line=output.split('\n').find(line=>line.startsWith('MOD16 '))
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
  const object='Order Workpiece', array='Copies · relative + fixed', surf='Smooth · Catmull'
  const originalOrder=[array,surf], swappedOrder=[surf,array]
  const fetchLocal=(route,options={})=>fetch(origin+route,{...options,headers:{...options.headers,Connection:'close'}})
  async function state(name=object){
    const response=await fetchLocal('/api/state?object='+encodeURIComponent(name))
    assert.equal(response.status,200)
    const json=await response.json()
    assert.equal(json.mesh.name,name)
    return json
  }
  async function archive(){
    const response=await fetchLocal('/api/download')
    assert.equal(response.status,200)
    return Buffer.from(await response.arrayBuffer())
  }
  async function readback(bytes,action){
    await fs.writeFile(saved,bytes)
    return inspect(saved,action)
  }
  const initial=await state(), initialBytes=await archive()
  const before=await readback(initialBytes), expected=inspect(saved,'swap')
  const headers={origin,'content-type':'application/json','x-modeler-token':initial.token}
  let revision=initial.revision
  async function post(data,status=200,op='modifier_stack_move',requestRevision=revision,name=object){
    const response=await fetchLocal('/api/edit',{method:'POST',headers,
      body:JSON.stringify({op,object:name,revision:requestRevision,data})})
    const json=await response.json()
    assert.equal(response.status,status,JSON.stringify(json).slice(0,700))
    if(status===200)assert.equal(json.revision,++revision)
    return json
  }
  const command=(modifier=array,order=originalOrder,direction='DOWN')=>({modifier,order,direction})
  const order=response=>response.mesh.modifierInfo.map(m=>m.name)
  const vertexCount=state=>state.mesh.evaluated?.vertices.length
  const apiBits=state=>[state.mesh.evaluated.vertices,state.mesh.evaluated.edges,state.mesh.evaluated.faces]
  const rounded=vertices=>vertices.map(v=>v.map(c=>Math.round(c*1e7)/1e7||0))
  function closeCoordinates(api,native){
    assert.equal(api.length,native.length)
    for(let i=0;i<api.length;i++)for(let j=0;j<3;j++)assert.ok(Math.abs(api[i][j]-native[i][j])<=1.5e-7)
  }
  const signatureByName=info=>Object.fromEntries(info.map(m=>[m.name,m]))
  function contract(response,native){
    assert.equal(response.mesh.modifierStackOrderBlock,null)
    assert.deepEqual(response.mesh.count,[8,12,6])
    assert.deepEqual(order(response),native.mods.map(m=>m.name))
    assert.deepEqual(signatureByName(response.mesh.modifierInfo),signatureByName(initial.mesh.modifierInfo))
    assert.deepEqual(response.objectSelection,initial.objectSelection)
    assert.equal(vertexCount(response),294)
    const [coords,edges,faces]=apiBits(response)
    closeCoordinates(rounded(coords),native.evaluated.positions)
    assert.deepEqual(edges,native.evaluated.edges)
    assert.deepEqual(faces,native.evaluated.faces)
  }
  async function rejected(data,bytes=initialBytes, name=object, requestRevision=revision,status=422){
    const prior=await state(name)
    const response=await post(data,status,'modifier_stack_move',requestRevision,name)
    const now=await state(name)
    assert.equal(now.revision,revision)
    assert.deepEqual(now.objectSelection,initial.objectSelection)
    assert.deepEqual(now.mesh.modifierInfo,prior.mesh.modifierInfo)
    assert.deepEqual(await archive(),bytes)
    return response
  }

  assert.equal(before.active,'Selection Witness')
  assert.deepEqual(before.selected,['Order Workpiece','Selection Witness'])
  assert.deepEqual(before.mods.map(m=>m.name),originalOrder)
  assert.deepEqual(expected.mods.map(m=>m.name),swappedOrder)
  assert.deepEqual(expected.base,before.base)
  assert.deepEqual(expected.others,before.others)
  assert.deepEqual(before.evaluated.counts,[294,576,288])
  assert.deepEqual(expected.evaluated.counts,before.evaluated.counts)
  const spacing=(out)=>out.evaluated.centers[1]-out.evaluated.centers[0]
  assert.ok(Math.abs(spacing(before)-2.25)<1e-6)
  assert.ok(spacing(before)-spacing(expected)>.2)
  contract(initial,before)

  await rejected(command(),initialBytes,object,revision+1,409)
  for(const invalid of [
    command(array,swappedOrder), command(array,[array]), command(array,[array,array]),
    command(array,[array,'unknown']), command('Missing'), command(array,originalOrder,'UP'),
    command(surf,originalOrder,'DOWN'), command(array,originalOrder,'LEFT'), command(array,'not an array'),
    {...command(),extra:true}, {modifier:array,direction:'DOWN'},
  ])await rejected(invalid)
  for(const name of [
    'Blocked Merge','Blocked Reference','Blocked Hidden Pair','Blocked Extra Hidden',
    'Blocked Parent','Blocked Constraint','Blocked Animation','Blocked Budget',
  ]){
    const s=await state(name)
    assert.equal(typeof s.mesh.modifierStackOrderBlock,'string',name)
    assert.ok(s.mesh.modifierStackOrderBlock.length>0,name)
    const res=await rejected(command(array,order(s)),initialBytes,name)
    if(name==='Blocked Budget')assert.match(res.error,/上限/)
  }

  const moved=await post(command())
  contract(moved,expected)
  const movedBytes=await archive(), actual=await readback(movedBytes)
  assert.deepEqual(actual,expected,'stock Blender reopen must match independently reordered native objects and geometry')
  await rejected(command(array,originalOrder),movedBytes) // Stale stack, current document revision.
  assert.deepEqual(order(await post({},200,'undo')),originalOrder)
  assert.deepEqual(await archive(),initialBytes)
  assert.deepEqual(order(await post({},200,'redo')),swappedOrder)
  assert.deepEqual(await archive(),movedBytes)
  const up=await post(command(array,swappedOrder,'UP'))
  contract(up,before)
  assert.deepEqual(await readback(await archive()),before)
  assert.deepEqual(await fs.readFile(source),original)
  t.diagnostic(`Spacing ${spacing(before)}→${spacing(expected)}; both [294,576,288], unchanged native selection, undo and redo byte-exact.`)
})
