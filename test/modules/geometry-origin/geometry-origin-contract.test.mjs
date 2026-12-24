import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as c from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {createGeometryOriginProof} from '../../../server/modules/geometry-origin/geometry-origin-proof.mjs'
import {createKeepOffsetProof} from '../../../server/modules/snap-keep-offset/keep-offset-proof.mjs'

// Synthetic finite binary32 certificates for validation, not native execution
// or an independent archive oracle. Fixed arithmetic discriminators reflect
// native-source recurrence; actual native fixture/proof belongs to later tests.
const f=Math.fround,clone=structuredClone,bits=a=>a.map(c.float32Bits)
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const transform=()=>{
 const origin=[10,-5,2],m=[0,-3,0,10,2,0,0,-5,0,0,4,2,0,0,0,1]
 return {matrix:m,matrixBits:bits(m),origin,originBits:bits(origin),rotationMode:'XYZ',eulerBits:bits([0,0,f(Math.PI/2)]),
  quaternionBits:bits([1,0,0,0]),axisAngleBits:bits([0,0,1,0]),scaleBits:bits([2,3,4])}
}
const cursor=()=>{
 const location=[8,-3,4],m=[0,0,1,8,1,0,0,-3,0,1,0,4,0,0,0,1]
 return {mode:'QUATERNION',location,locationBits:bits(location),matrixBits:bits(m),eulerBits:bits([0,0,0]),
  quaternionBits:bits([.5,.5,.5,.5]),axisAngleBits:bits([0,0,1,0])}
}
const tetra=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],edges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const pivots=['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']
function certificate(positions,center,{pivot='MEDIAN_POINT',version=[4,3,2],topology={edges:[],faces:[],hidden:{v:[],e:[],f:[]}}}={}){
 positions=positions.map(p=>p.map(f));center=center.map(f)
 const after=positions.map(p=>p.map((x,i)=>f(x-center[i])))
 const count=[positions.length,topology.edges.length,topology.faces.length]
 return {kind:c.geometryOriginKind,target:c.geometryOriginTarget,object:'A',mesh:'Mesh A',nativeVersion:version,pivot,flags:{...flags},
  centerMode:pivot==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN',center,centerBits:bits(center),count,
  witnessCells:count.reduce((n,x)=>n+x,topology.faces.reduce((n,p)=>n+p.length,0))+20,
  positionsBeforeBits:positions.map(bits),positionsAfterBits:after.map(bits),topology:clone(topology),transform:transform(),cursor:cursor(),
  scene:'Scene',frame:7,subframe:f(.25),archivedSelection:{active:'D',selected:['D']},protectedDigest:'c'.repeat(64)}
}
const basic=(pivot='MEDIAN_POINT',version=[4,3,2])=>certificate(tetra,pivot==='BOUNDING_BOX_CENTER'?[4,2,1]:[3,1,.5],
 {pivot,version,topology:{edges,faces,hidden:{v:[2],e:[3],f:[1]}}})
