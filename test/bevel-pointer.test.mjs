import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bevelPointer} from '../src/bevel-pointer.mjs'
test('bevel pointer increases outward after five pixels and resets inward',()=>{
  const drag=bevelPointer({center:[0,0],start:[10,0],worldPerPixel:.01,objectScale:1})
  assert.equal(drag([0,-15]),0)
  assert.equal(drag([0,-40]),.25)
  assert.equal(drag([40,0]),.25)
  assert.equal(drag([6,0]),0)
  assert.equal(drag([0,-40]),.25)
  assert.equal(drag([NaN,0]),null)
})
test('bevel trajectory stays in local units and invalid bases fall back',()=>{
  const options={center:[0,0],start:[0,0],worldPerPixel:.01,objectScale:1}
  assert.equal(bevelPointer(options)([30,0]),.25)
  assert.equal(bevelPointer({...options,worldPerPixel:.02,objectScale:2})([30,0]),.25)
  assert.equal(bevelPointer({...options,objectScale:0}),null)
  assert.equal(bevelPointer({...options,worldPerPixel:Infinity}),null)
  assert.equal(bevelPointer({...options,start:[1]}),null)
})
