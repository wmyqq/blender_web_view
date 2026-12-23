import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-13: imported vertex-only Bevel ignores angle thresholds and retains its named weight attribute', {timeout:95000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./vertices-fixture.py',import.meta.url))
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod13-vertices-'))
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'saved.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,BLENDER_BIN:bin,
    XDG_CONFIG_HOME:path.join(dir,'xdg'),PORT:'0'}
  const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000})
  const inspect=(file,...args)=>{
    const output=native(file,['inspect',...args.map(String)])
    const prefix='MOD13_VERT '
    const line=output.split('\n').find(line=>line.startsWith(prefix))
    assert.ok(line,output)
    return JSON.parse(line.slice(prefix.length))
  }
  let child,exited
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill()
    if(exited)await exited
    await fs.rm(dir,{recursive:true,force:true})
  })
  native(null,['create',source])
  const original=await fs.readFile(source)
  const low=inspect(source,'ANGLE',5), high=inspect(source,'ANGLE',120)
  assert.ok(low.mods[1].angle_limit<high.mods[1].angle_limit)
  assert.deepEqual(low.evaluated,high.evaluated,'native vertex-only Angle does not filter by threshold')
  assert.deepEqual(high.evaluated,inspect(source,'NONE',120).evaluated)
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
  const headers={origin,'content-type':'application/json','x-modeler-token':initial.token}
  let revision=initial.revision
  async function post(patch,status=200,op='bevel_modifier'){
    const data=op==='bevel_modifier'?{method:'update',modifier,settings:patch}:{}
    const response=await fetchLocal('/api/edit',{method:'POST',headers,
      body:JSON.stringify({op,object,revision,data})})
    const json=await response.json()
    assert.equal(response.status,status,JSON.stringify(json).slice(0,500))
    if(status===200)assert.equal(json.revision,++revision)
    return json
  }
  function contract(state,mode,nativeState){
    const [sibling,target]=state.mesh.modifierInfo, bevel=target.bevel
    assert.deepEqual(sibling,initial.mesh.modifierInfo[0])
    assert.deepEqual([bevel.affect,bevel.limitMethod,bevel.edgeWeight,bevel.vertexWeight],
      ['VERTICES',mode,'Imported edge weights','Imported vertex weights'])
    assert.ok(Math.abs(bevel.angleLimit-120)<1e-5)
    assert.deepEqual(state.mesh.count,before.base.counts)
    const ev=state.mesh.evaluated
    assert.deepEqual([ev.vertices.length,ev.edges.length,ev.faces.length],nativeState.evaluated.counts)
  }
  contract(initial,'WEIGHT',before)
  assert.ok(before.evaluated.counts[0]<high.evaluated.counts[0],'ANGLED vertex-only mode can round the whole mesh')
  await post({limitMethod:'ANGLE',angleLimit:5},422)
  assert.equal((await state()).revision,revision)
  assert.deepEqual(await archive(),initialBytes)

  const angled=await post({limitMethod:'ANGLE'}), angledBytes=await archive()
  const actualAngle=await reopen(angledBytes)
  assert.deepEqual(actualAngle,high,'angle slot, sibling and original cage/attrs must match native')
  contract(angled,'ANGLE',actualAngle)
  await post({angleLimit:5},422)
  await post({angleLimit:120},422)
  assert.equal((await state()).revision,revision)
  assert.deepEqual(await archive(),angledBytes)

  const restored=await post({limitMethod:'WEIGHT'}), restoredBytes=await archive()
  const actualWeight=await reopen(restoredBytes)
  assert.deepEqual(actualWeight,before,'returning to Weight must use the imported vertex attribute, not the default')
  contract(restored,'WEIGHT',actualWeight)
  await post({},200,'undo')
  assert.deepEqual(await archive(),angledBytes)
  await post({},200,'undo')
  assert.deepEqual(await archive(),initialBytes)
  assert.deepEqual(await fs.readFile(source),original)
})
