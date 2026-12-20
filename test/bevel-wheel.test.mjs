import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bevelWheelSteps} from '../src/bevel-wheel.mjs'

test('each standard bevel wheel event changes one step with Blender direction',()=>{
  const step=bevelWheelSteps()
  assert.equal(step(-120),1)
  assert.equal(step(800),-1)
  assert.equal(step(-3,1),1)
  assert.equal(step(1,2),-1)
  assert.equal(step(-10,9),0)
  assert.equal(step(NaN),0)
})

test('fine bevel wheel samples accumulate without bleeding across direction or gesture',()=>{
  const step=bevelWheelSteps()
  assert.deepEqual([-17,-23,-39,-1,-20,10,69,1].map(x=>step(x)),[0,0,0,1,0,0,0,-1])
  assert.equal(step(-79),0)
  assert.equal(bevelWheelSteps()(-1),0)
  assert.equal(step(-1),1)
  assert.equal(step(-60),0)
  assert.equal(step(140),-1)
  assert.equal(step(-20),0)
})
