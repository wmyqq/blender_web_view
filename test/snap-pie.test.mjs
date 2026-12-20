import test from 'node:test'
import assert from 'node:assert/strict'
import {snapSlots,snapPieLayout} from '../src/snap-pie.mjs'

test('snap pie reserves native Blender directions for implemented commands',()=>{
  assert.equal(new Set(snapSlots.map(s=>s.direction)).size,8)
  for(const [id,direction] of [['cursor-selection','s'],['cursor-origin','sw'],['selection-cursor-offset','nw']])
    assert.equal(snapSlots.find(s=>s.id===id)?.direction,direction)
})
test('snap pie clamps at viewport edges, recenters for keyboard, and has small viewport fallback',()=>{
  const rect={left:70,top:90,right:1070,bottom:790}
  assert.deepEqual(snapPieLayout(rect,{x:550,y:400}),{x:550,y:400})
  assert.deepEqual(snapPieLayout(rect,{x:71,y:789}),{x:378,y:643})
  assert.deepEqual(snapPieLayout(rect,{x:1069,y:91}),{x:762,y:237})
  assert.deepEqual(snapPieLayout(rect,{x:1300,y:200}),{x:570,y:440})
  assert.deepEqual(snapPieLayout(rect,null),{x:570,y:440})
  assert.equal(snapPieLayout({...rect,right:640},null),null)
  assert.equal(snapPieLayout({...rect,bottom:330},null),null)
})
