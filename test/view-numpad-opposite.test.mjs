import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {presetAxes} from '../src/view-camera.js'
import {numpadOppositeView} from '../src/view-numpad-opposite.mjs'
import {numpadRolledUp} from '../src/view-numpad-roll.mjs'

test('opposite view swaps exact cardinal pairs including top/bottom and is reversible',()=>{
  for(const group of [['left','side'],['front','back'],['top','bottom']]){
    for(let i=0;i<2;i++){
      const key=group[i],opp=group[1-i]
      const got=numpadOppositeView(key,new Quaternion())
      assert.equal(got.key,opp)
      assert.ok(got.back.distanceTo(presetAxes(opp).back)<1e-8)
      assert.ok(got.up.distanceTo(presetAxes(opp).up)<1e-8)
      assert.ok(Math.abs(got.back.dot(presetAxes(key).back)+1)<1e-8)
      assert.equal(numpadOppositeView(got.key,new Quaternion()).key,key)
    }
  }
})
test('noncardinal opposite retains elevation and roll while reversing horizontal direction',()=>{
  const q=new Quaternion().setFromAxisAngle(new Vector3(1,1,0).normalize(),.7)
  const roll=numpadRolledUp(q,'Numpad6')
  const back=new Vector3(0,0,1).applyQuaternion(q)
  const turned=q.clone().premultiply(new Quaternion().setFromAxisAngle(back,Math.PI/12))
  const got=numpadOppositeView('iso',turned)
  assert.equal(got.key,'iso')
  const invert=v=>v.clone().multiply(new Vector3(-1,1,-1))
  assert.ok(got.back.distanceTo(invert(back))<1e-8)
  assert.ok(got.up.distanceTo(invert(roll))<1e-8)
  assert.ok(Math.abs(got.back.dot(got.up))<1e-8)
  assert.equal(numpadOppositeView('iso',new Quaternion(0,0,0,0)),null)
})
