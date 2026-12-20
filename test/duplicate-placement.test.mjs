import {test} from 'node:test'
import assert from 'node:assert/strict'
import {duplicateDrag,duplicateTypedOffset} from '../src/duplicate-placement.mjs'
const basis={anchor:[10,20],rayOnPlane:([x,y])=>[x/10,3-y/5,x/10-y/5],origin:{xy:[100,100],w:5},
  axisTips:{X:{xy:[120,100],w:10},Y:{xy:[100,95],w:5},Z:{xy:[100,101],w:5}},probeDistance:2}
test('world duplicate grab starts without jumping and uses view-plane XYZ',()=>{
  const drag=duplicateDrag(basis)
  assert.deepEqual(drag([10,20]),[0,0,0])
  assert.deepEqual(drag([20,30]),[1,-2,-1])
  assert.deepEqual(drag([20,30],null,true),[.1,-.2,-.1])
})
test('world axis duplicate grab only moves specified axis, corrects perspective and rejects collapsed axes',()=>{
  const drag=duplicateDrag(basis)
  assert.deepEqual(drag([20,20],'X'),[2/3,0,0])
  assert.deepEqual(drag([0,20],'X'),[-.4,0,0])
  assert.deepEqual(drag([12,25],'Y'),[0,-2,0])
  assert.equal(drag([12,25],'Z'),null)
  assert.equal(drag([Infinity,20]),null)
})
test('duplicate keyboard placement accepts signed and zero values only on a known world axis',()=>{
  assert.deepEqual(duplicateTypedOffset('X','-.75'),[-.75,0,0])
  assert.deepEqual(duplicateTypedOffset('Y','0'),[0,0,0])
  for(const text of ['','-','.','-.','NaN','1e4','10001','1-2'])assert.equal(duplicateTypedOffset('Z',text),null)
  assert.equal(duplicateTypedOffset('q','2'),null)
})
