import test from 'node:test'
import assert from 'node:assert/strict'
import {similarEdgeFaceCounts} from '../src/edge-by-face-count.mjs'
test('matching adjacent face counts compares any reference and excludes hidden candidates',()=>{
  const counts=[0,1,2,3,1,2,null,0,null]
  assert.deepEqual(similarEdgeFaceCounts(counts,[1,2],'EQUAL'),[1,2,4,5])
  assert.deepEqual(similarEdgeFaceCounts(counts,[1,2],'GREATER'),[2,3,5])
  assert.deepEqual(similarEdgeFaceCounts(counts,[1,2],'LESS'),[0,1,4,7])
  assert.deepEqual(similarEdgeFaceCounts(counts,[3],'GREATER'),[])
  assert.equal(similarEdgeFaceCounts(counts,[6],'EQUAL'),null)
})
