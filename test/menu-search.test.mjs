import test from 'node:test'
import assert from 'node:assert/strict'
import {menuResults,stepMenuSelection} from '../src/menu-search.mjs'
const catalog=[
  {id:'num-bevel',label:'边倒角',aliases:['Bevel','Ctrl+B','chamfer'],path:'网格 › 边',enabled:true},
  {id:'loop',label:'环切',aliases:['Loop Cut','Ctrl+R'],path:'网格 › 边',enabled:true},
  {id:'mirror',label:'镜像参数',aliases:['Mirror Modifier'],path:'属性 › 修改器',enabled:true},
  {id:'boolean',label:'布尔预览',aliases:['Boolean','Exact Boolean'],path:'属性 › 修改器',enabled:true},
  {id:'disabled',label:'应用布尔',aliases:['Apply Boolean'],path:'属性 › 修改器',enabled:false}
]
const results=q=>menuResults(catalog,q).map(x=>x.id)
test('catalog searches English/Chinese, normalizes full-width text and prioritizes operator names',()=>{
  assert.deepEqual(results('ｂｅｖｅｌ'),['num-bevel'])
  assert.deepEqual(results('环切'),['loop'])
  assert.deepEqual(results('cut 网格'),['loop'])
  assert.deepEqual(results('Boolean'),['boolean'])
  assert.deepEqual(results('修 改器'),['mirror','boolean'])
  assert.deepEqual(results('未实现操作'),[])
  assert.deepEqual(menuResults(catalog,'',2).map(x=>x.id),['num-bevel','loop'])
})
test('keyboard first/last, wrap and empty results do not select nonexistent commands',()=>{
  assert.equal(stepMenuSelection(0,0,1),-1)
  assert.equal(stepMenuSelection(-1,4,-1),3)
  assert.equal(stepMenuSelection(3,4,1),0)
})
