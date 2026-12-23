import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-13: native bevel limits switch only the selected modifier, preserving the cage and imported data', {timeout:130000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod13-'))
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'saved.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,BLENDER_BIN:bin,
    XDG_CONFIG_HOME:path.join(dir,'xdg'),PORT:'0'}
  const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
  const inspect=(file,...args)=>{
    const output=native(file,['inspect',...args.map(String)])
    const line=output.split('\n').find(line=>line.startsWith('MOD13 '))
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
  async function reopen(bytes){
    await fs.writeFile(saved,bytes)
    return inspect(saved)
  }
  const initial=await state(), initialBytes=await archive(), before=await reopen(initialBytes)
  const nativeMode=(mode,angle)=>angle===undefined?inspect(source,mode):inspect(source,mode,angle)
  const headers={origin,'content-type':'application/json','x-modeler-token':initial.token}
  let revision=initial.revision
  async function post(data,status=200,op='bevel_modifier',requestRevision=revision){
    const response=await fetchLocal('/api/edit',{method:'POST',headers,
      body:JSON.stringify({op,object,revision:requestRevision,data})})
    const json=await response.json()
    assert.equal(response.status,status,JSON.stringify(json).slice(0,500))
    if(status===200)assert.equal(json.revision,++revision)
    return json
  }
  const settings=(patch,name=modifier)=>({method:'update',modifier:name,settings:patch})
  async function refusal(patch,bytes=initialBytes,name=modifier){
    await post(settings(patch,name),422)
    assert.equal((await state()).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }
  function close(value,expected){
    assert.ok(Math.abs(value-expected)<1e-5,`expected ${expected}, got ${value}`)
  }
  function viewContract(body,nativeReadback,mode,angle){
    assert.deepEqual(body.mesh.count,nativeReadback.base.counts)
    const ev=body.mesh.evaluated
    assert.deepEqual([ev.vertices.length,ev.edges.length,ev.faces.length],nativeReadback.evaluated.counts)
    const [sibling,target]=body.mesh.modifierInfo
    assert.deepEqual(sibling,initial.mesh.modifierInfo[0])
    assert.equal(target.name,modifier)
    assert.equal(target.showRender,false)
    assert.equal(target.bevel.limitMethod,mode)
    assert.equal(target.bevel.offsetType,'OFFSET')
    assert.equal(target.bevel.segments,2)
    close(target.bevel.width,.18)
    close(target.bevel.angleLimit,angle)
  }
  const history=[initialBytes]
  async function apply(patch,mode,angle,expected){
    const body=await post(settings(patch)), bytes=await archive(), actual=await reopen(bytes)
    assert.deepEqual(actual,expected,'archive must match independent native RNA operation')
    assert.deepEqual(actual.base,before.base,'cage, edge attributes, UVs and vertex groups preserved')
    viewContract(body,actual,mode,angle)
    if(angle===180)assert.equal(body.mesh.modifierInfo[1].bevel.angleLimit,180,'clamp native rounding at UI endpoint')
    history.push(bytes)
    return bytes
  }
  assert.deepEqual(before.base.counts,[8,12,6])
  assert.equal(before.base.attrs.length,3)
  assert.deepEqual(before.mods.map(m=>m.limit_method),['ANGLE','VGROUP'])
  assert.equal(before.mods[1].vertex_group,'Imported pair')
  assert.equal(before.mods[1].edge_weight,'Imported edge weights')
  assert.equal(before.mods[1].vertex_weight,'Imported vertex weights')
  viewContract(initial,before,'VGROUP',35.25)
  await post(settings({limitMethod:'ANGLE'}),409,'bevel_modifier',revision+1)
  for(const patch of [
    {limitMethod:'VGROUP'}, {limitMethod:'angle'}, {limitMethod:true}, {limitMethod:null}, {limitMethod:{}},
    {angleLimit:42}, {limitMethod:'WEIGHT',angleLimit:42},{limitMethod:'NONE',angleLimit:0},
    {limitMethod:'ANGLE',angleLimit:-.001},{limitMethod:'ANGLE',angleLimit:180.001},
    {limitMethod:'ANGLE',angleLimit:'45'},{limitMethod:'ANGLE',angleLimit:true},
    {limitMethod:'ANGLE',angleLimit:null},{limitMethod:'ANGLE',segments:13},
    {limitMethod:'ANGLE',edgeWeight:'other'},{showViewport:true},
  ])await refusal(patch)
  await refusal({limitMethod:'ANGLE'},initialBytes,'Missing')

  // An unrelated setting on an imported, read-only choice must not change that choice or its dependencies.
  await post(settings({clampOverlap:false}))
  const retained=await reopen(await archive())
  assert.deepEqual(retained.base,before.base)
  assert.deepEqual(retained.mods,[before.mods[0],{...before.mods[1],use_clamp_overlap:false}])
  await post({},200,'undo')
  assert.deepEqual(await archive(),initialBytes)

  const baseline=await apply({limitMethod:'ANGLE'},'ANGLE',35.25,nativeMode('ANGLE'))
  await refusal({limitMethod:'ANGLE',angleLimit:35.25},baseline)
  const max=await apply({angleLimit:180},'ANGLE',180,nativeMode('ANGLE',180))
  await refusal({angleLimit:180},max)
  const min=await apply({angleLimit:0},'ANGLE',0,nativeMode('ANGLE',0))
  await refusal({angleLimit:0},min)
  const decimal=await apply({angleLimit:35.37},'ANGLE',35.37,nativeMode('ANGLE',35.37))
  await refusal({angleLimit:35.37},decimal)
  const weighted=await apply({limitMethod:'WEIGHT'},'WEIGHT',35.37,nativeMode('WEIGHT',35.37))
  await refusal({limitMethod:'WEIGHT'},weighted)
  await refusal({angleLimit:35},weighted)
  const unrestricted=await apply({limitMethod:'NONE'},'NONE',35.37,nativeMode('NONE',35.37))

  for(const bytes of history.slice(0,-1).reverse()){
    await post({},200,'undo')
    assert.deepEqual(await archive(),bytes)
  }
  for(const bytes of history.slice(1)){
    await post({},200,'redo')
    assert.deepEqual(await archive(),bytes)
  }
  assert.deepEqual(await archive(),unrestricted)
  assert.deepEqual(await fs.readFile(source),original)
})
