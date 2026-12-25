import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs'
import {autoSmoothAngleWitness,autoSmoothVersion,autoSmoothBuildHash} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {createAutoSmoothProof} from '../../../server/modules/core-21-auto-smooth/auto-smooth-proof.mjs'
import {createAutoSmoothAngleProof} from '../../../server/modules/core-22-auto-smooth-angle/auto-smooth-angle-proof.mjs'
import {fixture,fixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'

// Synthetic DTO/math and proof-store tests only, not a Blender/RNA oracle.
const copy=structuredClone
const schema=()=>({angle:{type:'FLOAT',subtype:'ANGLE',unit:'ROTATION',isArray:false,readonly:false,mode:'VALUE',attributeName:'',
 hardMinBits:float32Bits(0),hardMaxBits:float32Bits(Math.fround(Math.PI)),softMinBits:float32Bits(0),softMaxBits:float32Bits(Math.fround(Math.PI))},
 ignore:{type:'BOOLEAN',isArray:false,readonly:false,mode:'VALUE',attributeName:''}})
const digest='1'.repeat(64)
function plan(before=10,target=30){
 const state=fixtureState(fixture(before,4),true)
 return {kind:c.autoSmoothAngleKind,object:'A',mode:'OBJECT',selected:['A'],...autoSmoothAngleWitness(target),
  nativeVersion:[...autoSmoothVersion],buildHash:autoSmoothBuildHash,stockBefore:state.mesh.objectAutoSmoothStock,
  context:state.objectAutoSmoothContext,protectedDigest:digest,inputSchema:schema()}
}
const cmd=p=>({mode:p.mode,selected:p.selected,angleDegrees:p.angleDegrees})
const req=(p,sequence=1)=>({object:p.object,revision:5,sequence,selection:cmd(p)})
const edit=(r,proof)=>({op:c.autoSmoothAngleOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const context=()=>({account:'authenticated-service-1',workspace:'app-workspace',entry:'archive-entry',revision:5,object:'A',generation:{},focusGeneration:{}})
function result(p,raw=false){
 const s=fixtureState(fixture(p.angleDegrees,4),true)
 delete s.objectAutoSmooth
 s.objectAutoSmoothAngleEnabled=true
 s.mesh.objectAutoSmoothAngleStock={block:null,inputSchema:copy(p.inputSchema),protectedDigest:p.protectedDigest}
 s.objectAutoSmoothAngle={...copy(p),stockAfter:copy(s.mesh.objectAutoSmoothStock),actualProtectedDigest:p.protectedDigest,inputSchemaAfter:copy(p.inputSchema)}
 if(raw){delete s.revision;delete s.objectAutoSmoothEnabled;delete s.objectAutoSmoothAngleEnabled}
 return s
}
test('strict separate default-off feature flag and update request never carries stock paths/old angle/graph/ignore',()=>{
 assert.equal(c.autoSmoothAngleFeatureEnabled(),false)
 assert.equal(c.autoSmoothAngleFeatureEnabled({MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE:true}),false)
 assert.equal(c.autoSmoothAngleFeatureEnabled({MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE:'1'}),true)
 assert.equal(c.autoSmoothAngleFeatureEnabled({MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE:'1',MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE:'1'}),false)
 const r=req(plan()),token='a'.repeat(64)
 assert.deepEqual(c.parseAutoSmoothAnglePreflight(r),r)
 assert.deepEqual(c.parseAutoSmoothAngleConfirm(edit(r,token)),edit(r,token))
 assert.equal(c.parseAutoSmoothAngleConfirm({...edit(r,token),op:'object_auto_smooth'}),null)
 for(const extra of [{angleBits:'00000000'},{modifierName:'Smooth by Angle'},{ignoreSharpness:false},{assetPath:'/fake.blend'}])
  assert.equal(c.parseAutoSmoothAnglePreflight({...r,selection:{...r.selection,...extra}}),null)
 for(const n of [-0,-1,181,Infinity,NaN,'30',true,null])
  assert.equal(c.parseAutoSmoothAnglePreflight({...r,selection:{...r.selection,angleDegrees:n}}),null)
})
test('schema rejects unsupported RNA constant/latent attribute/imprecise scalar mode or range',()=>{
 assert.deepEqual(c.validateAutoSmoothAngleInputSchema(schema()),schema())
 for(const m of [
  s=>s.angle.type='INT',s=>s.angle.subtype='NONE',s=>s.angle.unit='NONE',s=>s.angle.isArray=true,s=>s.angle.readonly=true,
  s=>s.angle.mode='ATTRIBUTE',s=>s.angle.attributeName='unused',s=>delete s.angle.mode,s=>delete s.angle.attributeName,
  s=>s.angle.hardMinBits=float32Bits(.1),s=>s.angle.hardMaxBits=float32Bits(3.14),s=>s.angle.hardMaxBits='0000807f',
  s=>s.angle.softMinBits=float32Bits(-1),s=>s.angle.softMaxBits=s.angle.softMinBits,
  s=>s.ignore.type='FLOAT',s=>s.ignore.attributeName='unused',s=>s.ignore.mode='ATTRIBUTE',s=>s.ignore.isArray=true,
  s=>s.ignore.readonly=true,s=>delete s.ignore.mode,s=>s.ignore.extra=true
 ]){const s=schema();m(s);assert.equal(c.validateAutoSmoothAngleInputSchema(s),null,m.toString())}
})
test('actual stock prior plan exact runtime/source/graph/raw typed f32 and no-op refusal',()=>{
 for(const [a,b] of [[10,0],[10,30],[10,180],[180,10],[29.99,30.01],[0,1e-25]]){
  const p=plan(a,b);assert.deepEqual(c.validateAutoSmoothAnglePlan(p,'A',cmd(p)),p)
 }
 for(const [a,b] of [[10,10],[0,Number.MIN_VALUE],[10,10.0000000001],[180,180]]){
  const p=plan(a,b);assert.equal(c.validateAutoSmoothAnglePlan(p,'A',cmd(p)),null)
 }
 const p=plan()
 for(const m of [
  x=>x.nativeVersion=[4,3,2],x=>x.nativeVersion=Array(3),x=>x.buildHash='Unknown',x=>x.kind='OBJECT_AUTO_SMOOTH',
  x=>x.selected=Array(1),x=>x.protectedDigest='bad',x=>x.angleBits='00000000',x=>x.angleRadians+=1e-12,
  x=>x.stockBefore.angleRadians+=1e-12,x=>x.stockBefore.modifierStack.push(copy(x.stockBefore.modifier)),
  x=>x.stockBefore.stock.graphSha256='2'.repeat(64),x=>x.stockBefore.stock.relation.groupUsers=2,
  x=>x.stockBefore.ignoreSharpness=true,x=>x.stockBefore.evaluated.sharpEdges=[3],x=>x.stockBefore.protectedDigest='bad',
  x=>x.context.flags.use_keyframe_insert_auto=1,x=>x.context.archivedSelection.selected=['D','D'],
  x=>x.inputSchema.angle.mode='ATTRIBUTE',x=>x.stockBefore.stock.fakePath='bad',x=>x.extra=true
 ]){const b=copy(p);m(b);assert.equal(c.validateAutoSmoothAnglePlan(b,'A',cmd(p)),null,m.toString())}
})
function captureBefore(p){
 const prior=fixtureState(fixture(10,4),true)
 delete prior.objectAutoSmooth
 prior.revision=5
 prior.objectAutoSmoothAngleEnabled=true
 prior.mesh.objectAutoSmoothAngleStock={block:null,inputSchema:copy(p.inputSchema),protectedDigest:p.protectedDigest}
 return {state:prior,before:c.captureAutoSmoothAnglePublicBefore(prior,p)}
}
test('receipt update-only exact old state/schema/native after readback and display; identical derived normals allowed',()=>{
 const p=plan(),r=result(p),w=result(p,true),{before}=captureBefore(p)
 assert.ok(before)
 assert.ok(c.validateAutoSmoothAngleCommit(r,p,5,before))
 assert.equal(c.validateAutoSmoothAngleCommit(r,p,5),false)
 assert.ok(c.validateAutoSmoothAngleCommit(w,p))
 assert.ok(c.validateAutoSmoothAngleNativeReceipt(r.objectAutoSmoothAngle,p))
 assert.equal(c.validateAutoSmoothAngleCommit(r,p),false)
 assert.equal(c.validateAutoSmoothAngleCommit(w,p,5),false)
 assert.deepEqual(p.stockBefore.evaluated,r.objectAutoSmoothAngle.stockAfter.evaluated)
 for(const m of [
  x=>x.objectAutoSmoothAngleEnabled=false,x=>x.objectAutoSmoothEnabled=false,x=>x.revision=7,x=>x.objectAutoSmooth={},
  x=>x.objectAutoSmoothAngle.actualProtectedDigest='3'.repeat(64),
  x=>x.mesh.objectAutoSmoothAngleStock.protectedDigest='3'.repeat(64),x=>x.mesh.objectAutoSmoothAngleStock.block='unsupported',
  x=>x.mesh.objectAutoSmoothAngleStock.inputSchema.angle.mode='ATTRIBUTE',x=>x.objectAutoSmoothAngle.inputSchemaAfter.angle.mode='ATTRIBUTE',
  x=>x.objectAutoSmoothAngle.stockAfter.protectedDigest='3'.repeat(64),
  x=>x.objectAutoSmoothAngle.stockAfter.sourceDigest='3'.repeat(64),
  x=>x.objectAutoSmoothAngle.stockAfter.angleRadians+=1e-12,
  x=>x.objectAutoSmoothAngle.stockAfter.stock.graphSha256='b'.repeat(64),
  x=>x.objectAutoSmoothAngle.stockBefore.protectedDigest='3'.repeat(64),x=>x.mesh.objectAutoSmoothStock.angleBits='00000000',
  x=>x.mesh.objectAutoSmooth.canAdd=true,x=>x.mesh.objectAutoSmoothStock.evaluated.cornerNormalsSha256='b'.repeat(64),
  x=>x.mesh.evaluated.nativeNormalDigest='b'.repeat(64),x=>x.mesh.evaluated.triNormals[0][0]=[0,0,0],
  x=>x.mesh.vertices[0][0]+=1,x=>x.objects[0].hidden=true,x=>x.objectAutoSmoothContext.archivedSelection.active='A'
 ]){const b=copy(r);m(b);assert.equal(c.validateAutoSmoothAngleCommit(b,p,5,before),false,m.toString())}
})
test('proof disabled by default; first-add independent; replacement/cancel one-use and immutable copy',()=>{
 const p=plan(),r=req(p),ctx=context(),s=createAutoSmoothAngleProof({enabled:true})
 assert.equal(createAutoSmoothAngleProof().issue(ctx,r,p),null)
 const a=s.issue(ctx,r,p);assert.ok(a);assert.ok(c.validateAutoSmoothAnglePreflight(a,r))
 const r2=req(p,2),b=s.issue(ctx,r2,p)
 assert.notEqual(a.proof,b.proof);assert.equal(s.cancel(ctx,cancel(r,a.proof)),false)
 b.stockBefore.sourceDigest='b'.repeat(64);b.inputSchema.angle.attributeName='bad'
 assert.deepEqual(s.consume(ctx,edit(r2,b.proof)),{command:cmd(p),expected:p})
 assert.equal(s.consume(ctx,edit(r2,b.proof)),null)
 const d=s.issue(ctx,r,p);assert.equal(s.cancel(ctx,cancel(r,d.proof)),true);assert.equal(s.cancel(ctx,cancel(r,d.proof)),false)
 const first=fixture(30,4),old=createAutoSmoothProof(),rq={...req(p),selection:{mode:'OBJECT',selected:['A'],angleDegrees:30}}
 const q=old.issue(ctx,rq,first);assert.ok(q);assert.notEqual(s.issue(ctx,r,p).proof,q.proof)
 assert.equal(s.consume(ctx,edit(r,q.proof)),null)
 assert.equal(s.issue(ctx,r,first),null)
})
test('verified account/workspace/entry/object/focus/worker generation mismatch & ABA retire proof; cancel exact only',()=>{
 const p=plan(),r=req(p),ctx=context(),s=createAutoSmoothAngleProof({enabled:true})
 for(const [k,v] of Object.entries({account:'other',workspace:'other',entry:'other',revision:6,object:'B',generation:{},focusGeneration:{}})){
  const a=s.issue(ctx,r,p)
  assert.equal(s.cancel({...ctx,[k]:v},cancel(r,a.proof)),false)
  assert.equal(s.consume({...ctx,[k]:v},edit(r,a.proof)),null)
  assert.equal(s.consume(ctx,edit(r,a.proof)),null)
 }
 for(const k of ['generation','focusGeneration']){
  const a=s.issue(ctx,r,p);s.observeContext({...ctx,[k]:{}});s.observeContext(ctx)
  assert.equal(s.consume(ctx,edit(r,a.proof)),null)
 }
 for(const target of ['B',null]){
  const a=s.issue(ctx,r,p);s.observeObject(target);s.observeObject('A')
  assert.equal(s.consume(ctx,edit(r,a.proof)),null)
 }
 const a=s.issue(ctx,r,p);s.observeObject('A');s.observeContext(ctx)
 assert.ok(s.consume(ctx,edit(r,a.proof)))
 const b=s.issue(ctx,r,p);assert.equal(s.consume(ctx,edit({...r,selection:{...r.selection,angleDegrees:31}},b.proof)),null)
 assert.equal(s.consume(ctx,edit(r,b.proof)),null)
})
test('bind the preflight plan to independently read current certified state, not prior rounded display angle',()=>{
 const p=plan(10,30),s=result(plan(30,10))
 delete s.objectAutoSmoothAngle
 assert.equal(c.matchAutoSmoothAnglePlanReadback(p,s),true)
 assert.equal(c.matchAutoSmoothAnglePlanReadback(p,result(p)),false)
 for(const m of [
  x=>x.mesh.objectAutoSmoothAngleStock.protectedDigest='3'.repeat(64),
  x=>x.mesh.objectAutoSmoothAngleStock.inputSchema.angle.attributeName='bad',
  x=>x.mesh.objectAutoSmoothStock.stock.graphSha256='4'.repeat(64),
  x=>x.objectAutoSmoothContext.frame=99,
  x=>x.objectAutoSmoothAngleEnabled=false,
  x=>x.mesh.evaluated.nativeNormalDigest='5'.repeat(64)
 ]){const b=copy(s);m(b);assert.equal(c.matchAutoSmoothAnglePlanReadback(p,b),false)}
})

test('public guard requires immutable issued before display, refuses coherent source/evaluated tamper, pose and any original row change',()=>{
 const p=plan(),{state,before}=captureBefore(p),r=result(p)
 assert.ok(before)
 assert.ok(Object.isFrozen(before.display.source.vertices[0]))
 assert.equal(c.validateAutoSmoothAngleCommit(r,p,5,copy(before)),false)
 assert.equal(c.captureAutoSmoothAnglePublicBefore(r,p),null)
 for(const mutate of [
  x=>{x.mesh.vertices[0][0]+=1;x.mesh.evaluated.vertices[0][0]+=1},
  x=>{x.mesh.edges[0]=[0,2];x.mesh.evaluated.edges[0]=[0,2]},
  x=>{x.mesh.tri[0]=[1,0,2,0];x.mesh.evaluated.tri[0]=[1,0,2,0]},
  x=>x.mesh.scale=[2,2,2],x=>x.mesh.rotation=[1,2,3],
  x=>x.objects[1].collections=['Different'],x=>x.objects[1].parent='A',
  x=>{x.mesh.materialColors={new:true};x.mesh.evaluated.materialColors={new:true}}
 ]){const b=copy(r);mutate(b);assert.equal(c.validateAutoSmoothAngleCommit(b,p,5,before),false,mutate.toString())}
 state.mesh.vertices[0][0]=999
 assert.ok(c.validateAutoSmoothAngleCommit(r,p,5,before),'captured source cannot be changed by caller mutation')
 // A genuine changed derived normal and sharp mask may pass with new actual
 // stock/evaluated readback; this does not attest any native calculation.
 const b=copy(r),sharp=[0],normal='2'.repeat(64)
 for(const m of [b.mesh.objectAutoSmoothStock,b.objectAutoSmoothAngle.stockAfter]){
  m.evaluated.sharpEdges=sharp;m.evaluated.sharpEdgeCount=1;m.evaluated.cornerNormalsSha256=normal
 }
 b.mesh.evaluated.sharpEdges=sharp;b.mesh.evaluated.nativeNormalDigest=normal
 b.mesh.evaluated.triNormals[0][0]=[0,1,0]
 assert.ok(c.validateAutoSmoothAngleCommit(b,p,5,before))
})
