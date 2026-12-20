import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {axesAlignedToActive} from '../src/view-active-axis.mjs'
import {convertPoint,presetAxes} from '../src/view-camera.js'
const presets=['front','back','left','side','top','bottom']
const close=(a,b)=>assert.ok(a.distanceTo(b)<1e-8,[a.toArray(),b.toArray()])
const rowMajor=m=>[0,1,2,3].flatMap(r=>[0,1,2,3].map(c=>m.elements[c*4+r]))
test('active axes match the template at identity and follow rotation without nonuniform scale or translation',()=>{
  const R=new Quaternion().setFromEuler(new Euler(.4,-.7,.3,'XYZ'))
  const matrix=rowMajor(new Matrix4().compose(new Vector3(7,-2,3),R,new Vector3(2,.7,3.3)))
  const bend=v=>convertPoint(new Vector3(v.x,-v.z,v.y).applyQuaternion(R).toArray())
  for(const preset of presets){
    const global=presetAxes(preset)
    const reference=axesAlignedToActive(rowMajor(new Matrix4()),preset)
    close(reference.back,global.back);close(reference.up,global.up)
    const aligned=axesAlignedToActive(matrix,preset)
    close(aligned.back,bend(global.back));close(aligned.up,bend(global.up))
    assert.ok(Math.abs(aligned.back.dot(aligned.up))<1e-8)
  }
})
test('active alignment refuses mirror basis, degenerate axis, shear and malformed values',()=>{
  for(const m of [new Matrix4().makeScale(-1,1,1),new Matrix4().makeScale(1,0,1),new Matrix4().makeShear(.4,0,0,0,0,0)])
    assert.equal(axesAlignedToActive(rowMajor(m),'top'),null)
  assert.equal(axesAlignedToActive(Array(16).fill(NaN),'top'),null)
  assert.equal(axesAlignedToActive(rowMajor(new Matrix4()),'iso'),null)
})
