import test from 'node:test'
import assert from 'node:assert/strict'
import {emptySelection,pickObject,activeSelected} from '../src/object-selection.js'
test('Shift in viewport activates an inactive member before it toggles an active member off',()=>{
  let s=emptySelection()
  for(const [id,g,selected,active] of [
    ['A','replace',['A'],'A'],['B','viewport-xor',['A','B'],'B'],
    ['A','viewport-xor',['A','B'],'A'],['A','viewport-xor',['B'],'A']
  ]){
    s=pickObject(s,id,g)
    assert.deepEqual(s,{selected,active})
  }
  assert.equal(activeSelected(s),null)
  s=pickObject(s,null)
  assert.deepEqual(s,{selected:[],active:'A'})
  assert.equal(activeSelected(s),null)
})
test('additive Outliner gesture does not duplicate an object or toggle it off',()=>{
  const s=pickObject(pickObject(pickObject(emptySelection(),'from-two-rows'),'B','extend'),'from-two-rows','extend')
  assert.deepEqual(s,{selected:['from-two-rows','B'],active:'from-two-rows'})
  assert.equal(activeSelected(s),'from-two-rows')
})
