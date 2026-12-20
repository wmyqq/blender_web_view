import {test} from 'node:test'
import assert from 'node:assert/strict'
import {facesBySides} from '../src/face-by-sides.mjs'
test('face-side comparisons use polygon counts, skip hidden and guard invalid inputs',()=>{
  const mesh={faces:[[0,1,2],[0,3,4,1],[0,1,2,3,4],[4,5,6,7]],hidden:{f:[3]},tri:[[0,1,2,2],[0,2,3,2],[0,3,4,2]]}
  assert.deepEqual(facesBySides(mesh,4,'LESS'),[0])
  assert.deepEqual(facesBySides(mesh,4,'EQUAL'),[1])
  assert.deepEqual(facesBySides(mesh,4,'GREATER'),[2])
  assert.deepEqual(facesBySides(mesh,4,'NOTEQUAL'),[0,2])
  assert.deepEqual(facesBySides(mesh,3,'LESS'),[])
  for(const value of [2,4.5,Infinity,'4',2147483648])assert.equal(facesBySides(mesh,value,'EQUAL'),null)
  assert.equal(facesBySides(mesh,4,'toString'),null)
})
