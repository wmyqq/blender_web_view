import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import * as ui from '../../../src/modules/geometry-origin/geometry-origin-ui.mjs'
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

const token='a'.repeat(64),rev=5,seq=3
const row=(name,kind,count)=>({name,kind,count,editable:kind==='MESH',hidden:false,viewportHidden:false,
 viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection']})
function stateFor(p,post=false){
 const s=response(p,rev+Number(post))
 s.geometryOriginEnabled=true
 s.objects=[row('A','MESH',[...p.count]),row('D','MESH',[4,6,4])]
 s.mesh.editable=true;s.mesh.objectHidden=false
 if(!post){
  delete s.objectGeometryOrigin
  s.mesh.geometryOrigin=meshMeta(p,false)
  s.mesh.vertices=c.decodeGeometryOriginPositions(p.positionsBeforeBits,p.count[0]).map(x=>x.map(n=>Number(n.toFixed(7))))
 }
 return s
}
function setup(p=basic()){
 const state=stateFor(p),live={enabled:true,state,mesh:state.mesh,object:'A',selection:{active:'A',selected:['A']},
  display:'object',tool:'select',epoch:1,generation:2,workspace:'layout',camera:'iso',projection:'persp',canvas:{isConnected:true}}
 return {p,state,live,scope:ui.captureGeometryOriginScope(live),reply:{...clone(p),revision:rev,sequence:seq,proof:token},result:stateFor(p,true)}
}
const authority=(h,liveNow=()=>h.live)=>ui.createGeometryOriginAuthority({reply:h.reply,scope:h.scope,sequence:seq,liveNow})
const dispatch=a=>a.checkRequest(a.command.op,a.command.data,a.command.object)
test('CORE20 explicit independent native scope: all raw pivots, both runtime tags, singleton mesh and 1024 vertices, no client geometry writes',()=>{
 const cases=[]
 for(const version of [[4,3,2],[5,3,1]])for(const pivot of pivots)cases.push(basic(pivot,version))
 cases.push(certificate([[2,3,4]],[2,3,4]),certificate(Array.from({length:1024},()=>[2,3,4]),[2,3,4]))
 for(const p of cases){
  const h=setup(p)
  assert.ok(h.scope);assert.ok(Object.isFrozen(h.scope.metadata.native.meta.positionsBits[0]))
  assert.equal(Object.isFrozen(h.state),false);assert.equal(Object.isFrozen(h.live.selection),false);assert.equal(Object.isFrozen(h.live.canvas),false)
  assert.notEqual(h.p.archivedSelection.active,h.live.selection.active)
  assert.deepEqual(ui.geometryOriginPreflightCommand(h.scope,h.live,seq),request(p,seq,rev))
  const a=authority(h)
  assert.ok(a);assert.deepEqual(a.command,edit(request(p,seq,rev),token));assert.deepEqual(a.plan,p)
  assert.ok(Object.isFrozen(a.plan.positionsAfterBits))
  assert.ok(!a.checkReceipt(h.result),'preflight itself cannot approve write')
  assert.ok(dispatch(a));assert.equal(dispatch(a),false);assert.ok(a.checkReceipt(h.result));assert.equal(a.checkReceipt(h.result),false)
  assert.deepEqual(h.live.selection,{active:'A',selected:['A']})
 }
})
test('CORE20 capability, native version, source actionBlock, all exact source geometry and visibility required; unrelated legacy gates cannot substitute',()=>{
 for(const mutate of [
  h=>h.live.enabled=false,h=>delete h.state.geometryOriginEnabled,h=>h.state.geometryOriginEnabled=1,
  h=>{delete h.state.geometryOriginEnabled;h.state.objectActiveSnapEnabled=true},
  h=>h.live.display='edit',h=>h.live.tool='lasso',h=>h.live.generation=-1,h=>h.live.canvas.isConnected=false,
  h=>h.live.selection.selected=[],h=>h.live.selection.selected=['A','D'],h=>h.live.selection.selected=['D'],h=>h.live.selection.active='D',
  h=>h.state.version='5.3.2',h=>h.state.geometryOriginContext.block='unsupported',h=>h.state.geometryOriginContext.centerMode='BOUNDS',
  h=>h.state.geometryOriginContext.flags.use_transform_data_origin=true,h=>h.state.transformPivot.mode='CURSOR',
  h=>h.state.transformPivot.cursorWorld=[0,0,0],h=>h.state.timeline.subframe=.1,h=>h.state.timeline.frame++,
  h=>h.state.mesh.geometryOrigin.actionBlock='No-op',h=>h.state.mesh.geometryOrigin.block='blocked',
  h=>h.state.mesh.geometryOrigin.positionsBits[0][1]='00000080',h=>h.state.mesh.geometryOrigin.positionsBits[0][1]='01000000',
  h=>h.state.mesh.geometryOrigin.witnessCells=1,h=>h.state.mesh.geometryOrigin.protectedDigest='bad',
  h=>h.state.mesh.matrix[3]+=1,h=>h.state.mesh.position[0]+=1,h=>h.state.mesh.vertices[0][0]+=.00001,
  h=>h.state.mesh.hidden.v=[999],h=>h.state.mesh.edges[0]=[0,4],h=>h.state.mesh.faces[0]=[0,0,1],
  h=>h.state.mesh.count[0]=1025,h=>h.state.mesh.editable=false,h=>h.state.mesh.objectHidden=true,
  h=>h.state.objects[0].parent='D',h=>h.state.objects[0].collections.push('More'),
  h=>h.state.objects[0].viewportHidden=true,h=>h.state.objects[0].selectableInView=false,
  h=>h.state.objects.push(h.state.objects[0]),h=>h.state.objectSelection.selected=['missing'],
  h=>h.state.objectSelection.selected=['D','D'],h=>h.state.objectSelection.active='missing'
 ]){const h=setup();mutate(h);assert.equal(ui.captureGeometryOriginScope(h.live),null,mutate.toString())}
 const zero=certificate([[-1,0,0],[1,0,0]],[0,0,0]),h=setup(zero)
 assert.ok(h.scope,'desktop metadata ready is only prospective');assert.equal(authority(h),null,'never issue native proof for centered no-op')
})
test('CORE20 raw position proof independent from legitimate display rounding; coherent alternate proof or protected data rejected',()=>{
 const p=certificate([[f(.123456789),2,3]],[f(.123456789),2,3]),h=setup(p)
 assert.ok(h.scope);assert.notEqual(h.state.mesh.vertices[0][0],f(.123456789));assert.ok(authority(h))
 const alternate=certificate([[c.float32FromBits('ebd6fc3d'),2,3]],[c.float32FromBits('ebd6fc3d'),2,3])
 // Different native f32 adjacent number may render to the same seven-decimal display.
 assert.notDeepEqual(alternate.positionsBeforeBits,p.positionsBeforeBits)
 assert.deepEqual(setup(alternate).state.mesh.vertices,h.state.mesh.vertices)
 const neighbor=c.float32FromBits('ecd6fc3d')
 const q=certificate([[neighbor,2,3]],[neighbor,2,3]),r=setup(q)
 assert.ok(r.scope)
 for(const mutate of [
  x=>x.protectedDigest='d'.repeat(64),x=>x.mesh='Other mesh',x=>x.cursor.mode='AXIS_ANGLE',
  x=>x.archivedSelection={active:'A',selected:['A']},x=>x.topology.hidden.v=[0],x=>x.witnessCells++,
  x=>Object.assign(x,alternate),x=>Object.assign(x,q)
 ]){const x=clone(h.reply);mutate(x);const valid=c.validateGeometryOriginPreflight(x,request(p,seq,rev))
  assert.equal(ui.acceptGeometryOriginPreflight(x,h.scope,h.live,seq),null,mutate.toString())
  if(valid)assert.deepEqual(ui.geometryOriginCancelCommand(x,h.scope,seq),cancel(request(p,seq,rev),token))
 }
})
test('CORE20 stale native raw scope/refs/epoch/revision/generation cannot approve; own late cancellation fixed exact token',()=>{
 for(const mutate of [
  h=>h.live.state={...h.state},h=>{h.state.mesh=clone(h.state.mesh);h.live.mesh=h.state.mesh},
  h=>h.live.selection=clone(h.live.selection),h=>h.live.canvas={isConnected:true},
  h=>h.live.epoch++,h=>h.live.generation++,h=>h.state.revision++,h=>h.live.workspace='modeling',
  h=>h.live.camera='front',h=>h.live.projection='ortho',h=>h.state.mesh.geometryOrigin.protectedDigest='d'.repeat(64),
  h=>h.state.objectSelection.selected=[],h=>h.state.objects[1].renderHidden=true
 ]){const h=setup();mutate(h)
  assert.equal(ui.acceptGeometryOriginPreflight(h.reply,h.scope,h.live,seq),null,mutate.toString())
  assert.deepEqual(ui.geometryOriginCancelCommand(h.reply,h.scope,seq),cancel(request(h.p,seq,rev),token))
 }
 const h=setup(),a=authority(h)
 assert.equal(ui.geometryOriginCancelCommand({...h.reply,sequence:seq+1},h.scope,seq),null)
 assert.equal(ui.geometryOriginCancelCommand({...h.reply,object:'D'},h.scope,seq),null)
 assert.equal(ui.geometryOriginCancelCommand(h.reply,h.scope,seq+1),null)
 h.reply.proof='b'.repeat(64)
 assert.deepEqual(a.cancel(),cancel(request(h.p,seq,rev),token));assert.equal(a.cancel(),null);assert.equal(dispatch(a),false)
})
test('CORE20 explicit confirm only, one-use command then exact post receipt and unchanged source object rows; centered or residual post actionability valid',()=>{
 for(const mutate of [
  h=>delete h.result.geometryOriginEnabled,h=>h.result.revision++,h=>h.result.objectGeometryOrigin.protectedDigest='d'.repeat(64),
  h=>h.result.mesh.geometryOrigin.positionsBits[0][0]='00000000',h=>h.result.mesh.geometryOrigin.actionBlock='',
  h=>h.result.mesh.geometryOrigin.block='bad',h=>h.result.mesh.vertices[0][0]+=.00001,
  h=>h.result.mesh.position[0]+=1,h=>h.result.transformPivot.cursorWorld[0]+=1,h=>h.result.objects[1].renderHidden=true,
  h=>h.result.mesh.editable=false,h=>h.result.mesh.objectHidden=true,h=>h.result.objects[0].selectableInView=false,
  h=>h.result.objectSelection.selected=[],h=>h.result.mesh.geometryOrigin.protectedDigest='d'.repeat(64)
 ]){const h=setup(),a=authority(h);assert.ok(dispatch(a));mutate(h);assert.equal(a.checkReceipt(h.result),false,mutate.toString())}
 const h=setup(),a=authority(h);assert.equal(a.checkRequest('origin_to_cursor',a.command.data,'A'),false);assert.equal(dispatch(a),false)
 const wrong=setup(),w=authority(wrong);assert.equal(w.checkRequest(w.command.op,{...w.command.data,confirm:false},'A'),false)
 const stale=setup(),s=authority(stale);assert.ok(dispatch(s));stale.live.generation++;assert.equal(s.checkReceipt(stale.result),false)
 const residual=setup(),r=authority(residual);residual.result.mesh.geometryOrigin.actionBlock=null
 assert.ok(dispatch(r));assert.ok(r.checkReceipt(residual.result),'do not require centered actionBlock after native f32 translation')
})
