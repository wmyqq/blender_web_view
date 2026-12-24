import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {collapseEligibility,collapsePreviewCommand,validCollapsePreview,collapseCommand,cancelCollapseCommand,validCollapseReceipt} from '../../../src/modules/mesh-43/collapse-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('collapse-fixture.py',import.meta.url))
// Real native oracle + HTTP test, always discovered and never opt-in skipped.
test('native Collapse independent connected paths, read-only preview, exact server proof, rollback and archive oracle',{timeout:240000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh43-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),out=path.join(temp,'result.blend'),oraclePath=path.join(temp,'oracle.json')
 const bin=process.env.BLENDER_BIN||'blender'
 const native=(mode,args,blend=[])=>execFileSync(bin,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
   {encoding:'utf8',timeout:35000})
 native('create',[source]);native('oracle',[oraclePath],[source])
 const original=await fs.readFile(source),oracle=JSON.parse(await fs.readFile(oraclePath,'utf8'))
 // Omit the kill switch entirely for the primary server: verify release
 // default behavior even if the caller has set the opt-out in its environment.
 const stops=[]
 async function launch(dataDir,disabled=false){
  const env={...process.env,MODELER_DATA:dataDir,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0'}
  delete env.MODELER_DISABLE_COLLAPSE
  delete env.MODELER_ENABLE_DRAFT_COLLAPSE
  if(disabled)env.MODELER_DISABLE_COLLAPSE='1'
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
  const closed=new Promise(resolve=>child.once('close',resolve))
  const stop=async()=>{child.kill();await closed}
  // A failed startup must also release its child.
  stops.push(stop)
  const origin=await new Promise((resolve,reject)=>{
   let out='',err='';const timer=setTimeout(()=>reject(Error(err)),32000)
   child.stdout.on('data',b=>{out+=b;const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>err+=b);child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})
  })
  return {origin,stop}
 }
 t.after(async()=>{for(const stop of stops)await stop();await fs.rm(temp,{recursive:true,force:true})})
 const primary=await launch(archive),origin=primary.origin
 const req=(p,opt={})=>fetch(origin+p,opt)
 const state=async name=>await(await req('/api/state?object='+encodeURIComponent(name))).json()
 const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
 const initial=await state('Independent Wires'),base={mode:'v',ids:[0,1,2,3,4]}
 assert.equal(initial.collapseWireEnabled,true);assert.equal(initial.mesh.collapseWireBlock,null);assert.deepEqual(initial.mesh.count,[8,4,0])
 let revision=initial.revision,sequence=0
 const headers={Origin:origin,'x-modeler-token':initial.token,'Content-Type':'application/json'}
 const post=(object,data,rev=revision,op='collapse_wire',h=headers)=>req('/api/edit',{method:'POST',headers:h,body:JSON.stringify({op,object,revision:rev,data})})
 const preview=(object,data,rev=revision,h=headers)=>req('/api/preview-collapse',{method:'POST',headers:h,body:JSON.stringify({object,revision:rev,sequence:++sequence,collapse:data})})
 const bytes=[await down()]
 async function unchanged(expected=bytes.at(-1),object='Independent Wires'){
  assert.deepEqual(await down(),expected);assert.equal((await state(object)).revision,revision)
 }
 let r=await preview('Independent Wires',base,revision-1);assert.equal(r.status,409)
 r=await preview('Independent Wires',base,revision,{...headers,Origin:'http://example.invalid'});assert.equal(r.status,403)
 await unchanged()
 for(const [object,data] of [
   ['Independent Wires',{...base,ids:[0,1]}],['Independent Wires',{...base,ids:[0,1,2,7]}],
   ['Independent Wires',{...base,ids:[0,0]}],['Independent Wires',{...base,ids:[-1,2]}],['Independent Wires',{...base,ids:[0,true]}],
   ['Independent Wires',{...base,mode:'e'}],['Independent Wires',{...base,kind:'CENTER'}],
   ['Branch',{mode:'v',ids:[0,1,2,3]}],['Loop',{mode:'v',ids:[0,1,2]}],['Overlapping Boxes',{mode:'v',ids:[0,1,2,3]}],
   ['Faced Triangle',{mode:'v',ids:[0,1,2]}],['Hidden',base],['Marked',base],['Attribute',base],
   ['Vertex Group',base],['Material',base],['Modifier',base]
 ]){
  r=await preview(object,data);assert.equal(r.status,422,object+': '+await r.text())
  assert.notEqual((await state(object)).mesh?.name,undefined)
  await unchanged()
 }
 // Preview without explicit confirmation must not mutate the journal.
 r=await post('Independent Wires',base);assert.equal(r.status,422);await unchanged()
 r=await post('Independent Wires',{...base,kind:'COLLAPSE'},revision,'merge_target');assert.equal(r.status,422);await unchanged()
 const cases=[['Independent Wires',base,[5,1,0]],['Single Transformed Path',{mode:'v',ids:[0,1,2]},[6,2,0]]]
 for(let i=0;i<cases.length;i++){
  const [name,data,count]=cases[i],s=await state(name);assert.equal(s.mesh.collapseWireBlock,null)
  const live={enabled:true,mesh:s.mesh,object:name,mode:'v',ids:[...data.ids].reverse(),revision,epoch:1,workspace:'layout',generation:1}
  const scope=collapseEligibility(live);assert.ok(scope)
  const want=oracle.states[i].objects[name],coordSort=a=>a.map(v=>JSON.stringify(v)).sort()
  const snapshotCoord=a=>a.map(v=>v.map(x=>Number(x.toFixed(7))))
  async function issue(){
   const seq=++sequence,packet=collapsePreviewCommand(scope,live,seq)
   const response=await req('/api/preview-collapse',{method:'POST',headers,body:JSON.stringify(packet)})
   const pv=await response.json();assert.equal(response.status,200,JSON.stringify(pv));assert.ok(validCollapsePreview(pv,scope,seq))
   await unchanged(bytes.at(-1),name)
   assert.deepEqual(coordSort(pv.components.map(c=>c.co)),coordSort(want.selected))
   assert.equal(pv.components.length,i===0?2:1)
   assert.equal(collapseCommand(scope,live,pv,seq,false),null)
   const command=collapseCommand(scope,live,pv,seq,true);assert.ok(command)
   return {pv,seq,command}
  }
  const otherName='Attribute' // distinct from cache/target on both cases
  const probeBefore=await state(otherName) // different name forces native RPC instead of same-name cache
  let current=await issue()
  const probeAfter=await state(otherName) // context switch retires proof; native state unchanged
  assert.deepEqual(probeAfter,probeBefore)
  r=await post(name,current.command.data);assert.equal(r.status,422,await r.text());await unchanged(bytes.at(-1),name)
  current=await issue()
  const wrong=structuredClone(current.command.data);wrong.preview[0].co[0]+=1e-6
  r=await post(name,wrong);assert.equal(r.status,422,await r.text());await unchanged(bytes.at(-1),name)
  r=await post(name,current.command.data);assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  current=await issue()
  r=await post(name,{...current.command.data,proof:'0'.repeat(64)});assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  current=await issue()
  r=await post(name,current.command.data,revision-1);assert.equal(r.status,409);await unchanged(bytes.at(-1),name)
  current=await issue()
  r=await post(name,{...current.command.data,confirm:false});assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  current=await issue()
  const cancel=cancelCollapseCommand(scope,current.pv,current.seq)
  r=await req('/api/cancel-collapse',{method:'POST',headers,body:JSON.stringify(cancel)});assert.deepEqual(await r.json(),{cancelled:true,revision})
  r=await post(name,current.command.data);assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  current=await issue()
  // The server binds the proof to the native result exactly. Another preview
  // retires it, even on the same revision and same geometry.
  const oldProof=current;current=await issue()
  r=await post(name,oldProof.command.data);assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  current=await issue()
  const {pv,seq}=current
  r=await post(name,current.command.data);const result=await r.json()
  assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision)
  assert.deepEqual(result.mesh.count,count);assert.ok(validCollapseReceipt(result,scope,pv,seq))
  assert.deepEqual(coordSort(result.mesh.vertices),coordSort(snapshotCoord(want.vertices)))
  assert.deepEqual(coordSort(result.selected.map(k=>result.mesh.vertices[k])),coordSort(snapshotCoord(want.selected)))
  bytes.push(await down())
  r=await post(name,current.command.data);assert.equal(r.status,422);await unchanged(bytes.at(-1),name)
  await fs.writeFile(out,bytes.at(-1));assert.match(native('check',[oraclePath,String(i)],[out]),/MESH43_NATIVE_ORACLE_ARCHIVE_PASS/)
  if(i===0){
   r=await post(name,{},revision,'undo');assert.equal(r.status,200);revision++;await unchanged(bytes.at(-2),name)
   // Geometry and archive entry reverted, but previous preview is not re-usable.
   r=await post(name,current.command.data);assert.equal(r.status,422);await unchanged(bytes.at(-2),name)
   r=await post(name,{},revision,'redo');assert.equal(r.status,200);revision++;await unchanged(bytes.at(-1),name)
  }
 }
 for(let i=bytes.length-2;i>=0;i--){
  r=await post('Independent Wires',{},revision,'undo');assert.equal(r.status,200,await r.text());revision++;await unchanged(bytes[i])
 }
 for(let i=1;i<bytes.length;i++){
  r=await post('Independent Wires',{},revision,'redo');assert.equal(r.status,200,await r.text());revision++;await unchanged(bytes[i])
 }
 assert.deepEqual(await fs.readFile(source),original)
 await primary.stop()
 // Meaningful fail-closed exercise: a separate archive and real server with
 // explicit opt-out, the SAME eligible wire mesh and authenticated requests.
 // No second Blender worker runs concurrently with the primary server here.
 await t.test('explicit opt-out refuses preview, confirm and cancel without writing to .blend or journal',async()=>{
  const disabledDir=path.join(temp,'disabled-archive'),disabled=await launch(disabledDir,true)
  const get=async route=>fetch(disabled.origin+route)
  const read=async()=>await(await get('/api/state?object='+encodeURIComponent('Independent Wires'))).json()
  const input=await read(),oldBytes=Buffer.from(await(await get('/api/download')).arrayBuffer()),oldJournal=await fs.readFile(path.join(disabledDir,'history.json'))
  assert.equal(input.collapseWireEnabled,false);assert.equal(input.mesh.collapseWireBlock,null)
  assert.deepEqual(input.mesh.count,[8,4,0])
  const disabledHeaders={Origin:disabled.origin,'x-modeler-token':input.token,'Content-Type':'application/json'}
  const object='Independent Wires',revision=input.revision,sequence=1,proof='a'.repeat(64)
  const checked=async(route,body)=>{
   const response=await fetch(disabled.origin+route,{method:'POST',headers:disabledHeaders,body:JSON.stringify(body)})
   assert.equal(response.status,422);assert.match(await response.text(),/塌陷已禁用/)
   assert.equal((await read()).revision,revision)
   assert.deepEqual(Buffer.from(await(await get('/api/download')).arrayBuffer()),oldBytes)
   assert.deepEqual(await fs.readFile(path.join(disabledDir,'history.json')),oldJournal)
  }
  await checked('/api/preview-collapse',{object,revision,sequence,collapse:base})
  await checked('/api/edit',{op:'collapse_wire',object,revision,data:{...base,confirm:true,sequence,proof,
    preview:[{source:[0,1,2],co:[1.967283571,0,0]},{source:[3,4],co:[14.299999714,2.3,0]}]}})
  await checked('/api/cancel-collapse',{object,revision,sequence,proof})
  await disabled.stop()
 })
 assert.deepEqual(await fs.readFile(source),original)
})
