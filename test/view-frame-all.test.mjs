import {Box3,Matrix4,Vector3} from 'three'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fitProjectedExtents,worldBoundsCorners} from '../src/view-frame-all.mjs'

test('asymmetric depth and portrait views fit even the corners closest to the camera',()=>{
  const pts=[[-4,-3,2],[5,2,3],[2,6,-4],[-3,-2,-6]]
  for(const aspect of [.5,1,2]){
    const args={aspect,tanHalfY:.4,fill:.8,near:.03}
    const r=fitProjectedExtents(pts,args)
    for(const [x,y,z] of pts){
      assert.ok(r.distance-z>=args.near)
      assert.ok(Math.abs(x)/(r.distance-z)/args.tanHalfY/aspect<=args.fill+1e-10)
      assert.ok(Math.abs(y)/(r.distance-z)/args.tanHalfY<=args.fill+1e-10)
      assert.ok(Math.abs(x)*2/r.orthoHeight/aspect<=args.fill+1e-10)
      assert.ok(Math.abs(y)*2/r.orthoHeight<=args.fill+1e-10)
    }
  }
})
test('coincident geometry has positive safe zoom and bad input stays invalid',()=>{
  assert.deepEqual(fitProjectedExtents([[0,0,0]],{aspect:1,tanHalfY:.5}),{distance:.02,orthoHeight:.02})
  assert.equal(fitProjectedExtents([[Infinity,0,0]],{aspect:1,tanHalfY:.5}),null)
  assert.equal(fitProjectedExtents([],{aspect:1,tanHalfY:.5}),null)
})

test('rotated elongated bounds retain eight real local corners instead of expanding twice',()=>{
  const box=new Box3(new Vector3(-9,-.2,-.3),new Vector3(9,.2,.3))
  const transform=new Matrix4().makeRotationZ(Math.PI/4).setPosition(5,-2,3)
  const corners=worldBoundsCorners(box,transform)
  assert.equal(corners.length,8)
  const worldBox=new Box3().setFromPoints(corners)
  const center=worldBox.getCenter(new Vector3())
  assert.ok(center.distanceTo(new Vector3(5,-2,3))<1e-10)
  const back=new Matrix4().makeRotationZ(-Math.PI/4)
  const project=ps=>ps.map(p=>p.clone().sub(center).applyMatrix4(back).toArray())
  const opt={aspect:2,tanHalfY:.5}
  const correct=fitProjectedExtents(project(corners),opt)
  const older=fitProjectedExtents(project(worldBoundsCorners(worldBox)),opt)
  assert.ok(correct.orthoHeight<older.orthoHeight*.6)
  assert.ok(correct.distance<older.distance*.6)
  assert.ok(Math.abs(Math.max(...project(corners).map(p=>p[0]))-9)<1e-10)
  assert.deepEqual(worldBoundsCorners(new Box3(),transform),[])
})