const command=p=>({target:p.target,object:p.object}),request=(p,sequence=1,revision=5)=>({object:p.object,revision,sequence,selection:command(p)})
const edit=(r,proof)=>({op:c.geometryOriginOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const contextMeta=p=>({block:null,nativeVersion:[...p.nativeVersion],pivot:p.pivot,flags:{...p.flags},centerMode:p.centerMode,cursor:clone(p.cursor)})
const meshMeta=(p,post=true)=>({block:null,actionBlock:post?'Geometry already centered; no change':null,mesh:p.mesh,count:[...p.count],
 witnessCells:p.witnessCells,positionsBits:clone(post?p.positionsAfterBits:p.positionsBeforeBits),transform:clone(p.transform),protectedDigest:p.protectedDigest})
function response(p,revision){
 const vertices=c.decodeGeometryOriginPositions(p.positionsAfterBits,p.count[0]).map(row=>row.map(n=>Number(n.toFixed(7))))
 return {version:p.nativeVersion.join('.'),scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),
  geometryOriginContext:contextMeta(p),mesh:{name:p.object,count:[...p.count],position:[...p.transform.origin],matrix:[...p.transform.matrix],
   geometryOrigin:meshMeta(p),vertices,edges:clone(p.topology.edges),faces:clone(p.topology.faces),hidden:clone(p.topology.hidden)},
  objects:[{name:p.object,kind:'MESH',count:[...p.count]},{name:'D',kind:'MESH'}],context:[],
  objectGeometryOrigin:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)},
  ...(revision===undefined?{}:{revision})}
}
test('strict independent singleton geometry command has no client center/vertex/runtime/transform or other operation',()=>{
 const p=basic(),r=request(p),d=command(p)
 assert.deepEqual(c.parseGeometryOriginPreflight(r),r)
 assert.ok(Object.isFrozen(c.parseGeometryOriginPreflight(r).selection))
 for(const bad of [{...r,extra:true},{...r,object:'D'},{...r,revision:-1},{...r,revision:1.5},{...r,sequence:0},
  ...[{...d,target:'ORIGIN_GEOMETRY'},{...d,target:'ORIGIN_CURSOR'},{...d,objects:['A']},{...d,center:[1,2,3]},
   {...d,positionsAfterBits:[]},{...d,nativeVersion:[4,3,2]},{...d,object:''},{...d,object:'a\u0000b'},{...d,object:'\ud800'},
   {...d,object:'😀'.repeat(129)}].map(selection=>({...r,selection}))])assert.equal(c.parseGeometryOriginPreflight(bad),null)
 const proof='a'.repeat(64)
 assert.deepEqual(c.parseGeometryOriginConfirm(edit(r,proof)),edit(r,proof));assert.deepEqual(c.parseGeometryOriginCancel(cancel(r,proof)),cancel(r,proof))
 for(const bad of [{...edit(r,proof),op:'origin_to_cursor'},{...edit(r,proof),data:{...edit(r,proof).data,confirm:false}},
  {...edit(r,proof),data:{...edit(r,proof).data,proof:'A'.repeat(64)}},{...edit(r,proof),data:{...edit(r,proof).data,expected:p}}])
  assert.equal(c.parseGeometryOriginConfirm(bad),null)
})
test('synthetic per-version asymmetric tetra MEDIAN/BOUNDS, five raw pivots, world transform/cursor retained, all vertex order incl hidden loose',()=>{
 for(const version of [[4,3,2],[5,3,1]])for(const pivot of pivots){
  const p=basic(pivot,version)
  assert.deepEqual(c.validateGeometryOriginPlan(p,command(p)),p)
  assert.deepEqual(p.center,pivot==='BOUNDING_BOX_CENTER'?[4,2,1]:[3,1,.5])
  assert.notDeepEqual(p.center,p.cursor.location)
  assert.notDeepEqual(p.center,p.transform.origin)
 }
 for(const version of [[4,3,2],[5,3,1]]){
  const p=certificate([...tetra,[8,4,2]],[4,f(8*f(1/5)),f(4*f(1/5))],{version,topology:{edges,faces,hidden:{v:[4],e:[],f:[]}}})
  assert.ok(c.validateGeometryOriginPlan(p,command(p)))
  // A hidden loose point participates; using the tetra-only center fails.
  const altered=clone(p);altered.center=[3,1,.5];altered.centerBits=bits(altered.center)
  assert.equal(c.validateGeometryOriginPlan(altered,command(p)),null)
  const fractional=certificate([[900,0,0],[-900,0,0],[.00003,0,0]],[f(f(.00003)*f(1/3)),0,0],{version})
  const reordered=certificate([[900,0,0],[.00003,0,0],[-900,0,0]],[0,0,0],{version})
  assert.ok(c.validateGeometryOriginPlan(fractional,command(fractional)));assert.equal(c.validateGeometryOriginPlan(reordered,command(reordered)),null)
  assert.notEqual(fractional.centerBits[0],reordered.centerBits[0])
 }
})
test('bounded raw position and topology: singleton and 1024, 1025, source negative zero/subnormal, no-op, edge collapse and malformed data',()=>{
 for(const version of [[4,3,2],[5,3,1]]){
  const one=certificate([[2,3,4]],[2,3,4],{version})
  assert.ok(c.validateGeometryOriginPlan(one,command(one)))
  const max=certificate(Array.from({length:1024},()=>[2,3,4]),[2,3,4],{version})
  assert.ok(c.validateGeometryOriginPlan(max,command(max)))
  const over=certificate(Array.from({length:1025},()=>[2,3,4]),[2,3,4],{version})
  assert.equal(c.validateGeometryOriginPlan(over,command(over)),null)
  const noOp=certificate([[-1,0,0],[1,0,0]],[0,0,0],{version});assert.equal(c.validateGeometryOriginPlan(noOp,command(noOp)),null)
  const signed=certificate([[-0,1,1]],[0,1,1],{version});assert.equal(c.validateGeometryOriginPlan(JSON.parse(JSON.stringify(signed)),command(signed)),null)
  const sub=certificate([[2**-149,3,4]],[2**-149,3,4],{version});assert.equal(c.validateGeometryOriginPlan(sub,command(sub)),null)
  const collapse=certificate([[0,0,0],[1e-8,0,0],[900,0,0]],[300,0,0],{version,topology:{edges:[[0,1]],faces:[],hidden:{v:[],e:[],f:[]}}})
  assert.equal(c.validateGeometryOriginPlan(collapse,command(collapse)),null)
  const oldCoincident=certificate([[2,0,0],[2,0,0],[5,0,0]],[3,0,0],{version,topology:{edges:[[0,1],[1,2]],faces:[],hidden:{v:[],e:[],f:[]}}})
  assert.ok(c.validateGeometryOriginPlan(oldCoincident,command(oldCoincident)))
 }
 const p=basic()
 for(const mutate of [
  x=>x.nativeVersion=[5,3,2],x=>x.pivot='UNKNOWN',x=>{x.pivot='UNKNOWN';x.centerMode=null},x=>x.centerMode='BOUNDS',
  x=>x.flags.use_transform_skip_children=true,x=>x.centerBits[0]='00000000',x=>x.center=[0,0,0],
  x=>x.positionsBeforeBits.reverse(),x=>x.positionsAfterBits[0][0]='00000000',x=>x.positionsAfterBits[0][0]='0000807f',
  x=>x.positionsBeforeBits[0][0]='00000080',x=>x.positionsBeforeBits[0][0]='01000000',x=>x.positionsBeforeBits.push(bits([1,2,3])),
  x=>delete x.positionsBeforeBits[0],x=>x.count[0]=0,x=>x.count[1]=30001,x=>x.witnessCells=2,x=>x.witnessCells=120001,
  x=>x.topology.edges[0]=[0,4],x=>x.topology.faces[0]=[0,0,1],x=>x.topology.hidden.v=[2,2],x=>x.topology.hidden.f=[4],
  x=>x.transform.matrixBits[3]='00000000',x=>x.transform.scaleBits[0]='00000000',x=>x.transform.rotationMode='QUATERNION',
  x=>x.cursor.locationBits[0]='00000000',x=>x.cursor.mode='UNKNOWN',x=>x.archivedSelection.selected=['D','D'],
  x=>x.protectedDigest='bad',x=>x.frame=1.1,x=>x.subframe=.1,x=>x.mesh='',x=>x.extra=true
 ]){const a=clone(p);mutate(a);assert.equal(c.validateGeometryOriginPlan(a,command(p)),null,mutate.toString())}
})
test('current dedicated raw mesh context metadata and round7 display are distinct; centered post metadata structurally valid',()=>{
 const p=basic(),m=meshMeta(p,false),ctx=contextMeta(p)
 assert.deepEqual(c.validateGeometryOriginContextMetadata(ctx),ctx);assert.deepEqual(c.validateGeometryOriginMeshMetadata(m),m)
 assert.ok(c.validateGeometryOriginMeshMetadata(meshMeta(p,true)))
 for(const v of [{...ctx,block:'blocked'},{...ctx,nativeVersion:[4,4,0]},{...ctx,pivot:'UNKNOWN',centerMode:null},{...ctx,flags:{...flags,use_keyframe_insert_auto:true}}])
  assert.equal(c.validateGeometryOriginContextMetadata(v),null)
 for(const v of [{...m,block:'blocked'},{...m,actionBlock:''},{...m,witnessCells:0},{...m,positionsBits:Array(4)},{...m,protectedDigest:'x'.repeat(64)}])
  assert.equal(c.validateGeometryOriginMeshMetadata(v),null)
 const raw=[[f(.1),f(-.123456789),f(.00000002)]],b=raw.map(bits),rounded=raw.map(row=>row.map(x=>Number(x.toFixed(7))))
 assert.notDeepEqual(raw,rounded);assert.ok(c.matchesGeometryOriginDisplay(rounded,b))
 rounded[0][0]+=.0000002;assert.equal(c.matchesGeometryOriginDisplay(rounded,b),false)
})
test('generation-bound independent one-use proof; wrong object/order/nonce/entry/revision and stale cancel cannot borrow old authority',async()=>{
 const p=basic(),r=request(p),g={},ctx={entry:'entry-one',revision:5,generation:g},replacement={...ctx,generation:{}}
 const store=createGeometryOriginProof(),previous=createKeepOffsetProof()
 assert.equal(store.issue({...ctx,generation:null},r,p),null)
 const a=store.issue(ctx,r,p);assert.ok(a);assert.ok(c.validateGeometryOriginPreflight(a,r))
 assert.equal(store.cancel(replacement,cancel(r,a.proof)),false);assert.equal(store.consume(replacement,edit(r,a.proof)),null)
 assert.equal(store.consume(ctx,edit(r,a.proof)),null)
 const old=store.issue(ctx,r,p),r2=request(p,2),fresh=store.issue(replacement,r2,p)
 assert.notEqual(old.proof,fresh.proof);assert.equal(store.cancel(ctx,cancel(r,old.proof)),false)
 assert.deepEqual(store.consume(replacement,edit(r2,fresh.proof)),{command:command(p),expected:p})
 assert.equal(store.consume(replacement,edit(r2,fresh.proof)),null)
 for(const bad of [{...ctx,entry:'other'},{...ctx,revision:6}]){
  const x=store.issue(ctx,r,p);assert.equal(store.consume(bad,edit(r,x.proof)),null)
 }
 const x=store.issue(ctx,r,p);x.positionsAfterBits[0][0]='00000000'
 assert.deepEqual(store.consume(ctx,edit(r,x.proof)).expected,p)
 const y=store.issue(ctx,r,p);store.observeObject('D');assert.equal(store.consume(ctx,edit(r,y.proof)),null)
 const z=store.issue(ctx,r,p);assert.equal(store.cancel(ctx,cancel(r,z.proof)),true);assert.equal(store.cancel(ctx,cancel(r,z.proof)),false)
 const keep=JSON.parse(await readFile(new URL('../snap-keep-offset/native-plan-witnesses.json',import.meta.url),'utf8')).median
 const older={object:keep.active,revision:5,sequence:1,selection:{target:keep.target,objects:keep.objects,active:keep.active}}
 const kp=previous.issue(ctx,older,keep);assert.ok(kp)
 assert.equal(store.issue(ctx,older,keep),null)
 const newPlan=store.issue(ctx,r,p);assert.equal(store.consume(ctx,edit(r,kp.proof)),null)
 assert.ok(previous.consume(ctx,{op:'objects_to_cursor_keep_offset',object:older.object,revision:5,data:{...older.selection,sequence:1,proof:kp.proof,confirm:true}}))
 assert.equal(store.consume(ctx,edit(r,newPlan.proof)),null)
})
test('commit exact raw after positions/unchanged transform+cursor/protected digest/scene selection and topology plus rounded view',()=>{
 const p=basic(),raw=response(p),api=response(p,6)
 assert.ok(c.validateGeometryOriginCommit(raw,p));assert.ok(c.validateGeometryOriginCommit(api,p,5))
 assert.equal(c.validateGeometryOriginCommit(raw,p,5),false);assert.equal(c.validateGeometryOriginCommit(api,p),false)
 // Distinct raw receipt and rounded display witness must accept fractional data.
 const frac=certificate([[f(.1),-2,0],[f(.4),3,1]],[f(f(f(.1)+f(.4))*.5),.5,.5])
 assert.ok(c.validateGeometryOriginCommit(response(frac,6),frac,5))
 for(const mutate of [
  r=>r.revision=7,r=>r.version='5.3.1',r=>r.scene='Wrong',r=>r.frame++,r=>r.timeline.subframe=0,
  r=>r.objectSelection.active='A',r=>r.objectSelection.selected=['A'],r=>r.transformPivot.mode='CURSOR',r=>r.transformPivot.cursorWorld[0]+=1,
  r=>r.geometryOriginContext.flags.use_keyframe_insert_auto=true,r=>r.geometryOriginContext.cursor.quaternionBits[0]='00000000',
  r=>r.objects.shift(),r=>r.objects.push(clone(r.objects[0])),r=>r.objects[0].count[0]++,
  r=>r.mesh.geometryOrigin.protectedDigest='b'.repeat(64),r=>r.mesh.geometryOrigin.transform.matrixBits[3]='00000000',
  r=>r.mesh.geometryOrigin.positionsBits[0][0]='00000000',r=>r.mesh.geometryOrigin.witnessCells++,r=>r.mesh.geometryOrigin.mesh='Other',
  r=>r.mesh.position[0]+=1,r=>r.mesh.matrix[3]+=1,r=>r.mesh.vertices[0][0]+=.000001,r=>r.mesh.edges[0].reverse(),
  r=>r.mesh.faces[0].reverse(),r=>r.mesh.hidden.v=[],r=>r.objectGeometryOrigin.archivedSelectionAfter.selected=[],
  r=>r.objectGeometryOrigin.positionsAfterBits[0][0]='00000000',r=>r.objectGeometryOrigin.protectedDigest='a'.repeat(64)
 ]){const bad=clone(api);mutate(bad);assert.equal(c.validateGeometryOriginCommit(bad,p,5),false,mutate.toString())}
})
