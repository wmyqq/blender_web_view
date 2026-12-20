import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {cursorPlacement,visibleObjectHit} from '../src/object-pick.js'
test('viewport pick gives nearest named, shown face inside the view volume',()=>{
  const camera=new T.OrthographicCamera(-4,4,4,-4,1,20)
  camera.position.z=10;camera.updateMatrixWorld(true)
  const cube=(name,z,x=0)=>{
    const ob=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial())
    ob.position.set(x,0,z);ob.userData.name=name;ob.updateMatrixWorld(true);return ob
  }
  const atoms=[cube('rear',-2),cube('front',2),cube('outside clip',9.7),cube('',4)]
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(0,0),camera)
  assert.equal(visibleObjectHit(ray.intersectObjects(atoms),camera),'front')
  assert.equal(visibleObjectHit(ray.intersectObjects(atoms),camera,new Set(['front'])),'rear')
  atoms[1].visible=false
  assert.equal(visibleObjectHit(ray.intersectObjects(atoms),camera),'rear')
  ray.setFromCamera(new T.Vector2(.8,.8),camera)
  assert.equal(visibleObjectHit(ray.intersectObjects(atoms),camera),null)
})

test('cursor placement uses the visible surface depth, otherwise the old cursor view-plane',()=>{
  const camera=new T.OrthographicCamera(-4,4,4,-4,1,20)
  camera.position.z=10;camera.updateMatrixWorld(true)
  const make=(name,z,visible)=>{
    const o=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial())
    o.userData.name=name;o.position.z=z;o.visible=visible;o.updateMatrixWorld(true);return o
  }
  const objects=[make('background',1,true),make('foreground',3,true),make('hidden',5,false)]
  const caster=new T.Raycaster()
  const prev=new T.Vector3(.1,.3,.4)
  caster.setFromCamera(new T.Vector2(.2,0),camera)
  let next=cursorPlacement(caster.ray,caster.intersectObjects(objects),camera,prev)
  assert.equal(next.name,'foreground');assert.equal(next.point.z,3)
  caster.setFromCamera(new T.Vector2(.8,.8),camera)
  next=cursorPlacement(caster.ray,caster.intersectObjects(objects),camera,prev)
  assert.equal(next.name,null);assert.ok(Math.abs(next.point.z-.4)<1e-10)
  assert.equal(cursorPlacement(caster.ray,[],camera,new T.Vector3(0,0,11)),null)
})
