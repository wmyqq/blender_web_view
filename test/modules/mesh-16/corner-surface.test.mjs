import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import {moveCornerVertex,nativeCornerSurface} from '../../../src/native-corner-normals.mjs'
import {nearestLoopSurface} from '../../../src/loop-depth-pick.mjs'

test('MESH-16: native corner splits preserve original vertex IDs, masked face picking and movement',()=>{
  const vertices=[[0,0,0],[2,0,0],[0,2,0],[0,0,2],[-1,-1,0]]
  const triangles=[[0,2,4,4],[0,1,2,8],[1,0,3,15],[0,2,3,16]]
  const flat=[0,0,1],tilted=[0,Math.SQRT1_2,Math.SQRT1_2],side=[1,0,0],outer=[0,1,0]
  const normals=[[outer,outer,outer],[tilted,tilted,flat],[tilted,tilted,outer],[side,side,side]]
  const shown=[1,2,3]
  const info=nativeCornerSurface(vertices,triangles,normals,shown)
  assert.deepEqual(info.indices,[0,1,2,1,0,3,5,6,7])
  assert.deepEqual([...info.copies],[[0,[5]],[2,[6]],[3,[7]]])
  assert.deepEqual(info.normals.slice(0,3),[0,Math.SQRT1_2,-Math.SQRT1_2])
  assert.deepEqual(info.normals.slice(15,18),[1,0,-0])
  // First geometry face still maps to the source polygon even when another
  // earlier polygon was filtered and later faces required corner duplicates.
  const geo=new THREE.BufferGeometry()
    .setAttribute('position',new THREE.Float32BufferAttribute(info.positions,3))
    .setAttribute('normal',new THREE.Float32BufferAttribute(info.normals,3))
    .setIndex(info.indices)
  const material=new THREE.MeshStandardMaterial({side:THREE.DoubleSide})
  const mesh=new THREE.Mesh(geo,material)
  const ray=new THREE.Raycaster(new THREE.Vector3(.5,3,-.5),new THREE.Vector3(0,-1,0))
  let hit=ray.intersectObject(mesh)[0]
  assert.equal(triangles[shown[hit.faceIndex]][3],8)
  assert.ok(hit.normal.distanceTo(new THREE.Vector3(0,1,0))>.1)
  moveCornerVertex(geo.attributes.position,info.copies,0,10,20,30)
  const pos=geo.attributes.position
  assert.deepEqual(new THREE.Vector3().fromBufferAttribute(pos,0).toArray(),[10,20,30])
  assert.deepEqual(new THREE.Vector3().fromBufferAttribute(pos,5).toArray(),[10,20,30])
  assert.deepEqual(new THREE.Vector3().fromBufferAttribute(pos,1).toArray(),[2,0,-0])
  assert.equal(nativeCornerSurface(vertices,triangles,undefined,shown),null)
  assert.equal(nativeCornerSurface(vertices,triangles,normals,[]),null)
  assert.equal(nativeCornerSurface(vertices,triangles,[...normals.slice(0,3),[[NaN,0,0],side,side]],shown),null)

  // The ordinary raycast and the accelerated cage path read the same indexed
  // positions even when normal splits create indices beyond the source IDs.
  const largeTris=Array.from({length:600},(_,i)=>triangles[shown[i%3]])
  const largeNormals=Array.from({length:600},(_,i)=>normals[shown[i%3]])
  const large=nativeCornerSurface(vertices,largeTris,largeNormals,largeTris.map((_,i)=>i))
  geo.setAttribute('position',new THREE.Float32BufferAttribute(large.positions,3)).setIndex(large.indices)
  geo.boundingSphere=null
  ray.ray.origin.set(3,.5,-.5)
  ray.ray.direction.set(-1,0,0)
  hit=ray.intersectObject(mesh)[0]
  assert.equal(hit.faceIndex%3,2) // the split corner slots
  assert.equal(hit.point.x,0)
  assert.ok(nearestLoopSurface(ray,mesh).distanceTo(hit.point)<1e-9)
  // Moving one split point shifts the surface hit and invalidates cage cache.
  moveCornerVertex(geo.attributes.position,large.copies,3,1,2,0)
  geo.attributes.position.needsUpdate=true
  geo.boundingSphere=null
  hit=ray.intersectObject(mesh)[0]
  assert.equal(hit.point.x,.25)
  assert.ok(nearestLoopSurface(ray,mesh).distanceTo(hit.point)<1e-9)
  geo.dispose()
  material.dispose()
})
