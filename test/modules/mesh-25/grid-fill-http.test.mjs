import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('grid-fill-fixture.py',import.meta.url))
const primary='GridFill authored annulus',wire='GridFill wire',circle='GridFill circular target'
const cylinder='GridFill cylinder cap'
const close=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6)
const row=(input,n=8,span=2,offset=0,simple=false,anchorVertex=0)=>{
  const ids=Array.from({length:n},(_,i)=>input.mesh.edges.findIndex(e=>e.includes(i)&&e.includes((i+1)%n)))
  assert.ok(ids.every(i=>i>=0))
  return {mode:'e',ids,anchorVertex,span,offset,simple}
}
test('native Grid Fill: exact rim/quad native result, archive topology/UV/materials, atomic geometric and ID refusals',
  {timeout:110000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh25-'))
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
  const createLog=native('create',[source]),compat53=/MESH25_VERSION 5\.3\.1(?:\s|$)/.test(createLog)
  const library=path.join(temp,'grid-fill-external.blend')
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
  const edit=(object,data,at=revision,op='grid_fill')=>request('/api/edit',{method:'POST',headers,
    body:JSON.stringify({op,object,revision:at,data})})
  const first=await stamp()
  assert.equal(init.mesh.gridFillBlock,null)
  const beforeObjectSelection=init.objectSelection
  const good=row(init)
  const refuse=async(object,data,pattern,code=422,at=revision)=>{
    const r=await edit(object,data,at),body=await r.json()
    assert.equal(r.status,code,JSON.stringify(body))
    if(pattern)assert.match(body.error,pattern)
    assert.deepEqual(await stamp(),first)
  }
  const unauth=await request('/api/edit',{method:'POST',headers:{...headers,Origin:'http://example.invalid'},
    body:JSON.stringify({op:'grid_fill',object:primary,revision,data:good})})
  assert.equal(unauth.status,403)
  await refuse(primary,good,/场景|版本/,409,revision+1)
  for(const raw of [
    {...good,mode:'f'},{...good,span:0},{...good,span:4},{...good,span:9},
    {...good,span:true},{...good,span:1.1},{...good,offset:1001},{...good,offset:false},
    {...good,simple:1},{...good,anchorVertex:99},{...good,ids:[...good.ids.slice(0,7),good.ids[0]]},
    {...good,ids:good.ids.slice(0,7)},{...good,extra:true},
  ])await refuse(primary,raw,/网格填充/)
  for(const [name,pattern,n,block] of [
    ['Odd rim',/偶数/,7,false],['Concave rim',/凹|自相交/,8,false],['Warped rim',/平面/,8,false],
    ['Unselected chord',/额外|轨道/,8,false],['Branch',/额外|轨道/,8,false],
    ['Occupied old disk',/已有共面|重叠/,8,false],['Overlapping triangle',/已有顶点|重叠/,8,false],
    ['Crossing face',/穿过/,8,false],['Crossing wire',/穿过/,8,false],['Interior point',/已有顶点/,8,false],
    ['Coincident boundary wire',/边界重合|接触/,8,false],['Latent material pointer',/引用|覆盖/,8,false],
    ['Nonmanifold',/非流形|绕向/,8,false],['Custom normals',/角法线/,8,true],
    ['Hidden vertex',/隐藏/,8,true],['Invalid raw material',/材质索引/,8,true],
    ['Shared target',/独占/,8,true],['Disabled modifier',/修改器/,8,true],
    ['Mirror edit',/对称/,8,true],['Shape keys',/独占|形态键/,8,true],
    ['Collection restricted',/可选/,8,true],...(compat53?[]:[['Local Object Mesh override',/库覆写|独占/,8,true]]),
    ['Linked Mesh',/链接|独占/,8,true],['Real Object override',/库覆写|独占/,8,true],['Real linked object',/链接|独占/,8,true],
  ]){
    const current=await state(name)
    if(block)assert.match(current.mesh.gridFillBlock,pattern)
    await refuse(name,row(current,n),pattern)
  }
  // Real native Grid Fill may return FINISHED but create four triangular-
  // with-collinear-corner quads: this request reaches the native postguard.
  const wi=await state(wire)
  await refuse(wire,row(wi,8,2,1),/非严格凸|共线角/)
  // An authored all-false layer is legal input but native Edit→Object may
  // remove it; reject postmutation, rather than quietly losing old data.
  const ef=await state('Explicit false layer')
  assert.equal(ef.mesh.gridFillBlock,null)
  await refuse('Explicit false layer',row(ef),/原始网格属性/)
  if(compat53){
    const empty='GridFill shared empty',authored='GridFill shared authored',partial='GridFill shared partial',malformed='GridFill shared malformed',nouv='GridFill no UV with shared'
    const domains={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
    const checkShared=(snapshot,hasTrue=false)=>{
      assert.deepEqual(Object.keys(snapshot.sharedUV).sort(),Object.keys(domains).sort())
      for(const [name,domain]of Object.entries(domains)){
        const [actualDomain,type,bits]=snapshot.sharedUV[name]
        assert.equal(actualDomain,domain);assert.equal(type,'BOOLEAN')
        assert.equal(bits.length,domain==='FACE'?snapshot.faces.length:snapshot.loops.length)
        assert.equal(bits.some(Boolean),hasTrue)
      }
    }
    assert.deepEqual(truth.old[primary].sharedUV,{})
    checkShared(truth.old[empty]);checkShared(truth.old[authored],true)
    checkShared(truth[primary]);checkShared(truth[empty])
    assert.deepEqual(truth.old[wire].sharedUV,{});assert.deepEqual(truth[wire].sharedUV,{})
    assert.equal(Object.keys(truth.old[partial].sharedUV).length,2)
    assert.equal(truth.old[malformed].sharedUV['.uv_select_edge'][1],'INT')
    assert.equal(Object.keys(truth.old[nouv].uv).length,0);checkShared(truth.old[nouv])
    for(const [name,pattern]of [[authored,/非空共享/],[partial,/部分/],[malformed,/类型或域/],[nouv,/无 UV/]]){
      const current=await state(name);assert.match(current.mesh.gridFillBlock,pattern)
      await refuse(name,row(current),pattern)
    }
  }
  const frame=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({object:primary,revision,sequence:1,frame:3})})
  assert.equal(frame.status,200)
  assert.match((await frame.json()).mesh.gridFillBlock,/预览帧/)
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
  const cases=[[primary,8,2,0,false],[wire,8,2,0,false],[circle,10,2,-1,true],[cylinder,8,2,0,false]]
  if(compat53)cases.push(['GridFill shared empty',8,2,0,false])
  for(const [name,n,s,off,simple] of cases){
    const before=await state(name);assert.equal(before.mesh.gridFillBlock,null)
    const data=row(before,n,s,off,simple)
    const response=await edit(name,data),out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out))
    assert.equal(out.revision,++revision)
    assert.equal(out.history.at(-1),'网格填充')
    assert.deepEqual(out.objectSelection,beforeObjectSelection)
    const nv=before.mesh.vertices.length,ne=before.mesh.edges.length,nf=before.mesh.faces.length
    const other=n/2-s,dv=(s-1)*(other-1),de=2*s*other-s-other,df=s*other
    const range=(a,n)=>Array.from({length:n},(_,i)=>a+i)
    const receipt=out.gridFill
    assert.deepEqual(receipt,{faces:range(nf,df),vertices:range(nv,dv),edges:range(ne,de),span:s,offset:(off%n+n)%n,anchorVertex:0,simple})
    assert.deepEqual(out.selected,receipt.faces)
    assert.deepEqual(out.mesh.count,[nv+dv,ne+de,nf+df])
    assert.ok(out.mesh.vertices.every((p,i)=>close(p,truth[name].coords[i])))
    assert.deepEqual(out.mesh.faces,truth[name].faces.map(f=>f[0]))
    const saved=await download();assert.notDeepEqual(saved,checkpoints.at(-1))
    checkpoints.push(saved);done.push(name)
  }
  await fs.writeFile(output,checkpoints.at(-1))
  assert.match(native('check',[oracle,...done],[output]),/MESH25_NATIVE_ORACLE_ARCHIVE_PASS/)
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
