import test from 'node:test'
import assert from 'node:assert/strict'
import {DoubleSide, Group, LineSegments, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Vector3} from 'three'
import {cageDepthAt,pickDepthReason,visibleDepthSurfaces} from '../../../src/edit-pick-depth.mjs'

test('VIEW-02 samples the candidate pixel on either side of a cage silhouette',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,.1,20)
  camera.position.z=5;camera.updateMatrixWorld()
  const width=200,height=200
  const cage=new Mesh(new PlaneGeometry(.9,1.8),new MeshBasicMaterial({side:DoubleSide}))
  const cursor=100, y=100
  const at=(x,z=0)=>({x,y,z:new Vector3(0,0,z).project(camera).z})
  const check=(boundary,candidate,oldReason,correctReason)=>{
    cage.position.set((boundary-100)/100+.45,0,1)
    cage.updateMatrixWorld()
    const depthAt=cageDepthAt(camera,cage,width,height)
    assert.equal(pickDepthReason(at(candidate),{depthAt:()=>depthAt(cursor,y)}),oldReason)
    assert.equal(pickDepthReason(at(candidate),{depthAt,slack:2e-7}),correctReason)
    assert.equal(pickDepthReason(at(candidate),{xray:true,depthAt}), 'xray')
    assert.equal(pickDepthReason(at(candidate),{xray:true,hidden:true,depthAt}), 'hidden')
  }
  check(102,108,'visible','occluded')
  check(98,92,'occluded','visible')
  assert.equal(pickDepthReason({x:100,y,z:1.1},{xray:true}), 'clipped')
})

test('VIEW-02 only visible opaque surrounding surfaces block source picking',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,.1,20)
  camera.position.z=5;camera.updateMatrixWorld()
  const ctx=new Group()
  const blocker=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({side:DoubleSide}))
  blocker.position.z=1; blocker.rotateY(Math.PI)
  ctx.add(blocker,new LineSegments())
  ctx.updateMatrixWorld(true)
  const p={x:100,y:100,z:new Vector3(0,0,0).project(camera).z}
  const reason=(xray=false)=>pickDepthReason(p,{xray,depthAt:cageDepthAt(camera,null,200,200,visibleDepthSurfaces(ctx)),slack:2e-7})
  assert.equal(reason(),'occluded','the visible back-facing double-sided surface still blocks')
  assert.equal(reason(true),'xray')
  ctx.visible=false;assert.equal(reason(),'visible')
  ctx.visible=true;blocker.visible=false; assert.equal(reason(),'visible')
  blocker.visible=true;blocker.material.visible=false; assert.equal(reason(),'visible')
  blocker.material.visible=true;blocker.material.depthWrite=false;assert.equal(reason(),'visible')
  blocker.material.depthWrite=true;blocker.material.transparent=true;assert.equal(reason(),'visible')
  blocker.material.transparent=false;blocker.position.z=-1;ctx.updateMatrixWorld(true)
  assert.equal(reason(),'visible','a rendered rear surface does not block the cage')
})
