import {test} from 'node:test'
import assert from 'node:assert/strict'
import {booleanReturnTarget} from '../src/boolean-return.mjs'

test('cutter return is available only for the exact solo route and a selectable source',()=>{
 const mesh=name=>({name,kind:'MESH',hidden:false,selectableInView:true})
 const objects=[mesh('Original'),mesh('Other'),mesh('Cutter')], route={owner:'Original',cutter:'Cutter'}
 const selection={active:'Cutter',selected:['Cutter']}
 assert.equal(booleanReturnTarget(route,objects,selection),'Original')
 for(const s of [null,{active:'Cutter',selected:[]},{active:'Other',selected:['Other']},{active:'Cutter',selected:['Cutter','Other']}])
  assert.equal(booleanReturnTarget(route,objects,s),null)
 for(const changes of [{hidden:true},{selectableInView:false},{kind:'CAMERA'},{name:'Deleted'}])
  assert.equal(booleanReturnTarget(route,[{...objects[0],...changes},...objects.slice(1)],selection),null)
 assert.equal(booleanReturnTarget({...route,owner:'Cutter'},objects,selection),null)
 assert.equal(booleanReturnTarget(null,objects,selection),null)
})
