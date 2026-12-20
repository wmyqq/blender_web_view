import test from 'node:test'
import assert from 'node:assert/strict'
import {insetScale,insetPointer} from '../src/inset-pointer.mjs'

test('moving toward median increases inset in stable local units regardless of angle',()=>{
  const f=insetPointer({center:[100,100],start:[200,100],worldPerPixel:.02,objectScale:2})
  assert.equal(f([100,180]),.2)
  assert.equal(f([120,100]),.8)
  assert.equal(f([200,100]),0)
  assert.equal(f([250,100]),0)
  assert.equal(f([Infinity,100]),null)
})
test('world matrix gives diagonal unit vector scale, independent of translation',()=>{
  for(const matrix of [[0,-3,0,2, 2,0,0,8, 0,0,1,-5, 0,0,0,1],
    [2,0,0,-1, 0,3,0,4, 0,0,1,0, 0,0,0,1]]){
    assert.ok(Math.abs(insetScale(matrix)-Math.sqrt(14/3))<1e-12)
  }
  assert.equal(insetScale(Array(16).fill(0)),null)
  assert.equal(insetPointer({center:[0,0],start:[1,0],worldPerPixel:.1,objectScale:0}),null)
})
