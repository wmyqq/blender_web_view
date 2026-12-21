import test from 'node:test'
import assert from 'node:assert/strict'
import {selectionStatus} from '../../../src/modules/core-05/selection-status.mjs'

const mesh={
  editable:true,count:[4,4,1],vertices:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]],
  edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],
}
const editing={editing:true}
test('selection counts resolved by editable domain, without changing raw totals',()=>{
  assert.deepEqual(selectionStatus(mesh,'v',[0,0,1,-1,40],editing),{totals:[4,4,1],selected:[2,1,0]})
  assert.deepEqual(selectionStatus(mesh,'e',[0,1],editing).selected,[3,2,0])
  assert.deepEqual(selectionStatus(mesh,'f',[0],editing).selected,[4,4,1])
  assert.deepEqual(selectionStatus(mesh,'f',[],editing).selected,[0,0,0])
  assert.deepEqual(selectionStatus({...mesh,hidden:{v:[0],e:[0,3],f:[0]}},'v',[0,1,2,3],editing),{totals:[4,4,1],selected:[3,2,0]})
})
test('object and timeline modes do not display edit selection',()=>{
  assert.equal(selectionStatus(mesh,'f',[0]).selected,null)
  assert.equal(selectionStatus(mesh,'f',[0],{editing:true,previewing:true}).selected,null)
  assert.equal(selectionStatus({...mesh,editable:false},'f',[0],editing).selected,null)
})
