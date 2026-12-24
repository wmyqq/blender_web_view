import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as c from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import {createAutoSmoothProof} from '../../../server/modules/core-21-auto-smooth/auto-smooth-proof.mjs'
import {createKeepOffsetProof} from '../../../server/modules/snap-keep-offset/keep-offset-proof.mjs'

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
test('strict first-add command one active object/angle, typed native f32 and no arbitrary stock, path, graph or ignore input',()=>{
 const p=plan(),d=command(p),r=request(p)
 assert.deepEqual(c.parseAutoSmoothCommand('A',d),d);assert.deepEqual(c.parseAutoSmoothPreflight(r),r)
 assert.ok(Object.isFrozen(c.parseAutoSmoothPreflight(r).selection.selected))
 assert.deepEqual(c.autoSmoothAngleWitness(30),{angleDegrees:30,angleRadians:.5235987901687622,angleBits:'920a063f'})
 for(const n of [0,10,60,90,180,12.345,Number.MIN_VALUE]){
  const a=c.autoSmoothAngleWitness(n);assert.ok(a);assert.equal(a.angleBits,float32Bits(Math.fround(n*(Math.PI/180))))
  const p=plan(n);assert.ok(c.validateAutoSmoothPlan(p,p.object,command(p)))
 }
 for(const n of [-0,-1,180.00001,NaN,Infinity,'30',true,null])assert.equal(c.autoSmoothAngleWitness(n),null)
 for(const bad of [{...r,object:'D'},{...r,object:'\ud800'},{...r,sequence:0},{...r,revision:-1},{...r,extra:true},
  ...[{...d,mode:'EDIT'},{...d,selected:[]},{...d,selected:['A','D']},{...d,selected:Array(1)},
   {...d,assetPath:'fake.blend'},{...d,angleDegrees:-0},{...d,ignoreSharpness:true},{...d,group:'Smooth by Angle'},{...d,angleBits:'920a063f'}].map(selection=>({...r,selection}))])
  assert.equal(c.parseAutoSmoothPreflight(bad),null)
 const proof='a'.repeat(64)
 assert.deepEqual(c.parseAutoSmoothConfirm(edit(r,proof)),edit(r,proof));assert.deepEqual(c.parseAutoSmoothCancel(cancel(r,proof)),cancel(r,proof))
 for(const bad of [{...edit(r,proof),op:'object_shading'},{...edit(r,proof),data:{...edit(r,proof).data,confirm:false}},
  {...edit(r,proof),data:{...edit(r,proof).data,expected:p}},{...edit(r,proof),data:{...edit(r,proof).data,proof:'A'.repeat(64)}}])
  assert.equal(c.parseAutoSmoothConfirm(bad),null)
})
test('source preflight only: exact official runtime+stock full digest, native saved selection, already smooth valid first-add, caps and raw transforms',()=>{
 for(const n of [0,2,4]){
  const p=plan(30,n);assert.deepEqual(c.validateAutoSmoothPlan(p,p.object,command(p)),p)
  assert.notEqual(p.object,p.archivedSelection.active);assert.equal(p.modifierStackBefore.length,0)
 }
 const p=plan()
 for(const mutate of [
  x=>x.nativeVersion=[4,3,2],x=>x.nativeVersion=[5,3,0],x=>x.buildHash='Unknown',x=>x.stockExpected.assetSize++,
  x=>x.stockExpected.assetSha256='a'.repeat(64),x=>x.stockExpected.structureSha256='b'.repeat(64),x=>x.stockExpected.graphSha256='c'.repeat(64),
  x=>x.stockExpected.encoding='PACKED_FILE',x=>x.stockExpected.path='fake',x=>x.angleRadians=0,x=>x.angleBits='00000000',
  x=>x.faceCount=5,x=>x.count[0]=30001,x=>x.loopCount=11,x=>x.loopCount=120001,x=>x.smoothBefore=5,x=>x.smoothAfter=3,
  x=>x.sharpEdgesBefore=[0,0],x=>x.sharpEdgesBefore=[6],x=>x.modifierStackBefore=['NODES'],x=>x.sourceDigestAfterExpected=x.sourceDigest,
  x=>x.protectedDigest='bad',x=>x.topologyDigest='bad',x=>x.transform.matrixBits[3]='00000000',
  x=>x.transform.scaleBits[0]='00000000',x=>x.cursor.locationBits[0]='00000000',x=>x.archivedSelection.selected=['D','D'],
  x=>x.scene='',x=>x.frame=1.1,x=>x.subframe=.1,x=>x.pivot='UNKNOWN',x=>x.flags.use_transform_data_origin=1,x=>x.extra=true
 ]){const bad=clone(p);mutate(bad);assert.equal(c.validateAutoSmoothPlan(bad,p.object,command(p)),null,mutate.toString())}
})
test('separate official availability/source metadata versus actual native stock readonly relation and typed absent use_attribute',()=>{
 const p=plan(),cap=capability(),ctx=context(p),src=source(p),meta=stockMeta(p)
 assert.deepEqual(c.validateAutoSmoothCapability(cap),cap);assert.deepEqual(c.validateAutoSmoothContextMetadata(ctx),ctx)
 assert.deepEqual(c.validateAutoSmoothSourceMetadata(src),src);assert.deepEqual(c.validateAutoSmoothStockMetadata(meta),meta)
 for(const bad of [{...cap,block:'unsupported4.3'},{...cap,nativeVersion:[4,3,2]},{...cap,buildHash:'Unknown'},
  {...cap,assetSha256:'a'.repeat(64)},{...cap,graphSha256:'b'.repeat(64)}])assert.equal(c.validateAutoSmoothCapability(bad),null)
 assert.equal(c.validateAutoSmoothSourceMetadata({...src,block:'existing',canAdd:false}),null)
 assert.equal(c.validateAutoSmoothSourceMetadata({...src,modifierStack:['NODES']}),null)
 assert.equal(c.validateAutoSmoothContextMetadata({...ctx,pivot:'UNKNOWN'}),null)
 for(const mutate of [
  x=>x.block='missing',x=>x.modifier.pinLast=false,x=>x.modifier.kind='BEVEL',x=>x.modifier.name='Other',x=>x.modifierStack.push(clone(mod)),
  x=>x.ignoreSharpness=true,x=>x.ignoreSharpness=0,x=>x.angleHasUseAttribute=true,x=>x.ignoreHasUseAttribute=null,
  x=>x.angleAttributeDriven=true,x=>x.ignoreInputType='int',x=>x.angleRadians=.3,x=>{x.angleRadians=NaN;x.angleBits=null},
  x=>x.stock.linkedPacked=false,x=>x.stock.kind='PACKED_FILE',x=>x.stock.assetSha256='a'.repeat(64),x=>x.stock.graphSha256='b'.repeat(64),
  x=>x.stock.path='fake.blend',x=>x.stock.packedFileSha256='a'.repeat(64),x=>x.stock.relation.childArchive=false,
  x=>x.stock.relation.parentChildCount=2,x=>x.stock.relation.childArchiveParentIsParent=false,x=>x.stock.relation.parentPackedFile=true,
  x=>x.stock.relation.childPackedFile=true,x=>x.stock.relation.groupWeakReference=true,x=>x.stock.relation.groupMissing=true,
  x=>x.stock.relation.groupEditable=true,x=>x.stock.relation.groupUsers=2,x=>x.stock.relation.verifiedStockSource=false,
  x=>x.evaluated.sharpEdges=[3],x=>x.evaluated.sharpEdgeCount=1,x=>x.evaluated.loopCount=13,x=>x.evaluated.cornerNormalsSha256='not raw'
 ]){const bad=clone(meta);mutate(bad);assert.equal(c.validateAutoSmoothStockMetadata(bad),null,mutate.toString())}
})
test('one-use generation-bound native first-add proof exact angle selected archive revision and old-store independence',async()=>{
 const p=plan(),r=request(p),g={},ctx={entry:'entry-one',revision:5,generation:g},replacement={...ctx,generation:{}}
 const store=createAutoSmoothProof(),other=createKeepOffsetProof()
 assert.equal(store.issue({...ctx,generation:null},r,p),null)
 const a=store.issue(ctx,r,p);assert.ok(a);assert.ok(c.validateAutoSmoothPreflight(a,r))
 assert.equal(store.cancel(replacement,cancel(r,a.proof)),false);assert.equal(store.consume(replacement,edit(r,a.proof)),null)
 assert.equal(store.consume(ctx,edit(r,a.proof)),null)
 const old=store.issue(ctx,r,p),r2=request(p,2),fresh=store.issue(replacement,r2,p)
 assert.notEqual(old.proof,fresh.proof);assert.equal(store.cancel(ctx,cancel(r,old.proof)),false)
 assert.deepEqual(store.consume(replacement,edit(r2,fresh.proof)),{command:command(p),expected:p})
 assert.equal(store.consume(replacement,edit(r2,fresh.proof)),null)
 const changed=store.issue(ctx,r,p);assert.equal(store.consume(ctx,edit({...r,selection:{...r.selection,angleDegrees:31}},changed.proof)),null)
 for(const bad of [{...ctx,revision:6},{...ctx,entry:'other'}]){
  const x=store.issue(ctx,r,p);assert.equal(store.consume(bad,edit(r,x.proof)),null)
 }
 const x=store.issue(ctx,r,p);x.stockExpected.graphSha256='b'.repeat(64);assert.deepEqual(store.consume(ctx,edit(r,x.proof)).expected,p)
 const y=store.issue(ctx,r,p);store.observeObject('D');assert.equal(store.consume(ctx,edit(r,y.proof)),null)
 const z=store.issue(ctx,r,p);assert.equal(store.cancel(ctx,cancel(r,z.proof)),true);assert.equal(store.cancel(ctx,cancel(r,z.proof)),false)
 const keep=JSON.parse(await readFile(new URL('../snap-keep-offset/native-plan-witnesses.json',import.meta.url),'utf8')).median
 const oldRequest={object:keep.active,revision:5,sequence:1,selection:{target:keep.target,objects:keep.objects,active:keep.active}}
 const kp=other.issue(ctx,oldRequest,keep);assert.ok(kp);assert.equal(store.issue(ctx,oldRequest,keep),null)
 const newPlan=store.issue(ctx,r,p);assert.equal(store.consume(ctx,edit(r,kp.proof)),null)
 assert.ok(other.consume(ctx,{op:'objects_to_cursor_keep_offset',object:oldRequest.object,revision:5,data:{...oldRequest.selection,sequence:1,proof:kp.proof,confirm:true}}))
 assert.equal(store.consume(ctx,edit(r,newPlan.proof)),null)
})
test('actual typed stock receipt and raw attestation versus synthetic malformed graph/archive/source/evaluated display',()=>{
 const p=plan(),raw=response(p),api=response(p,6)
 assert.ok(c.validateAutoSmoothCommit(raw,p));assert.ok(c.validateAutoSmoothCommit(api,p,5))
 assert.equal(c.validateAutoSmoothCommit(raw,p,5),false);assert.equal(c.validateAutoSmoothCommit(api,p),false)
 const smooth=plan(30,4);assert.ok(c.validateAutoSmoothCommit(response(smooth,6),smooth,5))
 for(const mutate of [
  r=>r.revision=7,r=>r.version='4.3.2',r=>r.buildHash='other',r=>r.scene='Other',r=>r.frame++,r=>r.timeline.subframe=0,
  r=>r.objectSelection.active='A',r=>r.objectSelection.selected=['A'],r=>r.transformPivot.mode='CURSOR',r=>r.transformPivot.cursorWorld[0]+=1,
  r=>r.objectAutoSmoothCapability.block='missing asset',r=>r.objectAutoSmoothContext.cursor.eulerBits[2]='00000000',r=>r.objectAutoSmoothContext.flags.use_transform_data_origin=true,
  r=>r.objects.shift(),r=>r.objects.push(clone(r.objects[0])),r=>r.objects[0].count[0]++,
  r=>r.mesh.objectAutoSmooth.canAdd=true,r=>r.mesh.objectAutoSmooth.block=null,r=>r.mesh.modifiers.push('BEVEL'),r=>r.mesh.modifierInfo[0].kind='BEVEL',
  r=>r.mesh.objectAutoSmoothStock.sourceDigest='a'.repeat(64),r=>r.mesh.objectAutoSmoothStock.transform.matrixBits[3]='00000000',
  r=>r.mesh.objectAutoSmoothStock.stock.relation.childArchive=false,r=>r.mesh.objectAutoSmoothStock.stock.graphSha256='b'.repeat(64),
  r=>r.mesh.objectAutoSmoothStock.angleBits='00000000',r=>r.mesh.objectAutoSmoothStock.ignoreHasUseAttribute=true,
  r=>r.mesh.position[0]+=1,r=>r.mesh.matrix[3]+=1,r=>r.mesh.sharpEdges=[],
  r=>r.mesh.evaluated.vertices[0][0]+=1,r=>r.mesh.evaluated.sharpEdges=[3],r=>r.mesh.evaluated.nativeNormalDigest='a'.repeat(64),
  r=>r.mesh.evaluated.tri[0][3]=3,r=>r.mesh.evaluated.triNormals[0][0]=[0,0,0],r=>r.mesh.evaluated.surfaceSource='SOURCE',
  r=>r.objectAutoSmooth.stock.relation.groupLinkedPacked=false,r=>r.objectAutoSmooth.stock.structureSha256='a'.repeat(64),
  r=>r.objectAutoSmooth.actualSourceDigestAfter='a'.repeat(64),r=>r.objectAutoSmooth.actualProtectedDigest='a'.repeat(64),
  r=>r.objectAutoSmooth.archivedSelectionAfter.selected=[],r=>r.objectAutoSmooth.modifierStackAfter[0].pinLast=false,
  r=>r.objectAutoSmooth.evaluated.cornerNormalsSha256='b'.repeat(64),r=>r.objectAutoSmooth.angleBits='00000000'
 ]){const bad=clone(api);mutate(bad);assert.equal(c.validateAutoSmoothCommit(bad,p,5),false,mutate.toString())}
})
