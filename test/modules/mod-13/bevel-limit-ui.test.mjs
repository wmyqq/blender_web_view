import assert from 'node:assert/strict'
import test from 'node:test'
import {bevelLimitOptions,bevelLimitPatch,displayBevelAngle} from '../../../src/modules/mod-13/bevel-limit.mjs'

test('Bevel panel limit drafts preserve imported settings and send only active differences',()=>{
  const native = degrees => Math.fround(degrees * (Math.PI / 180)) * (180 / Math.PI)
  const angle={limitMethod:'ANGLE',angleLimit:native(30)}
  const vertexGroup={limitMethod:'VGROUP',angleLimit:native(30)}
  const weighted={limitMethod:'WEIGHT',angleLimit:native(180)}

  assert.deepEqual(bevelLimitOptions.map(option=>option.value),['NONE','ANGLE','WEIGHT'])
  assert.equal(displayBevelAngle(angle.angleLimit),30)
  assert.equal(displayBevelAngle(weighted.angleLimit),180)
  assert.equal(displayBevelAngle(undefined),null)
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:30}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:30.0000009}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:45.25}),{angleLimit:45.25})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:181}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'NONE',angleLimit:89}),{limitMethod:'NONE'})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'WEIGHT',angleLimit:89}),{limitMethod:'WEIGHT'})
  assert.deepEqual(bevelLimitPatch(vertexGroup,{limitMethod:'VGROUP',angleLimit:89}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'VGROUP',angleLimit:30}),{})
  assert.deepEqual(bevelLimitPatch(vertexGroup,{limitMethod:'ANGLE',angleLimit:0}),{limitMethod:'ANGLE',angleLimit:0})
  assert.deepEqual(bevelLimitPatch(weighted,{limitMethod:'ANGLE',angleLimit:180}),{limitMethod:'ANGLE'})
})
