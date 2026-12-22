import {test} from 'node:test'
import assert from 'node:assert/strict'
import {importImageWarning} from '../../../src/modules/core-07/import-diagnostics.mjs'

test('CORE-07 warning shows only positive safe integers, never paths',()=>{
  for(const input of [undefined,null,{}, {unpackedRelativeImages:0}, {unpackedRelativeImages:-1},
    {unpackedRelativeImages:'1'}, {unpackedRelativeImages:1.25}, {unpackedRelativeImages:NaN},
    {unpackedRelativeImages:Infinity}, {unpackedRelativeImages:Number.MAX_SAFE_INTEGER+1}]) {
    assert.equal(importImageWarning(input),'')
  }
  const output=importImageWarning({unpackedRelativeImages:2,filePath:'/check/secret.png'})
  assert.match(output,/^2 个.*可能缺图/)
  assert.doesNotMatch(output,/secret|\/check/)
})
