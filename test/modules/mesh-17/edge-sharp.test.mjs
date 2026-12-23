import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-17: native sharp-edge mark and clear split and restore corner normals',{timeout:95000},async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh17-'))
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
  native([],['create',source])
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
  const state=async name=>(await fetchLocal('/api/state?object='+encodeURIComponent(name))).json()
  const archive=async()=>{
    const response=await fetchLocal('/api/download')
    assert.ok(response.ok)
    return Buffer.from(await response.arrayBuffer())
  }
  const object='Sharp wedge'
  const initialState=await state(object),initial=await archive()
  let revision=initialState.revision
  async function edit(name,data,status=200,op='edge_sharp'){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin,'content-type':'application/json','x-modeler-token':initialState.token},body:JSON.stringify({op,object:name,data,revision})})
    const j=await response.json()
    assert.equal(response.status,status,JSON.stringify(j).slice(0,420))
    if(status===200)assert.equal(j.revision,++revision)
    return j
  }
  async function read(bytes,name=object){
    await fs.writeFile(saved,bytes)
    const log=native([saved],['inspect',name])
    const summary=log.split('\n').find(line=>line.startsWith('MESH17 '))
    assert.ok(summary,log)
    return JSON.parse(summary.slice(7))
  }
  const edgeAt=(mesh,a,b)=>mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b))
  const setSharp=(ids,sharp,mode='e')=>({mode,ids,sharp})
  const bad=async(name,data,reason,bytes=initial)=>{
    assert.match(JSON.stringify(await edit(name,data,422)),reason)
    assert.equal((await state(object)).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }
  function matchingVector(a,b){
    assert.equal(a.length,3)
    assert.equal(b.length,3)
    assert.ok(a.every((x,i)=>Math.abs(x-b[i])<2e-6),JSON.stringify({actual:a,expected:b}))
  }
  function matchingNormals(serialized,native){
    assert.equal(serialized.length,native.length)
    serialized.forEach((triangle,i)=>{
      assert.equal(triangle.length,3)
      triangle.forEach((vector,j)=>matchingVector(vector,native[i][j]))
    })
  }
  const preserve=['coords','edges','edgeKeys','faces','material','slots','uv','seams','modifiers','smooth','crease','bevel','custom']
  const invariants=(actual,before)=>preserve.forEach(key=>assert.deepEqual(actual[key],before[key],key))
  const ordered=ids=>[...ids].sort((a,b)=>a-b)
  function corner(serialized,triangles,face,vertex){
    const triIndex=triangles.findIndex(t=>t[3]===face&&t.slice(0,3).includes(vertex))
    assert.notEqual(triIndex,-1)
    return serialized[triIndex][triangles[triIndex].slice(0,3).indexOf(vertex)]
  }

  const before=await read(initial)
  const target=edgeAt(initialState.mesh,0,1)
  assert.equal(target,before.target)
  assert.ok(target>=0&&!before.sharpIds.includes(target))
  assert.ok(before.sharpIds.includes(edgeAt(initialState.mesh,0,2)))
  assert.deepEqual(initialState.mesh.sharpEdges,before.sharpIds)
  assert.ok(before.crease.some(x=>x>0)&&before.bevel.some(x=>x>0),'witness has authored edge attributes')
  matchingNormals(initialState.mesh.triNormals,before.normals)
  const mergedNormal=corner(before.normals,initialState.mesh.tri,0,0)
  matchingVector(mergedNormal,corner(before.normals,initialState.mesh.tri,1,0))
  assert.ok(mergedNormal[1]>.7&&mergedNormal[2]>.7)

  await bad(object,setSharp([target],false),/没有变化/)
  await bad(object,setSharp([target],true,'f'),/边选择模式/)
  await bad(object,setSharp([target],1),/布尔|标记|锐边/)
  await bad(object,setSharp([target,target],true),/选择已失效/)
  await bad(object,setSharp([target,10000],true),/选择已失效/)
  const hidden=await state('Hidden edge')
  const hiddenTarget=edgeAt(hidden.mesh,0,1),visibleTarget=edgeAt(hidden.mesh,1,2)
  assert.ok(hiddenTarget>=0&&visibleTarget>=0&&hiddenTarget!==visibleTarget)
  await bad('Hidden edge',setSharp([visibleTarget,hiddenTarget],true),/隐藏|可见/)

  const result=await edit(object,setSharp([target],true))
  assert.deepEqual(result.selected,[target])
  const markedBytes=await archive(),marked=await read(markedBytes)
  assert.deepEqual(marked.selected,[target])
  assert.deepEqual(marked.sharpIds,ordered([...before.sharpIds,target]))
  assert.deepEqual(result.mesh.sharpEdges,marked.sharpIds)
  invariants(marked,before)
  matchingNormals(result.mesh.triNormals,marked.normals)
  matchingNormals(result.mesh.evaluated.triNormals,marked.evaluatedNormals)
  matchingVector(corner(marked.normals,result.mesh.tri,0,0),[0,0,1])
  matchingVector(corner(marked.normals,result.mesh.tri,1,0),[0,1,0])
  await bad(object,setSharp([target],true),/没有变化/,markedBytes)

  const cleared=await edit(object,setSharp([target],false))
  const clearedBytes=await archive(),unmarked=await read(clearedBytes)
  assert.deepEqual(cleared.selected,[target])
  assert.deepEqual(unmarked.sharpIds,before.sharpIds)
  assert.deepEqual(cleared.mesh.sharpEdges,before.sharpIds)
  invariants(unmarked,before)
  matchingNormals(unmarked.normals,before.normals)
  matchingNormals(cleared.mesh.triNormals,unmarked.normals)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),markedBytes)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),initial)

  const custom='Custom wedge'
  const customBefore=await read(initial,custom),customState=await state(custom)
  assert.equal(customBefore.custom,true)
  assert.ok(customBefore.sharpIds.includes(customBefore.target))
  matchingNormals(customState.mesh.triNormals,customBefore.normals)
  const customResult=await edit(custom,setSharp([customBefore.target],false))
  const customAfter=await read(await archive(),custom)
  assert.deepEqual(customAfter.sharpIds,customBefore.sharpIds.filter(id=>id!==customBefore.target))
  assert.deepEqual(customResult.mesh.sharpEdges,customAfter.sharpIds)
  invariants(customAfter,customBefore)
  matchingNormals(customResult.mesh.triNormals,customAfter.normals)
  await edit(custom,{},200,'undo')
  assert.deepEqual(await archive(),initial)
  assert.deepEqual(await fs.readFile(source),originalSource)
})
