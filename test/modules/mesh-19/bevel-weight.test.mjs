import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-19: native edge bevel weights affect only the weight-limited output', {timeout:95000}, async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh19-'))
  const source=path.join(project,'source.blend'), saved=path.join(project,'inspection.blend')
  const bin=process.env.BLENDER_BIN||'blender'
  const env={...process.env,MODELER_DATA:project,BLEND_SOURCE:source,BLENDER_BIN:bin,XDG_CONFIG_HOME:path.join(project,'xdg'),PORT:'0'}
  const native=(before,after)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...before,
    '--python-exit-code','13','--python',fixture,'--',...after],{env,encoding:'utf8',timeout:25000})
  let child,done
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill()
    if(done)await done
    await fs.rm(project,{recursive:true,force:true})
  })
  native([],['create',source,'guards'])
  const originalSource=await fs.readFile(source)
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  done=once(child,'exit')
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
  const fetchLocal=(url,options={})=>fetch(origin+url,{...options,headers:{...options.headers,Connection:'close'}})
  const state=async name=>{
    const response=await fetchLocal('/api/state?object='+encodeURIComponent(name))
    assert.ok(response.ok)
    return response.json()
  }
  const archive=async()=>{
    const response=await fetchLocal('/api/download')
    assert.ok(response.ok)
    return Buffer.from(await response.arrayBuffer())
  }
  const object='Weight cube'
  const initialState=await state(object),initial=await archive()
  let revision=initialState.revision
  async function edit(name,data,status=200,op='edge_bevel_weight'){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin,'content-type':'application/json','x-modeler-token':initialState.token},body:JSON.stringify({op,object:name,data,revision})})
    const j=await response.json()
    assert.equal(response.status,status,JSON.stringify(j).slice(0,420))
    if(status===200)assert.equal(j.revision,++revision)
    return j
  }
  async function read(bytes,name=object){
    await fs.writeFile(saved,bytes)
    const log=native([saved],['inspect',name])
    const summary=log.split('\n').find(line=>line.startsWith('MESH19 '))
    assert.ok(summary,log)
    return JSON.parse(summary.slice(7))
  }
  const setWeight=(ids,value,mode='e')=>({mode,ids,value})
  const bad=async(name,data,reason,bytes=initial)=>{
    assert.match(JSON.stringify(await edit(name,data,422)),reason)
    assert.equal((await state(object)).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }
  const preserve=['base','coords','edges','faces','uv','mods','crease','seam','sharp','material','slots']
  const invariants=(after,before)=>preserve.forEach(key=>assert.deepEqual(after[key],before[key],key))
  const counts=mesh=>[mesh.vertices.length,mesh.edges.length,mesh.faces.length]
  const before=await read(initial)
  const ids=before.target
  assert.equal(ids.length,3)
  assert.deepEqual(before.base,[8,12,6])
  assert.deepEqual(before.evaluated,before.base)
  assert.deepEqual(counts(initialState.mesh),before.base)
  assert.deepEqual(counts(initialState.mesh.evaluated),before.evaluated)
  assert.equal(before.weight,null)
  assert.equal(before.attribute,null)

  await bad(object,setWeight(ids,0),/没有变化/)
  await bad(object,setWeight(ids,1,'v'),/边选择模式/)
  for(const value of [1.1,-.1,'0.2',true,null])await bad(object,setWeight(ids,value),/权重|0 到 1/)
  await bad(object,setWeight([ids[0],ids[0]],1),/选择已失效/)
  await bad('Hidden edge',setWeight([1,0],1),/隐藏|可见/)
  await bad('Conflicting attribute',setWeight(ids,1),/属性类型/)

  const applied=await edit(object,setWeight(ids,1))
  assert.deepEqual(applied.selected,ids)
  const appliedBytes=await archive(),after=await read(appliedBytes)
  assert.deepEqual(after.selected,ids)
  assert.deepEqual(after.attribute,['EDGE','FLOAT'])
  assert.deepEqual(after.weight,Array.from({length:12},(_,i)=>ids.includes(i)?1:0))
  invariants(after,before)
  assert.ok(after.evaluated.every((n,i)=>n>before.evaluated[i]),'weighted native bevel must add evaluated topology')
  assert.ok(after.minsum>before.minsum+.01,'weighted negative corner was beveled')
  assert.deepEqual(counts(applied.mesh),before.base)
  assert.deepEqual(counts(applied.mesh.evaluated),after.evaluated)

  await edit(object,setWeight([ids[0]],.3))
  const fractionalBytes=await archive(),fractional=await read(fractionalBytes)
  assert.deepEqual(fractional.weight,after.weight.map((w,i)=>i===ids[0]?Math.fround(.3):w))
  invariants(fractional,before)
  await bad(object,setWeight([ids[0]],.3),/没有变化/,fractionalBytes)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),appliedBytes)
  const cleared=await edit(object,setWeight(ids,0))
  const reset=await read(await archive())
  assert.ok(reset.weight.every(weight=>weight===0))
  invariants(reset,before)
  assert.deepEqual(reset.evaluated,before.evaluated)
  assert.ok(Math.abs(reset.minsum-before.minsum)<1e-6)
  assert.deepEqual(counts(cleared.mesh.evaluated),before.evaluated)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),appliedBytes)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),initial)

  const existing=path.join(project,'existing.blend')
  native([],['create',existing,'guards','seed'])
  const originalExisting=await fs.readFile(existing)
  const response=await fetchLocal('/api/import',{method:'POST',headers:{origin,
    'content-type':'application/octet-stream','x-modeler-token':initialState.token,
    'x-modeler-revision':String(revision),'x-modeler-filename':'existing.blend'},body:originalExisting})
  const imported=await response.json()
  assert.equal(response.status,200,JSON.stringify(imported))
  assert.equal(imported.revision,++revision)
  const seedBytes=await archive(),seed=await read(seedBytes)
  assert.deepEqual(seed.weight.slice(0,3),[Math.fround(.2),Math.fround(.8),.625])
  assert.ok(seed.crease.some(weight=>weight>0)&&seed.sharp.some(Boolean)&&seed.seam.some(Boolean),
    'import must include authored crease, sharp and seam flags')
  const partial=await edit(object,setWeight([0,1],.4))
  assert.deepEqual(partial.selected,[0,1])
  const partialBytes=await archive(),changed=await read(partialBytes)
  assert.deepEqual(changed.weight,[Math.fround(.4),Math.fround(.4),...seed.weight.slice(2)])
  invariants(changed,seed)
  assert.deepEqual(counts(partial.mesh.evaluated),changed.evaluated)
  await bad(object,setWeight([0,1],.4),/没有变化/,partialBytes)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),seedBytes)
  assert.deepEqual(await fs.readFile(existing),originalExisting)
  assert.deepEqual(await fs.readFile(source),originalSource)
})
