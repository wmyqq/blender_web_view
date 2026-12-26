import test from 'node:test'
import assert from 'node:assert/strict'
import {selectLinkedMaterial} from '../../../src/object-select-linked-material.mjs'
const row=(name,active,slots,extra={})=>({name,kind:'MESH',hidden:false,selectableInView:true,linkedMaterialIdentity:{active,slots},...extra})
const shared='material-1',other='material-2',sameColor='material-3'
const rows=[row('A',shared,[other,shared]),row('B',other,[other,shared]),row('C',sameColor,[sameColor]),
  row('D',other,[other]),row('Empty',null,[null]),row('NoSlots',null,[]),
  row('Hidden',shared,[shared],{hidden:true,selectableInView:false}),row('Locked',shared,[shared],{selectableInView:false}),
  row('Camera',null,[],{kind:'CAMERA'})]
test('native material seed active only, all effective candidate slots including inactive; replace/extend keep active',()=>{
  assert.deepEqual(selectLinkedMaterial({active:'A',selected:['A','C']},rows),
    {selection:{active:'A',selected:['A','B']},emptySeed:false})
  assert.deepEqual(selectLinkedMaterial({active:'A',selected:['Camera']},rows,true),
    {selection:{active:'A',selected:['Camera','A','B']},emptySeed:false})
  assert.deepEqual(selectLinkedMaterial({active:'C',selected:['A']},rows),
    {selection:{active:'C',selected:['C']},emptySeed:false})
})
test('native empty seed replacement clears visible selection even though operator cancels, Extend preserves and never links other empty slots',()=>{
  for(const active of ['Empty','NoSlots','Camera']){
    const current={active,selected:['C',active]}
    assert.deepEqual(selectLinkedMaterial(current,rows),{selection:{active,selected:[]},emptySeed:true})
    assert.deepEqual(selectLinkedMaterial(current,rows,true),{selection:current,emptySeed:true})
  }
})
test('unknown slot domain refuses; unsupported visible matching object cannot produce partial native selection',()=>{
  assert.equal(selectLinkedMaterial({active:'A',selected:['A']},rows.map(o=>o.name==='B'?{...o,linkedMaterialIdentity:null}:o)),null)
  assert.equal(selectLinkedMaterial({active:'A',selected:['A']},[...rows,row('Curve',shared,[shared],{kind:'CURVE'})]),null)
  assert.deepEqual(selectLinkedMaterial({active:'A',selected:['A']},[...rows,row('Curve',other,[other],{kind:'CURVE'})]),
    {selection:{active:'A',selected:['A','B']},emptySeed:false})
})
