import {test} from 'node:test'
import assert from 'node:assert/strict'
import {edgeWireGroups,EDGE_WIRE_MARKER_COLORS,nativeEdgeMarkerGroups,NATIVE_EDGE_MARKER_COLORS} from '../../../src/edge-wire-groups.mjs'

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

test('read-only native crease and bevel marks use packed strengths on plain visible edges',()=>{
  const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]
  const hidden={v:new Set([6]),e:new Set()}
  const w=edgeWireGroups(edges,true,hidden,[0],[1],[[0,.75],[2,.75],[3,.5],[4,.01],[5,.9]],[[1,1],[3,.625],[4,.001],[5,1]])
  // Existing sharp/seam win; on a plain edge, positive quantized bevel wins.
  assert.deepEqual(w.edges,[edges[0],edges[1],edges[2],edges[3],edges[4]])
  assert.deepEqual(w.groups,[{start:0,count:2,kind:1},{start:2,count:2,kind:2},
    {start:4,count:2,kind:4,opacity:12/15},{start:6,count:2,kind:5,opacity:159/255},
    {start:8,count:2,kind:4,opacity:1/15}])
  assert.deepEqual(edgeWireGroups(edges,false,hidden,[0],[1],[[2,1]],[[3,1]]),
    {edges,groups:[{start:0,count:12,kind:0}]})
})

test('unknown, duplicate, malformed or out-of-range native marker channels do not render false values',()=>{
  const edges=[[0,1],[1,2]],hidden={v:new Set(),e:new Set()}
  for(const invalid of [null,[[0,.5],[0,.7]],[[2,.5]],[[0,NaN]],[[0,-.2]],[[0,1.2]],[[0,'0.7']],[[0]]]){
    assert.deepEqual(edgeWireGroups(edges,true,hidden,[],[],invalid,invalid),
      {edges,groups:[{start:0,count:4,kind:0}]})
  }
  assert.deepEqual(edgeWireGroups(edges,true,hidden,[],[],[[0,.75]],[[0,.001]]),
    {edges:[edges[1],edges[0]],groups:[{start:0,count:2,kind:0},{start:2,count:2,kind:4,opacity:12/15}]})
})

test('native outer grouping follows seam > bevel > crease > sharp without changing edge IDs',()=>{
  const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[7,8]]
  const hidden={v:new Set([6]),e:new Set([6])}
  const plan=nativeEdgeMarkerGroups(edges,hidden,[0,1,3,4,5,6],[0,5],
    [[0,.8],[1,.75],[2,.5],[4,.5],[5,.75]],[[0,1],[2,.625],[4,.001],[5,1]])
  assert.deepEqual([...plan.markedIds],[0,1,2,3,4])
  assert.deepEqual(plan.groups.map(({kind,color,strength,ids,edges:groupEdges})=>({kind,color,strength,ids,groupEdges})),[
    {kind:'seam',color:NATIVE_EDGE_MARKER_COLORS.seam,strength:1,ids:[0],groupEdges:[edges[0]]},
    {kind:'crease',color:NATIVE_EDGE_MARKER_COLORS.crease,strength:12/15,ids:[1],groupEdges:[edges[1]]},
    {kind:'bevel',color:NATIVE_EDGE_MARKER_COLORS.bevel,strength:159/255,ids:[2],groupEdges:[edges[2]]},
    {kind:'sharp',color:NATIVE_EDGE_MARKER_COLORS.sharp,strength:1,ids:[3],groupEdges:[edges[3]]},
    {kind:'crease',color:NATIVE_EDGE_MARKER_COLORS.crease,strength:8/15,ids:[4],groupEdges:[edges[4]]},
  ])
  assert.equal(nativeEdgeMarkerGroups(edges,hidden,[],[],null,[[2,NaN]]).groups.length,0)
})
