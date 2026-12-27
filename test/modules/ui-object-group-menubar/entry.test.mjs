import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const source=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const start=source.indexOf('const objectRows=[')
const end=source.indexOf("    {id:'ov-view'",start)
assert.ok(start>=0&&end>start)
const rows=source.slice(start,end)

test('UI-27 groups native Object operations and keeps extensions separate',()=>{
  assert.match(rows,/branch\('duplicate','复制'/)
  assert.match(rows,/branch\('showhide','显示／隐藏'/)
  assert.match(rows,/branch\('delete-group','删除'/)
  assert.match(rows,/branch\('blender-link-extensions','Blender Link 扩展'/)
  assert.ok(rows.indexOf("row('reveal'")<rows.indexOf("row('hide-selected'"))
  assert.ok(rows.indexOf("row('hide-selected'")<rows.indexOf("row('hide-unselected'"))
  assert.ok(rows.indexOf("row('delete-object'")<rows.indexOf("branch('blender-link-extensions'"))
  assert.match(source,/function objectGroupDeleteRows\(version\)/)
})

test('UI-27 never enables Global Delete',()=>{
  assert.match(rows,/disabled\('delete-global','全局删除'\)/)
  assert.match(source,/version==='5\.3\.1'\?\['global','delete'\]/)
  assert.match(source,/version==='4\.3\.2'\?\['delete','global'\]/)
})
