import test from 'node:test'
import assert from 'node:assert/strict'
import {regionBoundary} from '../../../src/modules/mesh-05/region-boundary.mjs'

test('two quads omit their shared edge unless only one face is selected',()=>{
  const mesh={vertices:Array(6).fill(null),edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],
    faces:[[0,1,2,3],[1,4,5,2]]}
  assert.deepEqual(regionBoundary(mesh,[0,1]),[0,2,3,4,5,6])
  assert.deepEqual(regionBoundary(mesh,[0]),[0,1,2,3])
  assert.deepEqual(regionBoundary({...mesh,hidden:{f:[1],e:[3]}},[0,1]),[0,1,2])
  assert.deepEqual(regionBoundary(mesh,[-1,2]),[])
})

function grid(x,y){
  const w=x+1,vertices=Array(w*(y+1)).fill(null),edges=[],faces=[];
  for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
    const a=j*w+i
    if(i<x)edges.push([a,a+1])
    if(j<y)edges.push([a,a+w])
    if(i<x&&j<y)faces.push([a,a+1,a+1+w,a+w])
  }
  return {vertices,edges,faces}
}

test('annular region retains the outside and inside boundaries',()=>{
  const mesh=grid(3,3), ids=regionBoundary(mesh,[0,1,2,3,5,6,7,8])
  assert.equal(ids.length,16)
  const pairs=ids.map(i=>mesh.edges[i].join(':'))
  for(const edge of ['5:6','5:9','6:10','9:10'])assert.ok(pairs.includes(edge))
  assert.ok(!pairs.includes('1:5'))
})

test('closed shell has no boundary when all faces are selected',()=>{
  const mesh={vertices:Array(4).fill(null),edges:[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],
    faces:[[0,1,2],[1,0,3],[0,2,3],[1,3,2]]}
  assert.deepEqual(regionBoundary(mesh,[0,1,2,3]),[])
})

test('non-manifold shared edge only qualifies when incident selection is mixed',()=>{
  const mesh={vertices:Array(5).fill(null),edges:[[0,1],[0,2],[1,2],[0,3],[1,3],[0,4],[1,4]],
    faces:[[0,1,2],[1,0,3],[0,1,4]]}
  assert.deepEqual(regionBoundary(mesh,[0,1]),[0,1,2,3,4])
  assert.deepEqual(regionBoundary(mesh,[0,1,2]),[1,2,3,4,5,6])
})
