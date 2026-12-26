import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {faceNormalsAvailable,faceNormalSegments,createFaceNormalOverlay,FACE_NORMAL_LENGTH_DEFAULT,FACE_NORMAL_COLOR} from '../../../src/native-face-normal-overlay.js'

const convert=v=>new T.Vector3(v[0],v[2],-v[1])
const unit=1/Math.sqrt(3)
const fixture={
  matrix:[2,0,0,1, 0,.75,0,-2, 0,0,1.5,3, 0,0,0,1],
  faces:[[0,1,2,3],[4,5,6],[7,8,9],[10,11,12],[13,14,15]],
  faceNormalVectors:[[[1,2,3],[unit,-unit,unit]],[[4,5,6],[1,0,0]],
    [[1,2,3],[0,0,0]],[[1,2,3],[0,2,0]],null],
  hidden:{f:[1],v:[]}
}
const C=new T.Matrix4().makeRotationX(-Math.PI/2)
const matrix=C.clone().multiply(new T.Matrix4().set(...fixture.matrix)).multiply(C.clone().invert())
test('native face normal center and inverse-transpose direction retain exact world length under nonuniform scaling',()=>{
  assert.ok(faceNormalsAvailable(fixture))
  const length=.6,coordinates=faceNormalSegments(T,fixture,matrix,length,convert)
  assert.equal(coordinates.length,6)
  const start=new T.Vector3(...coordinates.slice(0,3)).applyMatrix4(matrix)
  const end=new T.Vector3(...coordinates.slice(3,6)).applyMatrix4(matrix)
  const expectedStart=convert([3,-.5,7.5])
  assert.ok(start.distanceTo(expectedStart)<1e-12)
  const expectedDirection=convert([.5,-1/.75,1/1.5]).normalize()
  assert.ok(end.clone().sub(start).distanceTo(expectedDirection.multiplyScalar(length))<1e-12)
  assert.ok(Math.abs(end.distanceTo(start)-length)<1e-12)
  const line=createFaceNormalOverlay(T,fixture,matrix,FACE_NORMAL_LENGTH_DEFAULT,convert)
  assert.equal(line.material.color.getHex(),FACE_NORMAL_COLOR)
  assert.equal(line.geometry.attributes.position.count,2)
  assert.equal(line.raycast(),undefined)
  line.geometry.dispose();line.material.dispose()
})
test('unsupported matrix, hidden face or vertex, missing/invalid snapshot and invalid lengths are not invented',()=>{
  for(const bad of [null,{...fixture,faceNormalVectors:[]},{...fixture,matrix:[0,...fixture.matrix.slice(1)]},
    {...fixture,hidden:{f:[1],v:[0]}},{...fixture,faceNormalVectors:[null,null,null,null,null]}]){
    assert.equal(faceNormalsAvailable(bad),false)
    assert.deepEqual(faceNormalSegments(T,bad,matrix,.1,convert),[])
  }
  assert.deepEqual(faceNormalSegments(T,fixture,matrix,0,convert),[])
  assert.deepEqual(faceNormalSegments(T,fixture,matrix,Infinity,convert),[])
})
