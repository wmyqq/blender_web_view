import test from 'node:test'
import assert from 'node:assert/strict'
import {moveBoxCorner,boxGestureRect} from '../../../src/box-gesture.mjs'
const begin=(x,y)=>({x,y,endX:x,endY:y,button:1,objectScope:{}})
test('Gesture Box normal drag moves only the second corner; Space moves both, release resumes resize',()=>{
  const start=begin(20,30)
  const drag=moveBoxCorner(start,60,80,false)
  assert.deepEqual(boxGestureRect(drag,200,200),{l:20,r:60,t:30,b:80})
  const moved=moveBoxCorner(drag,90,60,true)
  assert.deepEqual(boxGestureRect(moved,200,200),{l:50,r:90,t:10,b:60})
  const resized=moveBoxCorner(moved,105,75,false)
  assert.deepEqual(boxGestureRect(resized,200,200),{l:50,r:105,t:10,b:75})
  assert.equal(resized.button,1);assert.equal(resized.objectScope,start.objectScope)
})
test('reverse drag and clipped bounds preserve raw width/height through repeated translations',()=>{
  const start=moveBoxCorner(begin(60,50),20,10,false)
  const outside=moveBoxCorner(start,-30,0,true)
  assert.deepEqual(boxGestureRect(outside,100,100),{l:0,r:10,t:0,b:40})
  const back=moveBoxCorner(outside,40,60,true)
  assert.deepEqual(boxGestureRect(back,100,100),{l:40,r:80,t:60,b:100})
  assert.equal(Math.abs(back.x-back.endX),40);assert.equal(Math.abs(back.y-back.endY),40)
})
