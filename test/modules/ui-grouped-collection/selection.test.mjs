import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groupedCollectionPlan,applyGroupedQuery} from '../../../src/object-select-grouped.mjs'
const row=(name,kind,collections,visible=true,selectable=visible)=>({name,kind,collections,hidden:!visible,visibleInView:visible,selectableInView:selectable})
const objects=[row('Seed','MESH',['Alpha','Beta']),row('A','MESH',['Alpha']),row('B','EMPTY',['Beta']),
 row('Nested','MESH',['Nested']),row('H','MESH',['Alpha'],false),row('L','MESH',['Beta'],true,false),row('U','CURVE',['Beta'])]
const current={active:'Seed',selected:['Seed','Nested','H']}
const draft={revision:0,seed:'Seed',type:'COLLECTION',extend:false}
const result={...draft,active:'Seed',visible:['Seed','A','B','Nested','L','U'],
 collectionChoices:[{id:1,name:'Alpha',matches:['A','Seed']},{id:2,name:'Beta',matches:null}]}
test('explicit choice plan preserves active; replace pre-clears visible, extend retains',()=>{
 const plan=groupedCollectionPlan(current,objects,draft,result)
 assert.deepEqual(plan.base,{active:'Seed',selected:['H']})
 assert.deepEqual(plan.choices[0].selection,{active:'Seed',selected:['H','A','Seed']})
 assert.equal(plan.choices[1].selection,null)
 const extended=groupedCollectionPlan(current,objects,{...draft,extend:true},{...result,extend:true})
 assert.deepEqual(extended.base,current)
 assert.deepEqual(extended.choices[0].selection,{active:'Seed',selected:['Seed','Nested','H','A']})
 assert.equal(applyGroupedQuery(current,objects,draft,result),null)
})
test('no collection, exactly one, and explicit unavailable choice remain distinct',()=>{
 assert.deepEqual(groupedCollectionPlan(current,objects,draft,{...result,collectionChoices:[]}),{base:{active:'Seed',selected:['H']},choices:[]})
 const single=groupedCollectionPlan(current,objects,draft,{...result,collectionChoices:[result.collectionChoices[0]]})
 assert.equal(single.choices.length,1)
})
test('reject stale scope, guessed or duplicate collection, indirect/locked/unsupported matches, visible mismatch',()=>{
 const patches=[{revision:1},{seed:'A'},{active:'A'},{visible:['Seed','A','B','Nested','U']},
 {collectionChoices:[{id:1,name:'Nested',matches:['Nested']}]},
 {collectionChoices:[{id:1,name:'Alpha',matches:['Nested']}]},
 {collectionChoices:[{id:1,name:'Beta',matches:['L']}]},
 {collectionChoices:[{id:1,name:'Beta',matches:['U']}]},
 {collectionChoices:[{id:1,name:'Alpha',matches:['A']},{id:2,name:'Alpha',matches:['Seed']}]},
 {collectionChoices:Array.from({length:25},(_,i)=>({id:i+1,name:'Alpha',matches:[]}))}]
 for(const patch of patches)assert.equal(groupedCollectionPlan(current,objects,draft,{...result,...patch}),null,JSON.stringify(patch))
})
