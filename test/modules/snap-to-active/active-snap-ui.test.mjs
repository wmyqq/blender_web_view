import test from 'node:test'
import assert from 'node:assert/strict'
import {
 activeSnapKind,activeSnapOp,activeSnapTarget,float32Bits
} from '../../../src/modules/snap-to-active/active-snap-contract.mjs'
import * as ui from '../../../src/modules/snap-to-active/active-snap-ui.mjs'
// Synthetic UI plan envelopes, NOT native engine or browser evidence.
// Fixed fixtures use only the contract's source arithmetic for known
// test witnesses, never actual scene geometry generation in the UI helper.
const clone=structuredClone,f=Math.fround,bits=a=>a.map(float32Bits),wire=o=>JSON.parse(JSON.stringify(o))
const pivots=['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const rev=7,sequence=3,token='b'.repeat(64)
const matrix=p=>[1,0,0,p[0],0,2,0,p[1],0,0,3,p[2],0,0,0,1]
function plan(origins,cursor=[2,1,-6],pivot='MEDIAN_POINT',nativeOrder=Object.keys(origins)){
 cursor=cursor.map(f)
 const objects=[...nativeOrder].reverse(),anchor=origins[objects[0]].map(f)
 const members=nativeOrder.map(object=>{
  const before=origins[object].map(f),after=before.map((x,i)=>f(x+f(anchor[i]-x)))
  const matrixBefore=matrix(before),matrixAfter=matrix(after)
  return {object,before,after,matrixBefore,matrixAfter,beforeBits:bits(before),afterBits:bits(after),
   matrixBeforeBits:bits(matrixBefore),matrixAfterBits:bits(matrixAfter),count:[4,6,4]}
 })
 return wire({kind:activeSnapKind,target:activeSnapTarget,objects,active:objects[0],nativeOrder:[...nativeOrder],
  changed:members.filter(m=>m.before.some((x,i)=>x!==m.after[i])).map(m=>m.object),members,
  anchor,anchorBits:bits(anchor),cursor,cursorBits:bits(cursor),pivot,flags:{...flags},scene:'Scene',frame:3,subframe:.25,
  archivedSelection:{active:'Saved camera',selected:['Saved control']}})
}
const basic=(pivot='MEDIAN_POINT')=>plan({A:[-5,1,0],B:[1,4,1],C:[8,-3,4],D:[8,-3,4]},[2,1,-6],pivot,['B','A','D','C'])
const pair=()=>plan({A:[1,2,3],B:[-1,4,5]},[0,1,2],'ACTIVE_ELEMENT')
const singleton=()=>plan({A:[1,2,3]},[0,1,2],'ACTIVE_ELEMENT')
const fractional=()=>plan({A:[900,0,0],B:[-900,0,0],C:[.00018,.2,.3]},[.00003,0,0],'CURSOR')
const signed=()=>plan({A:[-0,0,-0],B:[1,2,3],C:[0,0,0]},[4,-5,1],'INDIVIDUAL_ORIGINS')
const large=()=>plan(Object.fromEntries(Array.from({length:64},(_,i)=>['M'+i,[i*.5,1,-5]])),[8,-3,4],'BOUNDING_BOX_CENTER')
const allNoop=()=>plan({A:[8,-3,4],B:[8,-3,4]})
function rowMeta(m,after){
 return {block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],
  matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100}
}
function stateFor(p,after=false){
 const objects=p.members.map(m=>({name:m.object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,
  viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],
  count:[...m.count],activeSnap:rowMeta(m,after)}))
 for(const name of [p.archivedSelection.active,...p.archivedSelection.selected])if(name&&!objects.some(o=>o.name===name))
  objects.push({name,kind:'CAMERA',editable:false,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
   renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],count:null,
   activeSnap:{block:'Nonmesh',origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null}})
 objects.sort((a,b)=>a.name.localeCompare(b.name))
 const active=objects.find(o=>o.name===p.active)
 return {objectActiveSnapEnabled:true,objectKeepOffsetEnabled:true,objectIndividualSnapEnabled:true,revision:rev+Number(after),scene:p.scene,frame:p.frame,
  timeline:{frame:p.frame,subframe:p.subframe},objectSelection:clone(p.archivedSelection),
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},
  objectActiveSnapContext:{block:null,pivot:p.pivot,flags:clone(p.flags),cursor:[...p.cursor],cursorBits:[...p.cursorBits]},
  objects,mesh:{name:p.active,editable:true,objectHidden:false,count:[...active.count],matrix:[...active.activeSnap.matrix],position:[...active.activeSnap.origin]},
  context:after?p.members.filter(m=>m.object!==p.active).slice(0,2).map(m=>({name:m.object,kind:'MESH',matrix:[...m.matrixAfter]})):[],
  ...(after?{objectActiveSnap:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)}}:{})}
}
function setup(p=basic()){
 const state=stateFor(p),selection={active:p.active,selected:[...p.objects]},live={enabled:true,state,mesh:state.mesh,
  object:p.active,selection,display:'object',tool:'select',epoch:1,generation:2,workspace:'layout',camera:'iso',projection:'persp',canvas:{isConnected:true}}
 return {p,state,live,scope:ui.captureActiveSnapScope(live),reply:{...clone(p),revision:rev,sequence,proof:token},result:stateFor(p,true)}
}
function authority(h,liveNow=()=>h.live){
 return ui.createActiveSnapAuthority({reply:h.reply,scope:h.scope,sequence,liveNow})
}
function send(a){return a.checkRequest(a.command.op,a.command.data,a.command.object)}
test('CORE19 UI exact 2–64 native scope, all five raw pivots, overlap and mixed no-op, never use rendered context or legacy offset',()=>{
 for(const p of [...pivots.map(basic),pair(),fractional(),signed(),large()]){
  const h=setup(p)
  assert.ok(h.scope,p.pivot);assert.deepEqual(h.scope.metadata.command,{target:activeSnapTarget,objects:p.objects,active:p.active})
  assert.deepEqual(h.scope.metadata.archived,p.archivedSelection);assert.deepEqual(h.scope.metadata.members.map(m=>m.object),p.objects)
  assert.equal(Object.isFrozen(h.state),false);assert.equal(Object.isFrozen(h.live.selection),false);assert.equal(Object.isFrozen(h.live.canvas),false)
  assert.ok(Object.isFrozen(h.scope.metadata.members[0].beforeBits))
  assert.deepEqual(h.scope.metadata.anchor.origin,p.anchor);assert.deepEqual(h.scope.metadata.anchor.originBits,p.anchorBits)
  const fixed=p.members.find(m=>m.object===p.active)
  assert.deepEqual(h.scope.metadata.anchor.matrixBits,fixed.matrixBeforeBits)
  assert.deepEqual(fixed.beforeBits,fixed.afterBits);assert.deepEqual(fixed.matrixBeforeBits,fixed.matrixAfterBits)
  assert.ok(!p.changed.includes(p.active));assert.notDeepEqual(p.anchor,p.cursor)
  assert.ok(Object.isFrozen(h.scope.metadata.anchor.matrixBits))
  assert.deepEqual(ui.activeSnapPreflightCommand(h.scope,h.live,sequence),
   {object:p.active,revision:rev,sequence,selection:{target:activeSnapTarget,objects:p.objects,active:p.active}})
  const approved=ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence)
  assert.ok(approved);assert.deepEqual(approved.plan,p);assert.ok(Object.isFrozen(approved.plan.changed))
  assert.notEqual(h.live.selection.active,p.archivedSelection.active)
  assert.notDeepEqual(h.live.selection.selected,p.archivedSelection.selected)
  const a=authority(h)
  assert.ok(a);assert.equal(a.kind,activeSnapKind)
  assert.deepEqual(a.command,{op:activeSnapOp,object:p.active,revision:rev,data:{
   target:activeSnapTarget,objects:p.objects,active:p.active,sequence,proof:token,confirm:true}})
  assert.ok(send(a));assert.equal(send(a),false)
  assert.ok(a.checkReceipt(h.result),p.pivot);assert.equal(a.checkReceipt(h.result),false)
  assert.deepEqual(h.live.selection,{active:p.active,selected:p.objects})
  if(p.objects.length===64){assert.equal(h.state.context.length,0);assert.equal(h.result.context.length,2)}
 }
 assert.deepEqual(basic().changed,['B','A']);assert.deepEqual(basic().members[0].after,basic().members[1].after)
 assert.equal(fractional().members[0].after[0],.00018310546875)
 assert.notEqual(fractional().members[0].after[0],fractional().anchor[0])
 assert.deepEqual(signed().changed,['B'])
 assert.equal(signed().members[0].beforeBits[0],'00000080');assert.equal(signed().members[0].afterBits[0],'00000000')
 const h=setup(allNoop());assert.ok(h.scope,'metadata is read-only individual member eligibility, not a group plan')
 assert.equal(ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence),null)
 assert.equal(authority(h),null,'all numeric no-op never yields authority')
})
test('strict native independent capability and complete source metadata, pivot/flags, active/visibility, aggregate budget fail closed',()=>{
 for(const mutate of [
  h=>h.live.enabled=false,h=>delete h.state.objectActiveSnapEnabled,h=>h.state.objectActiveSnapEnabled=1,
  h=>h.live.display='edit',h=>h.live.tool='lasso',h=>h.live.generation=-1,h=>h.live.canvas.isConnected=false,
  h=>h.live.mesh=clone(h.state.mesh),h=>h.live.selection.selected=[],h=>h.live.selection.selected=[h.p.active],h=>h.live.selection.active='D',
  h=>h.live.selection.selected=['A','A','C'],h=>h.live.selection.selected=Array(3),h=>h.live.selection.selected=['A','Missing','C'],
  h=>h.state.transformPivot.mode='BOUNDING_BOX_CENTER',h=>h.state.objectActiveSnapContext.pivot='CURSOR',
  h=>{h.state.transformPivot.mode='UNKNOWN';h.state.objectActiveSnapContext.pivot='UNKNOWN'},
  h=>h.state.objectActiveSnapContext.flags.use_transform_data_origin=true,
  h=>h.state.objectActiveSnapContext.flags.use_transform_skip_children=true,
  h=>delete h.state.objectActiveSnapContext.flags.use_keyframe_insert_auto,
  h=>h.state.objectActiveSnapContext.flags.unknown=false,
  h=>h.state.objectActiveSnapContext.block='Refused',h=>delete h.state.objectActiveSnapContext,
  h=>h.state.objectActiveSnapContext.cursorBits[0]='00000000',
  h=>h.state.transformPivot.cursorWorld=[0,0,0],h=>h.state.timeline.subframe=.1,h=>h.state.timeline.frame++,
  h=>{h.state.objects[0].keepOffset=clone(h.state.objects[0].activeSnap);delete h.state.objects[0].activeSnap},
  h=>{h.state.objects[0].individualSnap=clone(h.state.objects[0].activeSnap);delete h.state.objects[0].activeSnap},
  h=>h.state.objects[0].activeSnap.block='Refused',h=>h.state.objects[0].activeSnap.witnessCells=1,
  h=>h.state.objects[0].activeSnap.witnessCells=120000,h=>h.state.objects[0].activeSnap.witnessCells=120001,
  h=>h.state.objects[0].activeSnap.originBits[0]='00000000',h=>h.state.objects[0].activeSnap.matrixBits[3]='00000000',
  h=>h.state.objects[0].activeSnap.extra=true,h=>h.state.objects[0].viewportHidden=true,
  h=>h.state.objects[0].hidden=true,h=>h.state.objects[0].selectableInView=false,
  h=>h.state.objects[0].parent='D',h=>h.state.objects[0].collections.push('Other'),
  h=>h.state.objects[0].count=[1,2,3.5],h=>h.state.objects.push(h.state.objects[0]),
  h=>h.state.objectSelection.selected=['Missing'],h=>h.state.objectSelection.selected=['A','A'],
  h=>h.state.mesh.matrix[3]+=1,h=>h.state.mesh.position[0]+=1,
  h=>{const m=h.state.objects[0].activeSnap;m.matrix[0]=0;m.matrixBits[0]='00000000'},
  h=>{const m=h.state.objects[0].activeSnap;m.origin[0]=2**-149;m.originBits[0]='01000000';m.matrix[3]=m.origin[0];m.matrixBits[3]=m.originBits[0]}
 ]){
  const h=setup();mutate(h);assert.equal(ui.captureActiveSnapScope(h.live),null,String(mutate))
 }
 const h=setup(large());h.state.objects[0].activeSnap.witnessCells=120000-63*100
 assert.ok(ui.captureActiveSnapScope(h.live));h.state.objects[0].activeSnap.witnessCells++
 assert.equal(ui.captureActiveSnapScope(h.live),null)
 assert.equal(setup(singleton()).scope,null)
 const tooMany=setup(plan(Object.fromEntries(Array.from({length:65},(_,i)=>['M'+i,[i,0,0]]))))
 assert.equal(tooMany.scope,null)
})
test('raw pivot, cursor, member bits and source ref/generation ABA cannot accept old proof even with fresh eligibility in another pivot',()=>{
 for(const mutate of [
  h=>h.live.selection={...h.live.selection},h=>h.live.selection.selected.reverse(),h=>h.live.state={...h.state},
  h=>h.live.canvas={isConnected:true},h=>h.live.workspace='model',h=>h.live.camera='front',h=>h.live.projection='ortho',
  h=>h.live.epoch++,h=>h.live.generation+=2,h=>h.state.objectSelection.selected.push('A'),h=>h.state.timeline.subframe=.5,
  h=>{h.state.transformPivot.mode='CURSOR';h.state.objectActiveSnapContext.pivot='CURSOR'},
  h=>{const c=h.state.objectActiveSnapContext;c.cursor[0]+=1;c.cursorBits[0]=float32Bits(c.cursor[0]);h.state.transformPivot.cursorWorld[0]+=1},
  h=>{const m=h.state.objects[0].activeSnap;m.origin[0]+=1;m.originBits[0]=float32Bits(m.origin[0]);m.matrix[3]=m.origin[0];m.matrixBits[3]=m.originBits[0]},
  h=>{const m=h.state.objects[0].activeSnap;const i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBits[i]=m.matrixBits[i]==='00000000'?'00000080':'00000000'}
 ]){
  const h=setup();mutate(h);const fresh=ui.captureActiveSnapScope(h.live)
  assert.ok(fresh,String(mutate));assert.equal(ui.sameActiveSnapScope(h.scope,fresh),false)
  assert.equal(ui.activeSnapPreflightCommand(h.scope,h.live,sequence),null)
  assert.equal(ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence),null)
  assert.deepEqual(ui.activeSnapCancelCommand(h.reply,h.scope,sequence),{object:h.p.active,revision:rev,sequence,proof:token})
 }
})
test('preflight must carry complete exact changed subset, no nominal offset and no legacy or CORE17/18 alias; exact original token cancellation',()=>{
 for(const mutate of [
  h=>h.reply.revision++,h=>h.reply.sequence++,h=>h.reply.proof='invalid',h=>h.reply.objects.reverse(),
  h=>h.reply.active='D',h=>h.reply.pivot='CURSOR',h=>h.reply.offset=[0,0,0],h=>h.reply.changed.reverse(),
  h=>h.reply.changed=[],h=>h.reply.changed.push('C'),h=>h.reply.members[0].afterBits[0]='00000000',
  h=>h.reply.members[0].count[0]++,h=>h.reply.anchor[0]++,h=>h.reply.anchorBits[0]='00000000',h=>h.reply.scene='Other',h=>h.reply.frame++,h=>h.reply.subframe=.5,
  h=>h.reply.archivedSelection.active=null,h=>h.reply.archivedSelection.selected=[],
  h=>{const m=h.reply.members[0],i=m.matrixBefore.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBeforeBits[i]=m.matrixBeforeBits[i]==='00000000'?'00000080':'00000000';m.matrixAfterBits[i]=m.matrixBeforeBits[i]}
 ]){
  const h=setup();mutate(h);assert.equal(ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence),null,String(mutate))
  assert.equal(authority(h),null)
 }
 for(const op of ['objects_to_cursor','objects_to_cursor_keep_offset','objects_to_cursor_individual','cursor_place']){
  const h=setup(),a=authority(h)
  assert.equal(a.checkRequest(op,a.command.data,a.command.object),false)
  assert.equal(send(a),false,'mistaken op burns local authority')
 }
 const h=setup(),a=authority(h);h.reply.proof='c'.repeat(64)
 assert.deepEqual(a.cancel(),{object:h.p.active,revision:rev,sequence,proof:token});assert.equal(a.cancel(),null)
 assert.equal(ui.activeSnapCancelCommand({...h.reply,sequence:sequence+1},h.scope,sequence),null)
})
test('actual native reply shape must retain exact fixed anchor and ALL compact members, unchanged member bits and mixed signed-zero witness, never retry invalid result',()=>{
 for(const mutate of [
  h=>h.live.generation++,h=>h.live.selection={...h.live.selection},h=>h.live.enabled=false,
  h=>h.state.objectActiveSnapContext.flags.use_keyframe_insert_auto=true,h=>h.result.revision++,
  h=>delete h.result.objectActiveSnapEnabled,h=>h.result.objectActiveSnap.archivedSelectionAfter.selected=[],
  h=>h.result.objectSelection.active=null,h=>h.result.timeline.subframe=.5,
  h=>h.result.transformPivot.cursorWorld[0]++,h=>h.result.objectActiveSnap.changed.push('C'),
  h=>h.result.objects[0].activeSnap.origin[0]++,h=>h.result.objects[0].activeSnap.matrixBits[3]='00000000',
  h=>h.result.objects[0].activeSnap.witnessCells++,h=>h.result.objects[0].count[0]++,
  h=>h.result.objects.find(o=>o.name==='C').activeSnap.block='Unavailable',
  h=>h.result.objects.splice(h.result.objects.findIndex(o=>o.name==='C'),1),
  h=>h.result.mesh.position[0]++,h=>h.result.objectActiveSnap.members[0].afterBits[0]='00000000',
  h=>h.result.context[0].matrix[3]++
 ]){
  const h=setup(),a=authority(h);assert.ok(send(a));mutate(h)
  assert.equal(a.checkReceipt(h.result),false,String(mutate));assert.equal(a.checkReceipt(stateFor(h.p,true)),false)
 }
 // The numeric-unchanged member can have a native signed-zero transition.
 // Compact actual state must retain the exact native receipt bits for it.
 const h=setup(signed()),a=authority(h);assert.ok(send(a))
 const m=h.result.objects.find(o=>o.name==='A').activeSnap
 m.originBits[0]='00000080';m.matrixBits[3]='00000080'
 assert.equal(a.checkReceipt(h.result),false)
 const good=setup(signed()),fresh=authority(good);assert.ok(send(fresh));assert.ok(fresh.checkReceipt(good.result))
 const early=setup(),b=authority(early);assert.equal(b.checkReceipt(early.result),false);b.cancel();assert.equal(send(b),false)
})
test('one-use browser owner callback checks own busy allowance and stale generation',()=>{
 const h=setup(),calls=[],owner={current:true,busy:false}
 const a=authority(h,allowBusy=>{calls.push(allowBusy);return {...h.live,enabled:owner.current&&(!owner.busy||allowBusy)}})
 assert.ok(a);assert.ok(send(a));owner.busy=true
 assert.ok(a.checkReceipt(h.result));assert.deepEqual(calls,[false,false,true])
 const b=authority(h,allowBusy=>({...h.live,enabled:owner.current&&(!owner.busy||allowBusy)}))
 assert.equal(b,null)
 owner.busy=false;const c=authority(h,allowBusy=>({...h.live,enabled:owner.current&&(!owner.busy||allowBusy)}))
 assert.ok(send(c));owner.current=false;assert.equal(c.checkReceipt(h.result),false)
})

