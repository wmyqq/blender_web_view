import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cutFractions,edgeRing,slideFraction} from '../src/loopcut.js'
test('preview transports the same anchored side across reversed edge order',()=>{
  const mesh={edges:[[0,1],[5,1],[4,5],[4,0],[1,2],[2,6],[6,5],[3,2],[7,3],[7,6]],faces:[[0,1,5,4],[5,6,2,1],[2,3,7,6]]}
  const ring=edgeRing(mesh,1)
  assert.equal(ring.anchor,5)
  assert.deepEqual([...ring.byEdge.values()].sort((a,b)=>a[0]-b[0]),[[4,0],[5,1],[6,2],[7,3]])
  assert.equal(ring.segments.length,3)
})
test('preview stops at a triangle and rejects a triangular-only start',()=>{
  const mesh={edges:[[0,1],[1,3],[3,2],[2,0],[1,4],[4,3]],faces:[[0,1,3,2],[1,4,3]]}
  assert.equal(edgeRing(mesh,3).segments.length,1)
  assert.equal(edgeRing(mesh,4),null)
})
test('slide uses screen-space edge parameter with clamping and precision',()=>{
  const a={x:0,y:0},b={x:40,y:0},origin={x:12,y:0}
  const p={x:22,y:20}
  assert.equal(slideFraction(origin,p,a,b),.75)
  assert.equal(slideFraction(origin,p,a,b,true),.525)
  assert.equal(slideFraction(origin,{x:100,y:0},a,b),.99)
})
test('multicut distributes fixed fractions and keeps single slide factor',()=>{
  assert.deepEqual(cutFractions(1,.77),[.77])
  assert.deepEqual(cutFractions(2),[1/3,2/3])
  assert.deepEqual(cutFractions(3,.77),[.25,.5,.75])
  assert.deepEqual(cutFractions(4),[.2,.4,.6,.8])
  assert.deepEqual(cutFractions(2.5),[])
})
test('hidden side does not alter old ring but blocks a multi-cut across its boundary',()=>{
  const mesh={edges:[[0,1],[1,3],[3,2],[2,0],[1,4],[4,3]],faces:[[0,1,3,2],[1,4,3]],hidden:{f:[1]}}
  assert.equal(edgeRing(mesh,3).segments.length,1)
  assert.equal(edgeRing(mesh,3,3),null)
})

test('indexed ring lookup preserves path orientation and invalidates with a separately hidden snapshot',async()=>{
  const {buildEdgeRingIndex,edgeRingFromIndex}=await import('../src/loopcut.js')
  const n=45,edges=[],faces=[],at=(x,y)=>x+y*(n+1)
  for(let y=0;y<=n;y++)for(let x=0;x<n;x++)edges.push([at(x,y),at(x+1,y)])
  for(let x=0;x<=n;x++)for(let y=0;y<n;y++)edges.push([at(x,y+1),at(x,y)])
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)faces.push([at(x,y),at(x+1,y),at(x+1,y+1),at(x,y+1)])
  const mesh={edges,faces,hidden:{f:[],e:[]}}
  const cached=buildEdgeRingIndex(mesh)
  for(const key of [0,n-1,n*n/3,n*(n+1),edges.length-1])for(const cuts of [1,3]){
    const old=edgeRing(mesh,key,cuts), next=edgeRingFromIndex(cached,key,cuts)
    assert.deepEqual(next,old)
    assert.equal(next.segments.length,n)
  }
  const masked=buildEdgeRingIndex({...mesh,hidden:{f:[0],e:[n-1]}})
  assert.equal(edgeRingFromIndex(masked,0,2),null)
  assert.equal(edgeRingFromIndex(masked,n-1,1),null)
  assert.equal(edgeRingFromIndex(cached,0,2).segments.length,n)
})
