import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-15: native Bevel shape, hard normals and propagated edge marks preserve the cage and custom curve', {timeout:150000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./profile-fixture.py',import.meta.url))
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod15-'))
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'saved.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,BLENDER_BIN:bin,
    XDG_CONFIG_HOME:path.join(dir,'xdg'),PORT:'0'}
  const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
  const inspect=(file,patch)=>{
    const output=native(file,['inspect',...(patch?[JSON.stringify(patch)]:[])])
    const line=output.split('\n').find(line=>line.startsWith('MOD15 '))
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
  const keep='Keep Percent'
  const originalCurve=before.mods[0].custom
  assert.equal(before.mods[0].profile_type,'CUSTOM')
  assert.equal(originalCurve[4].length,4)
  assert.ok(before.base.smooth.every(Boolean))
  assert.ok(before.base.seam.filter(Boolean).length>=2 && before.base.sharp.filter(Boolean).length>=2)
  function contract(state,actual){
    const stack=state.mesh.modifierInfo
    assert.deepEqual(stack.map(m=>m.name),[keep,modifier])
    assert.deepEqual(actual.base,before.base)
    assert.deepEqual(actual.mods[0].custom,originalCurve)
    assert.deepEqual(state.mesh.count,before.base.counts)
    for(const [i,nativeMod] of actual.mods.entries()){
      const fields=stack[i].bevel
      assert.deepEqual([
        fields.profileType,fields.profile,fields.hardenNormals,fields.markSeam,fields.markSharp,
        fields.affect,fields.limitMethod,fields.edgeWeight,fields.vertexWeight,
      ],[
        nativeMod.profile_type,nativeMod.profile,nativeMod.harden_normals,nativeMod.mark_seam,nativeMod.mark_sharp,
        nativeMod.affect,nativeMod.limit_method,nativeMod.edge_weight,nativeMod.vertex_weight,
      ])
    }
    const evaluation=state.mesh.evaluated
    assert.deepEqual([evaluation.vertices.length,evaluation.edges.length,evaluation.faces.length],actual.evaluated.counts)
  }
  const snapshots=[initialBytes]
  const cumulative={}
  async function apply(patch,name=modifier){
    const response=await post(patch,200,'bevel_modifier',revision,name)
    const bytes=await archive(),actual=await readback(bytes)
    Object.assign(cumulative[name]??={},patch)
    const expected=inspect(source,cumulative)
    assert.deepEqual(actual,expected,'downloaded .blend must match independent direct RNA: position, corner normal, flags, curve and stack')
    contract(response,actual)
    snapshots.push(bytes)
    return actual
  }
  async function refused(patch,name=modifier,requestRevision=revision,status=422){
    await post(patch,status,'bevel_modifier',requestRevision,name)
    assert.equal((await state()).revision,revision)
    assert.deepEqual(await archive(),snapshots.at(-1))
  }

  contract(initial,before)
  await refused({profile:.2},modifier,revision+1,409)
  for(const patch of [
    {profile:-.01}, {profile:1.01}, {profile:'0.8'}, {profile:null}, {profile:false},
    {profile:.5}, {profile:.8,profileType:'CUSTOM'}, {profile:.8,hardenNormals:'true'},
    {markSeam:1}, {markSharp:'false'}, {hardenNormals:false}, {markSeam:false,markSharp:false},
    {affect:'VERTICES',markSeam:true}, {affect:'VERTICES',markSharp:false},
  ])await refused(patch)
  await refused({profile:.8},'Missing')
  await refused({profile:.5,markSeam:true},keep) // Even a no-op scalar cannot edit the custom curve.

  const profile=await apply({profile:.8})
  assert.notDeepEqual(profile.evaluated.positions,before.evaluated.positions,'profile changed actual geometry')
  await refused({profile:.80000001}) // Both inputs canonically store the same RNA float.
  const seam=await apply({markSeam:true})
  assert.deepEqual(seam.evaluated.positions,profile.evaluated.positions)
  assert.notDeepEqual(seam.evaluated.seams,profile.evaluated.seams,'seams extended across generated edges')
  assert.deepEqual(seam.evaluated.sharp,profile.evaluated.sharp)
  const sharp=await apply({markSharp:true})
  assert.notDeepEqual(sharp.evaluated.sharp,seam.evaluated.sharp,'sharp marks extended across generated edges')
  assert.deepEqual(sharp.evaluated.seams,seam.evaluated.seams)
  const hardened=await apply({hardenNormals:true})
  assert.deepEqual(hardened.evaluated.positions,sharp.evaluated.positions)
  assert.notDeepEqual(hardened.evaluated.normals,sharp.evaluated.normals,'hardened corner normals must actually differ')
  const vertex=await apply({affect:'VERTICES',hardenNormals:false})
  assert.equal(vertex.mods[1].mark_sharp,true)
  assert.equal(vertex.mods[1].mark_seam,true)
  await refused({markSeam:false})
  await refused({markSharp:true})
  await apply({hardenNormals:true})
  await apply({affect:'EDGES',markSeam:false,markSharp:false,profile:0})
  await apply({profile:1})
  const custom=await apply({hardenNormals:true},keep)
  assert.equal(custom.mods[0].profile_type,'CUSTOM')
  assert.deepEqual(custom.mods[0].custom,originalCurve)
  assert.deepEqual(custom.mods[0],{...before.mods[0],harden_normals:true})
  await refused({profile:1},keep)

  for(const bytes of snapshots.slice(0,-1).reverse()){
    await post({},200,'undo')
    assert.deepEqual(await archive(),bytes)
  }
  await post({},200,'redo')
  assert.deepEqual(await archive(),snapshots[1])
  assert.deepEqual(await fs.readFile(source),original)
})
