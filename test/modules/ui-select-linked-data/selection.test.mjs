import test from 'node:test'
import assert from 'node:assert/strict'
import {selectLinkedMeshData} from '../../../src/object-select-linked-data.mjs'
const row=(name,id,extra={})=>({name,kind:'MESH',hidden:false,selectableInView:true,meshDataIdentity:id,...extra})
const rows=[row('A','mesh-1'),row('B','mesh-1'),row('C','mesh-2'),
  row('D','mesh-1',{hidden:true,selectableInView:false}),row('E','mesh-1',{selectableInView:false}),
  row('Camera',null,{kind:'CAMERA'})]
test('native OBDATA uses same actual data identity, not shape or selected seed; replace/extend preserve active',()=>{
  assert.deepEqual(selectLinkedMeshData({active:'A',selected:['A','C']},rows),{active:'A',selected:['A','B']})
  assert.deepEqual(selectLinkedMeshData({active:'A',selected:['Camera']},rows,true),{active:'A',selected:['Camera','A','B']})
  assert.deepEqual(selectLinkedMeshData({active:'C',selected:['A','B']},rows),{active:'C',selected:['C']})
  assert.deepEqual(selectLinkedMeshData({active:'A',selected:['Camera','A','B']},rows,true),{active:'A',selected:['Camera','A','B']})
})
test('missing peer identity cannot fall back to name/shape; unsupported active and stale selected refuse',()=>{
  assert.equal(selectLinkedMeshData({active:'Camera',selected:['Camera']},rows),null)
  assert.equal(selectLinkedMeshData({active:'A',selected:['A']},rows.map(o=>o.name==='B'?{...o,meshDataIdentity:null}:o)),null)
  assert.equal(selectLinkedMeshData({active:'A',selected:['stale']},rows),null)
  const next=rows.map(o=>o.name==='B'?{...o,meshDataIdentity:'mesh-3'}:o)
  assert.deepEqual(selectLinkedMeshData({active:'A',selected:['A','B']},next),{active:'A',selected:['A']})
})
