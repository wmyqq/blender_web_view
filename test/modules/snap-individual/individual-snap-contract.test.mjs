import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as c from '../../../src/modules/snap-individual/individual-snap-contract.mjs'
import {createIndividualSnapProof} from '../../../server/modules/snap-individual/individual-snap-proof.mjs'
import {createKeepOffsetProof} from '../../../server/modules/snap-keep-offset/keep-offset-proof.mjs'
// Synthetic vectors/model certificates only, not a new actual native test.
// Fixed cancellation examples independently checked against source arithmetic.
const clone=structuredClone,f=Math.fround,bits=a=>a.map(c.float32Bits)
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const pivots=['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const command=p=>({target:p.target,objects:p.objects,active:p.active})
const request=(p,sequence=1,revision=5)=>({object:p.active,revision,sequence,selection:command(p)})
const generation={},ctx={entry:'entry-one',revision:5,generation}
function makePlan(origins,cursor=[8,-3,4],order=Object.keys(origins),pivot='MEDIAN_POINT'){
 cursor=cursor.map(f)
 const members=order.map(object=>{
  const before=origins[object].map(f)
  const after=before.map((p,i)=>f(p+f(cursor[i]-p)))
  const matrixBefore=matrix(before),matrixAfter=matrix(after)
  return {object,before,after,matrixBefore,matrixAfter,beforeBits:bits(before),afterBits:bits(after),
   matrixBeforeBits:bits(matrixBefore),matrixAfterBits:bits(matrixAfter),count:[4,6,4]}
 })
 const objects=[...order].reverse()
 return {kind:c.individualSnapKind,target:c.individualSnapTarget,objects,active:objects[0],nativeOrder:[...order],
  changed:members.filter(m=>m.before.some((x,i)=>x!==m.after[i])).map(m=>m.object),members,cursor,cursorBits:bits(cursor),
  pivot,flags:{...flags},scene:'Scene',frame:3,subframe:f(.25),archivedSelection:{active:'Saved D',selected:['Saved D']}}
}
const basic=()=>makePlan({A:[-5,1,0],B:[1,4,1],C:[8,-3,4]})
const frac=()=>makePlan({A:[900,0,0],B:[-900,0,0],C:[.00003,0,0]},[.00018,.2,.3])
const large=()=>makePlan(Object.fromEntries(Array.from({length:64},(_,i)=>['M'+i,[i*.5,1,-5]])))
const edit=(r,proof)=>({op:c.individualSnapOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const groupMeta=p=>({block:null,pivot:p.pivot,flags:clone(p.flags),cursor:[...p.cursor],cursorBits:[...p.cursorBits]})
const rowMeta=(m,post=true)=>({block:null,origin:[...(post?m.after:m.before)],originBits:[...(post?m.afterBits:m.beforeBits)],
 matrix:[...(post?m.matrixAfter:m.matrixBefore)],matrixBits:[...(post?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:35})
function response(p,revision){
 const m=p.members.find(m=>m.object===p.active)
 return {scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},objectSelection:clone(p.archivedSelection),
  objectIndividualSnapContext:groupMeta(p),objects:[...p.members.map(m=>({name:m.object,kind:'MESH',count:[...m.count],individualSnap:rowMeta(m)})),{name:'Saved D',kind:'MESH'}],
  mesh:{name:m.object,count:[...m.count],matrix:[...m.matrixAfter],position:[...m.after]},
  context:p.members.filter(x=>x.object!==p.active).slice(0,2).map(x=>({name:x.object,kind:'MESH',matrix:[...x.matrixAfter]})),
  objectIndividualSnap:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)},
  ...(revision===undefined?{}:{revision})}
}
test('strict isolated Individual Snap command accepts 1–64 ordered names, exact active, no common offset or old operation',()=>{
 const p=basic(),r=request(p),d=command(p)
 assert.deepEqual(c.parseIndividualSnapPreflight(r),r)
 assert.ok(Object.isFrozen(c.parseIndividualSnapPreflight(r).selection.objects))
 assert.ok(c.parseIndividualSnapCommand(command(makePlan({A:[1,2,3]}))))
 assert.equal(c.parseIndividualSnapCommand(command(large())).objects.length,64)
 for(const bad of [{...r,extra:true},{...r,revision:-1},{...r,revision:1.1},{...r,sequence:0},{...r,sequence:Infinity},{...r,object:'D'},
  ...[{...d,objects:[]},{...d,objects:Array.from({length:65},(_,i)=>'M'+i)},{...d,objects:['A','A'],active:'A'},
   {...d,objects:['A','\u0000B'],active:'A'},{...d,objects:['A','\ud800'],active:'A'},{...d,objects:['A','\u0080'],active:'A'},
   {...d,objects:['A','B'],active:'C'},{...d,objects:Array(3)},{...d,target:'OBJECT_SELECTION_KEEP_OFFSET'},{...d,offset:[0,0,0]}].map(selection=>({...r,selection}))])
  assert.equal(c.parseIndividualSnapPreflight(bad),null)
 const proof='a'.repeat(64)
 assert.ok(c.parseIndividualSnapConfirm(edit(r,proof)));assert.ok(c.parseIndividualSnapCancel(cancel(r,proof)))
 for(const bad of [{...edit(r,proof),op:'objects_to_cursor_keep_offset'},{...edit(r,proof),data:{...edit(r,proof).data,confirm:false}},
  {...edit(r,proof),data:{...edit(r,proof).data,expected:{}}},{...edit(r,proof),data:{...edit(r,proof).data,proof:'A'.repeat(64)}}])
  assert.equal(c.parseIndividualSnapConfirm(bad),null)
})
test('synthetic exact binary32 source illustration: all five raw pivots, overlap/mixed no-op, original order vs browser order',()=>{
 for(const pivot of pivots){
  const p=makePlan({A:[-5,1,0],B:[1,4,1],C:[8,-3,4]},[8,-3,4],['B','A','C'],pivot)
  assert.notDeepEqual(p.objects,p.nativeOrder);assert.deepEqual(p.changed,['B','A'])
  assert.deepEqual(p.members[0].after,p.members[1].after)
  assert.deepEqual(p.members[2].before,p.members[2].after)
  assert.deepEqual(c.validateIndividualSnapPlan(p,command(p)),p)
 }
 const p=frac()
 assert.equal(p.members[0].after[0],.00018310546875);assert.equal(p.members[1].after[0],.00018310546875)
 assert.equal(p.members[2].after[0],.00018000000272877514)
 assert.equal(p.members[0].afterBits[0],'00004039');assert.equal(p.members[2].afterBits[0],'62be3c39')
 assert.notEqual(p.members[0].after[0],p.cursor[0]);assert.ok(c.validateIndividualSnapPlan(p,command(p)))
 const reorder=makePlan({A:[900,0,0],B:[-900,0,0],C:[.00003,0,0]},[.00018,.2,.3],['A','C','B'])
 for(const m of p.members)assert.deepEqual(m.after,reorder.members.find(x=>x.object===m.object).after)
 assert.ok(c.validateIndividualSnapPlan(reorder,command(reorder)))
 const allNoop=makePlan({A:[8,-3,4],B:[8,-3,4]});assert.deepEqual(allNoop.changed,[]);assert.equal(c.validateIndividualSnapPlan(allNoop,command(allNoop)),null)
 assert.ok(c.validateIndividualSnapPlan(large(),command(large())))
})
test('synthetic mixed signed zero exact bits, changed subset must be numeric and complete; no common/forced target',()=>{
 const p=makePlan({A:[-0,0,-0],B:[1,2,3]},[-0,0,-0])
 assert.deepEqual(p.changed,['B'])
 assert.equal(p.members[0].beforeBits[0],'00000080')
 assert.equal(p.members[0].afterBits[0],'00000000')
 // JSON serialization normalizes -0 to +0; raw bits still distinguish.
 const wire=JSON.parse(JSON.stringify(p))
 assert.ok(c.validateIndividualSnapPlan(wire,command(wire)))
 const altered=clone(wire);altered.members[0].afterBits[0]='00000080';altered.members[0].matrixAfterBits[3]='00000080'
 assert.equal(c.validateIndividualSnapPlan(altered,command(wire)),null)
 const q=frac()
 for(const mutate of [
  x=>x.changed.reverse(),x=>x.changed.pop(),x=>x.changed.push('Other'),x=>x.changed=[],x=>x.pivot='UNKNOWN',
  x=>x.flags.use_transform_data_origin=true,x=>x.offset=[0,0,0],x=>x.offsetBits=['00000000','00000000','00000000'],
  x=>x.members[0].matrixAfterBits[1]='00000080',x=>x.members[0].beforeBits[0]='00000000',
  x=>{const m=x.members[0];m.after=[...x.cursor];m.afterBits=[...x.cursorBits];m.matrixAfter=matrix(m.after);m.matrixAfterBits=bits(m.matrixAfter)},
  x=>x.members[0].count=[120001,0,0],x=>x.members.reverse(),x=>x.cursor=[Infinity,0,0],x=>x.nativeOrder[0]='Other',
  x=>x.subframe=1.1,x=>x.archivedSelection.selected.push('Saved D')
 ]){const a=clone(q);mutate(a);assert.equal(c.validateIndividualSnapPlan(a,command(q)),null)}
 const sub=makePlan({A:[0,0,0]},[2**-149,0,0]);assert.equal(c.validateIndividualSnapPlan(sub,command(sub)),null)
})
test('native compact context/member metadata exact bits, blocked/unknown pivot flags/count/aggregate rejected',()=>{
 const p=basic(),context=groupMeta(p),m=p.members[0],meta=rowMeta(m,false)
 assert.deepEqual(c.validateIndividualSnapContextMetadata(context),context)
 assert.deepEqual(c.validateIndividualSnapMemberMetadata(meta,m.count),meta)
 for(const bad of [{...context,block:'blocked'},{...context,pivot:'UNKNOWN'},{...context,flags:{...flags,use_transform_skip_children:true}},
  {...context,cursorBits:['00000000','00000000','00000000']},{...context,cursor:[2**-149,0,0],cursorBits:bits([2**-149,0,0])}])
  assert.equal(c.validateIndividualSnapContextMetadata(bad),null)
 for(const bad of [{...meta,block:'unsupported'},{...meta,witnessCells:3},{...meta,witnessCells:120001},
  {...meta,matrixBits:Array(16)},{...meta,originBits:['00000000','00000000','00000000']},{...meta,extra:true}])
  assert.equal(c.validateIndividualSnapMemberMetadata(bad,m.count),null)
})
test('one-use separate proof bound to exact private generation, same archive/revision replacement and stale cancel harmless',async()=>{
 const p=frac(),r=request(p),store=createIndividualSnapProof(),other=createKeepOffsetProof()
 assert.equal(store.issue({...ctx,generation:null},r,p),null)
 const a=store.issue(ctx,r,p);assert.ok(a)
 assert.equal(c.validateIndividualSnapPreflight(a,r).plan.changed.length,3)
 const replacement={...ctx,generation:{}}
 assert.equal(store.cancel(replacement,cancel(r,a.proof)),false)
 assert.equal(store.consume(replacement,edit(r,a.proof)),null)
 assert.equal(store.consume(ctx,edit(r,a.proof)),null)
 const b=store.issue(ctx,r,p),r2={...r,sequence:2},next=store.issue(replacement,r2,p)
 assert.notEqual(b.proof,next.proof)
 assert.equal(store.cancel(ctx,cancel(r,b.proof)),false)
 assert.equal(store.cancel(replacement,cancel(r,b.proof)),false)
 assert.deepEqual(store.consume(replacement,edit(r2,next.proof)),{command:command(p),expected:p})
 assert.equal(store.consume(replacement,edit(r2,next.proof)),null)
 for(const bad of [{...ctx,entry:'elsewhere'},{...ctx,revision:6}]){
  const x=store.issue(ctx,r,p);assert.equal(store.consume(bad,edit(r,x.proof)),null)
 }
 const x=store.issue(ctx,r,p);x.members[0].after[0]=999
 assert.deepEqual(store.consume(ctx,edit(r,x.proof)).expected,p)
 const y=store.issue(ctx,r,p);store.observeObject('Other');assert.equal(store.consume(ctx,edit(r,y.proof)),null)
 const z=store.issue(ctx,r,p);assert.equal(store.cancel(ctx,cancel(r,z.proof)),true);assert.equal(store.cancel(ctx,cancel(r,z.proof)),false)
 // Independent established CORE17 proof is not accepted by new kind.
 const previous=JSON.parse(await readFile(new URL('../snap-keep-offset/native-plan-witnesses.json',import.meta.url),'utf8')).median
 const oldRequest={object:previous.active,revision:5,sequence:1,selection:{target:previous.target,objects:previous.objects,active:previous.active}}
 const old=other.issue(ctx,oldRequest,previous);assert.ok(old)
 assert.equal(store.issue(ctx,oldRequest,previous),null)
 const fresh=store.issue(ctx,r,p);assert.equal(store.consume(ctx,edit(r,old.proof)),null)
 assert.ok(other.consume(ctx,{op:'objects_to_cursor_keep_offset',object:oldRequest.object,revision:5,data:{...oldRequest.selection,confirm:true,sequence:1,proof:old.proof}}))
 assert.equal(store.consume(ctx,edit(r,fresh.proof)),null)
})
test('commit validates every compact selected member incl unchanged, actual timeline/archived selection and sparse rendered 64 cap',()=>{
 const p=large(),raw=response(p),api=response(p,6)
 assert.ok(c.validateIndividualSnapCommit(raw,p))
 assert.ok(c.validateIndividualSnapCommit(api,p,5));assert.equal(api.context.length,2)
 assert.equal(c.validateIndividualSnapCommit(api,p),false)
 assert.equal(c.validateIndividualSnapCommit(raw,p,5),false)
 assert.ok(c.validateIndividualSnapCommit(response(basic(),6),basic(),5))
 for(const mutate of [
  r=>r.revision=7,r=>r.scene='Wrong',r=>r.frame++,r=>r.timeline.subframe=0,
  r=>r.objectSelection.active=p.active,r=>r.objectSelection.selected=[p.active],
  r=>r.transformPivot.mode='ACTIVE_ELEMENT',r=>r.transformPivot.cursorWorld[0]+=1,r=>r.objectIndividualSnapContext.flags.use_keyframe_insert_auto=true,
  r=>r.objects.pop()&&r.objects.pop(),r=>r.objects.push(clone(r.objects[0])),
  r=>r.objects[0].individualSnap.originBits[0]='00000000',r=>r.objects[0].individualSnap.matrixBits[0]='00000000',
  r=>r.objects[0].individualSnap.witnessCells=120000,r=>r.objects[0].count[0]++,
  r=>r.mesh.position[0]+=1,r=>r.mesh.matrix[3]+=1,r=>r.context[0].matrix[3]+=1,r=>r.context.push(clone(r.context[0])),
  r=>r.objectIndividualSnap.changed.pop(),r=>r.objectIndividualSnap.archivedSelectionAfter.selected=[],
  r=>r.objectIndividualSnap.members[0].afterBits[0]='00000000'
 ]){const r=clone(api);mutate(r);assert.equal(c.validateIndividualSnapCommit(r,p,5),false)}
})
