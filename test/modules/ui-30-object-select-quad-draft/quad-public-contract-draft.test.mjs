import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as draft from '../../../server/modules/ui-30-object-select/selection-contract-quad-draft.mjs'
import * as old from '../../../server/modules/ui-30-object-select/selection-contract.mjs'
import {captureNativeQuadGeometry} from '../../../server/modules/ui-30-object-select/quad-native-geometry-draft.mjs'
import {publicQuadDisplayGeometry} from '../../../src/modules/ui-30-object-select/quad-public-geometry-draft.mjs'
import * as browserDraft from '../../../src/modules/ui-30-object-select/native-select-ui-quad-draft.mjs'
import * as browserOld from '../../../src/modules/ui-30-object-select/native-select-ui.mjs'

// Real prior native AUTHOR+independent INSPECT data only. No ACT receipt from
// these cases exists in this test. Public *local* publication and receipt
// wrappers below are synthetic source replay, clearly distinct from HTTP,
// browser or stock acceptance. Actual worker bits in fixture used world matrix.
const file=new URL('./actual-fixture-readback.json',import.meta.url)
const data=readFileSync(file),fixtures=JSON.parse(data)
const cp=x=>structuredClone(x)
const entry='01234567-89ab-cdef-0123-456789abcdef',mainGeneration='d'.repeat(32),auth={account:'a'.repeat(32),workspace:'b'.repeat(32),session:'c'.repeat(32)}
const num=([type,b])=>{assert.equal(type,'f32');return Buffer.from(b,'hex').readFloatLE()}
const f32=n=>{const b=Buffer.alloc(4);b.writeFloatLE(n);return ['f32',b.toString('hex')]}
function pub(f){
 const r=f.before,raw=r.raw,n=r.native,s=raw.scenes[n.scene],v=raw.resource.view
 const objects=n.all.map(name=>{const m=raw.meshes[raw.objects[name].data];return {name,kind:'MESH',hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,editable:true,parent:null,count:[m.verts.length,m.edges.length,m.faces.length]}})
 const views=n.all.map(name=>{
  const o=raw.objects[name],m=raw.meshes[o.data],worker=f.actualWorkerBitsWorld[name]
  // Known fixture local values are integers, hence exact round(f32,7). Actual
  // independent worker edge/face/tri rows (not raw-derived triangulation).
  const vertices=m.verts.map(v=>v.map(num));assert.ok(vertices.flat().every(Number.isInteger))
  return {name,kind:'MESH',surfaceSource:'ORIGINAL',matrix:o.matrix.flat().map(num),vertices,edges:cp(worker.edges),faces:cp(worker.faces),tri:cp(worker.tri),hidden:cp(worker.hidden)}
 })
 const areas=Array.from({length:v.areaOrdinal+1},(_,i)=>({kind:i===v.areaOrdinal?'VIEW_3D':'OTHER'}))
 return {version:'5.3.1',buildHash:'6dba84d904e6',scene:n.scene,frame:s.frame[0],timeline:{frame:s.frame[0],subframe:num(s.frame[1])},
  layout:[{name:'Layout',screen:'Layout',areas,view:{localCamera:null,projection:v.projection,shading:'SOLID'}}],sceneCamera:null,objects,
  objectSelection:{active:n.active,selected:[...n.selected]},mesh:{...views[0],editable:true,objectHidden:false,evaluated:null,modifiers:[],modifierInfo:[]},context:views.slice(1),revision:0}
}
const request=(over={})=>({schema:draft.REQUEST_SCHEMA,revision:0,entry,mainGeneration,session:auth.session,sequence:1,documentEpoch:1,selectionEpoch:2,renderEpoch:3,focusEpoch:4,action:'SELECT',selected:['A'],active:'A',
 view:{workspace:'layout',mode:'OBJECT',rendered:['A','B','C'],selectable:['A','B','C'],local:false,sceneCamera:false,preview:false,tool:'select'},...over})
