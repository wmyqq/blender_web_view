// UNRUN opt-in cross-feature witness. It is deliberately not part of the
// existing production CORE14 or MAT17 test gates until native refusal repairs
// are independently proved. No UI activation or orphan purge.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const TARGET='ExclusiveDonation',TARGET_MESH='DonationCage',DEST='IndependentDestination',DEST_MESH='DestinationCage'
const CONTROL='UnrelatedControl',MAT='CORE14 Reusable Material',OTHER='CORE14 Existing Destination Material'
const CONTROL_MAT='CORE14 Unrelated Control Material'
const PRESERVE='delete_mesh_object_preserve_material',BIND='material_slot_bind',POLICY='PRESERVE_FAKE_USER'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('native-rebind-fixture.py',import.meta.url))
const generalOracle=fileURLToPath(new URL('native-oracle.py',import.meta.url))
const generalCompare=fileURLToPath(new URL('oracle-compare.py',import.meta.url))
const opted=process.env.MODELER_RUN_DRAFT_CORE14_MAT17_CROSS==='1'
const rawBin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(rawBin)?path.resolve(rawBin):rawBin

const dropSha=value=>{const {source_sha256,...rest}=value;return rest}
const named=(signature,name)=>signature.materials.find(m=>m.id[0]===name)
const materialId=[MAT,null,false]
const expectedSelections={active:DEST,selected:[CONTROL,DEST].sort()}
function inspectLifetime(w,{initial=false,bound=false}={}){
 assert.deepEqual(w.lifetime,{name:MAT,type:'Material',fakeUser:!initial,users:bound?2:1,extraUser:false,
  owners:initial?[['Mesh',TARGET_MESH,1]]:bound?[['Mesh',DEST_MESH,1]]:[],
  materialNames:[MAT,OTHER,CONTROL_MAT].sort(),destinationUses:bound?1:0,
  destinationObjectDirectUses:0,sourceObjectExists:initial,sourceMeshExists:initial})
 const material=named(w.signature,MAT),other=named(w.signature,OTHER),control=named(w.signature,CONTROL_MAT)
 assert.deepEqual(material.id,materialId);assert.equal(material.fake,!initial)
 assert.equal(material.users,bound?2:1);assert.equal(other.fake,true);assert.equal(control.fake,false)
 assert.equal(w.signature.objects[DEST].activeIndex,1)
 assert.deepEqual(w.signature.objects[DEST].slots[1],[1,'DATA',bound?materialId:null])
 assert.deepEqual(w.signature.objects[DEST].data[1],bound?materialId:null)
 assert.deepEqual(w.signature.objects[DEST].raw,[0,1])
}

