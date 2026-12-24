import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {
 keepOffsetOp,keepOffsetTarget,float32Bits
} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import * as ui from '../../../src/modules/snap-keep-offset/keep-offset-ui.mjs'
// Recorded independent native oracle plan witness data from CORE17 contract
// agent. Metadata/API envelopes here are synthetic UI test fixtures, not HTTP.
const witness=JSON.parse(await readFile(new URL('./native-plan-witnesses.json',import.meta.url),'utf8'))
const clone=structuredClone,token='b'.repeat(64),revision=7,sequence=3
const rowsFor=(p,after=false)=>p.members.map(m=>({
 name:m.object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 selectableInView:true,renderHidden:false,parent:null,collections:['Scene Collection'],count:[...m.count],
 keepOffset:{block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],
  matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100}
}))
function stateFor(p,after=false){
 const objects=rowsFor(p,after),active=objects.find(x=>x.name===p.active)
 const nativeNames=[...new Set([p.archivedSelection.active,...p.archivedSelection.selected])].filter(Boolean)
 for(const name of nativeNames)if(!objects.some(r=>r.name===name))objects.push({name,kind:'CAMERA',editable:false,
  hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,renderHidden:false,parent:null,collections:['Scene Collection'],count:null,
  keepOffset:{block:'Not mesh',origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null}})
 objects.sort((a,b)=>a.name.localeCompare(b.name))
 return {objectKeepOffsetEnabled:true,revision:revision+Number(after),scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  objectSelection:clone(p.archivedSelection),transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},
  objectKeepOffsetContext:{block:null,pivot:p.pivot,flags:clone(p.flags),cursor:[...p.cursor],cursorBits:[...p.cursorBits]},
  objects,mesh:{name:p.active,editable:true,objectHidden:false,count:[...active.count],matrix:[...active.keepOffset.matrix],position:[...active.keepOffset.origin]},
  // Deliberately only 0–2 rendered context rows: all selected metadata exists.
  context:after?p.members.filter(m=>m.object!==p.active).slice(0,2).map(m=>({name:m.object,kind:'MESH',matrix:[...m.matrixAfter]})):[],
  ...(after?{objectKeepOffset:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)}}:{})}
}
function setup(id='median',archived=null){
 const p=clone(witness[id]);if(archived)p.archivedSelection=clone(archived)
 const state=stateFor(p),selection={active:p.active,selected:[...p.objects]},
  live={enabled:true,state,mesh:state.mesh,object:p.active,selection,display:'object',tool:'select',epoch:1,generation:2,
   workspace:'layout',camera:'iso',projection:'persp',canvas:{isConnected:true}}
 const reply={...clone(p),revision,sequence,proof:token}
 return {p,state,live,reply,result:stateFor(p,true),scope:ui.captureKeepOffsetScope(live)}
}
test('CORE17 pure UI exact native eligibility, browser order/active distinct from archived and native Base order, no rendered context dependency',()=>{
 for(const id of Object.keys(witness)){
  const h=setup(id)
  assert.ok(h.scope,id)
  assert.deepEqual(h.scope.metadata.command,{target:keepOffsetTarget,objects:h.p.objects,active:h.p.active})
  assert.deepEqual(h.scope.metadata.archived,h.p.archivedSelection)
  assert.deepEqual(h.scope.metadata.members.map(m=>m.object),h.p.objects)
  assert.ok(Object.isFrozen(h.scope.metadata.members[0].beforeBits))
  assert.ok(Object.isFrozen(h.scope.metadata.command.objects))
  assert.equal(Object.isFrozen(h.state),false);assert.equal(Object.isFrozen(h.live.selection),false);assert.equal(Object.isFrozen(h.live.canvas),false)
  assert.deepEqual(ui.keepOffsetPreflightCommand(h.scope,h.live,sequence),{
   object:h.p.active,revision,sequence,selection:{target:keepOffsetTarget,objects:h.p.objects,active:h.p.active}})
  const approved=ui.acceptKeepOffsetPreflight(h.reply,h.scope,h.live,sequence)
  assert.ok(approved,id);assert.deepEqual(approved.plan,h.p);assert.ok(Object.isFrozen(approved.plan.members[0].afterBits))
  const authority=ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live})
  assert.ok(authority,id)
  assert.deepEqual(authority.command,{op:keepOffsetOp,object:h.p.active,revision,data:{
   target:keepOffsetTarget,objects:h.p.objects,active:h.p.active,sequence,proof:token,confirm:true}})
  const {op,data,object}=authority.command
  assert.ok(authority.checkRequest(op,data,object),id)
  assert.equal(authority.checkRequest(op,data,object),false)
  assert.ok(authority.checkReceipt(h.result),id);assert.equal(authority.checkReceipt(h.result),false)
  if(id==='64'){assert.equal(h.scope.metadata.members.length,64);assert.equal(h.state.context.length,0);assert.equal(h.result.context.length,2)}
  // Active+ordered browser-local selection are not replaced by saved archive.
  assert.deepEqual(h.live.selection,{active:h.p.active,selected:h.p.objects})
 }
})
test('persisted native selection may differ from browser selection; active may be unselected',()=>{
 const archived={active:'Saved camera',selected:['B']},h=setup('median',archived)
 assert.ok(h.scope)
 assert.deepEqual(h.scope.metadata.archived,archived)
 assert.notEqual(h.live.selection.active,archived.active)
 const a=ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live})
 assert.ok(a);assert.ok(a.checkRequest(a.command.op,a.command.data,a.command.object))
 assert.ok(a.checkReceipt(h.result));assert.deepEqual(h.result.objectSelection,archived)
})
test('strict independent capability, exact native raw pivot/flags, all-member metadata, scope and witness budget fail closed',()=>{
 for(const mutate of [
  h=>h.live.enabled=false,h=>delete h.state.objectKeepOffsetEnabled,h=>h.state.objectKeepOffsetEnabled=1,
  h=>h.live.display='edit',h=>h.live.tool='lasso',h=>h.live.generation=-1,h=>h.live.canvas.isConnected=false,
  h=>h.live.mesh=clone(h.state.mesh),h=>h.live.selection.selected=['A'],h=>h.live.selection.active='D',
  h=>h.live.selection.selected=['A','A','C'],h=>h.live.selection.selected=Array(3),h=>h.live.selection.selected=['A','Missing','C'],
  h=>h.state.transformPivot.mode='BOUNDING_BOX_CENTER',h=>h.state.objectKeepOffsetContext.pivot='CURSOR',
  h=>h.state.objectKeepOffsetContext.flags.use_transform_data_origin=true,
  h=>h.state.objectKeepOffsetContext.flags.use_transform_skip_children=true,
  h=>delete h.state.objectKeepOffsetContext.flags.use_keyframe_insert_auto,
  h=>h.state.objectKeepOffsetContext.flags.unknown=false,
  h=>h.state.objectKeepOffsetContext.block='Refused',h=>delete h.state.objectKeepOffsetContext,
  h=>h.state.objectKeepOffsetContext.cursorBits[0]='00000000',
  h=>h.state.transformPivot.cursorWorld=[0,0,0],h=>h.state.timeline.subframe=.1,h=>h.state.timeline.frame++,
  h=>delete h.state.objects[0].keepOffset,h=>h.state.objects[0].keepOffset.block='Refused',
  h=>h.state.objects[0].keepOffset.witnessCells=1,h=>h.state.objects[0].keepOffset.witnessCells=120000,
  h=>h.state.objects[0].keepOffset.witnessCells=120001,h=>h.state.objects[0].keepOffset.originBits[0]='00000000',
  h=>h.state.objects[0].keepOffset.matrixBits[3]='00000000',
  h=>h.state.objects[0].keepOffset.extra=true,h=>h.state.objects[0].viewportHidden=true,
  h=>h.state.objects[0].hidden=true,h=>h.state.objects[0].selectableInView=false,
  h=>h.state.objects[0].parent='D',h=>h.state.objects[0].collections.push('Other'),
  h=>h.state.objects[0].count=[1,2,3.5],h=>h.state.objects.push(h.state.objects[0]),
  h=>h.state.objectSelection.selected=['Missing'],h=>h.state.objectSelection.selected=['A','A'],
  h=>h.state.mesh.matrix[3]+=1,h=>h.state.mesh.position[0]+=1,
 ]){
  const h=setup();mutate(h);assert.equal(ui.captureKeepOffsetScope(h.live),null,String(mutate))
 }
 const h=setup('64');h.state.objects[0].keepOffset.witnessCells=120000-(63*100)
 assert.ok(ui.captureKeepOffsetScope(h.live),'exact 120000 cap')
 h.state.objects[0].keepOffset.witnessCells++;assert.equal(ui.captureKeepOffsetScope(h.live),null)
})
test('scope rejects in-place native selected metadata and identity/generation ABA before new proof/commit, even if both routes remain eligible',()=>{
 for(const mutate of [
  h=>h.live.selection={...h.live.selection},h=>h.live.selection.selected.reverse(),
  h=>h.live.state={...h.state},h=>h.live.canvas={isConnected:true},h=>h.live.workspace='model',
  h=>h.live.camera='front',h=>h.live.projection='ortho',h=>h.live.epoch++,h=>h.live.generation+=2,
  h=>h.state.objectSelection.selected.reverse(),h=>h.state.timeline.subframe=.25,
  h=>{h.state.objectKeepOffsetContext.cursor[0]+=1;h.state.objectKeepOffsetContext.cursorBits[0]=float32Bits(h.state.objectKeepOffsetContext.cursor[0]);h.state.transformPivot.cursorWorld[0]+=1},
  h=>{const m=h.state.objects[0].keepOffset;m.origin[0]+=1;m.originBits[0]=float32Bits(m.origin[0]);m.matrix[3]=m.origin[0];m.matrixBits[3]=m.originBits[0]},
  h=>{const m=h.state.objects[0].keepOffset;const i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBits[i]=m.matrixBits[i]==='00000000'?'00000080':'00000000'}
 ]){
  const h=setup();mutate(h);const fresh=ui.captureKeepOffsetScope(h.live)
  assert.ok(fresh,String(mutate));assert.equal(ui.sameKeepOffsetScope(h.scope,fresh),false,String(mutate))
  assert.equal(ui.keepOffsetPreflightCommand(h.scope,h.live,sequence),null)
  assert.equal(ui.acceptKeepOffsetPreflight(h.reply,h.scope,h.live,sequence),null)
  assert.deepEqual(ui.keepOffsetCancelCommand(h.reply,h.scope,sequence),{object:h.p.active,revision,sequence,proof:token})
 }
})
test('preflight must be exact native plan bound to frozen snapshot and cookie, own old cancel only; no legacy alias or native order inference',()=>{
 for(const mutate of [
  h=>h.reply.revision++,h=>h.reply.sequence++,h=>h.reply.proof='invalid',h=>h.reply.objects.reverse(),
  h=>h.reply.active='D',h=>h.reply.pivot='CURSOR',h=>h.reply.members[0].matrixBeforeBits[1]='00000000',
  h=>h.reply.members[0].afterBits[0]='00000000',h=>h.reply.members[0].count[0]++,
  h=>{const m=h.reply.members[0],i=m.matrixBefore.findIndex((v,i)=>v===0&&![3,7,11].includes(i));m.matrixBeforeBits[i]=m.matrixBeforeBits[i]==='00000000'?'00000080':'00000000';m.matrixAfterBits[i]=m.matrixBeforeBits[i]},
  h=>h.reply.scene='Other',h=>h.reply.frame++,h=>h.reply.subframe=.25,
  h=>h.reply.archivedSelection.active=null,
  h=>h.reply.archivedSelection.selected=[]
 ]){
  const h=setup();mutate(h)
  assert.equal(ui.acceptKeepOffsetPreflight(h.reply,h.scope,h.live,sequence),null,String(mutate))
  assert.equal(ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live}),null)
 }
 const h=setup(),a=ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live})
 assert.ok(a);const wrong={...a.command.data,target:'OBJECT_SELECTION'}
 assert.equal(a.checkRequest('objects_to_cursor',wrong,a.command.object),false)
 assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),false,'mistaken request burns authority')
 // Own cancellation token is frozen; cannot be replaced by later response.
 h.reply.proof='c'.repeat(64)
 assert.deepEqual(a.cancel(),{object:h.p.active,revision,sequence,proof:token});assert.equal(a.cancel(),null)
 assert.equal(ui.keepOffsetCancelCommand({...h.reply,sequence:sequence+1},h.scope,sequence),null)
})
test('fresh sent authority accepts only exact native result for same live epoch/owner, rejects forged receipt and no retry',()=>{
 for(const mutate of [
  h=>h.live.generation++,h=>h.live.selection={...h.live.selection},h=>h.live.enabled=false,h=>h.state.objectKeepOffsetContext.flags.use_keyframe_insert_auto=true,
  h=>h.result.revision++,h=>h.result.objectKeepOffsetEnabled=false,h=>h.result.objectKeepOffset.archivedSelectionAfter.selected=[],
  h=>h.result.objectSelection.active=null,h=>h.result.timeline.subframe=.25,h=>h.result.transformPivot.cursorWorld[0]++,
  h=>h.result.objects[0].keepOffset.origin[0]++,h=>h.result.objects[0].keepOffset.matrixBits[3]='00000000',
  h=>h.result.objects[0].keepOffset.witnessCells++,h=>h.result.objects[0].count[0]++,
  h=>h.result.objects[0].keepOffset.block='Unavailable',h=>h.result.mesh.position[0]++,
  h=>h.result.objectKeepOffset.members[0].afterBits[0]='00000000',h=>h.result.context[0].matrix[3]++
 ]){
  const h=setup(),a=ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live})
  assert.ok(a.checkRequest(a.command.op,a.command.data,a.command.object))
  mutate(h);assert.equal(a.checkReceipt(h.result),false,String(mutate))
  assert.equal(a.checkReceipt(stateFor(h.p,true)),false,'no retry of rejected result')
 }
 const h=setup(),a=ui.createKeepOffsetAuthority({reply:h.reply,scope:h.scope,sequence,liveNow:()=>h.live})
 assert.equal(a.checkReceipt(h.result),false,'no receipt without sent intent')
 a.cancel();assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),false)
})
