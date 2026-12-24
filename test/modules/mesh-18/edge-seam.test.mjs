import {test} from 'node:test'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {tmpdir} from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-18: native seam mark and clear preserve authored UVs and other edge attributes',{timeout:160000},async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh18-'))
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
  const createLog=native([],['create',source]),compat53=/MESH18_VERSION 5\.3\.1(?:\s|$)/.test(createLog)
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
  const object='Seam wedge'
  const initialState=await state(object),initial=await archive()
  let revision=initialState.revision
  async function edit(name,data,status=200,op='edge_seam'){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin,'content-type':'application/json','x-modeler-token':initialState.token},body:JSON.stringify({op,object:name,data,revision})})
    const j=await response.json()
    assert.equal(response.status,status,JSON.stringify(j).slice(0,420))
    if(status===200)assert.equal(j.revision,++revision)
    return j
  }
  async function read(bytes,name=object){
    await fs.writeFile(saved,bytes)
    const log=native([saved],['inspect',name])
    const summary=log.split('\n').find(line=>line.startsWith('MESH18 '))
    assert.ok(summary,log)
    return JSON.parse(summary.slice(7))
  }
  const edgeAt=(mesh,a,b)=>mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b))
  const setSeam=(ids,seam,mode='e')=>({mode,ids,seam})
  const bad=async(name,data,reason,bytes=initial)=>{
    assert.match(JSON.stringify(await edit(name,data,422)),reason)
    assert.equal((await state(object)).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }

  const preserve=['coords','edges','edgeKeys','faces','material','slots','uv','uvMaps','uvActive','sharp','sharpIds',
    'modifiers','smooth','crease','bevel','custom','pins','legacy']
  const checkShared=(actual,before)=>{
    if(!compat53 || Object.keys(before.shared).length){assert.deepEqual(actual.shared,before.shared);return}
    // On a formerly absent group accept literally absent or complete
    // all-false native selection, not any partial/true/custom layer.
    if(!Object.keys(actual.shared).length)return
    assert.deepEqual(Object.keys(actual.shared).sort(),['.uv_select_edge','.uv_select_face','.uv_select_vert'])
    for(const [name,[domain,kind,bits]]of Object.entries(actual.shared)){
      const face=name==='.uv_select_face'
      assert.equal(domain,face?'FACE':'CORNER');assert.equal(kind,'BOOLEAN')
      assert.deepEqual(bits,Array(face?before.faces.length:before.uv.length).fill(false))
    }
  }
  const invariants=(actual,before)=>{
    preserve.forEach(key=>assert.deepEqual(actual[key],before[key],key))
    checkShared(actual,before)
    if(compat53 && actual.seamIds.length)assert.deepEqual(actual.seamSchema,[['uv_seam','EDGE','BOOLEAN',actual.edges.length]])
  }
  const ordered=ids=>[...ids].sort((a,b)=>a-b)
  function matchingNormals(actual,expected){
    assert.equal(actual.length,expected.length)
    for(let i=0;i<expected.length;i++){
      assert.equal(actual[i].length,3)
      for(let j=0;j<3;j++){
        assert.equal(actual[i][j].length,3)
        assert.ok(actual[i][j].every((x,k)=>Math.abs(x-expected[i][j][k])<2e-6),
          JSON.stringify({triangle:i,corner:j,actual:actual[i][j],expected:expected[i][j]}))
      }
    }
  }

  const before=await read(initial)
  assert.equal(before.uvMaps.length,2)
  const [continuous,split]=before.uvMaps.map(row=>row[1])
  // Triangles (0,1,2) and (1,0,3): endpoints reverse winding.
  assert.deepEqual(continuous[0],continuous[4])
  assert.deepEqual(continuous[1],continuous[3])
  assert.equal(split[4][0]-split[0][0],1)
  assert.equal(split[3][0]-split[1][0],1)

  const target=edgeAt(initialState.mesh,0,1)
  const unrelated=edgeAt(initialState.mesh,1,2)
  assert.equal(target,before.target)
  assert.ok(target>=0&&!before.seamIds.includes(target))
  assert.ok(unrelated>=0&&before.seamIds.includes(unrelated),'witness already has an unrelated seam')
  assert.ok(before.sharpIds.includes(edgeAt(initialState.mesh,0,2)),'witness already has an unrelated sharp edge')
  assert.deepEqual(initialState.mesh.seamEdges,before.seamIds)
  assert.deepEqual(initialState.mesh.sharpEdges,before.sharpIds)
  assert.ok(before.uv.length>0&&before.crease.some(x=>x>0)&&before.bevel.some(x=>x>0),'witness uses authored UV and edge attributes')
  matchingNormals(initialState.mesh.triNormals,before.normals)
  matchingNormals(initialState.mesh.evaluated.triNormals,before.evaluatedNormals)

  await bad(object,setSeam([target],false),/没有变化/)
  await bad(object,setSeam([target],true,'f'),/边选择模式/)
  await bad(object,setSeam([target],1),/布尔|标记|接缝/)
  await bad(object,setSeam([target],null),/布尔|标记|接缝/)
  await bad(object,setSeam([target,target],true),/选择已失效/)
  await bad(object,setSeam([target,10000],true),/选择已失效/)
  const hidden=await state('Hidden edge')
  const hiddenTarget=edgeAt(hidden.mesh,0,1),visibleTarget=edgeAt(hidden.mesh,1,3)
  assert.ok(hiddenTarget>=0&&visibleTarget>=0&&hiddenTarget!==visibleTarget)
  await bad('Hidden edge',setSeam([visibleTarget,hiddenTarget],true),/隐藏|可见/)

  if(compat53){
    assert.deepEqual(before.seamSchema,[['uv_seam','EDGE','BOOLEAN',before.edges.length]])
    for(const [name,domain,kind]of [['Wrong seam domain','POINT','BOOLEAN'],['Wrong seam type','EDGE','INT']]){
      const sourceProbe=await read(initial,name)
      assert.deepEqual(sourceProbe.seamSchema,[['uv_seam',domain,kind,domain==='EDGE'?sourceProbe.edges.length:sourceProbe.coords.length]])
      await bad(name,setSeam([sourceProbe.target],true),/类型、域或长度/)
    }
    const partial=await read(initial,'Partial UV flags')
    assert.equal(Object.keys(partial.shared).length,2)
    await bad('Partial UV flags',setSeam([partial.target],true),/部分/)
    const absent=await read(initial,'Absent seam')
    assert.deepEqual(absent.seamSchema,[])
    const add=await edit('Absent seam',setSeam([absent.target],true))
    const added=await read(await archive(),'Absent seam')
    assert.deepEqual(add.mesh.seamEdges,[absent.target]);assert.deepEqual(added.seamIds,[absent.target])
    invariants(added,absent)
    const remove=await edit('Absent seam',setSeam([absent.target],false))
    assert.deepEqual(remove.mesh.seamEdges,[])
    const removed=await read(await archive(),'Absent seam');invariants(removed,absent)
    await edit('Absent seam',{},200,'undo');await edit('Absent seam',{},200,'undo')
    assert.deepEqual(await archive(),initial)
    const name='Authored UV flags',authored=await read(initial,name)
    assert.equal(Object.keys(authored.shared).length,3)
    assert.ok(Object.values(authored.shared).every(([,kind,bits])=>kind==='BOOLEAN'&&bits.some(Boolean)))
    assert.ok(authored.pins['Continuous UV'][2][0]);assert.ok(authored.legacy['.vs.Split UV'][2][1])
    // Independent Blender BMesh roundtrip decides whether the native runtime
    // preserves authored UV data. Never accept a result that loses any bit.
    const oracleLog=native([source],['oracle',name,String(authored.target),'true'])
    const oracle=JSON.parse(oracleLog.split('\n').find(line=>line.startsWith('MESH18 ')).slice(7))
    assert.deepEqual(oracle.seamIds,ordered([...authored.seamIds,authored.target]))
    if(!isDeepStrictEqual(oracle.shared,authored.shared)||!isDeepStrictEqual(oracle.pins,authored.pins)
       ||!isDeepStrictEqual(oracle.uvMaps,authored.uvMaps)||!isDeepStrictEqual(oracle.legacy,authored.legacy)){
      await bad(name,setSeam([authored.target],true),/共享 UV|UV 坐标/)
    }else{
      await edit(name,setSeam([authored.target],true))
      const actual=await read(await archive(),name)
      invariants(actual,authored);assert.deepEqual(actual.seamIds,oracle.seamIds)
      matchingNormals(actual.normals,authored.normals)
      await edit(name,{},200,'undo');assert.deepEqual(await archive(),initial)
    }
  }
  const result=await edit(object,setSeam([target],true))
  assert.deepEqual(result.selected,[target])
  const markedBytes=await archive(),marked=await read(markedBytes)
  assert.deepEqual(marked.selected,[target])
  assert.deepEqual(marked.seamIds,ordered([...before.seamIds,target]))
  assert.deepEqual(result.mesh.seamEdges,marked.seamIds)
  assert.deepEqual(result.mesh.sharpEdges,before.sharpIds)
  invariants(marked,before)
  matchingNormals(marked.normals,before.normals)
  matchingNormals(marked.evaluatedNormals,before.evaluatedNormals)
  matchingNormals(result.mesh.triNormals,marked.normals)
  matchingNormals(result.mesh.evaluated.triNormals,marked.evaluatedNormals)
  await bad(object,setSeam([target],true),/没有变化/,markedBytes)

  const cleared=await edit(object,setSeam([target],false))
  const clearedBytes=await archive(),unmarked=await read(clearedBytes)
  assert.deepEqual(cleared.selected,[target])
  assert.deepEqual(unmarked.seamIds,before.seamIds)
  assert.deepEqual(cleared.mesh.seamEdges,before.seamIds)
  assert.deepEqual(cleared.mesh.sharpEdges,before.sharpIds)
  invariants(unmarked,before)
  matchingNormals(unmarked.normals,before.normals)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),markedBytes)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),initial)

  const custom='Custom wedge'
  const customBefore=await read(initial,custom),customState=await state(custom)
  assert.equal(customBefore.custom,true)
  assert.deepEqual(customState.mesh.seamEdges,customBefore.seamIds)
  assert.ok(customBefore.seamIds.includes(customBefore.target))
  assert.ok(customBefore.sharpIds.includes(customBefore.target),'seam clear must preserve sharp on the same edge')
  matchingNormals(customState.mesh.triNormals,customBefore.normals)
  const customResult=await edit(custom,setSeam([customBefore.target],false))
  const customAfter=await read(await archive(),custom)
  assert.deepEqual(customAfter.seamIds,customBefore.seamIds.filter(id=>id!==customBefore.target))
  assert.deepEqual(customResult.mesh.seamEdges,customAfter.seamIds)
  assert.deepEqual(customResult.mesh.sharpEdges,customBefore.sharpIds)
  invariants(customAfter,customBefore)
  matchingNormals(customAfter.normals,customBefore.normals)
  matchingNormals(customResult.mesh.triNormals,customAfter.normals)
  await edit(custom,{},200,'undo')
  assert.deepEqual(await archive(),initial)
  assert.deepEqual(await fs.readFile(source),originalSource)
})