test('active anchor and cursor are independent, exact bit/matrix capture rejects coherent forged anchor or stale source including signed-zero',()=>{
 const h=setup(),fixed=h.scope.metadata.anchor
 // A mathematically coherent native plan for a different active anchor is
 // still stale for this UI intent; even if other points remain eligible.
 const forged=plan({A:[-5,1,0],B:[1,4,1],C:[4,7,1],D:[8,-3,4]},h.p.cursor,h.p.pivot,h.p.nativeOrder)
 const altered={...forged,revision:rev,sequence,proof:token}
 assert.equal(ui.acceptActiveSnapPreflight(altered,h.scope,h.live,sequence),null)
 assert.deepEqual(ui.activeSnapCancelCommand(altered,h.scope,sequence),{object:h.p.active,revision:rev,sequence,proof:token})
 assert.deepEqual(h.scope.metadata.anchor,fixed)
 // Native valid plan uses nonzero actual signed basis bits of the anchor;
 // in-place bit-only drift invalidates its exact public/browser scope.
 const a=h.state.objects.find(o=>o.name===h.p.active).activeSnap
 const i=a.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i))
 a.matrixBits[i]='00000080'
 const fresh=ui.captureActiveSnapScope(h.live);assert.ok(fresh)
 assert.equal(ui.sameActiveSnapScope(h.scope,fresh),false)
 assert.equal(ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence),null)
 const badAnchor=setup(plan({A:[1,2,3],B:[-0,0,0]},[9,8,7]))
 assert.ok(badAnchor.scope)
 assert.equal(authority(badAnchor),null,'native plan requiring active-origin signed zero normalization is rejected')
 for(const modify of [
  r=>{const x=r.objects.find(o=>o.name===h.p.active).activeSnap;x.matrixBits[i]='00000080'},
  r=>{const x=r.objectActiveSnap.members.find(m=>m.object===h.p.active);x.matrixBeforeBits[i]='00000080';x.matrixAfterBits[i]='00000080'},
  r=>{r.objectActiveSnap.anchor=r.objectActiveSnap.cursor;r.objectActiveSnap.anchorBits=r.objectActiveSnap.cursorBits},
  r=>{const x=r.objectActiveSnap.members.find(m=>m.object===h.p.active);x.after[0]++;x.afterBits[0]=float32Bits(x.after[0]);x.matrixAfter[3]=x.after[0];x.matrixAfterBits[3]=x.afterBits[0]},
 ]) {
  const n=setup(),proof=authority(n);assert.ok(send(proof));modify(n.result)
  assert.equal(proof.checkReceipt(n.result),false)
 }
})

