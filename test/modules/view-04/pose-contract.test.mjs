import test from 'node:test'
import assert from 'node:assert/strict'
import {POSE_SCHEMA_VERSION,deserializeViewPose,serializeViewPose,validateViewPose} from '../../../src/modules/view-04/pose-contract.mjs'

const base={schemaVersion:POSE_SCHEMA_VERSION,projection:'PERSP',rotation:[1,0,0,0],target:[0,0,0],distance:5,lens:50,clipStart:.01,clipEnd:100}

test('perspective and orthographic poses round-trip with stable JSON bytes',()=>{
  for(const projection of ['PERSP','ORTHO']){
    const text=serializeViewPose({...base,projection})
    const value=deserializeViewPose(text)
    assert.equal(serializeViewPose(value),text)
    assert.equal(value.projection,projection)
    assert.equal(Object.isFrozen(value),true)
  }
})

test('six cardinal view rotations remain valid and deterministic',()=>{
  const rotations=[[1,0,0,0],[.7071067812,.7071067812,0,0],[.7071067812,0,.7071067812,0],
    [.7071067812,0,0,.7071067812],[0,1,0,0],[0,0,1,0]]
  const texts=rotations.map(rotation=>serializeViewPose({...base,rotation}))
  assert.equal(new Set(texts).size,rotations.length)
  for(const text of texts)assert.deepEqual(deserializeViewPose(text).rotation,JSON.parse(text).rotation)
})

test('negative parent scale matrix is preserved rather than decomposed away',()=>{
  const parent=[-1,0,0,0,0,2,0,0,0,0,-.5,0,3,-4,5,1]
  const text=serializeViewPose({...base,parentMatrix:parent})
  const value=deserializeViewPose(text)
  assert.deepEqual(value.parentMatrix,parent)
  assert.equal(serializeViewPose(value),text)
})

test('invalid or legacy poses are rejected before persistence',()=>{
  const invalid=[
    {...base,schemaVersion:0}, {...base,rotation:[0,0,0,0]}, {...base,projection:'CAMERA'},
    {...base,target:[0,0]}, {...base,distance:0}, {...base,clipStart:2,clipEnd:1},
    {...base,parentMatrix:[1,2]}, {...base,extra:'legacy'}
  ]
  for(const pose of invalid){assert.notEqual(validateViewPose(pose),null);assert.throws(()=>serializeViewPose(pose))}
  assert.throws(()=>deserializeViewPose(JSON.stringify({...base,schemaVersion:0})))
  assert.throws(()=>deserializeViewPose('{'))
})

test('serialized payload has explicit schema and no hidden fields',()=>{
  const value=JSON.parse(serializeViewPose(base))
  assert.deepEqual(Object.keys(value),['schemaVersion','projection','rotation','target','distance','lens','clipStart','clipEnd'])
  assert.equal(value.schemaVersion,1)
})
