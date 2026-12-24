import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('vertex-bevel-fixture.py',import.meta.url))
const primary='Authored one'
const good={mode:'v',ids:[0],offset:.25,segments:1}
test('native Vertex Bevel exact native geometry and all archive attributes; refusals, undo/redo',
  {timeout:110000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh26-'))
  const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
  const output=path.join(archive,'download-oracle.blend')
  const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg'),BLENDER_USER_CONFIG:path.join(temp,'config')}
  const native=(mode,args,blend=[])=>execFileSync(blender,
    ['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
    {timeout:25000,encoding:'utf8',maxBuffer:1024*1024,env})
  let child,closed
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null)child.kill()
    if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
    await fs.rm(temp,{force:true,recursive:true})
  })
  const createLog=native('create',[source]),compat53=/MESH26_VERSION 5\.3\.1(?:\s|$)/.test(createLog)
  const library=path.join(temp,'external.blend')
  const oldSource=await fs.readFile(source),oldLibrary=await fs.readFile(library)
  native('oracle',[oracle],[source])
  const truth=JSON.parse(await fs.readFile(oracle,'utf8'))
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
    BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('server startup '+err)),28000)
    child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+err))})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},
    signal:AbortSignal.timeout(23000)})
  const state=async object=>{
    const response=await request('/api/state?object='+encodeURIComponent(object)),out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out).slice(0,500));assert.equal(out.mesh.name,object);return out
  }
  const download=async()=>{
    const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const stamp=async()=>({journal:await fs.readFile(path.join(archive,'history.json')),
    files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort(),bytes:await download()})
  const init=await state(primary)
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  let revision=init.revision
  const edit=(object,data,at=revision,op='vertex_bevel')=>request('/api/edit',{method:'POST',headers,
    body:JSON.stringify({op,object,revision:at,data})})
  const first=await stamp()
  assert.equal(init.mesh.vertexBevelBlock,null)
  const beforeObjectSelection=init.objectSelection
  const refuse=async(object,data,pattern,code=422,at=revision)=>{
    const r=await edit(object,data,at),body=await r.json()
    assert.equal(r.status,code,JSON.stringify(body))
    if(pattern)assert.match(body.error,pattern)
    assert.deepEqual(await stamp(),first)
  }
  const unauth=await request('/api/edit',{method:'POST',headers:{...headers,Origin:'http://example.invalid'},
    body:JSON.stringify({op:'vertex_bevel',object:primary,revision,data:good})})
  assert.equal(unauth.status,403)
  await refuse(primary,good,/场景|版本/,409,revision+1)
  for(const raw of [{...good,mode:'e'},{...good,ids:[0,1]},{...good,ids:[99]},{...good,offset:0},
    {...good,offset:.6},{...good,offset:-.2},{...good,offset:true},{...good,segments:0},{...good,segments:3},
    {...good,segments:1.5},{...good,extra:true}])await refuse(primary,raw,/顶点倒角/)
  for(const [name,pattern] of [['Open surface',/封闭|凸壳/],['Nonmanifold',/非流形|凸壳/],['Concave',/凸/],
    ['Custom normals',/角法线/],['Hidden face',/隐藏/],['Shared source',/独占/],['Modifier',/修改器/],
    ['Invalid raw',/材质索引/],['Shape keys',/独占|形态键/],[compat53?'Local object override':'Local mesh override',/库覆写|独占/],['Linked mesh',/链接|独占/],...(compat53?[['External Cube object',/链接|独占/]]:[])]){
    const current=await state(name);assert.match(current.mesh.vertexBevelBlock,pattern);await refuse(name,good,pattern)
  }
  const explicit=await state('Explicit false layer');assert.equal(explicit.mesh.vertexBevelBlock,null)
  await refuse('Explicit false layer',good,/属性/)
  if(compat53){
    const old=truth.oldShared,authored='Bevel shared authored',partial='Bevel shared partial',malformed='Bevel shared malformed',nouv='Bevel no UV with shared'
    const domains={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
    const checkShared=(group,faces,corners,hasTrue=false)=>{
      assert.deepEqual(Object.keys(group).sort(),Object.keys(domains).sort())
      for(const [name,domain]of Object.entries(domains)){
        const [actualDomain,type,bits]=group[name]
        assert.equal(actualDomain,domain);assert.equal(type,'BOOLEAN')
        assert.equal(bits.length,domain==='FACE'?faces:corners)
        assert.equal(bits.some(Boolean),hasTrue)
      }
    }
    assert.deepEqual(old[primary],{});checkShared(old['Authored two'],6,24)
    checkShared(old[authored],6,24,true)
    assert.equal(Object.keys(old[partial]).length,2)
    assert.equal(old[malformed]['.uv_select_edge'][1],'INT')
    assert.equal(truth[nouv].uv.length,0);checkShared(old[nouv],6,24)
    for(const name of [primary,'Authored two'])checkShared(truth[name].sharedUV,truth[name].faces.length,truth[name].loops.length)
    assert.deepEqual(old['Plain cube'],{});assert.deepEqual(truth['Plain cube'].sharedUV,{})
    for(const [name,pattern]of [[authored,/非空共享/],[partial,/部分/],[malformed,/类型或域/],[nouv,/无 UV/]]){
      const current=await state(name);assert.match(current.mesh.vertexBevelBlock,pattern)
      await refuse(name,good,pattern)
    }
  }
  const frame=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({object:primary,revision,sequence:1,frame:3})})
  assert.equal(frame.status,200);assert.match((await frame.json()).mesh.vertexBevelBlock,/预览帧/)
  assert.deepEqual(await stamp(),first)
  assert.deepEqual((await state(primary)).mesh,init.mesh)

  // POSIX true save failure after successful native topology modification
  // and same-revision native retry.
  if(process.platform!=='win32'&&process.getuid?.()!==0){
    await fs.chmod(archive,0o500)
    try{
      const r=await edit(primary,good)
      assert.equal(r.status,422,await r.clone().text())
      assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
    }finally{await fs.chmod(archive,0o700)}
    assert.deepEqual(await stamp(),first)
  }
  const checkpoints=[first.bytes],done=[]
  for(const [name,segments] of [[primary,1],['Authored two',2],['Plain cube',1]]){
    const before=await state(name);assert.equal(before.mesh.vertexBevelBlock,null)
    const data={...good,segments},r=await edit(name,data),out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out));assert.equal(out.revision,++revision)
    assert.equal(out.history.at(-1),'顶点倒角');assert.deepEqual(out.objectSelection,beforeObjectSelection)
    const receipt=out.vertexBevel,expected=segments===1?[3,3,1]:[7,9,3]
    assert.equal(receipt.vertex,0);assert.equal(receipt.offset,.25);assert.equal(receipt.segments,segments)
    assert.deepEqual([receipt.vertices.length,receipt.edges.length,receipt.faces.length],expected)
    assert.deepEqual(out.selected,receipt.vertices)
    assert.deepEqual(out.mesh.count,[before.mesh.count[0]+expected[0]-1,before.mesh.count[1]+expected[1],before.mesh.count[2]+expected[2]])
    assert.equal(out.mesh.vertices.length,truth[name].co.length)
    assert.ok(out.mesh.vertices.every((v,i)=>v.every((x,j)=>Math.abs(x-truth[name].co[i][j])<1e-7))) // snapshot is rounded, archive oracle below is exact
    assert.deepEqual(out.mesh.faces,truth[name].faces.map(f=>f[0]))
    const saved=await download();assert.notDeepEqual(saved,checkpoints.at(-1));checkpoints.push(saved);done.push(name)
  }
  await fs.writeFile(output,checkpoints.at(-1))
  assert.match(native('check',[oracle,...done],[output]),/MESH26_NATIVE_ORACLE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),oldSource)
  assert.deepEqual(await fs.readFile(library),oldLibrary)
  for(let i=checkpoints.length-2;i>=0;i--){
    const r=await edit(primary,{},revision,'undo');assert.equal(r.status,200)
    assert.equal((await r.json()).revision,++revision)
    assert.deepEqual(await download(),checkpoints[i])
  }
  for(let i=1;i<checkpoints.length;i++){
    const r=await edit(primary,{},revision,'redo');assert.equal(r.status,200)
    assert.equal((await r.json()).revision,++revision)
    assert.deepEqual(await download(),checkpoints[i])
  }
})
