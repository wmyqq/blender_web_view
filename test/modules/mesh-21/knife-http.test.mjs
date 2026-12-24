import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('knife-fixture.py',import.meta.url))
const check=fileURLToPath(new URL('knife-reopen.py',import.meta.url))
const PRIMARY='Knife · 主体'
const edge=(mesh,a,b)=>mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b))
const point=(mesh,a,b,t)=>({e:edge(mesh,a,b),from:a,t})
const close=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6)

test('single-face Knife publishes one native archive; invalid scope, malformed, hidden, stale and replay are atomic',
  {timeout:90000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh21-'))
  const archive=path.join(temp,'data'),source=path.join(temp,'knife.blend')
  const history=path.join(archive,'history.json'), blender=process.env.BLENDER_BIN||'blender'
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(temp,{recursive:true,force:true})
  })
  const createLog=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13','--python',
    fixture,'--',source],{timeout:15000,maxBuffer:512*1024,encoding:'utf8'})
  const compat53=/MESH21_VERSION 5\.3\.1(?:\s|$)/.test(createLog)
  if(compat53){
    const probe=fileURLToPath(new URL('../mesh-21/knife-uv53-source-probe.py',import.meta.url))
    const checkSource=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',source,'--python',probe,'--','21'],
      {timeout:18000,maxBuffer:512*1024,encoding:'utf8'})
    assert.match(checkSource,/KNIFE_NATIVE_SOURCE53_PASS 21/)
  }
  const sourceBefore=await fs.readFile(source)
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archive,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(temp,'xdg')},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+err)),23000)
    proc.stdout.on('data',b=>{
      out=(out+b).slice(-8192)
      const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+err))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(18000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(name){
    const r=await request('/api/state?object='+encodeURIComponent(name)),out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out).slice(0,450))
    assert.equal(out.mesh.name,name)
    return out
  }
  async function download(){
    const r=await request('/api/download')
    assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(PRIMARY)
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  const first=init.mesh
  assert.equal(first.knifeBlock,null)
  assert.deepEqual(first.count,[6,7,2])
  const journal0=await fs.readFile(history),bytes0=await download()
  const fileList=async()=>(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()
  const files0=await fileList()
  assert.equal(files0.length,1)
  const good={face:0,points:[point(first,0,1,.25),point(first,1,2,.6)]}
  const knife=(data,object=PRIMARY,revision=init.revision)=>({op:'knife_segment',object,revision,data})
  const edit=raw=>request('/api/edit',{method:'POST',headers,body:JSON.stringify(raw)})
  let denied=await request('/api/edit',{method:'POST',headers:{Origin:origin,'x-modeler-token':'wrong',
    'Content-Type':'application/json'},body:JSON.stringify(knife(good))})
  assert.equal(denied.status,403)
  async function refuse(raw,pattern,status=422){
    const response=await edit(raw),body=await response.json()
    assert.equal(response.status,status,JSON.stringify(body).slice(0,600))
    assert.match(body.error,pattern)
    assert.deepEqual(await fs.readFile(history),journal0)
    assert.deepEqual(await fileList(),files0)
  }
  await refuse({...knife(good),preview:true},/刀切参数/)
  await refuse(knife({...good,ignored:'no'}),/刀切参数/)
  await refuse(knife({face:0,points:[{v:0},{e:edge(first,0,1),from:0,t:.5}]}),/内部/)
  await refuse(knife({face:0,points:[{v:0},{v:4}]}),/可见顶点/)
  await refuse(knife({face:0,points:[point(first,0,1,.25),point(first,1,2,.99)]}),/太靠近/)
  await refuse(knife(good,PRIMARY,1),/场景|版本/,409)
  for(const [name,pattern,scope] of [
      ['Knife · 邻面隐藏',/隐藏/,false],
      ['Knife · 邻面边隐藏',/隐藏边或顶点/,false],
      ['Knife · 邻面点隐藏',/隐藏边或顶点/,false],
      ['Knife · 翘面',/平面/,false],
      ['Knife · 已启用镜像',/修改器/,true],
      ['Knife · 负变换',/镜像翻转/,true],
      ['Knife · 形态键',/原始网格/,true],
      ['Knife · 对象隐藏',/原始网格/,true],
      ['Knife · 共享甲',/原始网格/,true],
      ['Knife · 集合锁定',/原始网格/,true],
  ]){
    const row=await state(name)
    if(scope)assert.match(row.mesh.knifeBlock,pattern)
    const mesh=row.mesh
    await refuse(knife({face:0,points:[point(mesh,0,1,.25),point(mesh,1,2,.6)]},name),pattern)
  }
  for(const index of [40000,65536,-1]){
    const name='Knife · 材质索引 '+index
    const blocked=await state(name)
    assert.match(blocked.mesh.knifeBlock,/材质索引超出/)
    // A pure diagonal changes only face 0, while raw material_index on
    // its untouched neighbor (face 1) is not representable losslessly.
    await refuse(knife({face:0,points:[{v:0},{v:2}]},name),/材质索引超出/)
  }
  if(compat53){
    for(const [variant,pattern]of [['shared authored',/非空共享/],['shared partial',/部分/],['shared malformed',/类型、域或长度/],['no UV with shared',/无 UV/]]){
      const name='Knife53 · '+variant,row=await state(name)
      assert.match(row.mesh.knifeBlock,pattern)
      await refuse(knife({face:0,points:[point(row.mesh,0,1,.25),point(row.mesh,1,2,.6)]},name),pattern)
      assert.deepEqual(await download(),bytes0);assert.equal((await state(name)).revision,init.revision)
    }
  }
  const normalsName='Knife · 自定义角法线'
  const normalFixture=(await state(normalsName)).mesh
  assert.equal(normalFixture.faces.length,3)
  assert.match(normalFixture.knifeBlock,/自定义角法线/)
  await refuse(knife({face:0,points:[point(normalFixture,0,1,.568),point(normalFixture,1,2,.64)]},
    normalsName),/自定义角法线/)
  assert.deepEqual(await download(),bytes0)
  assert.deepEqual((await state(PRIMARY)).mesh,first)
  const prev=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({
    object:PRIMARY,frame:3,revision:init.revision,sequence:1,
  })})
  assert.equal(prev.status,200,JSON.stringify(await prev.clone().json()).slice(0,500))
  assert.match((await prev.json()).mesh.knifeBlock,/预览帧/)
  assert.deepEqual(await fs.readFile(history),journal0)

  if(process.platform!=='win32'&&process.getuid?.()!==0){
    // Temporarily deny output creation only. The real worker cuts first, then
    // native save fails. The next valid request at the same revision proves
    // the worker reloaded the old topology, not just the server cache.
    await fs.chmod(archive,0o500)
    try{
      await refuse(knife(good),/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
    }finally{await fs.chmod(archive,0o700)}
    assert.deepEqual(await download(),bytes0)
  }
  const races=await Promise.all([edit(knife(good)),edit(knife(good))])
  assert.deepEqual(races.map(r=>r.status).sort(),[200,409])
  const out=await races.find(r=>r.status===200).json()
  assert.deepEqual(out.mesh.count,[8,10,3])
  assert.equal(out.revision,init.revision+1)
  assert.equal(out.history.at(-1),'单面刀切')
  assert.deepEqual(out.selected,[out.knifeResult.edge])
  const receipt=out.knifeResult, line=out.mesh.edges[receipt.edge]
  assert.deepEqual([...line].sort((a,b)=>a-b),[...receipt.vertices].sort((a,b)=>a-b))
  const coords=line.map(i=>out.mesh.vertices[i]).sort((a,b)=>a[0]-b[0])
  assert.ok(close(coords[0],[.5,0,0])&&close(coords[1],[2,1.2,0]))
  assert.deepEqual(receipt.faces.map(i=>out.mesh.faces[i].length).sort(),[3,5])
  assert.ok(receipt.faces.every(i=>line.every(v=>out.mesh.faces[i].includes(v))))
  assert.equal((await fileList()).length,2)
  const bytes1=await download()
  assert.notDeepEqual(bytes1,bytes0)
  const selected=path.join(temp,'knife-result.blend')
  await fs.writeFile(selected,bytes1)
  const reopened=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',
    selected,'--python',check],{timeout:20000,maxBuffer:512*1024,encoding:'utf8'})
  assert.match(reopened,/MESH21_NATIVE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),sourceBefore)
  const undo=await edit({op:'undo',object:PRIMARY,revision:out.revision,data:{}})
  assert.equal(undo.status,200)
  const old=await undo.json()
  assert.equal(old.revision,out.revision+1)
  assert.deepEqual(old.mesh.count,[6,7,2])
  assert.deepEqual(await download(),bytes0)
  const redo=await edit({op:'redo',object:PRIMARY,revision:old.revision,data:{}})
  assert.equal(redo.status,200)
  const again=await redo.json()
  assert.equal(again.revision,old.revision+1)
  assert.deepEqual(again.mesh.count,[8,10,3])
  assert.deepEqual(await download(),bytes1)
})
