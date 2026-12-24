import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as c from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import {createKeepOffsetProof} from '../../../server/modules/snap-keep-offset/keep-offset-proof.mjs'
const witnesses=JSON.parse(await readFile(new URL('./native-plan-witnesses.json',import.meta.url),'utf8'))
const clone=structuredClone
const command=p=>({target:p.target,objects:p.objects,active:p.active})
const request=(p,sequence=1,revision=7)=>({object:p.active,revision,sequence,selection:command(p)})
const context={entry:'archive-A',revision:7,generation:Object.freeze({})}
function edit(request,proof){return {op:c.keepOffsetOp,object:request.object,revision:request.revision,data:{...request.selection,sequence:request.sequence,proof,confirm:true}}}
function cancel(request,proof){return {object:request.object,revision:request.revision,sequence:request.sequence,proof}}
function response(p,revision){
 const m=p.members.find(m=>m.object===p.active)
 return {scene:p.scene,frame:p.frame,transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},objectSelection:clone(p.archivedSelection),
  mesh:{name:m.object,count:[...m.count],matrix:[...m.matrixAfter],position:[...m.after]},
  context:p.members.filter(x=>x.object!==p.active).slice(0,2).map(x=>({name:x.object,kind:'MESH',matrix:[...x.matrixAfter]})),
  objectKeepOffset:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)},
  ...(revision===undefined?{}:{revision})}
}
test('strict unique Keep Offset request, exact active and ordered 2–64 names, malformed and sparse fields rejected',()=>{
 const p=witnesses.median,r=request(p),d=command(p)
 assert.deepEqual(c.parseKeepOffsetPreflight(r),r);assert.ok(Object.isFrozen(c.parseKeepOffsetPreflight(r).selection.objects))
 for(const bad of [{...r,extra:true},{...r,revision:-1},{...r,revision:1.1},{...r,sequence:0},{...r,sequence:Infinity},{...r,object:'D'},
  ...[{...d,objects:['A']},{...d,objects:Array.from({length:65},(_,i)=>'M'+i)},{...d,objects:['A','A'],active:'A'},{...d,objects:['A','\u0000B'],active:'A'},
   {...d,objects:['A','\ud800'],active:'A'},{...d,objects:['A','\u0080'],active:'A'},{...d,objects:['A','B'],active:'C'},{...d,objects:Array(3)},
   {...d,target:'OBJECT_SELECTION'},{...d,extra:true}].map(selection=>({...r,selection}))])assert.equal(c.parseKeepOffsetPreflight(bad),null)
 const cap=request(witnesses['64']);assert.equal(c.parseKeepOffsetPreflight(cap).selection.objects.length,64)
 const phex='a'.repeat(64);assert.ok(c.parseKeepOffsetConfirm(edit(r,phex)));assert.ok(c.parseKeepOffsetCancel(cancel(r,phex)))
 for(const bad of [{...edit(r,phex),op:'objects_to_cursor'},{...edit(r,phex),data:{...edit(r,phex).data,confirm:false}},{...edit(r,phex),data:{...edit(r,phex).data,proof:'A'.repeat(64)}},
  {...edit(r,phex),data:{...edit(r,phex).data,expected:{}}}])assert.equal(c.parseKeepOffsetConfirm(bad),null)
 assert.equal(c.parseKeepOffsetCancel({...cancel(r,phex),sequence:0}),null)
})
test('actual recorded Blender 4.3.2 native Base-order witnesses: median, fractional, cancellation-ABC/ACB, 64 cap',()=>{
 for(const [id,p] of Object.entries(witnesses)){
  const validated=c.validateKeepOffsetPlan(p,command(p));assert.ok(validated,id)
  assert.ok(Object.isFrozen(validated.members[0].matrixAfterBits))
  assert.deepEqual(validated,p)
 }
 const f=witnesses.fractional
 assert.ok(new Set(f.members.map(m=>m.after[0]-m.before[0])).size>1,'rounded member displacement differs numerically')
 assert.deepEqual(f.nativeOrder,['C','A','B']);assert.notDeepEqual(f.objects,f.nativeOrder)
 const abc=witnesses['cancellation-abc'],acb=witnesses['cancellation-acb']
 assert.equal(abc.members.find(m=>m.object==='C').after[0],0.00019999999494757503)
 assert.equal(acb.members.find(m=>m.object==='C').after[0],0.0002099999983329326)
 assert.notDeepEqual(abc.offsetBits,acb.offsetBits)
 const reordered=clone(abc);reordered.nativeOrder=['A','C','B'];reordered.members=reordered.nativeOrder.map(n=>abc.members.find(m=>m.object===n))
 assert.equal(c.validateKeepOffsetPlan(reordered,command(abc)),null,'native order cannot be resorted')
})
test('signed-zero raw bits, finite exact binary32, rigid root basis and translation/member checks fail closed',()=>{
 assert.equal(c.float32Bits(-0),'00000080');assert.equal(c.float32Bits(0),'00000000')
 assert.ok(Object.is(c.float32FromBits('00000080'),-0))
 assert.deepEqual(c.decodeKeepOffsetVector([0],['00000080'],1,1000),[-0])
 assert.equal(c.float32FromBits('0000807f'),null);assert.equal(c.float32Bits(.1),null)
 assert.equal(c.decodeKeepOffsetVector([0],['01000000'],1,1000),null)
 assert.equal(c.decodeKeepOffsetVector(Array(1),['00000000'],1,1000),null)
 const p=witnesses.fractional
 const mutate=f=>{const q=clone(p);f(q);assert.equal(c.validateKeepOffsetPlan(q,command(p)),null)}
 for(const f of [
  q=>q.extra=true,q=>q.flags.use_keyframe_insert_auto=true,q=>q.pivot='CURSOR',q=>q.archivedSelection.selected.push(q.archivedSelection.selected[0]),
  q=>q.offsetBits[0]='00000000',q=>q.cursorBits[0]='00000000',q=>q.members[0].before[0]=.1,
  q=>q.members[0].matrixAfterBits[1]='00000080',q=>q.members[0].matrixAfter[1]=.5,
  q=>q.members[0].afterBits[0]='00000000',q=>q.members[0].matrixBeforeBits[3]='00000000',
  q=>q.members[0].count=[120001,0,0],q=>q.members[0].count=[0,0,1.5],q=>q.members[0].before=Array(3),
  q=>{q.members[0].after=[...q.members[0].before];q.members[0].afterBits=[...q.members[0].beforeBits]},
  q=>q.nativeOrder[1]=q.nativeOrder[0],q=>q.objects.reverse(),q=>q.members.reverse(),q=>q.subframe=1.01,q=>q.scene='\ud800'
 ])mutate(f)
 const signed=clone(p),m=signed.members[0],zero=m.matrixBefore.findIndex((x,i)=>x===0&&![3,7,11].includes(i))
 assert.ok(zero>=0)
 // Identical signed raw basis bits before+after; JSON numbers may be +0.
 m.matrixBeforeBits[zero]='00000080';m.matrixAfterBits[zero]='00000080'
 assert.ok(c.validateKeepOffsetPlan(signed,command(p)))
 m.matrixAfterBits[zero]='00000000';assert.equal(c.validateKeepOffsetPlan(signed,command(p)),null)
})
test('one-use server proof binds exact archive/revision/sequence/object/order/plan, old cancel never retires fresh owner',()=>{
 const p=witnesses.fractional,r=request(p),store=createKeepOffsetProof()
 const one=store.issue(context,r,p);assert.ok(one);assert.match(one.proof,/^[0-9a-f]{64}$/)
 const parsed=c.validateKeepOffsetPreflight(one,r);assert.ok(parsed);assert.deepEqual(parsed.plan,p)
 assert.equal(c.validateKeepOffsetPreflight({...one,revision:8},r),null)
 const two=store.issue(context,{...r,sequence:2},p);assert.ok(two);assert.notEqual(one.proof,two.proof)
 assert.equal(store.cancel(context,cancel(r,one.proof)),false)
 const consumed=store.consume(context,edit({...r,sequence:2},two.proof));assert.deepEqual(consumed,{command:command(p),expected:p})
 assert.equal(store.consume(context,edit({...r,sequence:2},two.proof)),null)
 for(const [modifyCtx,modify] of [
  [c=>({...c,entry:'archive-B'}),x=>x],[c=>({...c,revision:8}),x=>x],[c=>c,x=>({...x,object:'D'})],
  [c=>c,x=>({...x,data:{...x.data,sequence:9}})],[c=>c,x=>({...x,data:{...x.data,proof:'0'.repeat(64)}})],
  [c=>c,x=>({...x,data:{...x.data,objects:[...x.data.objects].reverse()}})]
 ]){
  const a=store.issue(context,r,p);assert.equal(store.consume(modifyCtx(context),modify(edit(r,a.proof))),null)
  assert.equal(store.consume(context,edit(r,a.proof)),null)
 }
 const a=store.issue(context,r,p);store.observeObject(r.object);assert.ok(store.consume(context,edit(r,a.proof)))
 const b=store.issue(context,r,p);store.observeObject('Other');assert.equal(store.consume(context,edit(r,b.proof)),null)
 const f=store.issue(context,r,p);f.members[0].after[0]=999;assert.deepEqual(store.consume(context,edit(r,f.proof)).expected,p)
 const g=store.issue(context,r,p);assert.equal(store.cancel(context,cancel(r,g.proof)),true);assert.equal(store.cancel(context,cancel(r,g.proof)),false)
 const bad=clone(p);bad.members[0].matrixAfterBits[0]='00000000';assert.equal(store.issue(context,r,bad),null)
})
test('actual commit receipt requires unchanged archived selection/cursor/frame and exact native result, not rendered 64-row completeness',()=>{
 const p=clone(witnesses['64'])
 // Explicit browser group differs from saved Blender native selection/active.
 p.archivedSelection={active:'UnselectedStoredActive',selected:['StoredOnly']}
 assert.ok(c.validateKeepOffsetPlan(p,command(p)))
 const raw=response(p)
 assert.ok(c.validateKeepOffsetCommit(raw,p))
 const publicResult=response(p,8);assert.ok(c.validateKeepOffsetCommit(publicResult,p,7))
 assert.equal(publicResult.context.length,2)
 assert.equal(c.validateKeepOffsetCommit(publicResult,p),false)
 assert.equal(c.validateKeepOffsetCommit(raw,p,7),false)
 for(const f of [
  r=>r.revision=9,r=>r.objectSelection={active:p.active,selected:[p.active]},r=>r.scene='wrong',r=>r.frame++,
  r=>r.transformPivot.cursorWorld[0]+=1,r=>r.transformPivot.mode='CURSOR',r=>r.mesh.matrix[3]+=1,r=>r.mesh.position[0]+=1,
  r=>r.mesh.count[0]++,r=>r.mesh.name='wrong',r=>r.context[0].matrix[3]+=1,r=>r.context.push(clone(r.context[0])),
  r=>r.objectKeepOffset.archivedSelectionAfter.selected=[],r=>r.objectKeepOffset.offsetBits[0]='00000000',
  r=>r.objectKeepOffset.members[0].afterBits[0]='00000000',r=>r.objectKeepOffset.extra=true
 ]){
  const r=clone(publicResult);f(r);assert.equal(c.validateKeepOffsetCommit(r,p,7),false)
 }
})
test('one-use Keep Offset authority cannot cross native worker generation ABA at the same archive and revision',()=>{
 const p=witnesses.median,r=request(p),store=createKeepOffsetProof(),oldGeneration={},freshGeneration={}
 const old={...context,generation:oldGeneration},fresh={...context,generation:freshGeneration}
 assert.equal(store.issue({...context,generation:undefined},r,p),null)
 const first=store.issue(old,r,p);assert.ok(first)
 // Same archive and revision, but the underlying worker has been retired and
 // a fresh worker was booted. The generation reference is never public.
 assert.equal(store.consume(fresh,edit(r,first.proof)),null)
 const newer=store.issue(fresh,r,p);assert.ok(newer);assert.notEqual(newer.proof,first.proof)
 const cancel={object:r.object,revision:r.revision,sequence:r.sequence,proof:first.proof}
 assert.equal(store.cancel(old,cancel),false);assert.equal(store.cancel(fresh,cancel),false)
 assert.deepEqual(store.consume(fresh,edit(r,newer.proof))?.command,command(p))
 assert.equal(store.consume(fresh,edit(r,newer.proof)),null)
})