function selected(row,ids,active){
 const x=cp(row),n=x.native,layer=x.raw.scenes[n.scene].layers[n.layer]
 n.selected=[...ids].sort();n.active=active;layer.active=active
 for(const m of layer.members)m[2]=ids.includes(m[0])
 return x
}
function receipt(req,source){
 const before=cp(source),obs=req.role==='OBSERVE'
 const seed=obs?null:selected(before,req.seed.selectedIds,req.seed.activeId)
 const want=obs?null:req.action==='SELECT'?seed.native.all:req.action==='DESELECT'?[]:seed.native.all.filter(x=>!req.seed.selectedIds.includes(x))
 return {...req,runtime:[5,3,1],buildHash:'6dba84d904e6',archiveWritten:false,block:null,seedWrites:obs?0:4,nativeDispatch:obs?0:1,
  nativeStatus:obs?null:JSON.stringify([...want].sort())===JSON.stringify(seed.native.selected)?'CANCELLED':'FINISHED',
  before,seeded:seed,after:obs?cp(before):selected(seed,want,seed.native.active)}
}
function paired(variant='cube',over={},alterPublic=()=>{}){
 const f=fixtures[variant],p0=pub(f);alterPublic(p0)
 const publication=draft.capturePublication(p0,'ViewLayer')
 const r=draft.parseRequest(request(over)),o=draft.childRequest('OBSERVE','1'.repeat(32),'3'.repeat(32),f.archiveSha256,r),a=draft.childRequest('ACT','2'.repeat(32),'3'.repeat(32),f.archiveSha256,r)
 assert.ok(r&&o&&a)
 return {r,o,a,p:publication,p0,or:receipt(o,f.before),ar:receipt(a,f.before)}
}
function validate(x){
 return x.p&&draft.validateNativeObserve(x.or,x.o,x.p)?draft.validateNativePair(x.ar,x.or,x.a,x.o,x.p):null
}
const allSnapshots=x=>[x.or.before,x.or.after,x.ar.before,x.ar.seeded,x.ar.after]
function dom(){
 const doc={defaultView:{},hasFocus:()=>true,querySelectorAll:()=>[]}
 const canvas={isConnected:true,tagName:'CANVAS',ownerDocument:doc}
 const host={isConnected:true,ownerDocument:doc,contains:x=>x===canvas,querySelectorAll:s=>s==='canvas'?[canvas]:[],querySelector:s=>s==='canvas'?canvas:null}
 doc.activeElement=canvas
 return {doc,canvas,host}
}
function browserScope(p){
 const {canvas,host}=dom(),capability={schema:browserDraft.UI30_SCOPE,enabled:true,runtime:[5,3,1],buildHash:'6dba84d904e6',revision:0,entry,mainGeneration,session:auth.session,scene:'Scene',layer:'ViewLayer',workspace:'Layout',domain:['A','B','C']}
 const flags=['busy','preview','framePending','sceneCamera','local','readOnly','numericTransform','gesture','peerPending','modal','search','importing','closing']
 return {activated:true,display:'object',tool:'select',online:true,state:p,mesh:p.mesh,selection:p.objectSelection,layout:p.layout[0],workspace:'layout',camera:'iso',projection:'persp',
  capability,host,canvas,renderedIds:['A','B','C'],selectableIds:['A','B','C'],documentEpoch:1,selectionEpoch:2,renderEpoch:3,focusEpoch:4,...Object.fromEntries(flags.map(k=>[k,false]))}
}
test('prior exact actual AUTHOR+INSPECT cube and mixed inputs: zero stock, all native original triangle counts and structural typed cells',()=>{
 assert.equal(fixtures.cube.archiveSha256,'bb5765ecd1904433cc191cb318e225c3483ebd5132e37c00fe5d4272c5b4da6c')
 assert.equal(fixtures.cube.independentProofSha256,'da692259294fbcd6d986b25f03cc996f3ca00f7ff099cf06debf7c438e933d02')
 assert.equal(fixtures.mixed.archiveSha256,'339002192d2485dc7fb39d7acfd2e10eae25e080bc9219cab48c2b94597301c4')
 assert.equal(fixtures.mixed.independentProofSha256,'321fa5fbf9fa6772254db98aef7b8cf49dc2feb4b537d918479d748551066310')
 assert.equal(createHash('sha256').update(data).digest('hex'),'29a671124130da651263c1f4690ed582bd5fed9a69df2274bc5bd36a76013482')
 for(const [variant,f] of Object.entries(fixtures)){
  assert.equal(f.nativeStockDispatch,0);assert.equal(f.sourceWritten,false)
  const raw=f.before.raw,g=captureNativeQuadGeometry(raw);assert.ok(g)
  const expected=variant==='cube'?{AMesh:[8,12,6,24,12,184],BMesh:[8,12,6,24,12,184],CMesh:[8,12,6,24,12,184],SMesh:[4,6,4,12,4,106]}:
   {AMesh:[8,13,7,26,12,197],BMesh:[4,6,4,12,4,106],CMesh:[8,12,6,24,12,184],SMesh:[4,6,4,12,4,106]}
  assert.deepEqual(Object.fromEntries(Object.entries(g).map(([k,v])=>[k,[v.vertexCount,v.edgeCount,v.faceCount,v.loops,v.triangleCount,v.typedCells]])),expected)
  for(const [name,w] of Object.entries(f.actualWorkerBitsWorld)){
   const mesh=raw.meshes[raw.objects[name].data];assert.deepEqual(g[mesh.name].rows,w.tri);assert.deepEqual(mesh.edges,w.edges);assert.deepEqual(mesh.faces,w.faces)
   assert.deepEqual(raw.objects[name].worldVerts.map(p=>p.map(num)),w.vertices)
  }
  const p=pub(f);assert.notDeepEqual(p.mesh.vertices,f.actualWorkerBitsWorld.A.vertices)
 }
})
for(const variant of ['cube','mixed'])test(variant+' prospective public source and frontend scope, old active triangular path refuses',()=>{
 const p=pub(fixtures[variant]),newP=draft.capturePublication(p,'ViewLayer')
 assert.ok(newP);assert.equal(old.capturePublication(p,'ViewLayer'),null)
 const r=browserScope(p),s=browserDraft.captureNativeSelectScope(r)
 assert.ok(s);assert.equal(browserOld.captureNativeSelectScope(r),null);assert.equal(browserDraft.UI30_FEATURE_DEFAULT,false);assert.equal(draft.featureEnabled({}),false)
 const req=browserDraft.buildNativeSelectRequest(s,'SELECT',1);assert.ok(req)
 const serverReq=draft.parseRequest(req);assert.ok(serverReq)
 const q={schema:'UI30_ARCHIVE_SOURCE_V1',revision:0,entry,mainGeneration,writeEpoch:0,sourceSha256:fixtures[variant].archiveSha256,scene:'Scene',layer:'ViewLayer',frame:7,subframe:.25,workspace:'Layout',screen:'Layout',runtime:[5,3,1],buildHash:'6dba84d904e6',originalArchiveOnly:true,completeInventory:true,noExternalResources:true}
 const host={...auth,revision:0,entry,mainGeneration,mainWorker:{},writeEpoch:0,publication:p,sourceQualification:q,healthy:true,importing:false,peerPending:false,closing:false}
 const a=draft.captureScope(host,serverReq,auth);assert.ok(a);assert.ok(draft.sameScope(a,draft.captureScope(host,serverReq,auth)))
 assert.equal(draft.sameScope(a,draft.captureScope({...host,sourceQualification:{...q}},serverReq,auth)),false)
})
for(const variant of ['cube','mixed'])test(variant+' pure synthetic OBSERVE then ACT wrappers over actual measured source; public one-use and exact active/no-op',()=>{
 for(const over of [{},{action:'SELECT',selected:['A','B','C']},{action:'DESELECT',selected:[],active:null},{action:'INVERT',selected:['B','C'],active:'A'}]){
  const x=paired(variant,over);assert.ok(x.p)
  const result=validate(x);assert.ok(result)
  assert.deepEqual([...result.selected],x.ar.after.native.selected);assert.equal(result.active,x.ar.after.native.active)
  assert.equal(result.nativeStatus,x.ar.nativeStatus)
  const dto=draft.publicResult(x.r,result);assert.ok(dto);assert.equal(dto.readOnly,true);assert.equal(dto.archiveWritten,false);assert.equal(dto.nativeDispatch,1)
  assert.equal(draft.publicResult(x.r,result),null);assert.equal(validate(x),null)
 }
 const x=paired(variant);assert.equal(draft.validateNativePair(x.ar,x.or,x.a,x.o,x.p),null)
})
test('legal other diagonal/order passes public envelope but cannot substitute actual independent native ordered triangle rows',()=>{
 // A bottom face [0,3,2,1], observed native diag 0-2; alternative 3-1.
 const x=paired('cube',{},p=>{p.mesh.tri[0]=[0,3,1,0];p.mesh.tri[1]=[3,2,1,0]})
 assert.ok(x.p);assert.ok(publicQuadDisplayGeometry(x.p0.mesh,[8,12,6]));assert.equal(validate(x),null)
 const y=paired('cube',{},p=>{[p.mesh.tri[0],p.mesh.tri[1]]=[p.mesh.tri[1],p.mesh.tri[0]]})
 assert.ok(y.p);assert.equal(validate(y),null)
 const w=paired('cube',{},p=>{p.mesh.vertices=cp(fixtures.cube.actualWorkerBitsWorld.A.vertices)})
 assert.ok(w.p);assert.equal(validate(w),null,'world positions cannot stand in for original local vertices')
 const m=paired('cube',{},p=>{p.mesh.matrix[3]+=1});assert.ok(m.p);assert.equal(validate(m),null,'separate object matrix bound')
})
test('strict public malformed geometry and hidden/evaluated/ngon/matrix scope refused on both draft leaves',()=>{
 const failures=[
  p=>p.mesh.faces[0].push(4),p=>p.mesh.vertices[1]=p.mesh.vertices[0].slice(),p=>p.mesh.vertices[2][2]=1,
  p=>p.mesh.faces[0]=[0,2,3,1],p=>p.mesh.tri.pop(),p=>p.mesh.tri[0]=[0,3,2,1],p=>p.mesh.tri[0]=[0,2,3,0],
  p=>p.mesh.tri[1]=p.mesh.tri[0].slice(),p=>[p.mesh.tri[0],p.mesh.tri[3]]=[p.mesh.tri[3],p.mesh.tri[0]],
  p=>p.mesh.edges[0]=p.mesh.edges[1].slice(),p=>p.mesh.edges[0]=[0,6],p=>p.mesh.hidden.v=[1],
  p=>p.mesh.evaluated={},p=>p.mesh.modifiers=['MIRROR'],p=>p.objects[0].hidden=true,p=>p.context[0].surfaceSource='EVALUATED',
  p=>p.mesh.matrix[0]=2,p=>p.mesh.vertices[0][0]=.000000001,p=>p.mesh.tri[0][0]=-0
 ]
 for(const [i,fn] of failures.entries()){
  const p=pub(fixtures.cube);fn(p);assert.equal(draft.capturePublication(p,'ViewLayer'),null,'public '+i)
  assert.equal(browserDraft.captureNativeSelectScope(browserScope(p)),null,'UI '+i)
 }
})
test('native typed malformed geom/attribute/resource and correlated fake all-phase evidence refuses prior OBSERVE',()=>{
 const mutations=[
  r=>delete r.meshes.AMesh.faceLoops,r=>delete r.meshes.AMesh.triangles,r=>r.meshes.AMesh.faceLoops[1][0]=3,
  r=>r.meshes.AMesh.loops[0][0]=2,r=>r.meshes.AMesh.triangles[0].loops[0]=4,
  r=>r.meshes.AMesh.triangles[0].vertices[0]=2,r=>r.meshes.AMesh.triangles[0].index=1,r=>r.meshes.AMesh.triangles[0].polygonIndex=1,
  r=>r.meshes.AMesh.triangles.pop(),r=>r.meshes.AMesh.triangles[1]=cp(r.meshes.AMesh.triangles[0]),
  r=>r.meshes.AMesh.attributes['.corner_vert'][2][0]=2,
  r=>r.meshes.AMesh.attributes['.corner_vert'][0]='POINT',r=>r.meshes.AMesh.attributes['unknown']=['EDGE','FLOAT',[]],
  r=>r.meshes.AMesh.attributes['.untrusted']=['POINT','FLOAT',Array(8).fill(f32(0))],
  r=>r.meshes.AMesh.attributes.ProofUV[2][0][0]=f32(.125),
  r=>r.meshes.AMesh.flags[0][0][1]=true,r=>r.objects.A.hideViewport=true,r=>r.objects.A.parent='S',
  r=>r.resource.meshes.AMesh.triangleCount=6,r=>r.resource.meshes.AMesh.loops=18,r=>r.resource.meshes.AMesh.typedCells++,
  r=>r.resource.meshes.AMesh.id.library='foreign.blend',r=>r.resource.objects.A.id.override=true,
  r=>r.objects.B.data='AMesh',r=>r.meshes.AMesh.mats=['BMaterial'],r=>r.objects.A.materialSlots=[['OBJECT','AMaterial']],
  r=>r.objects.A.worldVerts.forEach(v=>v[0]=f32(num(v[0])+1)),r=>r.objects.S.worldVerts.forEach(v=>v[1]=f32(num(v[1])+1))
 ]
 for(const [i,fn] of mutations.entries()){
  const x=paired();for(const row of allSnapshots(x))fn(row.raw)
  assert.equal(validate(x),null,'native '+i)
 }
})
test('legal native protected peer topology or signed-zero/UV change after stock still rejects, with actual source OBSERVE unchanged',()=>{
 const x=paired('cube')
 // Actual other-scene S raw triangle order changed within a face would be
 // legal only if there were multiple triangles; S is tetra. Use its raw
 // geometry/attribute signed zero, which numeric geometry cannot distinguish.
 x.ar.after.raw.meshes.SMesh.verts[0][0]=f32(-0);x.ar.after.raw.meshes.SMesh.attributes.position[2][0][0]=f32(-0)
 assert.ok(captureNativeQuadGeometry(x.ar.after.raw));assert.equal(validate(x),null)
 const y=paired('cube');const a=y.ar.after.raw.meshes.AMesh
 // Alternate legitimate native corner triangulation of bottom face.
 a.triangles[0].vertices=[0,3,1];a.triangles[0].loops=[0,1,3]
 a.triangles[1].vertices=[3,2,1];a.triangles[1].loops=[1,2,3]
 assert.ok(captureNativeQuadGeometry(y.ar.after.raw));assert.equal(validate(y),null)
 const z=paired('mixed');const m=z.ar.after.raw.meshes.BMesh;m.attributes.ProofScalar[2][0]=f32(.25)
 assert.ok(captureNativeQuadGeometry(z.ar.after.raw));assert.equal(validate(z),null)
})
test('native source selection/raw layer consistency, active stale, unrelated scene and no stock status forged',()=>{
 for(const mutate of [
  x=>x.or.before.native.active='B',x=>x.or.after.raw.scenes.Scene.layers.ViewLayer.members[0][2]=false,
  x=>x.ar.seeded.native.selected=['C'],x=>x.ar.after.native.active='B',x=>x.ar.after.raw.scenes.Scene.layers.ViewLayer.active='B',
  x=>x.ar.after.raw.scenes.SelectProofOtherScene.layers.ViewLayer.members[0][2]=true,
  x=>x.ar.nativeDispatch=2,x=>x.ar.archiveWritten=true,x=>x.ar.nativeStatus='CANCELLED'
 ]){const x=paired();mutate(x);assert.equal(validate(x),null)}
})

