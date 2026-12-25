import {test} from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,PerspectiveCamera,Quaternion,Vector3} from 'three'
import {numpadRolledUp} from '../src/view-numpad-roll.mjs'
import {readFile} from 'node:fs/promises'
import {presetAxes} from '../src/view-camera.js'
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

// Execute the actual production viewport functions, not a duplicated grid
// policy. The real Three camera and roll helper provide view math; lightweight
// scene visibility objects stand in for renderer instances (no WebGL needed).
const viewportSource=await readFile(new URL('../src/viewport.js',import.meta.url),'utf8')
function actualSlice(start,end){
 const i=viewportSource.indexOf(start),j=viewportSource.indexOf(end,i)
 assert.ok(i>=0&&j>i,'actual viewport function extraction')
 return viewportSource.slice(i,j)
}
const functions=actualSlice('  function gridView(key){',"  gridView('iso')")+
 actualSlice('  function stepRoll(code){','  function stepOpposite(){')
function rollGridHarness(key,{ortho=true}={}){
 const c=ortho?new OrthographicCamera(-5,5,4,-4,.1,1000):new PerspectiveCamera(45,1.25,.1,1000)
 const pivot=new Vector3(1,2,3),{back,up}=presetAxes(key)
 c.position.copy(pivot).addScaledVector(back,10);c.up.copy(up);c.lookAt(pivot);c.updateMatrixWorld()
 const floor={visible:false},frontGrid={visible:false},sideGrid={visible:false},axesOnGrid=Array.from({length:3},()=>({visible:false}))
 const calls=[]
 const orbit={target:pivot,update(){calls.push('orbit');c.lookAt(pivot)}}
 const api=new Function('camera','orbit','floor','frontGrid','sideGrid','axesOnGrid','numpadRolledUp','initial','handlers','gizmo','frame',
  "let sceneView=null,grab=null,moving=false,boxDrag=null,tool='select',viewKey=initial;\n"+functions+
  "\ngridView(viewKey);return {stepRoll,view:()=>viewKey,guard:(k,v)=>{if(k==='sceneView')sceneView=v;if(k==='grab')grab=v;if(k==='moving')moving=v;if(k==='boxDrag')boxDrag=v;if(k==='tool')tool=v}}"
 )(c,orbit,floor,frontGrid,sideGrid,axesOnGrid,numpadRolledUp,key,{orbitStarted:(...xs)=>calls.push(xs)},()=>calls.push('gizmo'),()=>calls.push('frame'))
 return {c,pivot,api,calls,visibility:()=>[floor.visible,frontGrid.visible,sideGrid.visible,...axesOnGrid.map(o=>o.visible)]}
}
test('UI23 actual viewport 15° roll switches all six cardinal grids to USER floor and axes; camera eye/pivot/projection retained',()=>{
 const expected={
  front:[false,true,false,true,false,true],back:[false,true,false,true,false,true],
  side:[false,false,true,false,true,true],left:[false,false,true,false,true,true],
  top:[true,false,false,true,true,false],bottom:[true,false,false,true,true,false],
 }
 for(const [key,visibility] of Object.entries(expected)){
  const h=rollGridHarness(key),q=h.c.quaternion.clone(),eye=h.c.position.toArray(),target=h.pivot.toArray(),proj=h.c.projectionMatrix.toArray()
  assert.deepEqual(h.visibility(),visibility,key)
  assert.ok(h.api.stepRoll('Numpad6'),key)
  assert.equal(h.api.view(),'iso')
  assert.deepEqual(h.visibility(),[true,false,false,true,true,false],key)
  assert.deepEqual(h.c.position.toArray(),eye);assert.deepEqual(h.pivot.toArray(),target);assert.deepEqual(h.c.projectionMatrix.toArray(),proj)
  assert.deepEqual(h.calls,['orbit','gizmo','frame',['ortho']])
  assert.ok(h.api.stepRoll('Numpad4'));close(Math.abs(h.c.quaternion.dot(q)),1)
  // Reversing roll geometrically does not infer a native cardinal view flag.
  assert.equal(h.api.view(),'iso');assert.deepEqual(h.visibility(),[true,false,false,true,true,false])
  for(let i=0;i<6;i++)assert.ok(h.api.stepRoll('Numpad6'))
  assert.equal(h.api.view(),'iso');assert.deepEqual(h.visibility(),[true,false,false,true,true,false])
 }
})
test('UI23 rejected roll/code and existing exclusive interaction guards do not change view, projection, grid or callbacks',()=>{
 for(const [flag,v] of [['sceneView',{}],['grab',{}],['moving',true],['boxDrag',{}],['tool','loop'],[null,null]]){
  const h=rollGridHarness('front')
  const b=h.visibility(),q=h.c.quaternion.toArray(),proj=h.c.projectionMatrix.toArray()
  if(flag)h.api.guard(flag,v)
  assert.equal(h.api.stepRoll(flag?'Numpad6':'Numpad8'),false)
  assert.equal(h.api.view(),'front');assert.deepEqual(h.visibility(),b)
  assert.deepEqual(h.c.quaternion.toArray(),q);assert.deepEqual(h.c.projectionMatrix.toArray(),proj);assert.deepEqual(h.calls,[])
 }
 const h=rollGridHarness('iso',{ortho:false}),before=h.c.projectionMatrix.toArray()
 assert.ok(h.api.stepRoll('Numpad6'));assert.equal(h.api.view(),'iso')
 assert.deepEqual(h.visibility(),[true,false,false,true,true,false]);assert.deepEqual(h.c.projectionMatrix.toArray(),before)
 assert.deepEqual(h.calls,['orbit','gizmo','frame',['persp']])
})
