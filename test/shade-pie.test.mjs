import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shadeSlots,placeShadePie,shadeArrow} from '../src/shade-pie.mjs'

test('wireframe and solid follow Blender slots while unsupported modes cannot activate',()=>{
  assert.deepEqual(shadeSlots.map(x=>x.direction),['w','e','s','n'])
  assert.equal(shadeArrow('ArrowLeft'),'WIREFRAME')
  assert.equal(shadeArrow('ArrowRight'),'SOLID')
  for(const key of ['ArrowUp','ArrowDown','Enter'])assert.equal(shadeArrow(key),null)
})
test('anchoring clamps at the viewport edges and falls back for keyboard without pointer',()=>{
  const rect={left:0,top:30,right:1100,bottom:810}
  assert.deepEqual(placeShadePie(rect,{x:500,y:400}),{x:500,y:400})
  assert.deepEqual(placeShadePie(rect,{x:3,y:809}),{x:188,y:692})
  assert.deepEqual(placeShadePie(rect,{x:-20,y:150}),{x:550,y:420})
  assert.equal(placeShadePie({...rect,right:340},{x:100,y:100}),null)
})
