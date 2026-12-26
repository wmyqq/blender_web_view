import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validObjectPattern,applyPatternQuery} from '../../../src/object-select-pattern.mjs'
const row=(name,kind='MESH',hidden=false,selectableInView=true)=>({name,kind,hidden,selectableInView})
const objects=[row('A'),row('B','LIGHT'),row('H','MESH',true,false),row('L','MESH',false,false),row('C','CURVE')]
const current={active:'A',selected:['A','H']}
const draft={revision:0,pattern:'B',caseSensitive:false,extend:false}
const result={...draft,visible:['A','B','L','C'],matches:['B']}
test('UTF-8 length and invalid text match the fixed operator DTO scope',()=>{
  for(const p of ['','*','[!abc]','甲'.repeat(21),'a'.repeat(64),'😀'.repeat(16)])assert.ok(validObjectPattern(p),p)
  for(const p of ['a'.repeat(65),'甲'.repeat(22),'\0','\ud800','\udfff',null])assert.equal(validObjectPattern(p),false)
})
test('replace and extend preserve active independently, and hidden selections',()=>{
  assert.deepEqual(applyPatternQuery(current,objects,draft,result),{active:'A',selected:['H','B']})
  assert.deepEqual(applyPatternQuery(current,objects,{...draft,extend:true},{...result,extend:true}),{active:'A',selected:['A','H','B']})
  assert.deepEqual(applyPatternQuery(current,objects,draft,{...result,matches:[]}),{active:'A',selected:['H']})
})
test('reject stale, duplicate, omitted eligible, hidden, locked or unsupported responses',()=>{
  for(const patch of [{revision:1},{pattern:'?'},{caseSensitive:true},{extend:true},{matches:['B','B']},{visible:['A','L','C']},{visible:['A','B','H','L','C']},{matches:['L']},{matches:['C']},{matches:['H']},{matches:['X']}])
    assert.equal(applyPatternQuery(current,objects,draft,{...result,...patch}),null,JSON.stringify(patch))
})
