import test from 'node:test'
import assert from 'node:assert/strict'
import {selectObjectsByType,objectSelectTypeRows,objectSelectTypeSupported} from '../../../src/object-select-type.mjs'
const row=(name,kind,extra={})=>({name,kind,hidden:false,selectableInView:true,...extra})
const objects=[row('A','MESH'),row('B','MESH'),row('Cam','CAMERA'),row('Lamp','LIGHT'),row('Empty','EMPTY'),
  row('Hidden','MESH',{hidden:true,selectableInView:false}),row('Locked','MESH',{selectableInView:false}),row('Unsupported','CURVE')]
test('native default replacement preserves active object independently; extends selected types without selecting hidden/locked',()=>{
  const initial={active:'A',selected:['A']}
  const camera=selectObjectsByType(initial,objects,'CAMERA')
  assert.deepEqual(camera,{active:'A',selected:['Cam']})
  const extend=selectObjectsByType(camera,objects,'LIGHT',true)
  assert.deepEqual(extend,{active:'A',selected:['Cam','Lamp']})
  assert.deepEqual(selectObjectsByType(extend,objects,'EMPTY'),{active:'A',selected:['Empty']})
  assert.deepEqual(selectObjectsByType(extend,objects,'MESH'),{active:'A',selected:['A','B']})
})
test('native type enum order, unsupported grey scope, empty supported match and malformed metadata',()=>{
  assert.deepEqual(objectSelectTypeRows.filter(r=>r&&objectSelectTypeSupported(r[0])).map(r=>r[0]),['MESH','EMPTY','LIGHT','CAMERA'])
  assert.equal(selectObjectsByType({active:'A',selected:['A']},objects,'CURVE'),null)
  assert.deepEqual(selectObjectsByType({active:'A',selected:['A']},objects.filter(o=>o.kind!=='LIGHT'),'LIGHT'),{active:'A',selected:[]})
  assert.equal(selectObjectsByType({active:'A',selected:['A']},[...objects,{name:'unknown',kind:'MESH'}],'MESH'),null)
  assert.deepEqual(selectObjectsByType({active:'A',selected:['Hidden','Locked','A']},objects,'CAMERA'),
    {active:'A',selected:['Hidden','Cam']})
})
