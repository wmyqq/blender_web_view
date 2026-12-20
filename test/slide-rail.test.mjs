import assert from 'node:assert/strict'
import test from 'node:test'
import {chooseSlideRail,worldFraction} from '../src/slide-rail.mjs'
const o={xy:[200,200],w:2}
const a=[190,210]
const rails=[
  {id:1,xy:[300,200],w:6},
  {id:2,xy:[200,300],w:2},
  {id:3,xy:[120,200],w:2,hidden:true},
  {id:4,xy:[200,201],w:2},
  {id:5,xy:[260,140],w:-2}
]
test('projection-correct slide recovers local edge half at three quarters of screen length',()=>{
  assert.equal(worldFraction(.75,2,6),.5)
  assert.equal(worldFraction(.75,1,1),.75)
  assert.deepEqual(chooseSlideRail(o,a,[265,210],rails),{id:1,factor:.5})
  assert.deepEqual(chooseSlideRail(o,a,[190,260],rails),{id:2,factor:.5})
})
test('invalid or hidden rails and subpixel projections are ignored; factor does not collapse endpoint',()=>{
  assert.equal(chooseSlideRail(o,a,[90,210],rails),null)
  assert.equal(chooseSlideRail(o,a,[192,211],rails),null)
  assert.equal(chooseSlideRail(o,a,[260,140],[rails[4]]),null)
  assert.deepEqual(chooseSlideRail(o,a,[359,210],rails),{id:1,factor:.99})
})
test('existing highlighted rail stays stable in a narrow cone but does not prevent a deliberate switch',()=>{
  assert.equal(chooseSlideRail(o,a,[240,260],rails,2).id,2)
  assert.equal(chooseSlideRail(o,a,[275,255],rails,2).id,1)
})
