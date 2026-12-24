import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const script=n=>fileURLToPath(new URL(n,import.meta.url))
const TWO='Fold · 两面', THREE='Fold · 三面与邻面', COPLANAR='Fold · 共面旧刀切'
const on=(m,a,b,t)=>({e:m.edges.findIndex(e=>e.includes(a)&&e.includes(b)),from:a,t})
const close=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<2e-6)
const spec=(m,factors)=>({faces:Array.from({length:factors.length-1},(_,i)=>i),
  points:factors.map((t,i)=>on(m,2*i,2*i+1,t))})

test('folded Knife verifies native multi-plane topology, preserves old coplanar operation and archive atomicity',
  {timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'folded-knife-http-'))
  const source=path.join(dir,'source.blend'), library=path.join(dir,'fold-native-library.blend')
  const oraclePath=path.join(dir,'folded-oracle.json'),data=path.join(dir,'data'),journal=path.join(data,'history.json')
  const blender=process.env.BLENDER_BIN||'blender', args=['-b','--factory-startup','-Y','-t','2','--python-exit-code','13']
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(dir,{recursive:true,force:true})
  })
  let log=execFileSync(blender,[...args,'--python',script('folded-fixture.py'),'--',source],
    {maxBuffer:512*1024,timeout:18000,encoding:'utf8'})
  assert.match(log,/MESH24 REAL NATIVE FIXTURE PASS/)
  const compat53=/MESH24 REAL NATIVE FIXTURE PASS 5\.3\.1(?:\s|$)/.test(log)
  if(compat53){
    const probe=fileURLToPath(new URL('../mesh-21/knife-uv53-source-probe.py',import.meta.url))
    const checkSource=execFileSync(blender,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',source,'--python',probe,'--','24'],
      {timeout:18000,maxBuffer:512*1024,encoding:'utf8'})
    assert.match(checkSource,/KNIFE_NATIVE_SOURCE53_PASS 24/)
  }
  const oracle=JSON.parse(await fs.readFile(oraclePath,'utf8')), bytesSrc=await fs.readFile(source)
  const bytesLib=await fs.readFile(library)
  assert.ok(oracle[TWO].screenProof.every(x=>x[3]<1e-6&&x[4]>1e-5))
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:data,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('startup timeout '+err)),24000)
    proc.stdout.on('data',b=>{
      out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('startup exit '+code+': '+err))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const req=(r,opts={})=>fetch(origin+r,{...opts,signal:AbortSignal.timeout(18000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(name){
    const r=await req('/api/state?object='+encodeURIComponent(name)),out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out).slice(0,400))
    assert.equal(out.mesh.name,name);return out
  }
  async function download(){
    const r=await req('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(TWO),bytes0=await download(),journal0=await fs.readFile(journal)
  const fileNames=async()=>(await fs.readdir(data)).filter(n=>n.endsWith('.blend')).sort()
  const files0=await fileNames(), headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  const requestFor=(name,revision,op,payload)=>({object:name,revision,op,data:payload})
  const edit=payload=>req('/api/edit',{method:'POST',headers,body:JSON.stringify(payload)})
  const fold=(d,name=TWO,rev=init.revision)=>requestFor(name,rev,'knife_folded_path',d)
  const legacy=(d,name=TWO,rev=init.revision)=>requestFor(name,rev,'knife_path',d)
  const route=n=>({faces:oracle[n].faces,points:oracle[n].points})
  const good=route(TWO)
  assert.equal(init.mesh.knifeBlock,null)
  assert.equal(init.mesh.knifePathBlock,null)
  assert.equal(init.mesh.knifeFoldedPathBlock,null)
  assert.equal(files0.length,1)
  async function reject(payload,pattern,status=422){
    const r=await edit(payload),out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,450));assert.match(out.error,pattern)
    assert.deepEqual(await fs.readFile(journal),journal0)
    assert.deepEqual(await fileNames(),files0)
    assert.deepEqual(await download(),bytes0)
  }
  await reject({...fold(good),camera:[]},/刀切参数/)
  await reject(fold({...good,screenPoints:[[0,0],[1,1]]}),/刀切参数/)
  await reject(fold({...good,points:[good.points[0],good.points.at(-1)]}),/共享边/)
  await reject(fold({...good,faces:[0,0]}),/互异/)
  await reject(fold({...good,points:[good.points[0],{v:2},good.points[2]]}),/原始顶点/)
  await reject(fold({...good,points:[good.points[0],on(init.mesh,0,1,.5),good.points[2]]}),/原始共享边/)
  await reject(fold({...good,points:[good.points[0],{...good.points[1],t:.002},good.points[2]]}),/太靠近/)
  await reject(fold(good,TWO,1),/场景|版本/,409)
  // The old coplanar API requires the native world-space straight chord,
  // not arbitrary client-provided hinge points or folded geometry.
  await reject(legacy({faces:[0,1],points:[good.points[0],good.points.at(-1)]}),/共面的/)
  for(const [name,factors,error,scope] of [
    [COPLANAR,[.25,.6,.7],/共面路径/,false],
    ['Fold · 过陡',[.2,.5,.7],/60°/,false],
    ['Fold · 翘曲',[.2,.5,.7],/平面/,false],
    ['Fold · 折返',[.05,.95,.05],/折返/,false],
    ['Fold · 隐面',[.2,.5,.7],/隐藏/,false],
    ['Fold · 非流形',[.2,.5,.7],/两邻面/,false],
    ['Fold · 超面数',Array.from({length:10},(_,i)=>.3+i*.03),/2–8/,false],
    ['Fold · 原始材质异常',[.2,.5,.7],/材质索引/,true],
    ['Fold · 自定义角法线',[.2,.5,.7],/自定义角法线/,true],
    ['Fold · 修改器',[.2,.5,.7],/修改器/,true],
    [compat53?'Fold · 真实覆写 Object':'Fold · 真实覆写 Mesh',[.2,.5,.7],/库覆写/,true],
    ...(compat53?[['Fold source library mesh',[.2,.5,.7],/库覆写/,true]]:[]),
    ['Fold · 链接 Mesh',[.2,.5,.7],/库覆写/,true],
  ]){
    const row=await state(name)
    if(scope)assert.match(row.mesh.knifeFoldedPathBlock,error)
    else assert.equal(row.mesh.knifeFoldedPathBlock,null)
    if(name===(compat53?'Fold · 真实覆写 Object':'Fold · 真实覆写 Mesh'))assert.equal(row.mesh.editable,false)
    await reject(fold(spec(row.mesh,factors),name),error)
  }
  if(compat53)for(const [variant,pattern]of [['shared authored',/非空共享/],['shared partial',/部分/],['shared malformed',/类型、域或长度/],['no UV with shared',/无 UV/]]){
    const name='Fold53 · '+variant,s=await state(name)
    assert.match(s.mesh.knifeFoldedPathBlock,pattern)
    await reject(fold(spec(s.mesh,[.2,.5,.7]),name),pattern)
    assert.equal((await state(name)).revision,init.revision)
  }
  const hidden=await state('Fold · 隐邻点')
  await reject(fold({faces:[1,2],points:[on(hidden.mesh,2,3,.2),on(hidden.mesh,4,5,.5),
    on(hidden.mesh,6,7,.7)]},hidden.mesh.name),/隐藏/)
  const prev=await req('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({
    object:TWO,frame:3,revision:init.revision,sequence:1,
  })})
  const preview=await prev.json();assert.equal(prev.status,200);assert.match(preview.mesh.knifeFoldedPathBlock,/预览/)
  assert.equal((await state(TWO)).mesh.knifeFoldedPathBlock,null)
  if(process.platform!=='win32'&&process.getuid?.()!==0){
    await fs.chmod(data,0o500)
    try{await reject(fold(good),/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)}
    finally{await fs.chmod(data,0o700)}
  }
  const pair=await Promise.all([edit(fold(good)),edit(fold(good))])
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,409])
  const first=await pair.find(r=>r.status===200).json()
  function verify(output,input,expectedDelta,positions){
    const receipt=output.knifeFoldedPathResult
    assert.equal(output.history.at(-1),'有限折面刀切')
    assert.deepEqual(receipt.delta,expectedDelta)
    assert.deepEqual(output.mesh.count,input.count.map((x,i)=>x+expectedDelta[i]))
    assert.deepEqual(output.selected,receipt.edges)
    assert.equal(receipt.edges.length,positions.length-1)
    assert.equal(receipt.vertices.length,positions.length)
    assert.ok(receipt.vertices.every((id,i)=>close(output.mesh.vertices[id],positions[i])))
    for(let i=0;i<receipt.edges.length;i++){
      const ids=receipt.vertices.slice(i,i+2),ed=output.mesh.edges[receipt.edges[i]]
      assert.ok(ids.every(v=>ed.includes(v)))
      assert.equal(receipt.faces[i].length,2)
      assert.ok(receipt.faces[i].every(f=>ids.every(v=>output.mesh.faces[f].includes(v))))
    }
  }
  assert.equal(first.revision,init.revision+1)
  verify(first,init.mesh,[3,5,2],oracle[TWO].positions)
  const afterTwo=await download();assert.notDeepEqual(afterTwo,bytes0)
  const s3=await state(THREE),p3=route(THREE)
  // Reverse route order proves native selection/receipt ordering is not
  // sorted face IDs or blindly borrowed from the source edge index list.
  p3.faces=[...p3.faces].reverse();p3.points=[...p3.points].reverse()
  const r3=await edit(fold(p3,THREE,s3.revision)),three=await r3.json()
  assert.equal(r3.status,200,JSON.stringify(three).slice(0,450))
  verify(three,s3.mesh,[4,7,3],[...oracle[THREE].positions].reverse())
  assert.equal(three.revision,first.revision+1)
  const afterThree=await download()
  const old=await state(COPLANAR)
  const rOld=await edit(legacy({faces:[0,1],points:[on(old.mesh,0,1,.25),on(old.mesh,4,5,.75)]},
    COPLANAR,old.revision)),oldOut=await rOld.json()
  assert.equal(rOld.status,200,JSON.stringify(oldOut).slice(0,450))
  assert.equal(oldOut.history.at(-1),'跨面直线刀切')
  assert.equal(oldOut.selected.length,2);assert.equal(oldOut.knifeFoldedPathResult,undefined)
  assert.deepEqual(oldOut.mesh.count,[9,12,4]);assert.equal(oldOut.revision,three.revision+1)
  const last=await download()
  const delivery=path.join(dir,'reopened');await fs.mkdir(delivery)
  const reopened=path.join(delivery,'archive.blend');await fs.writeFile(reopened,last)
  log=execFileSync(blender,[...args,reopened,'--python',script('folded-reopen.py'),'--',oraclePath],
    {timeout:18000,maxBuffer:512*1024,encoding:'utf8'})
  assert.match(log,/MESH24 HTTP NATIVE REOPEN PASS/)
  assert.deepEqual(await fs.readFile(source),bytesSrc)
  assert.deepEqual(await fs.readFile(library),bytesLib)
  assert.equal((await fileNames()).length,4)
  const undo=await edit(requestFor(COPLANAR,oldOut.revision,'undo',{}))
  const u=await undo.json();assert.equal(undo.status,200);assert.deepEqual(await download(),afterThree)
  const undoFold=await edit(requestFor(THREE,u.revision,'undo',{}))
  const uf=await undoFold.json();assert.equal(undoFold.status,200);assert.deepEqual(await download(),afterTwo)
  const redoFold=await edit(requestFor(THREE,uf.revision,'redo',{}))
  const rf=await redoFold.json();assert.equal(redoFold.status,200);assert.deepEqual(await download(),afterThree)
  const redo=await edit(requestFor(COPLANAR,rf.revision,'redo',{}))
  assert.equal(redo.status,200);assert.deepEqual(await download(),last)
  if(compat53){
    const s=await state('Fold53 · no UV')
    const response=await edit(fold(good,s.mesh.name,s.revision)),result=await response.json()
    assert.equal(response.status,200,JSON.stringify(result));verify(result,s.mesh,[3,5,2],oracle[TWO].positions)
    const bytes=await download();await fs.writeFile(reopened,bytes)
    log=execFileSync(blender,[...args,reopened,'--python',script('folded-reopen.py'),'--',oraclePath],
      {timeout:18000,maxBuffer:512*1024,encoding:'utf8',env:{...process.env,KNIFE_FOLD_NO_UV53:'1'}})
    assert.match(log,/MESH24 HTTP NATIVE REOPEN PASS/)
    const undoNoUv=await edit(requestFor(s.mesh.name,result.revision,'undo',{}));assert.equal(undoNoUv.status,200)
    const ur=await undoNoUv.json();assert.deepEqual(await download(),last)
    const redoNoUv=await edit(requestFor(s.mesh.name,ur.revision,'redo',{}));assert.equal(redoNoUv.status,200)
    assert.deepEqual(await download(),bytes)
  }
})
