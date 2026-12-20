import test from 'node:test'
import assert from 'node:assert/strict'
import {axisScaleProjection,pointerTransform} from '../src/pointer-transform.js'
test('screen gesture angles use upward y and reject undefined angles near the pivot',()=>{
  assert.equal(pointerTransform('rotate',[100,100],[120,100],[100,80]),90)
  assert.equal(pointerTransform('rotate',[100,100],[120,100],[100,120]),-90)
  assert.equal(pointerTransform('rotate',[100,100],[103,100],[100,120]),null)
  assert.equal(pointerTransform('rotate',[100,100],[120,100],[100,103]),null)
})
test('unconstrained scale is ratio of screen radii, including center zero',()=>{
  assert.equal(pointerTransform('scale',[100,100],[120,100],[100,60]),2)
  assert.equal(pointerTransform('scale',[100,100],[120,100],[100,100]),0)
  assert.equal(pointerTransform('scale',[100,100],[102,100],[100,100]),null)
})

test('axis pointer scale ignores transverse motion and supports crossing the pivot',()=>{
  assert.equal(axisScaleProjection([0,0],[20,0],[20,100],[40,300]),2)
  assert.equal(axisScaleProjection([0,0],[20,0],[20,100],[-40,300]),-2)
  assert.equal(axisScaleProjection([0,0],[20,0],[-20,100],[-40,300]),2)
  assert.equal(axisScaleProjection([0,0],[20,0],[20,100],[0,300]),0)
  assert.equal(axisScaleProjection([0,0],[20,0],[2,100],[40,300]),null)
  assert.equal(axisScaleProjection([0,0],[0.1,0],[20,100],[40,300]),null)
})
