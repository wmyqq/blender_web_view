import {test} from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,PerspectiveCamera,Quaternion,Vector3} from 'three'
import {numpadRolledUp} from '../src/view-numpad-roll.mjs'
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`)
for(const [mode,create] of Object.entries({ortho:()=>new OrthographicCamera(-5,5,5,-5,.1,1000),
                                         persp:()=>new PerspectiveCamera(45,1,.1,1000)})){
  test(mode+' keypad roll preserves eye, pivot and projection, then reverses the exact 15 degree screen rotation',()=>{
    const c=create(),center=new Vector3(2,3,4)
    c.position.set(5,-7,14);c.lookAt(center);c.updateMatrixWorld()
    const q=c.quaternion.clone(),eye=c.position.clone(),projection=c.projectionMatrix.clone()
    const back=new Vector3(0,0,1).applyQuaternion(q)
    const point=center.clone().add(new Vector3(1,0,0).applyQuaternion(q))
    const initial=point.clone().project(c)
    const apply=code=>{
      const up=numpadRolledUp(c.quaternion,code);assert.ok(up);close(back.dot(up),0)
      c.up.copy(up);c.lookAt(center);c.updateMatrixWorld()
      close(c.getWorldDirection(new Vector3()).dot(back),-1)
      assert.deepEqual(c.position.toArray(),eye.toArray())
      assert.deepEqual(c.projectionMatrix.toArray(),projection.toArray())
    }
    apply('Numpad6')
    const after=point.clone().project(c)
    close(Math.atan2(-after.y,after.x),Math.PI/12)
    close(initial.length(),after.length())
    apply('Numpad4');close(Math.abs(c.quaternion.dot(q)),1)
    for(let i=0;i<24;i++)apply('Numpad6')
    close(Math.abs(c.quaternion.dot(q)),1)
    assert.equal(numpadRolledUp(q,'Numpad8'),null)
    assert.equal(numpadRolledUp(new Quaternion(0,0,0,0),'Numpad4'),null)
  })
}
