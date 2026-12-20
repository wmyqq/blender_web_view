import test from 'node:test'
import assert from 'node:assert/strict'
import {similarEdgeLengths} from '../src/edge-by-length.mjs'
test('squared world lengths honor nonuniform scale, hidden edges and multiple seeds',()=>{
 const mesh={vertices:[[0,0,0],[1,0,0],[2,0,0],[2,2,0],[3,0,0],[3.01,2.005,0],[4,0,0],[4,2,0]],
 edges:[[0,1],[2,3],[4,5],[6,7]],hidden:{e:[3]},matrix:[2,0,0,800,0,1,0,40,0,0,1,5,0,0,0,1]}
 assert.deepEqual(similarEdgeLengths(mesh,[0],0.01),[0,1])
 assert.deepEqual(similarEdgeLengths(mesh,[0],0.03),[0,1,2])
 assert.deepEqual(similarEdgeLengths(mesh,[0,2],0),[0,1,2])
 assert.equal(similarEdgeLengths(mesh,[3],0.03),null)
 assert.equal(similarEdgeLengths(mesh,[1],-1),null)
})
