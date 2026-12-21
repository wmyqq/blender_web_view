import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Matrix4,Vector3} from 'three'
import {cycleTransformAxis,localAxisDirection} from '../../../src/mesh-transform-axis.mjs'

test('G locks Global then Local then clears; a new key starts its Global axis',()=>{
  const first=cycleTransformAxis(null,'GLOBAL','x')
  const second=cycleTransformAxis(first.axis,first.space,'x')
  assert.deepEqual(first,{axis:'x',space:'GLOBAL'})
  assert.deepEqual(second,{axis:'x',space:'LOCAL'})
  assert.deepEqual(cycleTransformAxis(second.axis,second.space,'x'),{axis:null,space:'GLOBAL'})
  assert.deepEqual(cycleTransformAxis(second.axis,second.space,'y'),{axis:'y',space:'GLOBAL'})
})
test('local direction preserves a signed scale, normalizes length, and rejects shear/singularity',()=>{
  const axis=new Vector3(1,0,0)
  const tr=new Matrix4().makeRotationZ(Math.PI/6).scale(new Vector3(-2,3,4)).setPosition(10,20,30)
  const d=localAxisDirection(tr,axis)
  assert.ok(d.distanceTo(new Vector3(-Math.sqrt(3)/2,-.5,0))<1e-12)
  assert.equal(localAxisDirection(new Matrix4().makeScale(0,2,3),axis),null)
  assert.equal(localAxisDirection(new Matrix4().set(1,1,0,0,0,1,0,0,0,0,1,0,0,0,0,1),axis),null)
})
