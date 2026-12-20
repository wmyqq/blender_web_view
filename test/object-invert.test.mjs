import test from 'node:test'
import assert from 'node:assert/strict'
import {invertVisibleObjects,setObjectSelectionAll} from '../src/object-selection.js'
test('object inverse retains active, does not add hidden/locked objects and preserves out-of-domain selection',()=>{
  const start={active:'A',selected:['A','Pinned']},eligible=['A','B','C']
  const result=invertVisibleObjects(start,eligible)
  assert.deepEqual(result,{active:'A',selected:['Pinned','B','C']})
  assert.deepEqual(invertVisibleObjects(result,eligible),{active:'A',selected:['Pinned','A']})
  assert.deepEqual(invertVisibleObjects({active:null,selected:[]},['A','A']),{active:null,selected:['A']})
})
test('select all and deselect all change the eligible domain without promoting the active object',()=>{
  const allowed=['A','C','C']
  const initial={active:'C',selected:['C']}
  const all=setObjectSelectionAll(initial,allowed,true)
  assert.deepEqual(all,{active:'C',selected:['C','A']})
  const none=setObjectSelectionAll(all,allowed,false)
  assert.deepEqual(none,{active:'C',selected:[]})
  assert.deepEqual(setObjectSelectionAll({active:null,selected:['Existing']},allowed,true),
    {active:null,selected:['Existing','A','C']})
})
