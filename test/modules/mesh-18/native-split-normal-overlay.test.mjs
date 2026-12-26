import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {splitNormalRecords,splitNormalsAvailable,splitNormalSegments,createSplitNormalOverlay,SPLIT_NORMAL_COLOR} from '../../../src/native-split-normal-overlay.js'
import {createVertexNormalOverlay} from '../../../src/native-vertex-normal-overlay.js'
import {createFaceNormalOverlay} from '../../../src/native-face-normal-overlay.js'

const convert=p=>new T.Vector3(p[0],p[2],-p[1])
const unit=1/Math.sqrt(3)
const coords=[[.12345678,0,0],[1,0,0],[0,1,0],[1,1,0],[3,3,3],[4,3,3],[3,4,3]]
const faces=[[0,1,2],[0,2,3],[4,5,6]]
const normals=[[unit,-unit,unit],[-unit,-unit,-unit],[0,-1,0]]
const records=faces.flatMap((vs,face)=>vs.map(v=>[face,v,coords[v],normals[face]]))
const mesh={
 matrix:[2,0,0,0,0,.75,0,0,0,0,1.5,0,0,0,0,1],
 vertices:coords.map(v=>v.map(x=>Math.round(x*1e7)/1e7)),faces,
 splitNormalVectors:records,
 faceNormalVectors:[[[.3,.3,0],[0,0,1]],[[.7,.7,0],[0,0,1]],null],
 vertexNormalVectors:coords.map(p=>[p,[0,0,1]]),
 triNormals:[[[0,0,1],[0,0,1],[0,0,1]]],
 hidden:{f:[2],v:[2]}
}
const C=new T.Matrix4().makeRotationX(-Math.PI/2)
const matrix=C.clone().multiply(new T.Matrix4().set(...mesh.matrix)).multiply(C.clone().invert())
test('native split layer keeps distinct corners at a shared vertex, exact start and both independent world normals',()=>{
 assert.ok(splitNormalsAvailable(mesh))
 const data=splitNormalRecords(mesh);assert.equal(data.length,9)
 assert.deepEqual(data.map(x=>x!==null),[true,true,false,true,false,true,false,false,false])
 const vertices=splitNormalSegments(T,mesh,matrix,.6,convert)
 assert.equal(vertices.length,24)
 const v=i=>new T.Vector3(...vertices.slice(i,i+3)).applyMatrix4(matrix)
 assert.ok(v(0).distanceTo(convert([.24691356,0,0]))<1e-12)
 assert.ok(v(0).distanceTo(v(12))<1e-12)
 assert.ok(v(3).sub(v(0)).distanceTo(convert([.5,-1/.75,1/1.5]).normalize().multiplyScalar(.6))<1e-12)
 assert.ok(v(15).sub(v(12)).distanceTo(convert([-.5,-1/.75,-1/1.5]).normalize().multiplyScalar(.6))<1e-12)
 const split=createSplitNormalOverlay(T,mesh,matrix,.6,convert),vertex=createVertexNormalOverlay(T,mesh,matrix,.6,convert)
 const face=createFaceNormalOverlay(T,{...mesh,hidden:{f:[2],v:[]}},matrix,.6,convert)
 assert.equal(split.material.color.getHex(),SPLIT_NORMAL_COLOR)
 assert.ok(vertex.renderOrder<split.renderOrder&&split.renderOrder<face.renderOrder)
 assert.equal(split.raycast(),undefined)
 for(const o of [vertex,split,face]){o.geometry.dispose();o.material.dispose()}
})
test('wrong corner identity, truncated stream, hidden and invalid native vectors fail closed',()=>{
 for(const bad of [null,{...mesh,splitNormalVectors:null},{...mesh,splitNormalVectors:records.slice(1)},
   {...mesh,splitNormalVectors:[[1,0,coords[0],normals[0]],...records.slice(1)]},
   {...mesh,splitNormalVectors:[[0,1,coords[0],normals[0]],...records.slice(1)]},
   {...mesh,splitNormalVectors:[[0,0,coords[0],[0,0,0]],...records.slice(1)]},
   {...mesh,hidden:{f:[0,1,2],v:[]}},
   {...mesh,matrix:[0,...mesh.matrix.slice(1)]}]){
   assert.equal(splitNormalsAvailable(bad),false);assert.deepEqual(splitNormalSegments(T,bad,matrix,.1,convert),[])
 }
 assert.deepEqual(splitNormalSegments(T,mesh,matrix,0,convert),[])
})
