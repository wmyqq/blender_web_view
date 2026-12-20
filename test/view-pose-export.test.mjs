import test from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {axesFromNative,fullSpan,convertPoint} from '../src/view-camera.js'
import {exportViewPose} from '../src/view-pose-export.mjs'
test('export preserves exact camera back/up including roll, target and long side viewing span',()=>{
  for(const original of [
    {projection:'ORTHO',rotation:[.85,.18,-.41,.29],distance:10.75,lens:68.5,target:[2.25,-1.5,3.125],clipStart:.125,clipEnd:480},
    {projection:'PERSP',rotation:[.5,-.5,.5,-.5],distance:4.4,lens:22,target:[-1,4,2],clipStart:.01,clipEnd:50}
  ]){
    const [w,x,y,z]=original.rotation
    const convert=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)
    const three=convert.multiply(new Quaternion(x,y,z,w).normalize())
    const out=exportViewPose(three.toArray(),convertPoint(original.target).toArray(),fullSpan(original.lens,original.distance),original.lens,original.clipStart,original.clipEnd,original.projection==='ORTHO')
    assert.equal(out.projection,original.projection)
    assert.equal(out.clipStart,original.clipStart)
    assert.equal(out.clipEnd,original.clipEnd)
    assert.ok(Math.abs(out.distance-original.distance)<1e-10)
    assert.deepEqual(out.target,original.target)
    const a=axesFromNative(out.rotation),b=axesFromNative(original.rotation)
    assert.ok(a.back.distanceTo(b.back)<1e-10)
    assert.ok(a.up.distanceTo(b.up)<1e-10)
  }
  assert.equal(exportViewPose([0,0,0,0],[0,0,0],2,50,.1,100,false),null)
})
