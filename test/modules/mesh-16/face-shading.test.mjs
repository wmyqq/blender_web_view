import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-16: native mixed face shading, loop normals and atomic rejection',{timeout:95000},async t=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url))
  const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh16-'))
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
  const object='Shading wedge', sharp='Sharp wedge'
  const state=async name=>(await fetchLocal('/api/state?object='+encodeURIComponent(name))).json()
  const archive=async()=>Buffer.from(await (await fetchLocal('/api/download')).arrayBuffer())
  const initialState=await state(object),initial=await archive()
  let revision=initialState.revision
  async function edit(name,data,status=200,op='face_shading'){
    const response=await fetchLocal('/api/edit',{method:'POST',headers:{origin,'content-type':'application/json','x-modeler-token':initialState.token},body:JSON.stringify({op,object:name,data,revision})})
    const j=await response.json()
    assert.equal(response.status,status,JSON.stringify(j).slice(0,400))
    if(status===200)assert.equal(j.revision,++revision)
    return j
  }
  async function read(bytes,name=object){
    await fs.writeFile(saved,bytes)
    const log=native([saved],['inspect',name])
    return JSON.parse(log.split('\n').find(s=>s.startsWith('MESH16 ')).slice(7))
  }
  function matchingNormals(serialized,native){
    assert.equal(serialized.length,native.length)
    serialized.forEach((triangle,i)=>{
      assert.equal(triangle.length,3)
      triangle.forEach((vector,j)=>{
        assert.equal(vector.length,3)
        vector.forEach((x,k)=>assert.ok(Math.abs(x-native[i][j][k])<2e-6))
      })
    })
  }
  const shade=(ids,smooth,mode='f')=>({mode,ids,smooth})
  const bad=async(name,data,reason,bytes=initial)=>{
    assert.match(JSON.stringify(await edit(name,data,422)),reason)
    assert.equal((await state(object)).revision,revision)
    assert.deepEqual(await archive(),bytes)
  }
  assert.equal(initialState.mesh.triNormals,undefined)
  assert.equal(initialState.mesh.evaluated.triNormals,undefined)
  const before=await read(initial)
  assert.deepEqual(before.smooth,[false,false,false])
  await bad(object,shade([0,1],false),/没有变化/)
  await bad(object,shade([0,1],true,'e'),/面选择模式/)
  await bad(object,shade([0],1),/无效的面着色/)
  await bad(object,shade([0,0],true),/选择已失效/)
  await bad(object,shade([0,90],true),/选择已失效/)
  await bad('Hidden face',shade([0,1],true),/隐藏|可见/)
  const result=await edit(object,shade([0,1],true))
  assert.deepEqual(result.selected,[0,1])
  const smoothed=await archive(),after=await read(smoothed)
  assert.deepEqual(after.selected,[0,1])
  assert.deepEqual(after.smooth,[true,true,false])
  for(const field of ['coords','edges','faces','material','slots','uv','sharp','seams','modifiers'])
    assert.deepEqual(after[field],before[field],field)
  matchingNormals(result.mesh.triNormals,after.normals)
  matchingNormals(result.mesh.evaluated.triNormals,after.evaluatedNormals)
  const at=(n,face,vertex,mesh=result.mesh)=>n[face][mesh.tri[face].slice(0,3).indexOf(vertex)]
  const shared=at(after.normals,0,0)
  assert.deepEqual(shared,at(after.normals,1,0))
  assert.ok(shared[1]>.7&&shared[2]>.7)
  assert.deepEqual(at(after.normals,2,0),[1,0,0])
  await bad(object,shade([0,1],true),/没有变化/,smoothed)
  await edit(object,shade([1],false))
  assert.deepEqual((await read(await archive())).smooth,[true,false,false])
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),smoothed)
  await edit(object,{},200,'undo')
  assert.deepEqual(await archive(),initial)
  const split=await edit(sharp,shade([0,1],true))
  const splitNative=await read(await archive(),sharp)
  matchingNormals(split.mesh.triNormals,splitNative.normals)
  assert.deepEqual(at(splitNative.normals,0,0,split.mesh),[0,0,1])
  assert.deepEqual(at(splitNative.normals,1,0,split.mesh),[0,1,0])
  const custom=await state('Custom wedge')
  const customBefore=await read(await archive(),'Custom wedge')
  assert.equal(customBefore.custom,true)
  matchingNormals(custom.mesh.triNormals,customBefore.normals)
  const customResult=await edit('Custom wedge',shade([0,1],true))
  const customAfter=await read(await archive(),'Custom wedge')
  assert.equal(customAfter.custom,true)
  matchingNormals(customResult.mesh.triNormals,customAfter.normals)
  await edit('Custom wedge',shade([0,1],false))
  const customFlat=await read(await archive(),'Custom wedge')
  assert.deepEqual(customFlat.normals,customBefore.normals)
  assert.equal(customFlat.custom,true)
  assert.deepEqual(await fs.readFile(source),originalSource)
})
