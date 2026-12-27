import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {captureLastOperation,currentLastOperation,publicLastOperation,planLastOperationAdjustment} from '../../../server/modules/ui-31/last-operation.mjs';

function fixture() {
  const base=randomUUID(),entry=randomUUID(),info0={revision:7,cursor:0,entries:[base]};
  const data={mode:'f',ids:[6,1,8,4],angle:5};
  const receipt=captureLastOperation({info:info0,op:'limited_dissolve',object:'Target',data,entry});
  const info={entries:[base,entry],cursor:1,revision:8,lastOperation:receipt};
  const raw={revision:8,op:'adjust_last_operation',object:'Target',data:{id:receipt.id,params:{angle:30}}};
  return {base,entry,info0,data,receipt,info,raw};
}
test('captures immutable original selection and exposes only finite allowlisted metadata',()=>{
  const {base,entry,data,receipt,info}=fixture();
  data.ids.splice(0);data.angle=60;
  assert.equal(receipt.base,base);assert.equal(receipt.entry,entry);
  assert.deepEqual(receipt.selection,{mode:'f',ids:[6,1,8,4]});
  const publicValue=publicLastOperation(info);
  assert.deepEqual(publicValue,{id:receipt.id,operation:'limited_dissolve',object:'Target',
    params:{angle:5},fields:[{key:'angle',type:'number',label:'最大角度',min:0,max:180,step:1,unit:'°'}],revision:8});
  publicValue.params.angle=12;publicValue.fields[0].max=6;
  assert.equal(publicLastOperation(info).params.angle,5);
  assert.equal(publicLastOperation(info).fields[0].max,180);
  assert.equal(publicLastOperation(info,false),null);
});
test('normalized plan reconstructs original selection, source, operator and target; replacement receipt only advances tip',()=>{
  const {info,raw,receipt,base}=fixture();
  const p=planLastOperationAdjustment(info,raw);
  assert.equal(p.base,base);assert.equal(p.object,'Target');assert.equal(p.operation,'limited_dissolve');assert.equal(p.unchanged,false);
  assert.deepEqual(p.workerData,{mode:'f',ids:[6,1,8,4],angle:30});
  p.workerData.ids.splice(0);raw.data.params.angle=12;
  const entry2=randomUUID(),next=p.receiptFor(entry2);
  assert.equal(next.id,receipt.id);assert.equal(next.base,base);assert.equal(next.entry,entry2);
  assert.equal(next.revision,9);assert.deepEqual(next.params,{angle:30});
  assert.deepEqual(next.selection,receipt.selection);
  const restarted=JSON.parse(JSON.stringify({entries:[base,entry2],cursor:1,revision:9,lastOperation:next}));
  assert.equal(publicLastOperation(restarted).params.angle,30);
  const p2=planLastOperationAdjustment(restarted,{revision:9,op:'adjust_last_operation',object:'Target',data:{id:next.id,params:{angle:5}}});
  assert.deepEqual(p2.workerData,{mode:'f',ids:[6,1,8,4],angle:5});
  assert.equal(p2.base,base);
  assert.throws(()=>p.receiptFor(base));assert.throws(()=>p.receiptFor(receipt.entry));
});
test('valid same angle is an explicit no-op; allowed numeric range includes finite decimals and endpoints',()=>{
  const {info,raw}=fixture();
  for(const angle of [0,5,5.125,180]){
    const p=planLastOperationAdjustment(info,{...raw,data:{...raw.data,params:{angle}}});
    assert.equal(p.unchanged,angle===5);assert.equal(p.workerData.angle,angle);
  }
});
test('stale, foreign, malformed or injection-shaped requests cannot choose base, selection, op or target',()=>{
  const {info,raw}=fixture(),ensure=(r,status=422)=>assert.throws(()=>planLastOperationAdjustment(info,r),e=>e.status===status);
  ensure({...raw,revision:7},409);ensure({...raw,object:'Other'},409);
  ensure({...raw,data:{...raw.data,id:randomUUID()}},409);
  ensure({...raw,data:{...raw.data,id:'bogus'}});
  ensure({...raw,extra:1});ensure({...raw,op:'limited_dissolve'});
  for(const field of ['base','ids','source','mode','operation','object'])ensure({...raw,data:{...raw.data,[field]:'attacker'}});
  for(const p of [{},{angle:-1},{angle:181},{angle:'30'},{angle:null},{angle:NaN},{angle:Infinity},{angle:true},{angle:30,ids:[0]}])
    ensure({...raw,data:{...raw.data,params:p}});
  assert.throws(()=>planLastOperationAdjustment(info,raw,false),e=>e.status===422);
});
test('private persisted receipt is invalid on detached, pruned, archived, malformed or replaced history',()=>{
  const {info,raw,receipt,base,entry}=fixture();
  for(const patch of [{cursor:0},{entries:[entry],cursor:0},{entries:[randomUUID(),entry]},
    {entries:[base,entry,randomUUID()]},{revision:9},{lastOperation:null},{lastOperation:{...receipt,id:'../path'}},
    {lastOperation:{...receipt,operation:'constructor'}},{lastOperation:{...receipt,base:entry}},
    {lastOperation:{...receipt,schema:2}},{lastOperation:{...receipt,params:{angle:'5'}}},
    {lastOperation:{...receipt,selection:{mode:'f',ids:[1,1]}}},
    {lastOperation:{...receipt,selection:{mode:'v',ids:[1,2]}}}]){
    const tampered={...info,...patch};
    assert.equal(currentLastOperation(tampered),null);
    assert.equal(publicLastOperation(tampered),null);
    assert.throws(()=>planLastOperationAdjustment(tampered,raw),e=>e.status===409);
  }
});
test('only successful eligible operations can make a new valid receipt, no dynamic adapter or malformed initial data',()=>{
  const {info0,data,entry}=fixture(),capture=(args={})=>captureLastOperation({info:info0,op:'limited_dissolve',object:'Target',data,entry,...args});
  for(const patch of [{op:'move'},{op:'primitive'},{op:'__proto__'},{enabled:false},{object:''},{entry:'invalid'},
    {data:{...data,extra:1}},{data:{...data,ids:[1]}},{data:{...data,ids:[0,0]}},{data:{...data,angle:'5'}}])
    assert.equal(capture(patch),null);
  assert.ok(capture());
});
