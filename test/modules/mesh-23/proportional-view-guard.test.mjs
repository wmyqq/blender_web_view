import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {proportionalViewStamp,sameProportionalViewStamp,proportionalRadiusCircle} from '../../../src/modules/mesh-23/proportional-view-guard.mjs'
const rect={left:20,top:45,width:800,height:400}
const makeCamera=()=>{
  const camera=new T.PerspectiveCamera(60,2,.01,100)
  camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  return camera
}
const check=(a,b)=>assert(!sameProportionalViewStamp(a,b))
test('actual Three cameras and CSS rect: exact stable pose, resized, translated dock, changed camera and changed projection',()=>{
  const camera=makeCamera(),first=proportionalViewStamp(camera,rect)
  assert(sameProportionalViewStamp(first,proportionalViewStamp(camera,{...rect})))
  check(first,proportionalViewStamp(camera,{...rect,width:801}))
  check(first,proportionalViewStamp(camera,{...rect,left:21}))
  check(first,proportionalViewStamp(camera,{...rect,top:46}))
  check(first,proportionalViewStamp(makeCamera(),rect))
  camera.position.x=1;check(first,proportionalViewStamp(camera,rect))
  camera.position.x=0;camera.zoom=1.2;camera.updateProjectionMatrix();check(first,proportionalViewStamp(camera,rect))
  assert.equal(proportionalViewStamp(camera,{...rect,width:0}),null)
})
test('distance reference ring for real supported perspective/ortho; nonuniform projection, extreme coordinates, off-screen and degenerate hidden',()=>{
  const p=makeCamera(),pivot=new T.Vector3()
  const ring=proportionalRadiusCircle(p,rect,pivot,1)
  assert(ring);assert.equal(ring.x,400);assert.equal(ring.y,200)
  assert(Math.abs(ring.radius-200/(10*Math.tan(Math.PI/6)))<1e-8)
  const o=new T.OrthographicCamera(-4,4,2,-2,.01,100)
  o.position.set(0,0,5);o.lookAt(0,0,0);o.updateMatrixWorld()
  assert.deepEqual(proportionalRadiusCircle(o,rect,pivot,1),{x:400,y:200,radius:100})
  assert.equal(proportionalRadiusCircle(o,{...rect,width:300},pivot,1),null)
  assert.equal(proportionalRadiusCircle(o,rect,new T.Vector3(100,0,0),1),null)
  assert.equal(proportionalRadiusCircle(p,rect,new T.Vector3(0,0,20),1),null)
  assert.equal(proportionalRadiusCircle(p,rect,pivot,Infinity),null)
  assert.equal(proportionalRadiusCircle(p,rect,pivot,1e-8),null)
})
test('actual viewport guard catches pending DOMRect/view ABA before any grab, invalidates once, circle cannot participate in pointer picking',()=>{
  const text=readFileSync(new URL('../../../src/viewport.js',import.meta.url),'utf8')
  const start=text.indexOf('  let proportionalViewContext=null'),end=text.indexOf('  let cursorPoint=null',start)
  assert(start>=0&&end>start)
  const camera=makeCamera(),circle={hidden:true,style:{}},cancels=[]
  let now={...rect}
  const params={sceneView:null,camera,renderer:{domElement:{getBoundingClientRect:()=>now}},proportionalViewStamp,
    sameProportionalViewStamp,proportionalRadiusCircle,proportionalCircle:circle,handlers:{proportionalCancel:r=>cancels.push(r)},grab:null}
  const g=new Function(...Object.keys(params),text.slice(start,end)+'\nreturn {beginProportionalViewGuard,checkProportionalViewGuard,invalidateProportionalView,clearProportionalViewGuard,paintProportionalCircle}')( ...Object.values(params))
  assert(g.beginProportionalViewGuard());assert(g.checkProportionalViewGuard())
  now={...rect,left:55};assert(!g.checkProportionalViewGuard())
  now=rect;assert(!g.checkProportionalViewGuard());assert.deepEqual(cancels,['viewport-changed'])
  assert(g.beginProportionalViewGuard());assert(g.invalidateProportionalView('viewport-resize'));assert(!g.checkProportionalViewGuard())
  assert(g.beginProportionalViewGuard());camera.position.y=2;assert(!g.checkProportionalViewGuard())
  assert(circle.hidden);assert.deepEqual(cancels,['viewport-changed','viewport-resize','viewport-changed'])
  assert.match(text,/pointerEvents:'none'.*border:/)
  assert.match(text,/invalidateProportionalView\('viewport-resize'\)/)
  assert.match(text,/invalidateProportionalView\('camera-change'\)/)
})
