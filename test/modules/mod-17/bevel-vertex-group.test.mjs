import assert from 'node:assert/strict'
import test from 'node:test'
import {bevelVertexGroupCatalog,bevelVertexGroupDraft,bevelVertexGroupPatch,bevelVertexGroupRule,bevelVertexGroupStatus}
  from '../../../src/modules/mod-17/bevel-vertex-group.mjs'

const group = (name, locked=false, members=[[1,.5]]) => ({name,locked,members})
const catalog = bevelVertexGroupCatalog({groups:[group(' 手臂🙂 ',true),group('边缘'),group('空白',false,[])],block:null})
const vg = name => ({limitMethod:'VGROUP',vertexGroup:name})
const none = {limitMethod:'NONE',vertexGroup:'边缘'}

test('switching into a vertex group uses one patch with an exact, explicitly chosen name', () => {
  assert.deepEqual(bevelVertexGroupDraft(none),{vertexGroup:''})
  assert.deepEqual(bevelVertexGroupPatch(none,vg(' 手臂🙂 '),catalog),{
    valid:true,patch:{limitMethod:'VGROUP',vertexGroup:' 手臂🙂 '},
  })
  for (const unbound of ['', null, undefined, '手臂🙂', '边缘 ', '别的组']) {
    assert.deepEqual(bevelVertexGroupPatch(none,vg(unbound),catalog),{valid:false,patch:{}})
  }
})

test('rebinding changes only vertexGroup; switching away never clears the dormant archive value', () => {
  assert.deepEqual(bevelVertexGroupPatch(vg('边缘'),vg('空白'),catalog),{valid:true,patch:{vertexGroup:'空白'}})
  assert.deepEqual(bevelVertexGroupPatch(vg('边缘'),{limitMethod:'ANGLE',vertexGroup:'空白'},catalog),{valid:true,patch:{}})
  assert.deepEqual(bevelVertexGroupPatch(vg('边缘'),vg('边缘'),catalog),{valid:true,patch:{}})
})

test('unresolved, unbound, and valid empty imported groups are not conflated', () => {
  assert.equal(bevelVertexGroupStatus('空白',catalog).kind,'empty')
  assert.match(bevelVertexGroupStatus('空白',catalog).hint,/反相可改变参与范围/)
  assert.match(bevelVertexGroupStatus('空白',catalog,true,'EDGES').hint,/可能对整个网格的边倒角/)
  assert.match(bevelVertexGroupStatus('空白',catalog,true,'VERTICES').hint,/可能影响整个网格.*实际效果取决于 Blender 原生权重数据/)
  assert.doesNotMatch(bevelVertexGroupStatus('空白',catalog,false).hint,/整个网格/)
  assert.equal(bevelVertexGroupStatus('边缘',catalog).kind,'bound')
  assert.equal(bevelVertexGroupStatus('',catalog).kind,'unbound')
  assert.equal(bevelVertexGroupStatus('Missing',catalog).kind,'missing')
  assert.equal(bevelVertexGroupStatus(null,catalog).kind,'unavailable')
  assert.equal(bevelVertexGroupStatus(' 手臂🙂 ',catalog).entry.locked,true)
  for (const name of [null, '', 'Missing']) {
    const original = vg(name)
    assert.deepEqual(bevelVertexGroupPatch(original,{...original,...bevelVertexGroupDraft(original)},catalog),{
      valid:true,patch:{},
    })
  }
})

test('blocked, missing or malformed lists cannot authorize a new binding', () => {
  const blocked = bevelVertexGroupCatalog({groups:[group('边缘')],block:'只读'})
  assert.equal(bevelVertexGroupStatus('边缘',blocked).kind,'bound')
  assert.equal(bevelVertexGroupStatus('Missing',blocked).kind,'unavailable')
  for (const entry of [blocked,bevelVertexGroupCatalog({groups:[],block:'超限'}),
    bevelVertexGroupCatalog(null),bevelVertexGroupCatalog({groups:[group('边缘'),group('边缘')],block:null}),
    bevelVertexGroupCatalog({groups:Array.from({length:65},(_,i)=>group(String(i))),block:null})]) {
    assert.deepEqual(bevelVertexGroupPatch(none,vg('边缘'),entry),{valid:false,patch:{}})
    assert.deepEqual(bevelVertexGroupPatch(vg('边缘'),vg('边缘'),entry),{valid:true,patch:{}})
  }
})

test('authoritative group lists use exact case, raw characters and a UTF-8 byte limit', () => {
  const exact = bevelVertexGroupCatalog({groups:[group('e\u0301'),group('é'),group(' X '),group('abc'),group('中'.repeat(21))],block:null})
  assert.equal(exact.available,true)
  assert.equal(bevelVertexGroupPatch(none,vg(' X '),exact).valid,true)
  assert.equal(bevelVertexGroupPatch(none,vg('X'),exact).valid,false)
  assert.equal(bevelVertexGroupPatch(none,vg('ABC'),exact).valid,false)
  assert.equal(bevelVertexGroupPatch(none,vg('中'.repeat(21)),exact).valid,true)
  for (const name of ['中'.repeat(22),'bad\0name','bad\udfffname']) {
    assert.equal(bevelVertexGroupCatalog({groups:[group(name)],block:null}).available,false)
  }
})

test('edge and vertex tooltips reflect separate Blender 4.3.2 native rules', () => {
  assert.match(bevelVertexGroupRule('EDGES'),/两个端点权重都至少为 0\.5/)
  assert.match(bevelVertexGroupRule('VERTICES'),/已有权重层时，按原始组权重缩放倒角幅度/)
  assert.match(bevelVertexGroupRule('VERTICES',true),/未入组点按 1.*顶点有效权重.*已有权重层时，按原始组权重缩放倒角幅度/)
  assert.match(bevelVertexGroupRule('EDGES',null),/规则以未反相为例/)
  assert.equal(bevelVertexGroupRule('UNKNOWN'),null)
})
