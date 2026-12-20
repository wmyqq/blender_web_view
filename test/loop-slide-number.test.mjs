import {test} from 'node:test'
import assert from 'node:assert/strict'
import {typedSlidePercent} from '../src/loopcut.js'

test('numeric single-cut fraction accepts 1 through 99 percent and rejects degeneracy',()=>{
  assert.equal(typedSlidePercent('1'),.01)
  assert.equal(typedSlidePercent('29'),.29)
  assert.equal(typedSlidePercent('99'),.99)
  for(const s of ['', '0','00','100','-1','1.5','1e1',' 1 ',1,null])assert.equal(typedSlidePercent(s),null)
})
