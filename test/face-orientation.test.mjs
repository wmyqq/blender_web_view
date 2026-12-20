import {test} from 'node:test'
import assert from 'node:assert/strict'
import {orientationAvailable} from '../src/face-orientation.mjs'
const basis=[0,-2,0,8,3,0,0,-4,0,0,1,3,0,0,0,1]
test('orientation overlay requires positive winding transforms in ordinary solid view',()=>{
  assert.equal(orientationAvailable(basis),true)
  assert.equal(orientationAvailable(basis,{shading:'WIREFRAME'}),false)
  assert.equal(orientationAvailable(basis,{camera:true}),false)
  assert.equal(orientationAvailable(basis,{timeline:true}),false)
  assert.equal(orientationAvailable(basis,{xray:true}),false)
  for(const z of [-1,0,Infinity]){
    const m=[...basis];m[10]=z
    assert.equal(orientationAvailable(m),false)
  }
  assert.equal(orientationAvailable(null),false)
})
