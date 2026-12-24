import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import * as ui from '../../../src/modules/core-21-auto-smooth/auto-smooth-ui.mjs'
// Synthetic schema/witness fixtures, not actual Blender operation, graph or
// normal generation. Independent observed stock constants are pinned in the
// contract; all actual native proof belongs to native leaf/HTTP tests.
const clone=structuredClone,bits=v=>v.map(float32Bits)
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const mod={name:'Smooth by Angle',kind:'NODES',nodeGroup:'Smooth by Angle',pinLast:true,showViewport:true,showRender:true}
const input={angleInputType:'float',ignoreInputType:'bool',angleHasUseAttribute:false,ignoreHasUseAttribute:false,angleAttributeDriven:false,ignoreAttributeDriven:false}
const relation={libraryCount:2,nodeGroupCount:1,groupUsers:1,parentUsers:1,childUsers:1,
 groupLinkedPacked:true,groupMissing:false,groupEditable:false,groupOverride:false,groupRuntime:false,groupEvaluated:false,groupEmbedded:false,groupWeakReference:false,
 childArchive:true,parentArchive:false,childArchiveParentIsParent:true,parentHasArchiveParent:false,parentChildCount:1,childChildren:0,parentHasParent:false,childHasParent:false,
 parentPackedFile:false,childPackedFile:false,parentMissing:false,childMissing:false,parentOverride:false,childOverride:false,verifiedStockSource:true}
function pose(){
 const origin=[4,5,6],m=matrix(origin)
 return {matrix:m,matrixBits:bits(m),origin,originBits:bits(origin),rotationMode:'XYZ',
  eulerBits:bits([0,0,0]),quaternionBits:bits([1,0,0,-0]),axisAngleBits:bits([0,0,1,0]),scaleBits:bits([1,1,1])}
}
function cursor(){
 const location=[8,-3,4],m=matrix(location)
 return {mode:'XYZ',location,locationBits:bits(location),matrixBits:bits(m),eulerBits:bits([0,0,-0]),
  quaternionBits:bits([1,0,0,0]),axisAngleBits:bits([0,0,1,0])}
}
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
function plan(angleDegrees=30,smoothBefore=2){
 const a=c.autoSmoothAngleWitness(angleDegrees)
 return {kind:c.autoSmoothKind,object:'A',mesh:'AMesh',mode:'OBJECT',selected:['A'],...a,
  nativeVersion:[...c.autoSmoothVersion],buildHash:c.autoSmoothBuildHash,stockExpected:{...c.autoSmoothStockExpected},
  count:[4,6,4],loopCount:12,faceCount:4,smoothBefore,smoothAfter:4,sharpEdgesBefore:[0],
  topologyDigest:'d'.repeat(64),sourceDigest:'a'.repeat(64),sourceDigestAfterExpected:(smoothBefore===4?'a':'b').repeat(64),protectedDigest:'c'.repeat(64),
  modifierStackBefore:[],scene:'Scene',frame:4,subframe:.25,pivot:'MEDIAN_POINT',flags:{...flags},
  archivedSelection:{active:'D',selected:['D']},transform:pose(),cursor:cursor()}
}
const command=p=>({mode:p.mode,selected:p.selected,angleDegrees:p.angleDegrees})
const request=(p,sequence=1,revision=5)=>({object:p.object,revision,sequence,selection:command(p)})
const edit=(r,proof)=>({op:c.autoSmoothOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const capability=()=>{
 const {encoding,...stock}=c.autoSmoothStockExpected
 return {block:null,nativeVersion:[...c.autoSmoothVersion],buildHash:c.autoSmoothBuildHash,...stock}
}
const context=p=>({block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:clone(p.flags),cursor:clone(p.cursor),archivedSelection:clone(p.archivedSelection)})
const source=p=>({block:null,canAdd:true,mesh:p.mesh,count:[...p.count],loopCount:p.loopCount,faceCount:p.faceCount,smoothBefore:p.smoothBefore,
 modifierStack:[],sharpEdgesBefore:[...p.sharpEdgesBefore],topologyDigest:p.topologyDigest,sourceDigest:p.sourceDigest,protectedDigest:p.protectedDigest})
const stock=()=>{const {encoding,...s}=c.autoSmoothStockExpected;return {kind:encoding,linkedPacked:true,...s,relation:clone(relation)}}
const evaluated=p=>({count:[...p.count],loopCount:p.loopCount,sharpEdgeCount:2,sharpEdges:[0,3],cornerNormalsSha256:'f'.repeat(64)})
const stockMeta=p=>({block:null,mesh:p.mesh,count:[...p.count],loopCount:p.loopCount,faceCount:p.faceCount,smoothAfter:p.faceCount,
 sharpEdges:[...p.sharpEdgesBefore],topologyDigest:p.topologyDigest,sourceDigest:p.sourceDigestAfterExpected,protectedDigest:p.protectedDigest,
 transform:clone(p.transform),modifier:{...mod},modifierStack:[{...mod}],angleRadians:p.angleRadians,angleBits:p.angleBits,ignoreSharpness:false,
 ...input,stock:stock(),evaluated:evaluated(p)})
function response(p,revision){
 const vertices=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],edges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],
  faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]],hidden={v:[],e:[],f:[]}
 const e=evaluated(p)
 return {version:'5.3.1',buildHash:c.autoSmoothBuildHash,scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),
  objectAutoSmoothCapability:capability(),objectAutoSmoothContext:context(p),
  objects:[{name:'A',kind:'MESH',count:[...p.count]},{name:'D',kind:'MESH'}],
  mesh:{name:p.object,count:[...p.count],position:[...p.transform.origin],matrix:[...p.transform.matrix],vertices,edges,faces,hidden,
   sharpEdges:[...p.sharpEdgesBefore],modifiers:['NODES'],modifierInfo:[{name:mod.name,kind:'NODES',showViewport:true,showRender:true}],
   objectAutoSmooth:{block:'Existing stack',canAdd:false},objectAutoSmoothStock:stockMeta(p),
   evaluated:{surfaceSource:'EVALUATED',vertices:clone(vertices),edges:clone(edges),faces:clone(faces),hidden:clone(hidden),
    sharpEdges:[...e.sharpEdges],nativeNormalDigest:e.cornerNormalsSha256,tri:faces.map((row,i)=>[...row,i]),
    triNormals:faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]])}},
  objectAutoSmooth:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection),
   actualSourceDigestAfter:p.sourceDigestAfterExpected,actualProtectedDigest:p.protectedDigest,modifier:{...mod},modifierStackAfter:[{...mod}],
   ignoreSharpness:false,...input,stock:stock(),evaluated:evaluated(p)},
  ...(revision===undefined?{}:{revision})}
}

