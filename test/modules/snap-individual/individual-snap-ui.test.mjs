import test from 'node:test'
import assert from 'node:assert/strict'
import {
 individualSnapKind,individualSnapOp,individualSnapTarget,float32Bits
} from '../../../src/modules/snap-individual/individual-snap-contract.mjs'
import * as ui from '../../../src/modules/snap-individual/individual-snap-ui.mjs'
// Synthetic UI plan envelopes, NOT native engine or browser evidence.
// Fixed fixtures use only the contract's source arithmetic for known
// test witnesses, never actual scene geometry generation in the UI helper.
const clone=structuredClone,f=Math.fround,bits=a=>a.map(float32Bits),wire=o=>JSON.parse(JSON.stringify(o))
const pivots=['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const rev=7,sequence=3,token='b'.repeat(64)
const matrix=p=>[1,0,0,p[0],0,2,0,p[1],0,0,3,p[2],0,0,0,1]
function plan(origins,cursor=[8,-3,4],pivot='MEDIAN_POINT',nativeOrder=Object.keys(origins)){
 cursor=cursor.map(f)
 const members=nativeOrder.map(object=>{
  const before=origins[object].map(f),after=before.map((x,i)=>f(x+f(cursor[i]-x)))
  const matrixBefore=matrix(before),matrixAfter=matrix(after)
  return {object,before,after,matrixBefore,matrixAfter,beforeBits:bits(before),afterBits:bits(after),
   matrixBeforeBits:bits(matrixBefore),matrixAfterBits:bits(matrixAfter),count:[4,6,4]}
 })
 const objects=[...nativeOrder].reverse()
 return wire({kind:individualSnapKind,target:individualSnapTarget,objects,active:objects[0],nativeOrder:[...nativeOrder],
  changed:members.filter(m=>m.before.some((x,i)=>x!==m.after[i])).map(m=>m.object),members,
  cursor,cursorBits:bits(cursor),pivot,flags:{...flags},scene:'Scene',frame:3,subframe:.25,
  archivedSelection:{active:'Saved camera',selected:['Saved control']}})
}
const basic=(pivot='MEDIAN_POINT')=>plan({A:[-5,1,0],B:[1,4,1],C:[8,-3,4]},[8,-3,4],pivot,['B','A','C'])
const singleton=()=>plan({A:[1,2,3]},[0,1,2],'ACTIVE_ELEMENT')
const fractional=()=>plan({A:[900,0,0],B:[-900,0,0],C:[.00003,0,0]},[.00018,.2,.3],'CURSOR')
const signed=()=>plan({A:[-0,0,-0],B:[1,2,3]},[-0,0,-0],'INDIVIDUAL_ORIGINS')
const large=()=>plan(Object.fromEntries(Array.from({length:64},(_,i)=>['M'+i,[i*.5,1,-5]])),[8,-3,4],'BOUNDING_BOX_CENTER')
const allNoop=()=>plan({A:[8,-3,4],B:[8,-3,4]})
function rowMeta(m,after){
 return {block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],
  matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100}
}
function stateFor(p,after=false){
 const objects=p.members.map(m=>({name:m.object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,
  viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],
  count:[...m.count],individualSnap:rowMeta(m,after)}))
 for(const name of [p.archivedSelection.active,...p.archivedSelection.selected])if(name&&!objects.some(o=>o.name===name))
  objects.push({name,kind:'CAMERA',editable:false,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
   renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],count:null,
   individualSnap:{block:'Nonmesh',origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null}})
 objects.sort((a,b)=>a.name.localeCompare(b.name))
 const active=objects.find(o=>o.name===p.active)
 return {objectIndividualSnapEnabled:true,objectKeepOffsetEnabled:true,revision:rev+Number(after),scene:p.scene,frame:p.frame,
  timeline:{frame:p.frame,subframe:p.subframe},objectSelection:clone(p.archivedSelection),
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},
  objectIndividualSnapContext:{block:null,pivot:p.pivot,flags:clone(p.flags),cursor:[...p.cursor],cursorBits:[...p.cursorBits]},
  objects,mesh:{name:p.active,editable:true,objectHidden:false,count:[...active.count],matrix:[...active.individualSnap.matrix],position:[...active.individualSnap.origin]},
  context:after?p.members.filter(m=>m.object!==p.active).slice(0,2).map(m=>({name:m.object,kind:'MESH',matrix:[...m.matrixAfter]})):[],
  ...(after?{objectIndividualSnap:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)}}:{})}
}
function setup(p=basic()){
 const state=stateFor(p),selection={active:p.active,selected:[...p.objects]},live={enabled:true,state,mesh:state.mesh,
  object:p.active,selection,display:'object',tool:'select',epoch:1,generation:2,workspace:'layout',camera:'iso',projection:'persp',canvas:{isConnected:true}}
 return {p,state,live,scope:ui.captureIndividualSnapScope(live),reply:{...clone(p),revision:rev,sequence,proof:token},result:stateFor(p,true)}
}
function authority(h,liveNow=()=>h.live){
 return ui.createIndividualSnapAuthority({reply:h.reply,scope:h.scope,sequence,liveNow})
}
function send(a){return a.checkRequest(a.command.op,a.command.data,a.command.object)}
test('CORE18 UI exact 1–64 native scope, all five raw pivots, overlap and mixed no-op, never use rendered context or legacy offset',()=>{
 for(const p of [...pivots.map(basic),singleton(),fractional(),signed(),large()]){
  const h=setup(p)
  assert.ok(h.scope,p.pivot);assert.deepEqual(h.scope.metadata.command,{target:individualSnapTarget,objects:p.objects,active:p.active})
  assert.deepEqual(h.scope.metadata.archived,p.archivedSelection);assert.deepEqual(h.scope.metadata.members.map(m=>m.object),p.objects)
  assert.equal(Object.isFrozen(h.state),false);assert.equal(Object.isFrozen(h.live.selection),false);assert.equal(Object.isFrozen(h.live.canvas),false)
  assert.ok(Object.isFrozen(h.scope.metadata.members[0].beforeBits))
  assert.deepEqual(ui.individualSnapPreflightCommand(h.scope,h.live,sequence),
   {object:p.active,revision:rev,sequence,selection:{target:individualSnapTarget,objects:p.objects,active:p.active}})
  const approved=ui.acceptIndividualSnapPreflight(h.reply,h.scope,h.live,sequence)
  assert.ok(approved);assert.deepEqual(approved.plan,p);assert.ok(Object.isFrozen(approved.plan.changed))
  assert.notEqual(h.live.selection.active,p.archivedSelection.active)
  assert.notDeepEqual(h.live.selection.selected,p.archivedSelection.selected)
  const a=authority(h)
  assert.ok(a);assert.equal(a.kind,individualSnapKind)
  assert.deepEqual(a.command,{op:individualSnapOp,object:p.active,revision:rev,data:{
   target:individualSnapTarget,objects:p.objects,active:p.active,sequence,proof:token,confirm:true}})
  assert.ok(send(a));assert.equal(send(a),false)
  assert.ok(a.checkReceipt(h.result),p.pivot);assert.equal(a.checkReceipt(h.result),false)
  assert.deepEqual(h.live.selection,{active:p.active,selected:p.objects})
  if(p.objects.length===64){assert.equal(h.state.context.length,0);assert.equal(h.result.context.length,2)}
 }
 assert.deepEqual(basic().changed,['B','A']);assert.deepEqual(basic().members[0].after,basic().members[1].after)
 assert.equal(fractional().members[0].after[0],.00018310546875)
 assert.notEqual(fractional().members[0].after[0],fractional().cursor[0])
 assert.deepEqual(signed().changed,['B'])
 assert.equal(signed().members[0].beforeBits[0],'00000080');assert.equal(signed().members[0].afterBits[0],'00000000')
 const h=setup(allNoop());assert.ok(h.scope,'metadata is read-only individual eligibility, not a group plan')
 assert.equal(ui.acceptIndividualSnapPreflight(h.reply,h.scope,h.live,sequence),null)
 assert.equal(authority(h),null,'all numeric no-op never yields authority')
})
test('strict native independent capability and complete source metadata, pivot/flags, active/visibility, aggregate budget fail closed',()=>{
 for(const mutate of [
  h=>h.live.enabled=false,h=>delete h.state.objectIndividualSnapEnabled,h=>h.state.objectIndividualSnapEnabled=1,
  h=>h.live.display='edit',h=>h.live.tool='lasso',h=>h.live.generation=-1,h=>h.live.canvas.isConnected=false,
  h=>h.live.mesh=clone(h.state.mesh),h=>h.live.selection.selected=[],h=>h.live.selection.active='D',
  h=>h.live.selection.selected=['A','A','C'],h=>h.live.selection.selected=Array(3),h=>h.live.selection.selected=['A','Missing','C'],
  h=>h.state.transformPivot.mode='BOUNDING_BOX_CENTER',h=>h.state.objectIndividualSnapContext.pivot='CURSOR',
  h=>{h.state.transformPivot.mode='UNKNOWN';h.state.objectIndividualSnapContext.pivot='UNKNOWN'},
  h=>h.state.objectIndividualSnapContext.flags.use_transform_data_origin=true,
  h=>h.state.objectIndividualSnapContext.flags.use_transform_skip_children=true,
  h=>delete h.state.objectIndividualSnapContext.flags.use_keyframe_insert_auto,
  h=>h.state.objectIndividualSnapContext.flags.unknown=false,
  h=>h.state.objectIndividualSnapContext.block='Refused',h=>delete h.state.objectIndividualSnapContext,
  h=>h.state.objectIndividualSnapContext.cursorBits[0]='00000000',
  h=>h.state.transformPivot.cursorWorld=[0,0,0],h=>h.state.timeline.subframe=.1,h=>h.state.timeline.frame++,
  h=>{h.state.objects[0].keepOffset=clone(h.state.objects[0].individualSnap);delete h.state.objects[0].individualSnap},
  h=>h.state.objects[0].individualSnap.block='Refused',h=>h.state.objects[0].individualSnap.witnessCells=1,
  h=>h.state.objects[0].individualSnap.witnessCells=120000,h=>h.state.objects[0].individualSnap.witnessCells=120001,
  h=>h.state.objects[0].individualSnap.originBits[0]='00000000',h=>h.state.objects[0].individualSnap.matrixBits[3]='00000000',
  h=>h.state.objects[0].individualSnap.extra=true,h=>h.state.objects[0].viewportHidden=true,
  h=>h.state.objects[0].hidden=true,h=>h.state.objects[0].selectableInView=false,
  h=>h.state.objects[0].parent='D',h=>h.state.objects[0].collections.push('Other'),
  h=>h.state.objects[0].count=[1,2,3.5],h=>h.state.objects.push(h.state.objects[0]),
  h=>h.state.objectSelection.selected=['Missing'],h=>h.state.objectSelection.selected=['A','A'],
  h=>h.state.mesh.matrix[3]+=1,h=>h.state.mesh.position[0]+=1,
  h=>{const m=h.state.objects[0].individualSnap;m.matrix[0]=0;m.matrixBits[0]='00000000'},
  h=>{const m=h.state.objects[0].individualSnap;m.origin[0]=2**-149;m.originBits[0]='01000000';m.matrix[3]=m.origin[0];m.matrixBits[3]=m.originBits[0]}
 ]){
  const h=setup();mutate(h);assert.equal(ui.captureIndividualSnapScope(h.live),null,String(mutate))
 }
 const h=setup(large());h.state.objects[0].individualSnap.witnessCells=120000-63*100
 assert.ok(ui.captureIndividualSnapScope(h.live));h.state.objects[0].individualSnap.witnessCells++
 assert.equal(ui.captureIndividualSnapScope(h.live),null)
 const tooMany=setup(plan(Object.fromEntries(Array.from({length:65},(_,i)=>['M'+i,[i,0,0]]))))
 assert.equal(tooMany.scope,null)
})
test('raw pivot, cursor, member bits and source ref/generation ABA cannot accept old proof even with fresh eligibility in another pivot',()=>{
 for(const mutate of [
  h=>h.live.selection={...h.live.selection},h=>h.live.selection.selected.reverse(),h=>h.live.state={...h.state},
  h=>h.live.canvas={isConnected:true},h=>h.live.workspace='model',h=>h.live.camera='front',h=>h.live.projection='ortho',
  h=>h.live.epoch++,h=>h.live.generation+=2,h=>h.state.objectSelection.selected.push('A'),h=>h.state.timeline.subframe=.5,
  h=>{h.state.transformPivot.mode='CURSOR';h.state.objectIndividualSnapContext.pivot='CURSOR'},
  h=>{const c=h.state.objectIndividualSnapContext;c.cursor[0]+=1;c.cursorBits[0]=float32Bits(c.cursor[0]);h.state.transformPivot.cursorWorld[0]+=1},
  h=>{const m=h.state.objects[0].individualSnap;m.origin[0]+=1;m.originBits[0]=float32Bits(m.origin[0]);m.matrix[3]=m.origin[0];m.matrixBits[3]=m.originBits[0]},
  h=>{const m=h.state.objects[0].individualSnap;const i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBits[i]=m.matrixBits[i]==='00000000'?'00000080':'00000000'}
 ]){
  const h=setup();mutate(h);const fresh=ui.captureIndividualSnapScope(h.live)
  assert.ok(fresh,String(mutate));assert.equal(ui.sameIndividualSnapScope(h.scope,fresh),false)
  assert.equal(ui.individualSnapPreflightCommand(h.scope,h.live,sequence),null)
  assert.equal(ui.acceptIndividualSnapPreflight(h.reply,h.scope,h.live,sequence),null)
  assert.deepEqual(ui.individualSnapCancelCommand(h.reply,h.scope,sequence),{object:h.p.active,revision:rev,sequence,proof:token})
 }
})
test('preflight must carry complete exact changed subset, no nominal offset and no legacy or CORE17 alias; exact original token cancellation',()=>{
 for(const mutate of [
  h=>h.reply.revision++,h=>h.reply.sequence++,h=>h.reply.proof='invalid',h=>h.reply.objects.reverse(),
  h=>h.reply.active='D',h=>h.reply.pivot='CURSOR',h=>h.reply.offset=[0,0,0],h=>h.reply.changed.reverse(),
  h=>h.reply.changed=[],h=>h.reply.changed.push('C'),h=>h.reply.members[0].afterBits[0]='00000000',
  h=>h.reply.members[0].count[0]++,h=>h.reply.scene='Other',h=>h.reply.frame++,h=>h.reply.subframe=.5,
  h=>h.reply.archivedSelection.active=null,h=>h.reply.archivedSelection.selected=[],
  h=>{const m=h.reply.members[0],i=m.matrixBefore.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBeforeBits[i]=m.matrixBeforeBits[i]==='00000000'?'00000080':'00000000';m.matrixAfterBits[i]=m.matrixBeforeBits[i]}
 ]){
  const h=setup();mutate(h);assert.equal(ui.acceptIndividualSnapPreflight(h.reply,h.scope,h.live,sequence),null,String(mutate))
  assert.equal(authority(h),null)
 }
 for(const op of ['objects_to_cursor','objects_to_cursor_keep_offset']){
  const h=setup(),a=authority(h)
  assert.equal(a.checkRequest(op,a.command.data,a.command.object),false)
  assert.equal(send(a),false,'mistaken op burns local authority')
 }
 const h=setup(),a=authority(h);h.reply.proof='c'.repeat(64)
 assert.deepEqual(a.cancel(),{object:h.p.active,revision:rev,sequence,proof:token});assert.equal(a.cancel(),null)
 assert.equal(ui.individualSnapCancelCommand({...h.reply,sequence:sequence+1},h.scope,sequence),null)
})
test('actual native reply shape must contain ALL compact members, unchanged member bits and mixed signed-zero witness, never retry invalid result',()=>{
 for(const mutate of [
  h=>h.live.generation++,h=>h.live.selection={...h.live.selection},h=>h.live.enabled=false,
  h=>h.state.objectIndividualSnapContext.flags.use_keyframe_insert_auto=true,h=>h.result.revision++,
  h=>delete h.result.objectIndividualSnapEnabled,h=>h.result.objectIndividualSnap.archivedSelectionAfter.selected=[],
  h=>h.result.objectSelection.active=null,h=>h.result.timeline.subframe=.5,
  h=>h.result.transformPivot.cursorWorld[0]++,h=>h.result.objectIndividualSnap.changed.push('C'),
  h=>h.result.objects[0].individualSnap.origin[0]++,h=>h.result.objects[0].individualSnap.matrixBits[3]='00000000',
  h=>h.result.objects[0].individualSnap.witnessCells++,h=>h.result.objects[0].count[0]++,
  h=>h.result.objects.find(o=>o.name==='C').individualSnap.block='Unavailable',
  h=>h.result.objects.splice(h.result.objects.findIndex(o=>o.name==='C'),1),
  h=>h.result.mesh.position[0]++,h=>h.result.objectIndividualSnap.members[0].afterBits[0]='00000000',
  h=>h.result.context[0].matrix[3]++
 ]){
  const h=setup(),a=authority(h);assert.ok(send(a));mutate(h)
  assert.equal(a.checkReceipt(h.result),false,String(mutate));assert.equal(a.checkReceipt(stateFor(h.p,true)),false)
 }
 // The numeric-unchanged member can have a native signed-zero transition.
 // Compact actual state must retain the exact native receipt bits for it.
 const h=setup(signed()),a=authority(h);assert.ok(send(a))
 const m=h.result.objects.find(o=>o.name==='A').individualSnap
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
