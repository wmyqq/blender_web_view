import test from 'node:test'
import assert from 'node:assert/strict'
import {similarFaceNormals} from '../src/face-by-normal.mjs'
test('world face normals respect nonuniform scale, reversed winding and hidden faces',()=>{
 const vertices=[],faces=[]
 for(const [x,slope,rev] of [[0,0,false],[2,.3,false],[4,0,true],[6,0,false],[8,1,false]]){
   const i=vertices.length
   vertices.push([x,0,0],[x+1,0,slope],[x+1,1,slope],[x,1,0])
   faces.push(rev?[i+3,i+2,i+1,i]:[i,i+1,i+2,i+3])
 }
 const mesh={vertices,faces,hidden:{f:[3]},matrix:[2,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
 assert.deepEqual(similarFaceNormals(mesh,[0],5),[0])
 assert.deepEqual(similarFaceNormals(mesh,[0],10),[0,1])
 assert.deepEqual(similarFaceNormals(mesh,[0,2],10),[0,1,2])
 assert.deepEqual(similarFaceNormals(mesh,[0],180),[0,1,2,4])
 assert.equal(similarFaceNormals(mesh,[3],10),null)
 mesh.matrix[0]=-2
 assert.deepEqual(similarFaceNormals(mesh,[0],10),[0,1])
 mesh.matrix[0]=0
 assert.equal(similarFaceNormals(mesh,[0],10),null)
})
