import {test} from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,PerspectiveCamera,Vector3} from 'three'
import {numpadPanDelta} from '../src/view-numpad-pan.mjs'
const W=950,H=500
const step={Numpad4:[32,0],Numpad6:[-32,0],Numpad8:[0,25],Numpad2:[0,-25]}
const pixel=(cam,pt)=>{const p=pt.clone().project(cam);return [(p.x+1)*W/2,(1-p.y)*H/2]}
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,[a,b].join(' != '))
for(const [type,make] of Object.entries({
  ortho:()=>new OrthographicCamera(-9.5,9.5,5,-5,.1,1000),
  perspective:()=>new PerspectiveCamera(37,W/H,.1,1000)
})){
  test(type+' keypad pan moves pivot-plane pixels at native step and keeps the original camera heading',()=>{
    for(const [code,[dx,dy]] of Object.entries(step)){
      const camera=make(),pivot=new Vector3(2,4,3)
      const point=pivot.clone()
      camera.position.set(-1,8,15);camera.lookAt(pivot);camera.updateMatrixWorld()
      const heading=camera.quaternion.clone(),prevDist=camera.position.distanceTo(pivot)
      const a=pixel(camera,point)
      const delta=numpadPanDelta(camera,pivot,code,W,H)
      camera.position.add(delta);pivot.add(delta);camera.lookAt(pivot);camera.updateMatrixWorld()
      const b=pixel(camera,point)
      same(b[0]-a[0],dx);same(b[1]-a[1],dy);same(camera.position.distanceTo(pivot),prevDist)
      same(Math.abs(camera.quaternion.dot(heading)),1)
      assert.equal(numpadPanDelta(camera,pivot,'Numpad9',W,H),null)
      assert.equal(numpadPanDelta(camera,pivot,code,0,H),null)
    }
  })
}
