import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {preserveOrthoFrameScale} from '../src/view-frame-all.mjs'
test('a zero-size orthographic selection centers without changing zoom but not in perspective',()=>{
  assert.equal(preserveOrthoFrameScale([0,0,0],true),true)
  assert.equal(preserveOrthoFrameScale([.000099,0,0],true),true)
  assert.equal(preserveOrthoFrameScale([0,0,.0001],true),false)
  assert.equal(preserveOrthoFrameScale([0,0,0],false),false)
  assert.equal(preserveOrthoFrameScale([0,0,NaN],true),false)
  assert.equal(preserveOrthoFrameScale([0,0,-1],true),false)
})
