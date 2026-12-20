import assert from 'node:assert/strict'
import test from 'node:test'
import {planeHandle,signedPlaneAngle} from '../src/axis-rotate.js'

test('plane intersection and signed angle respect the world axis, even behind its positive tip',()=>{
  const pivot=[4,1,-2], n=[0,0,1]
  const a=planeHandle([5,1,8],[0,0,-1],pivot,n)
  const b=planeHandle([4,2,-12],[0,0,1],pivot,n)
  assert.deepEqual(a,[1,0,0])
  assert.deepEqual(b,[0,1,0])
  assert.equal(signedPlaneAngle(n,a,b),90)
  assert.equal(signedPlaneAngle(n,b,a),-90)
  assert.equal(signedPlaneAngle([0,0,-1],a,b),-90)
})

test('near-parallel rays, intersections behind the ray, and pivot hits are invalid',()=>{
  const pivot=[0,0,0], n=[1,0,0]
  assert.equal(planeHandle([1,0,0],[-.05,1,0],pivot,n),null)
  assert.equal(planeHandle([1,0,0],[1,0,0],pivot,n),null)
  assert.equal(signedPlaneAngle(n,[0,0,0],[0,1,0]),null)
})
