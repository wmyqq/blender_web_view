import test from 'node:test'
import assert from 'node:assert/strict'
import {cubePlacementSpec} from '../../../src/modules/ui-cube-placement/cube-placement.mjs'
test('fixed cube uses larger world-plane delta, signed corner anchoring, and cursor Z bottom',()=>{
  assert.deepEqual(cubePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{size:2,at:[2,3,2.5]})
  assert.deepEqual(cubePlacementSpec([1,2,-2],[-2,4,-2],-2),{size:3,at:[-.5,3.5,-.5]})
})
test('reject invalid plane, zero-length gesture, unsupported size or world bounds',()=>{
  for(const args of [
    [[0,0,0],[0,0,0],0],[[0,0,0],[1001,0,0],0],[[0,0,0],[1,2,2],0],
    [[9999,1,0],[9999,4,0],0],[[0,0,9999],[2,4,9999],9999],
    [[0,0,0],[NaN,1,0],0],
  ])assert.equal(cubePlacementSpec(...args),null)
})