const rev=5,seq=3,token='e'.repeat(64)
const row=(name,kind,count)=>({name,kind,count,editable:kind==='MESH',hidden:false,viewportHidden:false,
 viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection']})
function stateFor(p,post=false){
 const s=response(p,rev+Number(post))
 s.objectAutoSmoothEnabled=true
 s.objects=[row('A','MESH',[...p.count]),row('D','MESH',[4,6,4])]
 s.mesh.editable=true;s.mesh.objectHidden=false
 s.mesh.tri=clone(s.mesh.evaluated.tri)
 if(!post){
  delete s.objectAutoSmooth
  s.mesh.objectAutoSmooth=source(p)
  delete s.mesh.objectAutoSmoothStock;delete s.mesh.evaluated
  s.mesh.modifiers=[];s.mesh.modifierInfo=[]
 }
 return s
}
function setup(p=plan()){
 const state=stateFor(p),live={enabled:true,state,mesh:state.mesh,object:'A',selection:{active:'A',selected:['A']},
  display:'object',tool:'select',epoch:1,generation:2,workspace:'layout',camera:'iso',projection:'persp',canvas:{isConnected:true},
  angleDegrees:p.angleDegrees,angleGeneration:1}
 const scope=ui.captureAutoSmoothScope(live),intent=ui.captureAutoSmoothIntent(scope,live)
 return {p,state,live,scope,intent,reply:{...clone(p),revision:rev,sequence:seq,proof:token},result:stateFor(p,true)}
}
function approval(h){return ui.acceptAutoSmoothPreflight(h.reply,h.intent,h.live,seq)}
function authority(h,a=approval(h),liveNow=()=>h.live){
 return ui.createAutoSmoothAuthority({approval:a,intent:h.intent,sequence:seq,confirmation:{plan:a?.plan,sequence:seq,confirm:true},liveNow})
}
const send=a=>a.checkRequest(a.command.op,a.command.data,a.command.object)
test('CORE21 source-only stock singleton eligibility and angle intent independent; all-smooth original still first-add',()=>{
 assert.equal(ui.autoSmoothDefaultAngle,30)
 for(const [degree,smooth] of [[0,0],[30,2],[180,4],[12.345,1],[Number.MIN_VALUE,4]]){
  const h=setup(plan(degree,smooth))
  assert.ok(h.scope);assert.ok(h.intent);assert.equal(h.scope.metadata.native.meta.smoothBefore,smooth)
  assert.deepEqual(ui.autoSmoothPreflightCommand(h.intent,h.live,seq),request(h.p,seq,rev))
  assert.ok(Object.isFrozen(h.scope.metadata.native.topology.vertices[0]));assert.ok(Object.isFrozen(h.intent.command.selected))
  assert.equal(Object.isFrozen(h.state),false);assert.equal(Object.isFrozen(h.live.selection),false);assert.equal(Object.isFrozen(h.live.canvas),false)
  assert.deepEqual(h.scope.metadata.context.archivedSelection,h.p.archivedSelection)
  assert.notEqual(h.scope.metadata.context.archivedSelection.active,h.live.selection.active)
  assert.equal(ui.captureAutoSmoothReadback(h.state),null)
  const a=approval(h);assert.ok(a);assert.deepEqual(a.plan,h.p)
  assert.equal(Object.isFrozen(a.plan.transform.matrixBits),true)
  const op=authority(h,a);assert.ok(op);assert.deepEqual(op.command,edit(request(h.p,seq,rev),token))
  assert.equal(op.checkReceipt(h.result),false);assert.ok(send(op));assert.equal(send(op),false)
  assert.equal(op.checkReceipt(h.result),true);assert.equal(op.checkReceipt(h.result),false)
  const read=ui.captureAutoSmoothReadback(h.result);assert.ok(read)
  assert.equal(read.angleRadians,h.p.angleRadians);assert.equal(read.angleBits,h.p.angleBits)
  assert.equal(read.angleDegrees,h.p.angleRadians*(180/Math.PI));assert.equal(read.ignoreSharpness,false)
  assert.equal(read.modifier.pinLast,true);assert.ok(Object.isFrozen(read.stock.relation));assert.ok(Object.isFrozen(read.evaluated.sharpEdges))
  assert.equal(ui.captureAutoSmoothScope({...h.live,state:h.result,mesh:h.result.mesh}),null,'actual post add cannot repeat')
  assert.deepEqual(h.live.selection,{active:'A',selected:['A']})
 }
})
test('CORE21 dedicated runtime/build/provenance context/ready metadata and source topology fail closed; no generic NODES fallback',()=>{
 for(const mutate of [
  h=>h.live.enabled=false,h=>delete h.state.objectAutoSmoothEnabled,h=>h.state.objectAutoSmoothEnabled=1,
  h=>{delete h.state.objectAutoSmoothEnabled;h.state.objectShadeEnabled=true},
  h=>h.state.version='4.3.2',h=>h.state.buildHash='Unknown',h=>h.state.objectAutoSmoothCapability.assetSize++,
  h=>h.state.objectAutoSmoothCapability.graphSha256='a'.repeat(64),h=>h.state.objectAutoSmoothCapability.block='Stock missing',
  h=>h.state.objectAutoSmoothContext.block='Blocked',h=>h.state.objectAutoSmoothContext.pivot='CURSOR',
  h=>h.state.objectAutoSmoothContext.flags.use_transform_data_origin='false',h=>h.state.transformPivot.cursorWorld[0]++,
  h=>h.state.objectAutoSmoothContext.cursor.locationBits[0]='00000000',h=>h.state.timeline.subframe=.1,
  h=>h.state.objectSelection.selected=['A'],h=>h.state.objectSelection.active='missing',
  h=>h.live.selection.selected=[],h=>h.live.selection.selected=['A','D'],h=>h.live.selection.active='D',h=>h.live.display='edit',
  h=>h.live.tool='lasso',h=>h.live.canvas.isConnected=false,h=>h.live.generation=-1,h=>h.state.revision=Number.MAX_SAFE_INTEGER,
  h=>h.state.mesh.objectAutoSmooth.canAdd=false,h=>h.state.mesh.objectAutoSmooth.modifierStack=['NODES'],
  h=>h.state.mesh.objectAutoSmooth.protectedDigest='bad',h=>h.state.mesh.objectAutoSmooth.loopCount=13,
  h=>h.state.mesh.objectAutoSmooth.smoothBefore=5,h=>h.state.mesh.objectAutoSmooth.sharpEdgesBefore=[1],
  h=>h.state.mesh.modifiers=['NODES'],h=>h.state.mesh.modifierInfo=[{name:'Smooth by Angle',kind:'NODES'}],
  h=>h.state.mesh.objectAutoSmoothStock=stockMeta(h.p),h=>h.state.mesh.evaluated={surfaceSource:'EVALUATED'},
  h=>h.state.mesh.vertices[0]=[NaN,0,0],h=>h.state.mesh.faces[0]=[0,0,1],h=>h.state.mesh.edges[0]=[0,4],
  h=>h.state.mesh.tri[0]=[0,2,3,0],h=>h.state.mesh.hidden.v=[0],h=>h.state.mesh.sharpEdges=[],
  h=>h.state.mesh.position[0]++,h=>h.state.mesh.matrix[15]=0,h=>h.state.mesh.count[1]++,
  h=>h.state.mesh.editable=false,h=>h.state.mesh.objectHidden=true,h=>h.state.objects[0].parent='D',
  h=>h.state.objects[0].selectableInView=false,h=>h.state.objects[0].collections.push('Other'),h=>h.state.objects.push(h.state.objects[0])
 ]){const h=setup();mutate(h);assert.equal(ui.captureAutoSmoothScope(h.live),null,mutate.toString())}
 const h=setup();h.state.mesh.evaluated=null;h.state.mesh.objectAutoSmoothStock=null
 assert.ok(ui.captureAutoSmoothScope(h.live),'no source evaluated object and no stock; absent/null both legitimate')
})
test('CORE21 immutable READY envelope and explicit confirmation; validate current angle/angleGeneration, exact own token',()=>{
 const h=setup(),a=approval(h)
 assert.ok(a);assert.ok(Object.isFrozen(a));assert.ok(Object.isFrozen(a.plan))
 for(const confirmation of [null,{plan:a.plan,sequence:seq+1,confirm:true},{plan:clone(a.plan),sequence:seq,confirm:true},
  {plan:a.plan,sequence:seq,confirm:false},{plan:a.plan,sequence:seq,confirm:true,extra:1}]){
  assert.equal(ui.createAutoSmoothAuthority({approval:a,intent:h.intent,sequence:seq,confirmation,liveNow:()=>h.live}),null)
 }
 for(const angleDegrees of [-0,-1,180.1,NaN,Infinity,'30',null,true,'']){
  h.live.angleDegrees=angleDegrees
  assert.ok(ui.captureAutoSmoothScope(h.live),'menu prospective eligibility independent of draft angle')
  assert.equal(ui.captureAutoSmoothIntent(h.scope,h.live),null)
 }
 h.live.angleDegrees=h.p.angleDegrees
 const auth=authority(h,a)
 assert.ok(auth)
 h.reply.proof='f'.repeat(64);h.reply.sourceDigest='b'.repeat(64)
 assert.deepEqual(ui.autoSmoothCancelApproved(a,h.intent,seq),cancel(request(h.p,seq,rev),token))
 assert.deepEqual(auth.command,edit(request(h.p,seq,rev),token))
 h.live.angleDegrees=60;h.live.angleGeneration++
 assert.equal(ui.acceptAutoSmoothPreflight({...clone(h.p),revision:rev,sequence:seq,proof:token},h.intent,h.live,seq),null)
 h.live.angleDegrees=h.p.angleDegrees;h.live.angleGeneration++
 assert.equal(ui.autoSmoothPreflightCommand(h.intent,h.live,seq),null,'angle ABA requires new intent')
 assert.equal(send(auth),false)
 assert.deepEqual(auth.cancel(),cancel(request(h.p,seq,rev),token));assert.equal(auth.cancel(),null)
 const next=ui.captureAutoSmoothIntent(h.scope,h.live);assert.ok(next)
 assert.deepEqual(ui.autoSmoothPreflightCommand(next,h.live,seq+1),request(h.p,seq+1,rev))
 assert.equal(ui.autoSmoothCancelApproved(a,next,seq+1),null)
 assert.equal(ui.autoSmoothCancelCommand({...clone(h.p),revision:rev,sequence:seq+1,proof:token},h.intent,seq),null)
})
test('CORE21 exact native plan binds captured source, raw context and pose; stale ref/epoch/generation cannot authorize late proof',()=>{
 for(const mutate of [
  p=>p.mesh='Other',p=>p.smoothBefore=1,p=>p.topologyDigest='e'.repeat(64),p=>p.sourceDigest='c'.repeat(64),
  p=>p.protectedDigest='b'.repeat(64),p=>p.sharpEdgesBefore=[1],p=>p.frame++,
  p=>p.archivedSelection={active:'A',selected:['A']},p=>p.flags.use_transform_skip_children=true,
  p=>p.cursor.eulerBits[2]='00000000',p=>p.pivot='CURSOR',
  p=>{p.transform.origin[0]=5;p.transform.originBits[0]=float32Bits(5);p.transform.matrix[3]=5;p.transform.matrixBits[3]=float32Bits(5)}
 ]){const h=setup();mutate(h.reply);assert.ok(c.validateAutoSmoothPreflight(h.reply,request(h.p,seq,rev)),mutate.toString())
  assert.equal(ui.acceptAutoSmoothPreflight(h.reply,h.intent,h.live,seq),null,mutate.toString())
  assert.deepEqual(ui.autoSmoothCancelCommand(h.reply,h.intent,seq),cancel(request(h.p,seq,rev),token))
 }
 for(const mutate of [
  h=>h.live.state={...h.state},h=>{h.state.mesh=clone(h.state.mesh);h.live.mesh=h.state.mesh},
  h=>h.live.selection=clone(h.live.selection),h=>h.live.canvas={isConnected:true},h=>h.state.revision++,
  h=>h.live.epoch++,h=>h.live.generation++,h=>h.live.workspace='modeling',h=>h.live.camera='front',h=>h.live.projection='ortho',
  h=>h.state.mesh.objectAutoSmooth.sourceDigest='e'.repeat(64),h=>h.state.mesh.vertices[0][0]+=.1,
  h=>h.state.objects[1].renderHidden=true
 ]){const h=setup();mutate(h);assert.equal(ui.acceptAutoSmoothPreflight(h.reply,h.intent,h.live,seq),null,mutate.toString())
  assert.deepEqual(ui.autoSmoothCancelCommand(h.reply,h.intent,seq),cancel(request(h.p,seq,rev),token))
 }
})
test('CORE21 independently verified actual stock and evaluated display, precise original cage/pose and receipt before accept; no fake normal fallback',()=>{
 for(const mutate of [
  h=>delete h.result.objectAutoSmoothEnabled,h=>h.result.revision++,
  h=>h.result.mesh.objectAutoSmoothStock.stock.relation.groupLinkedPacked=false,h=>h.result.mesh.objectAutoSmoothStock.stock.graphSha256='a'.repeat(64),
  h=>h.result.mesh.objectAutoSmoothStock.ignoreSharpness=true,h=>h.result.mesh.objectAutoSmoothStock.angleHasUseAttribute=true,
  h=>h.result.mesh.objectAutoSmoothStock.modifier.pinLast=false,h=>h.result.mesh.modifierInfo[0].showViewport=false,
  h=>h.result.mesh.objectAutoSmooth.canAdd=true,h=>h.result.mesh.objectAutoSmooth.block=null,
  h=>delete h.result.mesh.evaluated.triNormals,h=>h.result.mesh.evaluated.nativeNormalDigest='d'.repeat(64),
  h=>h.result.mesh.evaluated.triNormals[0][0]=[0,0,0],h=>h.result.mesh.evaluated.surfaceSource='ORIGINAL',
  h=>{h.result.mesh.vertices[0][0]+=.125;h.result.mesh.evaluated.vertices[0][0]+=.125},
  h=>h.result.mesh.tri.reverse(),h=>h.result.mesh.position[0]++,h=>h.result.objects[1].renderHidden=true,
  h=>h.result.objectSelection.selected=[],h=>h.result.objectAutoSmooth.actualProtectedDigest='e'.repeat(64)
 ]){const h=setup(),a=authority(h);assert.ok(send(a));mutate(h)
  assert.equal(a.checkReceipt(h.result),false,mutate.toString())
 }
 const h=setup(),a=authority(h);assert.equal(a.checkRequest('object_shading',a.command.data,'A'),false);assert.equal(send(a),false)
 const stale=setup(),b=authority(stale);assert.ok(send(b));stale.live.angleGeneration++;assert.equal(b.checkReceipt(stale.result),false)
 for(const mutate of [
  h=>delete h.result.mesh.objectAutoSmoothStock,h=>h.result.mesh.evaluated=null,h=>h.result.mesh.modifierInfo[0].name='Other',
  h=>h.result.mesh.objectAutoSmoothStock.stock.relation.verifiedStockSource=false,h=>h.result.mesh.objectAutoSmoothStock.ignoreHasUseAttribute=true,
  h=>h.result.mesh.objectAutoSmoothStock.stock.relation.childArchive=false,h=>h.result.mesh.evaluated.triNormals.pop(),
  h=>h.result.mesh.evaluated.triNormals[0][0]=[1.00000001,0,0],h=>h.result.mesh.evaluated.sharpEdges=[3]
 ]){const h=setup();mutate(h);assert.equal(ui.captureAutoSmoothReadback(h.result),null,mutate.toString())}
})

test('CORE21 actual snapshot convention rotation:null for raw QUATERNION/AXIS_ANGLE is distinct from missing or malformed Euler data',()=>{
 for(const mode of ['QUATERNION','AXIS_ANGLE']){
  const p=plan(30);p.transform.rotationMode=mode
  const h=setup(p)
  h.state.mesh.rotation=null;h.result.mesh.rotation=null
  h.scope=ui.captureAutoSmoothScope(h.live);h.intent=ui.captureAutoSmoothIntent(h.scope,h.live)
  assert.ok(h.scope);assert.ok(h.intent);assert.ok(approval(h))
  const a=authority(h);assert.ok(send(a));assert.ok(a.checkReceipt(h.result));assert.ok(ui.captureAutoSmoothReadback(h.result))
  // A displayed Euler vector contradicts a non-Euler native raw mode.
  const k=setup(p);k.state.mesh.rotation=[0,0,0]
  k.scope=ui.captureAutoSmoothScope(k.live);k.intent=ui.captureAutoSmoothIntent(k.scope,k.live)
  assert.ok(k.scope);assert.equal(approval(k),null)
  k.result.mesh.rotation=[0,0,0];assert.equal(ui.captureAutoSmoothReadback(k.result),null)
 }
 const h=setup();h.state.mesh.rotation=null
 h.scope=ui.captureAutoSmoothScope(h.live);h.intent=ui.captureAutoSmoothIntent(h.scope,h.live)
 assert.ok(h.scope);assert.equal(approval(h),null,'Euler raw plan cannot certify non-Euler display marker')
 h.result.mesh.rotation=null;assert.equal(ui.captureAutoSmoothReadback(h.result),null)
 const malformed=setup();malformed.state.mesh.rotation='null';assert.equal(ui.captureAutoSmoothScope(malformed.live),null)
})
