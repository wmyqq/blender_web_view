import test from 'node:test'
import assert from 'node:assert/strict'
import {edgeSelection,applyEdgeSelection} from '../src/edge-selection.mjs'
import {sampleCylinder} from '../qa/edge-selection-mesh.mjs'

const m=sampleCylinder()
const find=(a,b)=>m.map.get(m.key(a,b))
const seed=find(16,17)
const sort=xs=>[...xs].sort((a,b)=>a-b)

test('edge loop and ring match the exact native waist topology and share only the seed',()=>{
  const loop=Array.from({length:8},(_,i)=>find(16+i,16+(i+1)%8))
  const ring=Array.from({length:5},(_,i)=>find(i*8,i*8+1))
  for(const model of [m,{...m,edges:m.edges.map(([a,b])=>[b,a])}]){
    const l=edgeSelection(model,seed,'loop'),r=edgeSelection(model,seed,'ring')
    assert.deepEqual(sort(l),sort(loop))
    assert.deepEqual(sort(r),sort(ring))
    assert.deepEqual(l.filter(i=>r.includes(i)),[seed])
  }
})

test('selection stops at hidden geometry or non-quad caps instead of traversing them',()=>{
  const scoped={...m,hidden:{e:[find(8,9)],v:[18]}}
  assert.deepEqual(sort(edgeSelection(scoped,seed,'ring')),sort([find(16,17),find(24,25),find(32,33)]))
  assert.ok(edgeSelection(scoped,seed,'loop').every(i=>!m.edges[i].includes(18)))
  for(const kind of ['loop','ring']){
    assert.deepEqual(edgeSelection({...m,hidden:{e:[seed]}},seed,kind),[])
    assert.deepEqual(edgeSelection({...m,hidden:{v:[16]}},seed,kind),[])
  }
  assert.equal(edgeSelection(m,find(16,24),'loop').length,4)
  const face=m.faces.findIndex(f=>f.length===4&&f.includes(8)&&f.includes(9)&&f.includes(16)&&f.includes(17))
  assert.deepEqual(sort(edgeSelection({...m,hidden:{f:[face]}},seed,'ring')),sort([find(16,17),find(24,25),find(32,33)]))
})

test('non-manifold seed stays local and cannot expand onto a branching surface',()=>{
  const branched={...m,faces:[...m.faces,[16,17,42]],edges:[...m.edges,[17,42],[42,16]]}
  for(const kind of ['ring','loop'])assert.deepEqual(edgeSelection(branched,seed,kind),[seed])
  assert.deepEqual(edgeSelection(m,-1,'ring'),[])
  assert.deepEqual(edgeSelection(m,seed,'fake'),[])
})

test('edge selection Shift add is stable, deduplicated and does not mutate saved mesh',()=>{
  const before=JSON.stringify(m)
  const l=edgeSelection(m,seed,'loop'),r=edgeSelection(m,seed,'ring')
  const combined=applyEdgeSelection(l,r,true)
  assert.equal(combined.length,12)
  assert.deepEqual(combined.slice(0,8),l)
  assert.deepEqual(applyEdgeSelection(l,r),r)
  assert.deepEqual(applyEdgeSelection(combined,r,true),combined)
  assert.strictEqual(applyEdgeSelection(l,[],false),l)
  assert.equal(JSON.stringify(m),before)
})
