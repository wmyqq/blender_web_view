import test from 'node:test'
import assert from 'node:assert/strict'
import {invertMeshSelection} from '../src/invert-selection.mjs'

test('inverse selection complements the visible active domain only and is reversible',()=>{
  const mesh={vertices:Array(6),edges:Array(7),faces:Array(2),hidden:{v:[4],e:[5],f:[]}}
  for(const [mode,old,want] of [['v',[1,3],[0,2,5]],['e',[0,1],[2,3,4,6]],['f',[0],[1]]]){
    assert.deepEqual(invertMeshSelection(mesh,mode,old),want)
    assert.deepEqual(invertMeshSelection(mesh,mode,want),old)
  }
  assert.deepEqual(invertMeshSelection(mesh,'v',[4]),[0,1,2,3,5])
  assert.deepEqual(invertMeshSelection(mesh,'f',[0,1]),[])
  assert.equal(invertMeshSelection(mesh,'object',[]),null)
})