test('prospective frontend issued DTO -> detached backend actual-source validation -> frontend receipt one use (synthetic transport)',()=>{
 for(const variant of ['cube','mixed']){
  const f=fixtures[variant],p=pub(f),r=browserScope(p);r.selection={selected:['B'],active:null}
  const s=browserDraft.captureNativeSelectScope(r);assert.ok(s)
  const uiReq=browserDraft.buildNativeSelectRequest(s,'INVERT',41),serverReq=draft.parseRequest(uiReq)
  assert.ok(serverReq);assert.deepEqual([...serverReq.selected],['B']);assert.equal(serverReq.active,null)
  const dp=draft.capturePublication(p,'ViewLayer'),orq=draft.childRequest('OBSERVE','1'.repeat(32),'3'.repeat(32),f.archiveSha256,serverReq),arq=draft.childRequest('ACT','2'.repeat(32),'3'.repeat(32),f.archiveSha256,serverReq)
  const or=receipt(orq,f.before),ar=receipt(arq,f.before)
  assert.ok(draft.validateNativeObserve(or,orq,dp))
  const nr=draft.validateNativePair(ar,or,arq,orq,dp),reply=draft.publicResult(serverReq,nr);assert.ok(reply)
  const result=browserDraft.normalizeNativeSelectResult(uiReq,reply,s)
  assert.ok(result);assert.deepEqual([...result.selected],['A','C']);assert.equal(result.active,null);assert.equal(result.noOp,false)
  assert.equal(browserDraft.normalizeNativeSelectResult(uiReq,reply,s),null)
  const latest=browserDraft.captureNativeSelectScope(r);assert.ok(browserDraft.sameNativeSelectScope(s,latest))
  ;[p.mesh.tri[0],p.mesh.tri[1]]=[p.mesh.tri[1],p.mesh.tri[0]]
  const swapped=browserDraft.captureNativeSelectScope(r);assert.ok(swapped);assert.equal(browserDraft.sameNativeSelectScope(s,swapped),false)
 }
})

