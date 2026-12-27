import test from 'node:test'
import assert from 'node:assert/strict'
import {captureAdjustLastOperationScope,validatedLastOperation,normalizeAdjustmentDraft,validAdjustmentFieldValue,
 adjustmentDraft,adjustmentDraftProblem,adjustLastOperationCommand} from '../../../src/modules/ui-31/adjust-last-operation-ui.mjs'
import {createAdjustLastOperationController} from '../../../src/modules/ui-31/adjust-last-operation-controller.mjs'
import {liveState,receipt,deferral,RECEIPT_ID} from './adjust-last-operation-fixtures.mjs'
const command=(angle,revision=7)=>({revision,op:'adjust_last_operation',object:'网格 Cube',data:{id:RECEIPT_ID,params:{angle}}})
function harness(submitOverride){
 let live=liveState(),messages=[],states=[]
 const ctrl=createAdjustLastOperationController({getLive:()=>live,onState:s=>states.push(s),
  submit:async payload=>{
   messages.push(payload)
   if(submitOverride)return submitOverride(payload,{change,getLive:()=>live})
   change(liveState(payload.revision+1,payload.data.params.angle));return true
  }})
 function change(next){live=next;ctrl.observe()}
 return {ctrl,change,get:()=>live,messages,states}
}
test('authoritative receipt exact schema and ID, no injected fields/operation',()=>{
 const s=captureAdjustLastOperationScope(liveState());assert.equal(s.label,'有限溶解');assert.deepEqual(adjustmentDraft(s),{angle:'5'})
 assert.equal(Object.isFrozen(s.fields),true);assert.equal(Object.isFrozen(s.params),true)
 const variants=[
  {...receipt(),id:'bad'}, {...receipt(),id:RECEIPT_ID.toUpperCase()}, {...receipt(),operation:'script'}, {...receipt(),operation:'__proto__'},
  {...receipt(),params:{angle:5,script:'x'}},{...receipt(),params:{angle:'5'}},
  {...receipt(),params:{angle:-1}},{...receipt(),params:{angle:NaN}},
  {...receipt(),fields:[{...receipt().fields[0],max:999}]},
  {...receipt(),fields:[{...receipt().fields[0],label:'<script>'}]},
  {...receipt(),fields:[{...receipt().fields[0],type:'boolean'}]},
  {...receipt(),fields:[]},{...receipt(),revision:-1},{...receipt(),revision:0},{...receipt(),object:''},{...receipt(),object:'x'.repeat(257)},
  {...receipt(),extra:1}
 ]
 variants.forEach(x=>assert.equal(validatedLastOperation(x),null))
})
test('scope requires feature, ready active document/workspace/object and exact current receipt',()=>{
 const base=liveState()
 for(const patch of [{enabled:false},{available:false},{revision:8},{object:'Another'},{documentEpoch:null},
  {workspace:''},{lastOperation:null},{lastOperation:receipt(6)},{lastOperation:{...receipt(),object:'Other'}}]){
   assert.equal(captureAdjustLastOperationScope({...base,...patch}),null)
 }
})
test('typed numeric controls support decimals, 0 and 180; reject malformed and extra keys',()=>{
 const scope=captureAdjustLastOperationScope(liveState())
 for(const n of [0,0.01,180,179.75,'0.001',' 40 ','1e2']){
  assert.deepEqual(normalizeAdjustmentDraft(scope,{angle:n}),{angle:Number(n)})
 }
 for(const n of ['', ' ', 'Infinity','0x10','1,0',-1,181,NaN,Infinity,false,null,{},'1e999']){
  assert.equal(normalizeAdjustmentDraft(scope,{angle:n}),null,String(n))
 }
 assert.equal(normalizeAdjustmentDraft(scope,{angle:'10',unknown:1}),null)
 assert.equal(adjustmentDraftProblem(scope,{angle:'5'}),'参数未改变。')
 assert.match(adjustmentDraftProblem(scope,{angle:'-1'}),/0 至 180/)
 assert.deepEqual(adjustLastOperationCommand(scope,liveState(),{angle:'5.125'}),command(5.125))
 assert.equal(adjustLastOperationCommand(scope,liveState(8),{angle:'60'}),null)
})
test('generic typed controls enforce finite bounds, integer, exact boolean and enum',()=>{
 const integer={type:'integer',min:1,max:4},number={type:'number',min:0,max:1},bool={type:'boolean'},choice={type:'enum',options:[{value:'X',label:'X 轴'}]}
 assert.equal(validAdjustmentFieldValue(integer,2),true);assert.equal(validAdjustmentFieldValue(integer,2.1),false)
 assert.equal(validAdjustmentFieldValue(number,.3),true);assert.equal(validAdjustmentFieldValue(number,Infinity),false)
 assert.equal(validAdjustmentFieldValue(bool,false),true);assert.equal(validAdjustmentFieldValue(bool,'false'),false)
 assert.equal(validAdjustmentFieldValue(choice,'X'),true);assert.equal(validAdjustmentFieldValue(choice,'Y'),false)
 assert.equal(validAdjustmentFieldValue({type:'script'},'x'),false)
})
test('cancel, unchanged angle and invalid draft never send; repeated adjustment uses new authoritative revision',async()=>{
 const h=harness(),{ctrl}=h
 assert.equal(ctrl.open(),true);assert.equal(ctrl.open(),false)
 assert.equal(await ctrl.confirm(),false)
 assert.equal(ctrl.updateDraft({angle:'181'}),true);assert.equal(await ctrl.confirm(),false)
 assert.equal(ctrl.updateDraft({angle:'30'}),true);assert.equal(ctrl.close(),true)
 assert.deepEqual(h.messages,[])
 assert.equal(ctrl.open(),true);assert.equal(ctrl.getState().draft.angle,'5')
 assert.equal(ctrl.updateDraft({angle:'35.5'}),true);assert.equal(await ctrl.confirm(),true)
 assert.equal(ctrl.getState().open,false);assert.deepEqual(h.messages,[command(35.5)])
 assert.equal(ctrl.open(),true);assert.equal(ctrl.getState().draft.angle,'35.5')
 ctrl.updateDraft({angle:'0'});assert.equal(await ctrl.confirm(),true)
 assert.deepEqual(h.messages,[command(35.5),command(0,8)])
})
test('scope invalidation retires draft without write, including feature/mode/busy guards',async()=>{
 for(const patch of [{documentEpoch:9},{workspace:'Modeling'},{object:'Another'},{revision:8},{lastOperation:null},{available:false},{enabled:false}]){
   const h=harness(),{ctrl}=h;ctrl.open();ctrl.updateDraft({angle:'10'});h.change({...h.get(),...patch})
   assert.equal(ctrl.getState().phase,'stale');assert.equal(ctrl.updateDraft({angle:'15'}),false)
   assert.equal(await ctrl.confirm(),false);assert.deepEqual(h.messages,[]);assert.equal(ctrl.close(),true)
 }
})
test('pending exactly one commit, no Escape cancellation, busy observation and expected updated receipt',async()=>{
 const wait=deferral()
 const h=harness(async(payload,{change,getLive})=>{
  change({...getLive(),available:false})
  await wait.promise
  change({...liveState(payload.revision+1,payload.data.params.angle),available:false})
  return true
 })
 const {ctrl}=h;ctrl.open();ctrl.updateDraft({angle:'60'})
 const request=ctrl.confirm();assert.equal(ctrl.getState().phase,'applying')
 assert.equal(await ctrl.confirm(),false);assert.equal(ctrl.close(),false);assert.equal(ctrl.updateDraft({angle:'45'}),false)
 assert.deepEqual(h.messages,[command(60)])
 wait.resolve();assert.equal(await request,true);assert.equal(ctrl.getState().phase,'closed')
 h.change(liveState(8,60));assert.equal(ctrl.open(),true);assert.equal(ctrl.getState().draft.angle,'60')
})
test('foreign scope while pending cannot enable stale apply or reopen until transport settles',async()=>{
 const wait=deferral(),h=harness(async()=>wait.promise),{ctrl}=h
 ctrl.open();ctrl.updateDraft({angle:'40'});const request=ctrl.confirm()
 h.change({...h.get(),documentEpoch:9});assert.equal(ctrl.getState().phase,'stale')
 assert.equal(ctrl.close(),true);assert.equal(ctrl.open(),false);assert.equal(await ctrl.confirm(),false)
 wait.resolve(false);assert.equal(await request,false);assert.equal(ctrl.getState().phase,'closed')
 assert.equal(ctrl.open(),true);assert.equal(h.messages.length,1)
})
test('failed native edit stays recoverable at original receipt; no auto retry',async()=>{
 const h=harness(async()=>false);h.ctrl.open();h.ctrl.updateDraft({angle:'20'})
 assert.equal(await h.ctrl.confirm(),false);assert.equal(h.ctrl.getState().phase,'error')
 assert.deepEqual(h.messages,[command(20)]);assert.equal(h.ctrl.close(),true)
})
test('transport success not accepted without authoritative new receipt',async()=>{
 const h=harness(async()=>true);h.ctrl.open();h.ctrl.updateDraft({angle:'20'})
 assert.equal(await h.ctrl.confirm(),false);assert.equal(h.ctrl.getState().phase,'error')
 assert.deepEqual(h.messages,[command(20)])
})
test('unrelated revision/receipt response cannot confirm; lost response does not auto-write',async()=>{
 const h=harness(async(payload,{change})=>{change(liveState(8,99));return true})
 h.ctrl.open();h.ctrl.updateDraft({angle:'60'});assert.equal(await h.ctrl.confirm(),false)
 assert.equal(h.ctrl.getState().phase,'stale');assert.deepEqual(h.messages,[command(60)])
 const lost=harness(async()=>{throw Error('connection lost')});lost.ctrl.open();lost.ctrl.updateDraft({angle:20})
 assert.equal(await lost.ctrl.confirm(),false);assert.equal(lost.ctrl.getState().phase,'error');assert.equal(lost.messages.length,1)
})
test('synchronous scope invalidation before send suppresses POST',async()=>{
 let live=liveState(),calls=0,ctrl
 ctrl=createAdjustLastOperationController({getLive:()=>live,submit:()=>{calls++;return true},onState:s=>{
  if(s.phase==='applying'){live={...live,documentEpoch:9};ctrl.observe()}
 }})
 ctrl.open();ctrl.updateDraft({angle:30});assert.equal(await ctrl.confirm(),false);assert.equal(calls,0)
})
