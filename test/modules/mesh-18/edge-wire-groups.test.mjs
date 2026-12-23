import {test} from 'node:test'
import assert from 'node:assert/strict'
import {edgeWireGroups,EDGE_WIRE_MARKER_COLORS} from '../../../src/edge-wire-groups.mjs'

test('edit wire distinguishes seam, sharp and both without duplicating segments',()=>{
  const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[3,0],[7,8]]
  const hidden={v:new Set([5]),e:new Set([5])}
  const w=edgeWireGroups(edges,true,hidden,[0,3,4,5],[0,1,4,5])
  assert.deepEqual(w.edges,[edges[2],edges[6],edges[3],edges[1],edges[0]])
  assert.deepEqual(w.groups,[{start:0,count:4,kind:0},{start:4,count:2,kind:1},
    {start:6,count:2,kind:2},{start:8,count:2,kind:3}])
  assert.equal(new Set(EDGE_WIRE_MARKER_COLORS.slice(1)).size,3)
  assert.deepEqual(edges,[[0,1],[1,2],[2,3],[3,4],[4,5],[3,0],[7,8]])
  assert.deepEqual(edgeWireGroups(edges,false,hidden,[0],[0,1]),
    {edges,groups:[{start:0,count:14,kind:0}]})
  assert.deepEqual(edgeWireGroups(edges.slice(0,1),true,hidden,[],[0]),
    {edges:edges.slice(0,1),groups:[{start:0,count:2,kind:2}]})
  assert.deepEqual(edgeWireGroups(edges.slice(0,1),true,{v:new Set([1]),e:new Set()},[0],[0]),
    {edges:[],groups:[]})
})
