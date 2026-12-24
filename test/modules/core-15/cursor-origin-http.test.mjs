import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('./cursor-origin-fixture.py',import.meta.url))
const go=process.env.MODELER_RUN_DRAFT_CURSOR_ORIGIN_RESET==='1'
const identity=Array.from({length:16},(_,i)=>+(i%5===0))
test('CORE15 opt-in native RNA full origin reset, actual editor oracle when poll permits, archived mode/inactive channels/undo', {timeout:360000,skip:!go},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-core15-'))
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const native=(mode,args,files=[])=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...files,'--python',fixture,'--',mode,...args],{encoding:'utf8',timeout:35000,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}})
 let child,closed
 async function stop(){
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 }
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 const fixtures=path.join(tmp,'fixtures');native('create',[fixtures])
 let serial=0
 async function launch(source,enabled=true){
  const archive=path.join(tmp,'archive-'+(++serial)),env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',BLENDER_USER_CONFIG:path.join(tmp,'config')}
  delete env.MODELER_ENABLE_DRAFT_CURSOR_ORIGIN_RESET;if(enabled)env.MODELER_ENABLE_DRAFT_CURSOR_ORIGIN_RESET='1'
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const request=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(25000)})
  const state=async(name='Target')=>(await request('/api/state?object='+encodeURIComponent(name))).json()
  const init=await state(),headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const edit=(revision,data,op='cursor_place',object='Target')=>request('/api/edit',{method:'POST',headers,body:JSON.stringify({op,revision,object,data})})
  return {archive,state,init,down,stamp,edit}
 }
 async function readback(bytes){
  const actual=path.join(tmp,'actual.blend'),out=path.join(tmp,'readback.json');await fs.writeFile(actual,bytes);native('read',[out],[actual]);return JSON.parse(await fs.readFile(out,'utf8'))
 }
 const ids=['XYZ-rotated','XZY-rotated','YXZ-rotated','YZX-rotated','ZXY-rotated','ZYX-rotated','QUATERNION-rotated','AXIS_ANGLE-rotated','XYZ-translated','QUATERNION-noncanonical','AXIS_ANGLE-noncanonical','XYZ-identity']
 const command={target:'ORIGIN_MATRIX'},oraclePath=path.join(tmp,'oracle.json')
 for(const id of ids){
  const source=path.join(fixtures,id+'.blend'),s=await launch(source)
  const before=await s.stamp(),state=s.init,rev=state.revision
  // Oracle starts from exact committed bytes, not a separately assumed fixture.
  const input=path.join(tmp,'input.blend');await fs.writeFile(input,before.bytes)
  native('oracle',[oraclePath],[input]);const oracle=JSON.parse(await fs.readFile(oraclePath,'utf8'))
  t.diagnostic(id+' oracle='+oracle.kind);assert.ok(['VIEW3D_OPERATOR','RNA_SOURCE_EQUIVALENT'].includes(oracle.kind))
  assert.ok(state.cursorOriginReset);assert.equal(state.cursorOriginReset.rotationMode,oracle.before.cursor.mode)
  assert.deepEqual(state.cursorOriginReset.location,oracle.before.cursor.location)
  // JSON.stringify canonicalizes IEEE signed zero; native archive oracle remains exact.
  assert.deepEqual(state.cursorOriginReset.matrix,oracle.before.cursor.matrix.map(v=>v===0?0:v))
  assert.equal(state.cursorOriginReset.needed,id!=='XYZ-identity')
  if(id==='XYZ-identity'){
   assert.equal((await s.edit(rev,command)).status,422);assert.deepEqual(await s.stamp(),before);await stop();continue
  }
  if(id==='XYZ-rotated'){
   assert.equal((await s.edit(rev+1,command)).status,409)
   for(const extra of [{position:[0,0,0]},{rotation:[0,0,0]},{mode:'XYZ'},{confirm:true},{target:['ORIGIN_MATRIX']}])
    assert.equal((await s.edit(rev,{...command,...extra})).status,422)
   assert.deepEqual(await s.stamp(),before)
  }
  const r=await s.edit(rev,command),v=await r.json();assert.equal(r.status,200,id+' '+JSON.stringify(v).slice(0,500))
  assert.equal(v.revision,rev+1);assert.equal(v.cursorOriginReset.needed,false)
  assert.deepEqual(v.cursorOriginReset.matrix,identity);assert.deepEqual(v.transformPivot.cursorWorld,[0,0,0])
  assert.deepEqual(v.objectSelection,state.objectSelection);assert.deepEqual(v.mesh.vertices,state.mesh.vertices)
  assert.deepEqual(v.mesh.faces,state.mesh.faces);assert.equal(v.transformPivot.mode,state.transformPivot.mode)
  const after=await s.stamp(),actual=await readback(after.bytes)
  assert.deepEqual(actual,oracle.after,id+' native .blend reopen mismatch')
  assert.equal((await s.edit(rev+1,command)).status,422);assert.deepEqual(await s.stamp(),after)
  assert.equal((await s.edit(rev+1,{},'undo')).status,200);assert.deepEqual(await s.down(),before.bytes)
  assert.equal((await s.edit(rev+2,{},'redo')).status,200);assert.deepEqual(await s.down(),after.bytes)
  await stop()
 }
 const source=path.join(fixtures,'XYZ-translated.blend'),s=await launch(source,false),old=await s.stamp()
 assert.equal(s.init.cursorOriginReset,undefined)
 assert.equal((await s.edit(s.init.revision,command)).status,422);assert.deepEqual(await s.stamp(),old)
 // Legacy position-only ORIGIN intentionally preserves all rotation fields.
 const r=await s.edit(s.init.revision,{target:'ORIGIN'});assert.equal(r.status,200,await r.clone().text())
 const legacy=await readback(await s.down()),original=await readback(old.bytes)
 assert.deepEqual(legacy.cursor.location,[0,0,0])
 for(const k of ['mode','rotation_euler','rotation_quaternion','rotation_axis_angle'])assert.deepEqual(legacy.cursor[k],original.cursor[k])
})
