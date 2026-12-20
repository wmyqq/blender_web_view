import test from 'node:test'
import assert from 'node:assert/strict'
import {similarEdgeDirections} from '../src/edge-by-direction.mjs'
const lines=[
 [[0,0,0],[1,0,0]],[[4,0,0],[2,0,0]],
 [[0,2,0],[1,2.2,0]],[[3,2,0],[3,3,0]],
 [[0,4,0],[1,4,0]],[[4,4,0],[4,4,0]]
]
const mesh={
 vertices:lines.flat(), edges:lines.map((_,i)=>[i*2,i*2+1]),
 matrix:[2,0,0,500,0,1,0,-200,0,0,1,100,0,0,0,1], hidden:{e:[4],v:[]}
}
test('edge direction: opposite winding, world-space angle, hidden, no valid seed',()=>{
  assert.deepEqual(similarEdgeDirections(mesh,[0],0),[0,1])
  assert.deepEqual(similarEdgeDirections(mesh,[0],6),[0,1,2])
  assert.deepEqual(similarEdgeDirections(mesh,[0,3],6),[0,1,2,3])
  assert.deepEqual(similarEdgeDirections(mesh,[0],90),[0,1,2,3])
  assert.equal(similarEdgeDirections(mesh,[4,5],90),null)
  assert.equal(similarEdgeDirections(mesh,[0],91),null)
  assert.equal(similarEdgeDirections(mesh,[0],'6'),null)
})
