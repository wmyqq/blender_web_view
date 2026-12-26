import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groupedRows,groupedTypeSupported,applyGroupedQuery} from '../../../src/object-select-grouped.mjs'
const row=(name,kind='MESH',hidden=false,selectableInView=true)=>({name,kind,hidden,selectableInView})
const objects=[row('Root'),row('Child'),row('Hidden','MESH',true,false),row('Locked','EMPTY',false,false),row('Curve','CURVE')]
const current={active:'Child',selected:['Child','Hidden']}
const draft={revision:1,seed:'Child',type:'PARENT',extend:false}
const result={...draft,active:'Root',visible:['Root','Child','Locked','Curve'],matches:['Root']}
test('only real native hierarchy and direct collection enums are supported',()=>{
  assert.deepEqual(groupedRows.filter(r=>groupedTypeSupported(r[0])).map(r=>r[0]),['CHILDREN_RECURSIVE','CHILDREN','PARENT','SIBLINGS','COLLECTION'])
})
test('Parent alone activates matched parent, replacement and extend exact',()=>{
  assert.deepEqual(applyGroupedQuery(current,objects,draft,result),{active:'Root',selected:['Hidden','Root']})
  assert.deepEqual(applyGroupedQuery(current,objects,{...draft,extend:true},{...result,extend:true}),{active:'Root',selected:['Child','Hidden','Root']})
  assert.deepEqual(applyGroupedQuery(current,objects,draft,{...result,active:'Child',matches:[]}),{active:'Child',selected:['Hidden']})
  const child={...draft,type:'SIBLINGS'}
  assert.deepEqual(applyGroupedQuery(current,objects,child,{...result,type:'SIBLINGS',active:'Child',matches:['Child']}),{active:'Child',selected:['Hidden','Child']})
})
test('stale, invented parent activation, unsupported and hidden/locked matches refused',()=>{
  for(const patch of [{revision:0},{seed:'Root'},{type:'CHILDREN'},{extend:true},{active:'Child'},{matches:['Root','Child']},{matches:['Locked'],active:'Locked'},{matches:['Curve'],active:'Curve'},{matches:['Hidden'],active:'Hidden'}])
    assert.equal(applyGroupedQuery(current,objects,draft,{...result,...patch}),null,JSON.stringify(patch))
  assert.equal(applyGroupedQuery(current,objects,{...draft,type:'SIBLINGS'},{...result,type:'SIBLINGS'}),null)
})
