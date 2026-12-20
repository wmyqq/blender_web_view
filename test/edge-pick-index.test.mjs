import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildEdgePickIndex,edgePickCandidates} from '../src/edge-pick-index.mjs'
const dist=(a,b,x,y)=>{
  const dx=b.x-a.x,dy=b.y-a.y
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)
}
test('loop broad phase retains all actual screen hits in mesh order across boundaries and long clipped edges',()=>{
  let seed=1729
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  const points=Array.from({length:500},()=>({x:rand()*2210-500,y:rand()*1410-300,z:rand()*4-2}))
  points.push({x:47.99,y:250,z:0},{x:48.1,y:250,z:0},{x:Infinity,y:0,z:0})
  const edges=Array.from({length:1000},()=>[Math.floor(rand()*500),Math.floor(rand()*500)])
  edges.push([500,501],[500,502],[500,500])
  const grid=buildEdgePickIndex(points,edges,1200,800)
  for(const [x,y,r] of [[48,250,9],[0,0,18],[1200,800,9],...Array.from({length:60},()=>[rand()*1200,rand()*800,rand()*18])]){
    const candidates=edgePickCandidates(grid,x,y,r)
    assert.deepEqual(candidates,[...new Set(candidates)].sort((a,b)=>a-b))
    const inside=i=>dist(points[edges[i][0]],points[edges[i][1]],x,y)<r
    assert.deepEqual(candidates.filter(inside),edges.map((_,i)=>i).filter(inside))
  }
  assert.ok(grid.fallback.includes(edges.length-2))
})
