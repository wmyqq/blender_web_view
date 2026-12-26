import {test} from 'node:test'
import assert from 'node:assert/strict'
import {objectBoxSurfaceNames,objectBoxSelection} from '../../../src/object-box-select.mjs'
const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const surface=name=>({name,matrix,vertices:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],tri:[[0,1,2,0]]})
const row=name=>({name,kind:'MESH',hidden:false,selectableInView:true,objectBoxEligible:true,count:[3,3,1]})
function fixture(){return {objects:[row('A'),row('B')],mesh:{...surface('A'),modifierInfo:[]},context:[{...surface('B'),surfaceSource:'ORIGINAL'}]}}
test('object box admits only complete original face surface candidates',()=>{
  assert.deepEqual(objectBoxSurfaceNames(fixture()),['A','B'])
  for(const mutate of [
    s=>s.context=[],
    s=>s.context[0].surfaceSource='EVALUATED',
    s=>s.objects[1].objectBoxEligible=false,
    s=>s.mesh.modifierInfo=[{kind:'MIRROR'}],
    s=>s.context[0].tri=[],
    s=>s.context[0].vertices.push([2,2,0]),
    s=>{s.context[0].vertices.push([2,2,0]);s.objects[1].count[0]++},
    s=>{s.objects.push({...row('Camera'),kind:'CAMERA'});}
  ]){
    const s=fixture();mutate(s);assert.equal(objectBoxSurfaceNames(s),null)
  }
})
test('B add/subtract preserves native-style independent active object',()=>{
  const before={active:'C',selected:['C']}
  assert.deepEqual(objectBoxSelection(before,['A','B'],false),{active:'C',selected:['C','A','B']})
  assert.deepEqual(objectBoxSelection({active:'C',selected:['C','A','B']},['C','B'],true),{active:'C',selected:['A']})
  assert.deepEqual(objectBoxSelection(before,[],false),before)
})
