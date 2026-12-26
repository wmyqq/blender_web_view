import test from 'node:test'
import assert from 'node:assert/strict'
import {cubePlacementSpec,spherePlacementSpec,cylinderPlacementSpec,conePlacementSpec,icoSpherePlacementSpec} from '../../../src/modules/ui-cube-placement/cube-placement.mjs'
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

test('UV Sphere uses signed bounding-square diameter, radius and cursor-bottom center',()=>{
  assert.deepEqual(spherePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,at:[2,3,2.5]})
  assert.deepEqual(spherePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,at:[-.5,3.5,-.5]})
  assert.deepEqual(spherePlacementSpec([0,0,0],[2000,-10,0],0),{radius:1000,at:[1000,-1000,1000]})
  assert.equal(spherePlacementSpec([0,0,0],[2001,0,0],0),null)
  assert.equal(spherePlacementSpec([0,0,0],[.00001,0,0],0),null)
})

test('Cylinder fixes native height to diameter, preserves signed anchor and cursor bottom, caps native depth',()=>{
  assert.deepEqual(cylinderPlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,depth:2,at:[2,3,2.5]})
  assert.deepEqual(cylinderPlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,depth:3,at:[-.5,3.5,-.5]})
  assert.deepEqual(cylinderPlacementSpec([0,0,0],[1000,-10,0],0),{radius:500,depth:1000,at:[500,-500,500]})
  assert.equal(cylinderPlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(cylinderPlacementSpec([0,0,1],[2,2,0],0),null)
})

test('Cone shares fixed-height placement envelope, native bottom radius and depth, rejects invalid plane or depth',()=>{
  assert.deepEqual(conePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,depth:2,at:[2,3,2.5]})
  assert.deepEqual(conePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,depth:3,at:[-.5,3.5,-.5]})
  assert.equal(conePlacementSpec([0,0,0],[1001,0,0],0),null)
  assert.equal(conePlacementSpec([0,0,1],[2,2,0],0),null)
})

test('Ico Sphere uses verified radius poles at subdivisions=2; nominal diameter guide and native bounds',()=>{
  assert.deepEqual(icoSpherePlacementSpec([1,2,1.5],[3,3,1.5],1.5),{radius:1,at:[2,3,2.5]})
  assert.deepEqual(icoSpherePlacementSpec([1,2,-2],[-2,4,-2],-2),{radius:1.5,at:[-.5,3.5,-.5]})
  assert.equal(icoSpherePlacementSpec([0,0,0],[2001,0,0],0),null)
})
