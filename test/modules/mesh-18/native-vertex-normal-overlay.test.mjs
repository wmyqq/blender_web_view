import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {vertexNormalsAvailable,vertexNormalSegments,createVertexNormalOverlay,VERTEX_NORMAL_COLOR} from '../../../src/native-vertex-normal-overlay.js'
import {faceNormalSegments,createFaceNormalOverlay,FACE_NORMAL_COLOR} from '../../../src/native-face-normal-overlay.js'

const convert=p=>new T.Vector3(p[0],p[2],-p[1])
const unit=1/Math.sqrt(3),pair=1/Math.sqrt(2)
const mesh={
  matrix:[2,0,0,0,0,.75,0,0,0,0,1.5,0,0,0,0,1],
  vertices:[[1,1,1],[0,0,0],[4,5,6],[7,8,9]],
  vertexNormalVectors:[[[1.00000003,1,1],[unit,-unit,unit]],[[0,0,0],[0,-pair,pair]],
    [[4,5,6],[1,0,0]],[[7,8,9],[0,0,0]]],
  hidden:{v:[2],f:[]},
  faces:[[0,1,3]],faceNormalVectors:[[[.5,.5,.5],[unit,-unit,unit]]],
  // A native split/corner normal may differ from the native vertex normal.
  // This field must never guide the vertex overlay.
  triNormals:[[[0,-1,0],[0,-1,0],[0,-1,0]]]
}
const C=new T.Matrix4().makeRotationX(-Math.PI/2)
const matrix=C.clone().multiply(new T.Matrix4().set(...mesh.matrix)).multiply(C.clone().invert())
test('native point vectors coexist with face vectors, use exact position and inverse-transpose world size, not corner normal',()=>{
  assert.ok(vertexNormalsAvailable(mesh))
  const length=.6,positions=vertexNormalSegments(T,mesh,matrix,length,convert)
  assert.equal(positions.length,12)
  const v=(i)=>new T.Vector3(...positions.slice(i,i+3)).applyMatrix4(matrix)
  assert.ok(v(0).distanceTo(convert([2.00000006,.75,1.5]))<1e-12)
  assert.ok(v(3).sub(v(0)).distanceTo(convert([.5,-1/.75,1/1.5]).normalize().multiplyScalar(length))<1e-12)
  assert.ok(v(9).sub(v(6)).distanceTo(convert([0,-1/.75,1/1.5]).normalize().multiplyScalar(length))<1e-12)
  assert.equal(faceNormalSegments(T,mesh,matrix,length,convert).length,6)
  const point=createVertexNormalOverlay(T,mesh,matrix,length,convert),face=createFaceNormalOverlay(T,mesh,matrix,length,convert)
  assert.equal(point.material.color.getHex(),VERTEX_NORMAL_COLOR)
  assert.equal(face.material.color.getHex(),FACE_NORMAL_COLOR)
  assert.equal(point.raycast(),undefined)
  point.geometry.dispose();point.material.dispose();face.geometry.dispose();face.material.dispose()
})
test('unknown, invalid, hidden and singular vertices do not create fabricated arrows',()=>{
  for(const bad of [null,{...mesh,vertexNormalVectors:null},{...mesh,vertexNormalVectors:[]},
    {...mesh,hidden:{v:[0,1,2,3]}},{...mesh,matrix:[0,...mesh.matrix.slice(1)]}]){
    assert.equal(vertexNormalsAvailable(bad),false)
    assert.deepEqual(vertexNormalSegments(T,bad,matrix,.1,convert),[])
  }
  assert.deepEqual(vertexNormalSegments(T,mesh,matrix,0,convert),[])
})