test('exact v3 child ABI and genuine prior fixed cube cold OBSERVE/ACT readback (synthetic local publication/UI envelope only)',()=>{
 const bytes=readFileSync(new URL('./actual-cube-stock-receipts.json',import.meta.url)),f=JSON.parse(bytes)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'822a08fa677eb065d4f81cc269a484cb8ff649bf3d61411e1a9bca1a6b1d5f3b')
 assert.equal(f.observeFileSha256,'91d0edd3026d3872995e9fcfa475305fadae63e61ab9f9ba63abf6080b6d3da4')
 assert.equal(f.actFileSha256,'715bb0b0ac4ec0cabb94fe2d51a0fde623171236c8fae0965b9cd8c3d9fe4e56')
 assert.equal(f.archiveSha256,fixtures.cube.archiveSha256);assert.equal(f.actualStockDispatch,1);assert.equal(f.actualArchiveWritten,false)
 assert.deepEqual(f.observe.before,fixtures.cube.before);assert.deepEqual(f.observe.after,fixtures.cube.before)
 assert.deepEqual(f.act.before,fixtures.cube.before);assert.deepEqual(f.act.seeded,fixtures.cube.before)
 assert.equal(draft.CHILD_SCHEMA,'UI30_COLD_SELECTION_V2_QUADS');assert.equal(old.CHILD_SCHEMA,'UI30_COLD_SELECTION_V1')
 assert.equal(f.observe.protocol,draft.CHILD_SCHEMA);assert.equal(f.act.protocol,draft.CHILD_SCHEMA)
 const p=pub(fixtures.cube),s=browserDraft.captureNativeSelectScope(browserScope(p)),u=browserDraft.buildNativeSelectRequest(s,'SELECT',41)
 const req=draft.parseRequest(u),publication=draft.capturePublication(p,'ViewLayer')
 const observe=draft.childRequest('OBSERVE',f.observe.requestId,f.observe.operationId,f.archiveSha256,req)
 const act=draft.childRequest('ACT',f.act.requestId,f.act.operationId,f.archiveSha256,req)
 assert.ok(observe&&act)
 // Each child request is issued against EXACT historical IDs and seed; the
 // actual native receipts below are consumed unchanged, not reconstituted.
 for(const [x,r] of [[observe,f.observe],[act,f.act]])for(const k of Object.keys(x))assert.deepEqual(JSON.parse(JSON.stringify(x[k])),r[k])
 assert.equal(draft.validateNativeObserve(f.observe,observe,publication),true)
 const actual=draft.validateNativePair(f.act,f.observe,act,observe,publication)
 assert.ok(actual);assert.deepEqual([...actual.selected],['A','B','C']);assert.equal(actual.active,'A');assert.equal(actual.nativeStatus,'FINISHED')
 const dto=draft.publicResult(req,actual);assert.ok(dto)
 const approved=browserDraft.normalizeNativeSelectResult(u,dto,s)
 assert.deepEqual([...approved.selected],['A','B','C']);assert.equal(approved.active,'A');assert.equal(approved.noOp,false)
 assert.equal(browserDraft.normalizeNativeSelectResult(u,dto,s),null)
 const bad=draft.parseRequest(request()),other=draft.childRequest('OBSERVE',f.observe.requestId,f.observe.operationId,f.archiveSha256,bad)
 assert.equal(draft.validateNativeObserve({...f.observe,protocol:old.CHILD_SCHEMA},other,publication),false)
 assert.equal(draft.validateNativeObserve(f.observe,other,publication),false)
})