test('CORE19 explicit active may be middle of requested selection, independent native archive/view order and separate peer proof families',async()=>{
 const p=basic('ACTIVE_ELEMENT');p.objects=['A','C','D','B']
 const h=setup(p)
 assert.ok(h.scope);assert.equal(h.p.active,'C')
 assert.deepEqual(h.scope.metadata.command.objects,p.objects)
 assert.deepEqual(h.p.nativeOrder,['B','A','D','C'])
 assert.deepEqual(h.scope.metadata.anchor.origin,[8,-3,4])
 const approved=ui.acceptActiveSnapPreflight(h.reply,h.scope,h.live,sequence)
 assert.ok(approved);assert.equal(approved.plan.active,'C')
 const a=authority(h);assert.ok(send(a));assert.ok(a.checkReceipt(h.result))
 for(const other of [
  {...h.reply,kind:'OBJECT_INDIVIDUAL_SNAP',target:'OBJECT_SELECTION_TO_CURSOR'},
  {...h.reply,kind:'OBJECT_KEEP_OFFSET',target:'OBJECT_SELECTION_KEEP_OFFSET',offset:[0,0,0]}
 ]){
  assert.equal(ui.acceptActiveSnapPreflight(other,h.scope,h.live,sequence),null)
  assert.equal(ui.activeSnapCancelCommand(other,h.scope,sequence),null)
 }
 const individual=await import('../../../src/modules/snap-individual/individual-snap-ui.mjs')
 const keep=await import('../../../src/modules/snap-keep-offset/keep-offset-ui.mjs')
 assert.equal(individual.captureIndividualSnapScope(h.live),null)
 assert.equal(keep.captureKeepOffsetScope(h.live),null)
 const stale=setup(p)
 stale.live.selection.active='D' // same anchor location, different object identity
 stale.live.object='D';stale.live.mesh=stale.state.mesh
 assert.equal(ui.captureActiveSnapScope(stale.live),null)
 assert.equal(ui.acceptActiveSnapPreflight(stale.reply,stale.scope,stale.live,sequence),null)
})