test('DRAFT cross-feature: explicit exclusive deletion preserves a reusable Fake User Material; MAT17 fills one existing empty DATA slot; real independent .blend/undo checkpoints',{
 timeout:240000,skip:!opted
},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'core14-mat17-cross-'))
 const source=path.join(tmp,'source.blend'),archive=path.join(tmp,'archive')
 const env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 const native=(script,args,blend=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',
  ...blend,'--python',script,'--',...args],{timeout:35000,encoding:'utf8',env,maxBuffer:4*1024*1024})
 const pathFor=name=>path.join(tmp,name)
 const inspect=async(file,label)=>{
  const out=pathFor(label+'-mat17.json');native(fixture,['inspect',out],[file])
  return JSON.parse(await fs.readFile(out,'utf8'))
 }
 const inspectGeneral=async(file,label)=>{
  const out=pathFor(label+'-native.json');native(generalOracle,['inspect',out,TARGET,MAT],[file])
  return {out,value:JSON.parse(await fs.readFile(out,'utf8'))}
 }
 let child,closed
 t.after(async()=>{
  if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(tmp,{recursive:true,force:true})
 })
 native(fixture,['create',source])
 const sourceBytes=await fs.readFile(source)
 const sourceNative=await inspect(source,'source');inspectLifetime(sourceNative,{initial:true})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
  PORT:'0',BLENDER_BIN:blender,MODELER_ENABLE_DRAFT_MATERIAL_PRESERVE:'1',MODELER_DISABLE_OBJECT_DELETE:''},
  stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,options={})=>fetch(origin+url,{...options,headers:{...options.headers,Connection:'close'},signal:AbortSignal.timeout(30000)})
 const json=async(url,options={},status=200)=>{
  const r=await request(url,options),v=await r.json()
  assert.equal(r.status,status,JSON.stringify({url,v}).slice(0,1000));return v
 }
 const state=object=>json('/api/state'+(object?'?object='+encodeURIComponent(object):''))
 const initial=await state(DEST),auth={'X-Modeler-Token':initial.token},headers={...auth,Origin:origin,'Content-Type':'application/json'}
 const post=(url,body,status=200)=>json(url,{method:'POST',headers,body:JSON.stringify(body)},status)
 const edit=(op,object,data,revision,status=200)=>post('/api/edit',{op,object,data,revision},status)
 const download=async()=>{const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())}
 const snapshot=async()=>{
  const s=await state()
  return {revision:s.revision,cursor:s.cursor,history:s.history,bytes:await download(),
   record:await fs.readFile(path.join(archive,'history.json')),
   files:(await fs.readdir(archive)).filter(n=>n.endsWith('.blend')).sort()}
 }
 const saveCopy=async(label,bytes)=>{const p=pathFor(label+'.blend');await fs.writeFile(p,bytes);return p}
 const catalog=(revision,q=MAT,status=200)=>json('/api/material-library-bind?'+new URLSearchParams({
  object:DEST,revision:String(revision),q}),{headers:auth},status)
 const start=await snapshot();assert.equal(start.revision,0);assert.equal(start.cursor,0)
 assert.deepEqual(initial.objectSelection,expectedSelections)
 assert.equal(initial.mesh.name,DEST);assert.equal(initial.mesh.materialSlotBindBlock,null)
 assert.equal(initial.materialPreserveEnabled,true) // explicit development gate
 const originalFile=await saveCopy('initial-archive',start.bytes)
 const original=await inspect(originalFile,'initial-archive');inspectLifetime(original,{initial:true})
 assert.deepEqual(dropSha(original),dropSha(sourceNative))
 const originalGeneral=await inspectGeneral(originalFile,'initial-archive')
 // Existing ordinary CORE13 must still refuse this material-bearing target.
 await edit('delete_mesh_object',TARGET,{mode:'OBJECT',selected:[TARGET],confirm:true},0,422)
 assert.deepEqual(await snapshot(),start)
 const pre=await post('/api/preflight-material-preserve-delete',{object:TARGET,revision:0,sequence:1,
  selection:{mode:'OBJECT',selected:[TARGET]}})
 assert.deepEqual(pre.material,{name:MAT,users:1,fakeUser:false,realUsers:1,disposition:POLICY})
 assert.deepEqual(pre.nativeSelection,expectedSelections);assert.equal(pre.expectedMesh,DEST)
 assert.match(pre.proof,/^[0-9a-f]{64}$/);assert.deepEqual(await snapshot(),start)
 const deletion=await edit(PRESERVE,TARGET,{mode:'OBJECT',selected:[TARGET],confirm:true,
  material:MAT,materialDisposition:POLICY,sequence:1,proof:pre.proof},0)
 assert.equal(deletion.revision,1);assert.equal(deletion.cursor,1)
 assert.deepEqual(deletion.objectDeletion.material,{name:MAT,disposition:POLICY,fakeUser:true,
  retainedNow:true,realUsers:0,persistent:true})
 assert.deepEqual(deletion.objectSelection,expectedSelections);assert.equal(deletion.mesh.name,DEST)
 assert.ok(!deletion.objects.some(o=>o.name===TARGET))
 const deleted=await snapshot();assert.equal(deleted.revision,1);assert.equal(deleted.history.length,start.history.length+1)
 const deletedFile=await saveCopy('preserve-archive',deleted.bytes)
 const afterDelete=await inspect(deletedFile,'preserve-archive')
 inspectLifetime(afterDelete)
 // Full existing MAT17 independent mesh signature + shader description.
 // Only the donor object disappears; its Material lifetime changes, not its
 // node tree, params, or unrelated Material users/fake flags.
 const wantedDelete=structuredClone(original.signature)
 delete wantedDelete.objects[TARGET]
 named(wantedDelete,MAT).fake=true
 assert.deepEqual(afterDelete.signature,wantedDelete)
 assert.deepEqual(afterDelete.weakReferences,original.weakReferences)
 const firstDeleteGeneral=await inspectGeneral(deletedFile,'preserve-archive')
 const secondDeleteFile=pathFor('preserve-disposable-resave.blend')
 native(generalOracle,['resave',secondDeleteFile],[deletedFile])
 const secondDelete=await inspect(secondDeleteFile,'preserve-disposable-resave');inspectLifetime(secondDelete)
 assert.deepEqual(secondDelete.signature,afterDelete.signature)
 assert.deepEqual(secondDelete.weakReferences,afterDelete.weakReferences)
 const secondDeleteGeneral=await inspectGeneral(secondDeleteFile,'preserve-disposable-resave')
 t.diagnostic(execFileSync('python3',[generalCompare,'preserve',originalGeneral.out,firstDeleteGeneral.out,secondDeleteGeneral.out],
  {encoding:'utf8',timeout:10000}).trim())
 // The independent native resave never changes which production archive is
 // current; only after this certified fake-only state do we bind using MAT17.
 assert.deepEqual(await snapshot(),deleted)
 const entries=await catalog(1)
 assert.equal(entries.block,null);assert.deepEqual(entries.materials,[{name:MAT}]);assert.equal(entries.revision,1)
 const prior=(await state(DEST)).mesh
 assert.equal(prior.materialSlotBindBlock,null)
 assert.equal(prior.materialSlotInfo.activeIndex,1)
 assert.equal(prior.materialSlotInfo.slots.length,2)
 assert.deepEqual(prior.materialSlotInfo.slots[1],{index:1,link:'DATA',dataMaterialName:null,material:null})
 const bindCommand={index:1,fromCount:2,name:MAT}
 await catalog(0,MAT,409)
 await edit(BIND,DEST,bindCommand,0,409)
 await edit(BIND,DEST,{...bindCommand,index:0},1,422)
 await edit(BIND,DEST,{...bindCommand,name:MAT+'不存在'},1,422)
 assert.deepEqual(await snapshot(),deleted)
 // Separate stock native RNA oracle on the real first production download:
 // prove exact same pointer + node tree + fake flag, not clone, before save.
 const nativeBoundFile=pathFor('native-binding-oracle.blend')
 native(fixture,['bind-oracle',nativeBoundFile],[deletedFile])
 const expectedBoundNative=await inspect(nativeBoundFile,'binding-oracle')
 inspectLifetime(expectedBoundNative,{bound:true})
 const expectedBoundGeneral=await inspectGeneral(nativeBoundFile,'binding-oracle')
 const boundReply=await edit(BIND,DEST,bindCommand,1)
 assert.equal(boundReply.revision,2);assert.equal(boundReply.cursor,2)
 assert.deepEqual(boundReply.materialSlotBind,{index:1,name:MAT})
 assert.deepEqual(boundReply.objectSelection,expectedSelections)
 assert.equal(boundReply.mesh.name,DEST)
 assert.equal(boundReply.mesh.materialSlotInfo.slots.length,2)
 assert.equal(boundReply.mesh.materialSlotInfo.activeIndex,1)
 assert.equal(boundReply.mesh.materialSlotInfo.slots[1].material.name,MAT)
 assert.equal(boundReply.mesh.materialSlotInfo.slots[1].dataMaterialName,MAT)
 assert.equal(boundReply.mesh.materialSlotInfo.slots[1].link,'DATA')
 assert.ok(boundReply.mesh.materialSlotBindBlock)
 const bound=await snapshot();assert.equal(bound.revision,2);assert.equal(bound.history.length,deleted.history.length+1)
 const boundFile=await saveCopy('bound-archive',bound.bytes)
 const afterBind=await inspect(boundFile,'bound-archive')
 inspectLifetime(afterBind,{bound:true})
 const wantedBind=structuredClone(afterDelete.signature)
 wantedBind.objects[DEST].slots[1]=[1,'DATA',materialId]
 wantedBind.objects[DEST].data[1]=materialId
 named(wantedBind,MAT).users=2
 assert.deepEqual(afterBind.signature,wantedBind)
 assert.deepEqual(afterBind.weakReferences,afterDelete.weakReferences)
 assert.deepEqual(dropSha(afterBind),dropSha(expectedBoundNative))
 const actualBoundGeneral=await inspectGeneral(boundFile,'bound-archive')
 assert.deepEqual(dropSha(actualBoundGeneral.value),dropSha(expectedBoundGeneral.value))
 const boundResaveFile=pathFor('bound-disposable-resave.blend')
 native(generalOracle,['resave',boundResaveFile],[boundFile])
 const boundResave=await inspect(boundResaveFile,'bound-disposable-resave');inspectLifetime(boundResave,{bound:true})
 assert.deepEqual(dropSha(boundResave),dropSha(afterBind))
 const boundResaveGeneral=await inspectGeneral(boundResaveFile,'bound-disposable-resave')
 assert.deepEqual(dropSha(boundResaveGeneral.value),dropSha(actualBoundGeneral.value))
 assert.deepEqual(await snapshot(),bound)
 // Independent transactions: undo bind returns exact fake-only archive,
 // undo explicit deletion restores original object and false Fake User.
 let r=await edit('undo',DEST,{},2);assert.equal(r.revision,3);assert.equal(r.cursor,1)
 const undoBind=await download();assert.deepEqual(undoBind,deleted.bytes)
 const undoBindFile=await saveCopy('undo-bind',undoBind)
 assert.deepEqual(dropSha(await inspect(undoBindFile,'undo-bind')),dropSha(afterDelete))
 r=await edit('undo',DEST,{},3);assert.equal(r.revision,4);assert.equal(r.cursor,0)
 const undoDelete=await download();assert.deepEqual(undoDelete,start.bytes)
 const undoDeleteFile=await saveCopy('undo-delete',undoDelete)
 const restored=await inspect(undoDeleteFile,'undo-delete');inspectLifetime(restored,{initial:true})
 assert.deepEqual(dropSha(restored),dropSha(original))
 r=await edit('redo',DEST,{},4);assert.equal(r.revision,5);assert.equal(r.cursor,1);assert.deepEqual(await download(),deleted.bytes)
 r=await edit('redo',DEST,{},5);assert.equal(r.revision,6);assert.equal(r.cursor,2);assert.deepEqual(await download(),bound.bytes)
 assert.deepEqual(await fs.readFile(source),sourceBytes)
})
