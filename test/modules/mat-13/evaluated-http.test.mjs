import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))
const colors={
  B:[0,0,1],G:[0,1,0],C:[0,1,1],Y:[1,1,0],R:[1,0,0],
}
const known=[
  ['01 MIRROR','BGBG'],
  ['02 ARRAY','BGBG'],
  ['03 SUBSURF','BBBBGGGG'],
  ['04 BEVEL',null],
]
function rgb(init,i){
  return init.palette[init.faceColor[i]]
}
function exact(row,expected){
  assert.equal(row.surfaceSource,'EVALUATED')
  const data=row.materialColors
  assert.equal(data.surfaceSource,'EVALUATED')
  assert.equal(data.block,null)
  assert.equal(data.faceColor.length,row.faces.length)
  assert.ok(row.tri.every(t=>t[3]>=0&&t[3]<row.faces.length))
  if(expected) {
    assert.deepEqual(data.faceColor.map((_,i)=>rgb(data,i)),Array.from(expected,c=>colors[c]))
  } else {
    assert.equal(data.faceColor.length,54)
    const keys=data.faceColor.map((_,i)=>rgb(data,i).join(','))
    assert.equal(keys.filter(k=>k===colors.B.join(',')).length,6)
    assert.equal(keys.filter(k=>k===colors.C.join(',')).length,48)
  }
}

test('evaluated Solid Material RGB follows same native displayed mesh for classic stack; nodes/preview not promoted',
  {timeout:65000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'mat13-state-'))
  const archiveDir=path.join(temp,'data'),source=path.join(temp,'fixture.blend')
  const journalFile=path.join(archiveDir,'history.json'),blender=process.env.BLENDER_BIN||'blender'
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(temp,{recursive:true,force:true})
  })
  const probe=execFileSync(blender,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',
    '--python',fixture,'--',source],{timeout:15000,maxBuffer:512*1024,encoding:'utf8',
    env:{...process.env,MAT13_RENDER:'0'}})
  assert.match(probe,/INSTANCES \[\('08 GN INSTANCE', 'MESH'\)/)
  const sourceBefore=await fs.readFile(source)
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archiveDir,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(temp,'xdg')},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let stdout='',stderr=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+stderr)),24000)
    proc.stdout.on('data',buf=>{
      stdout=(stdout+buf).slice(-8192)
      const m=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',buf=>{stderr=(stderr+buf).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+stderr))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(12000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(object){
    const r=await request('/api/state?object='+encodeURIComponent(object)), body=await r.json()
    assert.equal(r.status,200,JSON.stringify(body).slice(0,350))
    assert.equal(body.mesh.name,object)
    return body
  }
  async function download(){
    const r=await request('/api/download');assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const init=await state('00 RAW'),before=await download(),journal=await fs.readFile(journalFile)
  for(const [n,code] of known){
    exact(init.context.find(o=>o.name===n),code)
    const audit=await state(n), ev=audit.mesh.evaluated
    exact(ev,code)
    assert.equal(audit.mesh.materialColors.surfaceSource,undefined)
    assert.equal(audit.mesh.materialColors.faceColor.length,audit.mesh.faces.length)
    assert.equal(audit.revision,init.revision)
  }
  for(const name of ['05 GN SET','06 GN REORDER','07 GN SET REORDER','08 GN INSTANCE']){
    const entry=init.context.find(o=>o.name===name)
    assert.equal(entry.surfaceSource,'ORIGINAL')
    assert.equal(entry.faces.length,2)
    assert.equal(Object.hasOwn(entry,'materialColors'),false)
    const audit=await state(name)
    assert.equal(audit.mesh.evaluated,null)
    assert.equal(audit.mesh.materialColors.block,'不能确定实例的显示材质，保持灰色')
  }
  const r=await request('/api/preview-frame',{method:'POST',headers:{Origin:origin,'x-modeler-token':init.token,
    'Content-Type':'application/json'},body:JSON.stringify({object:'04 BEVEL',frame:3,sequence:1,revision:init.revision})})
  const preview=await r.json()
  assert.equal(r.status,200,JSON.stringify(preview).slice(0,350))
  assert.equal(preview.mesh.materialColors.palette.length,0)
  assert.equal(preview.mesh.evaluated,null)
  assert.ok(preview.context.filter(o=>o.kind==='MESH').every(o=>!Object.hasOwn(o,'materialColors')))
  const final=await state('00 RAW')
  assert.equal(final.revision,init.revision)
  assert.deepEqual(final.objectSelection,init.objectSelection)
  assert.deepEqual(final.context,init.context)
  assert.deepEqual(await fs.readFile(journalFile),journal)
  assert.deepEqual(await download(),before)
  assert.deepEqual(await fs.readFile(source),sourceBefore)
  const re=path.join(temp,'native-check.blend')
  await fs.writeFile(re,before)
  const readback=execFileSync(blender,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',re,
    '--python-expr',[
      'import bpy', 'ob=bpy.data.objects["04 BEVEL"]',
      'assert len(ob.data.polygons)==6 and len(ob.modifiers)==1',
      'assert ob.material_slots[2].link=="OBJECT" and ob.material_slots[2].material.name=="C CYAN"',
      'dg=bpy.context.evaluated_depsgraph_get()', 'eob=ob.evaluated_get(dg)',
      'assert len(eob.data.polygons)==54 and len([p for p in eob.data.polygons if p.material_index==2])==48',
      'print("MAT13_NATIVE_REOPEN_PASS")',
    ].join(';')],{timeout:15000,encoding:'utf8',maxBuffer:512*1024})
  assert.match(readback,/MAT13_NATIVE_REOPEN_PASS/)
})
