import {test} from 'node:test'
import assert from 'node:assert/strict'
import {expandBoundaryLoops} from '../src/boundary-loop.mjs'
const grid={vertices:Array(6),edges:[[0,1],[1,2],[2,5],[5,4],[4,3],[3,0],[1,4]],faces:[[0,1,4,3],[1,2,5,4]]}
test('true boundary of two quads follows six outer edges, not their shared seam',()=>{
  assert.deepEqual(expandBoundaryLoops(grid,[0]),[0,1,2,3,4,5])
  assert.deepEqual(expandBoundaryLoops(grid,[3,0]),[0,1,2,3,4,5])
  assert.equal(expandBoundaryLoops(grid,[6]),null)
  assert.equal(expandBoundaryLoops({...grid,hidden:{f:[1]}},[6]),null)
  assert.equal(expandBoundaryLoops({...grid,hidden:{f:[1]}},[0]),null)
})
test('hidden edges, hidden vertices, and attached branches stop expansion instead of selecting a partial loop',()=>{
  assert.equal(expandBoundaryLoops({...grid,hidden:{e:[4]}},[0]),null)
  assert.equal(expandBoundaryLoops({...grid,hidden:{v:[4]}},[0]),null)
  assert.equal(expandBoundaryLoops({...grid,edges:[...grid.edges,[3,6]]},[0]),null)
})
test('two disjoint naked loops combine from two seed edges without selecting a third island',()=>{
  const mesh={vertices:Array(9),edges:[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[6,7],[7,8],[8,6]],faces:[]}
  assert.deepEqual(expandBoundaryLoops(mesh,[4,1]),[0,1,2,3,4,5])
})
