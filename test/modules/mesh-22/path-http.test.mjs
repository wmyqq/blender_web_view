import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('path-fixture.py',import.meta.url))
const reopen=fileURLToPath(new URL('path-reopen.py',import.meta.url))
const TWO='Path · 两面', THREE='Path · 三面与邻面', EIGHT='Path · 八面'
const on=(mesh,a,b,t)=>({e:mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b)),from:a,t})
const close=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6)
const spec=(mesh,faces,ab,cd)=>({faces,points:[on(mesh,...ab),on(mesh,...cd)]})

test('straight Knife path 2/3/8 original faces, true shared native crossings and atomic rollback',
  {timeout:90000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh22-'))
  const archive=path.join(temp,'data'),source=path.join(temp,'path.blend')
  const journal=path.join(archive,'history.json'), blender=process.env.BLENDER_BIN||'blender'
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(temp,{recursive:true,force:true})
  })
  const createLog=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13','--python',
    fixture,'--',source],{timeout:15000,maxBuffer:512*1024,encoding:'utf8'})
  const compat53=/MESH22_VERSION 5\.3\.1(?:\s|$)/.test(createLog)
  if(compat53){
    const probe=fileURLToPath(new URL('../mesh-21/knife-uv53-source-probe.py',import.meta.url))
    const checkSource=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',source,'--python',probe,'--','22'],
      {timeout:18000,maxBuffer:512*1024,encoding:'utf8'})
    assert.match(checkSource,/KNIFE_NATIVE_SOURCE53_PASS 22/)
  }
  const diskBefore=await fs.readFile(source)
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archive,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(temp,'xdg')},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+err)),23000)
    proc.stdout.on('data',buf=>{
      out=(out+buf).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',buf=>{err=(err+buf).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+err))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const req=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(18000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(object){
    const r=await req('/api/state?object='+encodeURIComponent(object)),out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out).slice(0,350));assert.equal(out.mesh.name,object)
    return out
  }
  async function download(){
    const r=await req('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(TWO), bytes0=await download(), journal0=await fs.readFile(journal)
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  const fileNames=async()=>(await fs.readdir(archive)).filter(x=>x.endsWith('.blend')).sort()
  const files0=await fileNames()
  const body=(data,object=TWO,revision=init.revision)=>({op:'knife_path',object,revision,data})
  const edit=raw=>req('/api/edit',{method:'POST',headers,body:JSON.stringify(raw)})
  const good=spec(init.mesh,[0,1],[0,1,.2],[4,5,.6])
  assert.equal(init.mesh.knifeBlock,null)
  assert.equal(init.mesh.knifePathBlock,null)
  assert.deepEqual(init.mesh.count,[6,7,2])
  assert.equal(files0.length,1)
  let denied=await req('/api/edit',{method:'POST',headers:{Origin:origin,'x-modeler-token':'wrong',
    'Content-Type':'application/json'},body:JSON.stringify(body(good))})
  assert.equal(denied.status,403)
  async function refuse(raw,pattern,status=422){
    const r=await edit(raw),out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,500));assert.match(out.error,pattern)
    assert.deepEqual(await fs.readFile(journal),journal0)
    assert.deepEqual(await fileNames(),files0)
    assert.deepEqual(await download(),bytes0)
  }
  await refuse({...body(good),crossings:[]},/刀切参数/)
  await refuse(body({...good,crossings:[[2,.8,0]]}),/刀切参数/)
  await refuse(body({...good,faces:[0,0]}),/互异/)
  await refuse(body({...good,faces:[0,1,2]}),/原始面/)
  await refuse(body({...good,points:[on(init.mesh,2,3,.2),good.points[1]]}),/外边界/)
  await refuse(body({...good,points:[{v:0},on(init.mesh,4,5,.016)]}),/靠近/)
  await refuse(body(good,TWO,init.revision+1),/场景|版本/,409)
  for(const [obj,faces,a,b,p,scope] of [
    ['Path · 隐面',[0,1],[0,1,.2],[4,5,.6],/隐藏/,false],
    ['Path · 折面',[0,1],[0,1,.2],[4,5,.6],/共面/,false],
    ['Path · 隐邻面边',[1,2,3],[2,3,.35],[8,9,.65],/隐藏/,false],
    ['Path · 大于上限',Array.from({length:9},(_,i)=>i),[0,1,.2],[18,19,.6],/2–8/,false],
    ['Path · 修改器',[0,1],[0,1,.2],[4,5,.6],/修改器/,true],
    ['Path · 非法材质',[0,1],[0,1,.2],[4,5,.6],/材质索引超出/,true],
    ['Path · 自定义角法线',[0,1],[0,1,.2],[4,5,.6],/自定义角法线/,true],
    ['Path · 集合锁',[0,1],[0,1,.2],[4,5,.6],/原始网格/,true],
  ]){
    const st=await state(obj)
    if(scope)assert.match(st.mesh.knifePathBlock,p)
    else assert.equal(st.mesh.knifePathBlock,null)
    await refuse(body(spec(st.mesh,faces,a,b),obj),p)
  }
  if(compat53)for(const [variant,pattern]of [['shared authored',/非空共享/],['shared partial',/部分/],['shared malformed',/类型、域或长度/],['no UV with shared',/无 UV/]]){
    const name='Path53 · '+variant,s=await state(name)
    assert.match(s.mesh.knifePathBlock,pattern)
    await refuse(body(spec(s.mesh,[0,1],[0,1,.2],[4,5,.6]),name),pattern)
    assert.equal((await state(name)).revision,init.revision)
  }
  const beforePreview=await req('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({
    object:TWO,frame:3,sequence:1,revision:init.revision,
  })})
  assert.equal(beforePreview.status,200)
  const preview=await beforePreview.json()
  assert.match(preview.mesh.knifePathBlock,/预览帧/)
  assert.equal((await state(TWO)).mesh.knifePathBlock,null)
  if(process.platform!=='win32'&&process.getuid?.()!==0){
    await fs.chmod(archive,0o500)
    try{await refuse(body(good),/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)}
    finally{await fs.chmod(archive,0o700)}
  }
  const races=await Promise.all([edit(body(good)),edit(body(good))])
  assert.deepEqual(races.map(r=>r.status).sort(),[200,409])
  const first=await races.find(r=>r.status===200).json()
  const evidence=(out,sourceMesh,expectedDelta,points)=>{
    assert.equal(out.history.at(-1),'跨面直线刀切')
    const p=out.knifePathResult
    assert.deepEqual(p.delta,expectedDelta)
    assert.deepEqual(out.mesh.count,sourceMesh.count.map((x,i)=>x+expectedDelta[i]))
    assert.deepEqual(out.selected,p.edges)
    assert.equal(p.edges.length,points.length-1);assert.equal(p.vertices.length,points.length)
    assert.equal(new Set(p.vertices).size,points.length)
    assert.ok(p.vertices.every((id,i)=>close(out.mesh.vertices[id],points[i])))
    for(let i=0;i<p.edges.length;i++){
      const eId=p.edges[i],e=out.mesh.edges[eId],vi=p.vertices.slice(i,i+2)
      assert.equal(e.length,2);assert.ok(vi.every(v=>e.includes(v)))
      const fs=p.faces[i];assert.equal(fs.length,2)
      assert.ok(fs.every(f=>vi.every(v=>out.mesh.faces[f].includes(v))))
      assert.equal(out.mesh.faces.filter(f=>vi.every(v=>f.includes(v))).length,2)
    }
  }
  assert.equal(first.revision,init.revision+1)
  evidence(first,init.mesh,[3,5,2],[[0,.4,0],[2,.8,0],[4,1.2,0]])
  const afterTwo=await download()
  assert.notDeepEqual(afterTwo,bytes0);assert.equal((await fileNames()).length,2)

  const beforeThree=await state(THREE), rthree=await edit(body(spec(beforeThree.mesh,[1,2,3],[2,3,.35],[8,9,.65]),THREE,beforeThree.revision))
  const third=await rthree.json()
  assert.equal(rthree.status,200,JSON.stringify(third).slice(0,350))
  evidence(third,beforeThree.mesh,[4,7,3],[[0,.7,0],[2,.9,0],[4,1.1,0],[6,1.3,0]])
  assert.equal(third.revision,first.revision+1)
  const afterThree=await download()
  const beforeEight=await state(EIGHT),reight=await edit(body(spec(beforeEight.mesh,
    [7,6,5,4,3,2,1,0],[16,17,.6],[0,1,.2]),EIGHT,beforeEight.revision))
  const end=await reight.json()
  assert.equal(reight.status,200,JSON.stringify(end).slice(0,350))
  evidence(end,beforeEight.mesh,[9,17,8],Array.from({length:9},(_,i)=>[8-i,1.2-i*.1,0]))
  assert.equal(end.revision,third.revision+1)
  const last=await download()
  assert.equal((await fileNames()).length,4)
  const delivery=path.join(temp,'native-check.blend')
  await fs.writeFile(delivery,last)
  const native=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',
    delivery,'--python',reopen],{timeout:20000,encoding:'utf8',maxBuffer:512*1024})
  assert.match(native,/MESH22 NATIVE ARCHIVE PASS/)
  assert.deepEqual(await fs.readFile(source),diskBefore)

  const ur=await edit({op:'undo',object:EIGHT,revision:end.revision,data:{}})
  const u=await ur.json();assert.equal(ur.status,200);assert.deepEqual(await download(),afterThree)
  assert.equal(u.revision,end.revision+1)
  const rr=await edit({op:'redo',object:EIGHT,revision:u.revision,data:{}})
  const redo=await rr.json();assert.equal(rr.status,200);assert.deepEqual(await download(),last)
  assert.equal(redo.revision,u.revision+1)

  const v=(await state('Path · 顶点路线'))
  const rv=await edit(body({faces:[0,1],points:[{v:0},{v:5}]},v.mesh.name,v.revision))
  const corner=await rv.json()
  assert.equal(rv.status,200,JSON.stringify(corner).slice(0,350))
  evidence(corner,v.mesh,[1,3,2],[[0,0,0],[2,1,0],[4,2,0]])
  assert.equal(corner.mesh.materialSlotInfo.slots.length,0)
  if(compat53){
    const noUvBytes=await download();await fs.writeFile(delivery,noUvBytes)
    const checked=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',
      delivery,'--python',reopen],{timeout:20000,encoding:'utf8',maxBuffer:512*1024,
        env:{...process.env,KNIFE_PATH_NO_UV53:'1'}})
    assert.match(checked,/MESH22 NATIVE ARCHIVE PASS/)
    const undoNoUv=await edit({op:'undo',object:v.mesh.name,revision:corner.revision,data:{}})
    assert.equal(undoNoUv.status,200);const uNoUv=await undoNoUv.json();assert.deepEqual(await download(),last)
    const redoNoUv=await edit({op:'redo',object:v.mesh.name,revision:uNoUv.revision,data:{}})
    assert.equal(redoNoUv.status,200);assert.deepEqual(await download(),noUvBytes)
  }
})
