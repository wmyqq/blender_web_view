import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extrusionDrag} from '../src/extrude-pointer.mjs'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, `${a} !== ${b}`)
test('world extrusion tracks signed motion along a projected orthographic axis',()=>{
  const drag=extrusionDrag({xy:[100,100],w:1},{xy:[130,60],w:1},[150,90],2)
  near(drag([150,90]),0);near(drag([180,50]),2);near(drag([135,110]),-1)
  near(drag([190,120]),0)
  near(drag([165,70],true),.1)
})
test('screen midpoint is inverted in homogeneous coordinates instead of pretending perspective is linear',()=>{
  const drag=extrusionDrag({xy:[0,0],w:5},{xy:[100,0],w:10},[0,0],2)
  near(drag([50,0]),2/3);near(drag([100,0]),2);near(drag([-100,0]),-2/3)
  assert.equal(drag([200,0]),null)
  assert.equal(drag([220,0]),null)
})
test('unreadable axis views and invalid pointers do not approve an extrusion',()=>{
  assert.equal(extrusionDrag({xy:[0,0],w:1},{xy:[2,1],w:1},[0,0],1),null)
  assert.equal(extrusionDrag({xy:[0,0],w:1},{xy:[100,0],w:-1},[0,0],1),null)
  const drag=extrusionDrag({xy:[0,0],w:1},{xy:[100,0],w:1},[0,0],1)
  assert.equal(drag([Infinity,0]),null)
  assert.equal(drag([101000,0]),null)
})
