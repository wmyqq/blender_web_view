import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('visual-fixture.py',import.meta.url))
const main='MAT05 · 当前原始外壳', peer='MAT05 · 共享网格对象覆色', evalName='MAT05 · 评估网格灰回退'
const compare=(actual,expected)=>assert.ok(actual.length===expected.length&&
  actual.every((x,i)=>Math.abs(x-expected[i])<1e-6),[actual,expected])
const face=(rgb,id)=>rgb.palette[rgb.faceColor[id]]

test('read-only Solid Material payload uses original face IDs, object overrides and aggregate context budget',{timeout:65000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'mat05-snapshot-'))
  const data=path.join(dir,'data'),source=path.join(dir,'visual.blend')
  const lock=path.join(data,'history.json'),blender=process.env.BLENDER_BIN||'blender'
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(dir,{recursive:true,force:true})
  })
  execFileSync(blender,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',
    '--python',fixture,'--',source],{timeout:15000,maxBuffer:512*1024,env:{...process.env,MAT12_BUDGET_FIXTURE:'1'}})
  const sourceBefore=await fs.readFile(source)
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:data,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')},
    stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let stdout='',stderr=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+stderr)),24000)
    proc.stdout.on('data',buf=>{
      stdout=(stdout+buf).slice(-8192)
      const resolved=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(resolved){clearTimeout(timer);resolve(resolved[1])}
    })
    proc.stderr.on('data',buf=>{stderr=(stderr+buf).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('unexpected process exit '+code+': '+stderr))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(12000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(object){
    const r=await request('/api/state'+(object?'?object='+encodeURIComponent(object):''))
    const row=await r.json()
    assert.equal(r.status,200,JSON.stringify(row).slice(0,350))
    if(object)assert.equal(row.mesh.name,object)
    return row
  }
  async function archive(){
    const r=await request('/api/download');assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(),bytes=await archive(),journal=await fs.readFile(lock)
  const a=init.mesh
  assert.equal(a.name,main)
  const scope=a.materialColors
  assert.deepEqual(Object.keys(scope).sort(),['block','faceColor','palette'])
  assert.equal(scope.block,null)
  assert.equal(scope.faceColor.length,a.faces.length)
  assert.equal(a.faces.length,24)
  assert.equal(a.materialSlotInfo.slots[2].material,null,'MAT01 current slot remains empty')
  compare(face(scope,0),[.055,.09,.14])
  compare(face(scope,1),[.63,.37,.13])
  compare(face(scope,2),[.8,.8,.8],'raw out-of-range fallback')
  compare(face(scope,13),[.05,.59,.67],'solid color fallback visible even though MAT01 empty')
  assert.ok(a.tri.every(tri=>Number.isSafeInteger(tri[3])&&tri[3]>=0&&tri[3]<scope.faceColor.length))
  const context=name=>init.context.find(o=>o.name===name)
  const sourcePeer=context(peer)
  assert.equal(sourcePeer.surfaceSource,'ORIGINAL')
  compare(face(sourcePeer.materialColors,1),[.85,.145,.06])
  assert.ok(sourcePeer.tri.every(tri=>Number.isSafeInteger(tri[3])&&tri[3]>=0&&
    tri[3]<sourcePeer.materialColors.faceColor.length))
  const contextEval=context(evalName)
  assert.equal(contextEval.surfaceSource,'EVALUATED')
  assert.ok(contextEval.faces.length>a.faces.length)
  assert.equal(contextEval.materialColors.surfaceSource,'EVALUATED')
  assert.equal(contextEval.materialColors.faceColor.length,contextEval.faces.length)
  compare(face(contextEval.materialColors,1),[.63,.37,.13])
  for(const name of ['MAT12 · 1 slots112','MAT12 · 2 slots112','MAT12 · 4 slots2 仍着色']){
    const entry=context(name);assert.equal(entry.surfaceSource,'ORIGINAL')
    compare(face(entry.materialColors,1),[.63,.37,.13])
  }
  const blocked=context('MAT12 · 3 slots40 灰回退')
  assert.equal(blocked.surfaceSource,'ORIGINAL')
  assert.equal(blocked.faces.length,2,'over-budget color does not omit base grid')
  assert.equal(Object.hasOwn(blocked,'materialColors'),false)
  assert.ok(!context('MAT12 · 隐藏'))
  const swap=await state(peer)
  compare(face(swap.mesh.materialColors,1),[.85,.145,.06])
  compare(face(swap.context.find(o=>o.name===main).materialColors,1),[.63,.37,.13])
  compare(face((await state(main)).mesh.materialColors,1),[.63,.37,.13])
  const ev=(await state(evalName)).mesh
  assert.ok(ev.evaluated?.tri.length>ev.tri.length)
  assert.equal(ev.evaluated.materialColors.surfaceSource,'EVALUATED')
  assert.equal(ev.evaluated.materialColors.faceColor.length,ev.evaluated.faces.length)
  assert.equal(ev.materialColors.faceColor.length,ev.faces.length)
  const reply=await request('/api/preview-frame',{method:'POST',headers:{Origin:origin,'x-modeler-token':init.token,
    'Content-Type':'application/json'},body:JSON.stringify({object:evalName,frame:3,sequence:1,revision:init.revision})})
  const preview=await reply.json();assert.equal(reply.status,200,JSON.stringify(preview).slice(0,350))
  assert.equal(preview.mesh.name,evalName)
  assert.deepEqual(preview.mesh.materialColors,{palette:[],faceColor:[],block:'预览帧不读取原始面的材质显示色'})
  assert.ok(preview.context.filter(o=>o.kind==='MESH').every(o=>o.surfaceSource==='EVALUATED'&&
    !Object.hasOwn(o,'materialColors')))
  const current=await state(main)
  assert.deepEqual(current.mesh.materialColors,scope)
  assert.deepEqual(current.objectSelection,init.objectSelection)
  assert.equal(current.revision,init.revision)
  assert.deepEqual(await fs.readFile(lock),journal)
  assert.deepEqual(await archive(),bytes)
  assert.deepEqual(await fs.readFile(source),sourceBefore)
  const delivery=path.join(dir,'archive-native.blend')
  await fs.writeFile(delivery,bytes)
  const proof=execFileSync(blender,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',delivery,
    '--python-expr',[
      'import bpy,math',
      'a=bpy.data.objects.get('+JSON.stringify(main)+')',
      'b=bpy.data.objects.get('+JSON.stringify(peer)+')',
      'e=bpy.data.objects.get('+JSON.stringify(evalName)+')',
      'assert a.data==b.data and len(a.data.polygons)==24 and len(e.modifiers)==1',
      'assert a.material_slots[1].link=="DATA" and b.material_slots[1].link=="OBJECT"',
      'assert math.isclose(a.material_slots[1].material.diffuse_color[0],.63,abs_tol=1e-6)',
      'assert math.isclose(b.material_slots[1].material.diffuse_color[0],.85,abs_tol=1e-6)',
      'assert bpy.context.view_layer.objects.active==a and a.select_get() and not b.select_get()',
      'print("MAT12_ARCHIVE_NATIVE_PASS")',
    ].join(';')],{timeout:15000,encoding:'utf8',maxBuffer:512*1024})
  assert.match(proof,/MAT12_ARCHIVE_NATIVE_PASS/)
})
