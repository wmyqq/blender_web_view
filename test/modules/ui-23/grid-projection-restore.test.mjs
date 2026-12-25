import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {OrthographicCamera,PerspectiveCamera,Vector3,Quaternion} from 'three'
import {axesFromNative,presetAxes,fullSpan} from '../../../src/view-camera.js'
import {exportViewPose} from '../../../src/view-pose-export.mjs'

const src=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8')
function extract(start,end){const a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return src.slice(a,b)}
const functions=extract('  function gridView(key){',"\n  gridView('iso')")+
 '\n'+extract("  function nativeView(v,view='iso'){",'\n  const insetOverlay=')+
 '\n'+extract('  function localView(enabled){','\n  function view(kind,')+
 '\n'+extract('  function project(type){','\n  function stepPan(')
const keys=['front','back','left','side','top','bottom','iso']
const expectedPlane=(key,projection)=>projection==='PERSP'||['top','bottom','iso'].includes(key)?'XY':
    ['front','back'].includes(key)?'XZ':'YZ'
const expectedVisibility=p=>p==='XY'?[true,false,false,true,true,false]:
    p==='XZ'?[false,true,false,true,false,true]:[false,false,true,false,true,true]
function makeCamera(projection,key,target=new Vector3(1,2,3)){
 const c=projection==='ORTHO'?new OrthographicCamera(-5,5,4,-4,.1,1000):new PerspectiveCamera(45,1.25,.1,1000)
 const {back,up}=presetAxes(key)
 c.position.copy(target).addScaledVector(back,10);c.up.copy(up);c.lookAt(target);c.updateMatrixWorld()
 return c
}
function harness(key,projection,{currentProjection=projection}={}){
 const target=new Vector3(1,2,3)
 const orthographic=makeCamera('ORTHO',key,target),perspective=makeCamera('PERSP',key,target)
 const saved=projection==='ORTHO'?orthographic:perspective
 const current=currentProjection==='ORTHO'?orthographic:perspective
 saved.zoom=1.25;saved.updateProjectionMatrix()
 const floor={},frontGrid={},sideGrid={},axesOnGrid=[{},{},{}],calls=[]
 const orbit={target:target.clone(),object:current,update(){this.object.lookAt(this.target)}},tx={camera:current}
 const surroundings={visible:false},original={position:saved.position.clone(),up:saved.up.clone(),
    quaternion:saved.quaternion.clone(),target:target.clone(),zoom:saved.zoom}
 const localPose={camera:saved,...original,viewKey:key,lens:50,clipStart:.01,clipEnd:1000,longSpan:5}
 const convert=p=>new Vector3(p[0],p[2],-p[1])
 // Existing viewport GridView, nativeView, project and localView functions
 // execute literally. This harness injects camera/visibility objects only;
 // the pose application is a narrow observer; no claimed renderer parity.
 const api=new Function('orthographic','perspective','current','key','projection','orbit','tx','localPose','surroundings',
  'floor','frontGrid','sideGrid','axesOnGrid','calls','convert','axesFromNative','fullSpan',`
  let camera=current,lens=50,clipStart=.01,clipEnd=1000,longSpan=5,viewKey=key
  const frustum=()=>calls.push('frustum'),gizmo=()=>calls.push('gizmo'),choose=()=>calls.push('choose')
  const apparentSpan=()=>5
  const applyPose=(next,back,up,scale)=>{
    calls.push({projection:next.isOrthographicCamera?'ORTHO':'PERSP',back:back.toArray(),up:up.toArray(),scale})
    camera=next;orbit.object=next;tx.camera=next
  }
  ${functions}
  gridView(camera.isOrthographicCamera?viewKey:'iso')
  return {nativeView,localView,project,view:()=>viewKey,camera:()=>camera,
    visibility:()=>[floor.visible,frontGrid.visible,sideGrid.visible,...axesOnGrid.map(x=>x.visible)]}
 `)(orthographic,perspective,current,key,projection,orbit,tx,localPose,surroundings,
  floor,frontGrid,sideGrid,axesOnGrid,calls,convert,axesFromNative,fullSpan)
 return {api,saved,current,original,orbit,tx,surroundings,calls}
}
function checkVisibility(h,key,projection){
 assert.deepEqual(h.api.visibility(),expectedVisibility(expectedPlane(key,projection)),key+'/'+projection)
 assert.equal(h.api.camera().isOrthographicCamera===true,projection==='ORTHO')
 assert.equal(h.api.view(),key)
}
test('UI23 saved view restore selects XY floor for all perspective keys and axis-aligned plane only for ORTHO',()=>{
 for(const key of keys)for(const projection of ['PERSP','ORTHO']){
  const h=harness(key,projection)
  const native=exportViewPose(h.saved.quaternion.toArray(),h.original.target.toArray(),5,50,.01,1000,projection==='ORTHO')
  assert.equal(native.projection,projection)
  assert.equal(h.api.nativeView(native,key),true)
  checkVisibility(h,key,projection)
  assert.equal(h.calls.length,1)
  assert.equal(h.calls[0].projection,projection)
  assert.deepEqual(h.orbit.target.toArray(),h.original.target.toArray())
  // Preserve the stored classification; projection toggling back must still
  // activate the correct cardinal grid, not discard or infer a view label.
  h.api.project(projection==='PERSP'?'ortho':'persp')
  checkVisibility(h,key,projection==='PERSP'?'ORTHO':'PERSP')
  h.api.project(projection==='PERSP'?'persp':'ortho')
  checkVisibility(h,key,projection)
 }
})
test('UI23 local-view exit restores source camera, eye/pivot/roll and picks plane from restored projection plus key',()=>{
 for(const key of keys)for(const projection of ['PERSP','ORTHO']){
  const h=harness(key,projection)
  h.saved.position.set(90,90,90);h.saved.up.set(0,0,1)
  h.saved.quaternion.copy(new Quaternion());h.saved.zoom=7
  h.orbit.target.set(91,92,93)
  assert.equal(h.api.localView(false),true)
  checkVisibility(h,key,projection)
  assert.equal(h.api.camera(),h.saved)
  assert.equal(h.orbit.object,h.saved);assert.equal(h.tx.camera,h.saved)
  assert.deepEqual(h.saved.position.toArray(),h.original.position.toArray())
  assert.deepEqual(h.saved.up.toArray(),h.original.up.toArray())
  assert.deepEqual(h.saved.quaternion.toArray(),h.original.quaternion.toArray())
  assert.equal(h.saved.zoom,h.original.zoom);assert.deepEqual(h.orbit.target.toArray(),h.original.target.toArray())
  assert.equal(h.surroundings.visible,true);assert.deepEqual(h.calls,['frustum','gizmo','choose'])
  assert.equal(h.api.localView(false),false)
 }
})
test('UI23 invalid native view restore and inactive Local View exit never substitute a grid',()=>{
 const h=harness('front','PERSP'),before=h.api.visibility()
 for(const pose of [null,{rotation:[1,0,0,0],target:[0,0,0],distance:0,projection:'PERSP'},
  {rotation:[1,0,0,0],target:[0,0,0],distance:5,projection:'CAMERA'}]){
  assert.equal(h.api.nativeView(pose,'front'),false)
  assert.deepEqual(h.api.visibility(),before);assert.equal(h.calls.length,0)
 }
 assert.equal(h.api.localView(false),true)
 const restored=h.api.visibility();assert.equal(h.api.localView(false),false)
 assert.deepEqual(h.api.visibility(),restored)
})

// Opposite actual camera classes isolate the stale-read risk: a test that
// starts in the saved projection cannot detect selecting a grid from the
// pre-restore camera. Reuse the exact production-function extraction above.
// applyPose/frustum remain observers: this tests classification, not WebGL
// rendering, native matrix parity or camera-math changes.
for(const savedProjection of ['ORTHO','PERSP']){
 const currentProjection=savedProjection==='ORTHO'?'PERSP':'ORTHO'
 test(`UI23 nativeView ${currentProjection} to ${savedProjection} uses incoming projection rather than current camera`,()=>{
  for(const key of keys){
   const h=harness(key,savedProjection,{currentProjection})
   assert.notEqual(h.current,h.saved)
   assert.equal(h.api.camera(),h.current);checkVisibility(h,key,currentProjection)
   const native=exportViewPose(h.saved.quaternion.toArray(),h.original.target.toArray(),5,50,.01,1000,savedProjection==='ORTHO')
   assert.equal(native.projection,savedProjection)
   assert.equal(h.api.nativeView(native,key),true)
   checkVisibility(h,key,savedProjection)
   assert.equal(h.api.camera(),h.saved);assert.equal(h.orbit.object,h.saved);assert.equal(h.tx.camera,h.saved)
   assert.equal(h.calls.length,1);assert.equal(h.calls[0].projection,savedProjection)
   assert.deepEqual(h.orbit.target.toArray(),h.original.target.toArray())
  }
 })
 test(`UI23 localView exit ${currentProjection} to ${savedProjection} uses restored camera rather than local camera`,()=>{
  for(const key of keys){
   const h=harness(key,savedProjection,{currentProjection})
   assert.notEqual(h.current,h.saved)
   assert.equal(h.api.camera(),h.current);checkVisibility(h,key,currentProjection)
   // The current local camera and its target can be different, while the
   // exact saved pose must remain the authority when Local View is exited.
   h.current.position.set(91,92,93);h.current.up.set(0,0,1);h.current.lookAt(new Vector3(4,5,6))
   h.current.zoom=2;h.current.updateProjectionMatrix()
   h.orbit.target.set(4,5,6)
   const localEye=h.current.position.toArray(),localUp=h.current.up.toArray(),localQuat=h.current.quaternion.toArray(),localProjection=h.current.projectionMatrix.toArray()
   assert.equal(h.api.localView(false),true)
   checkVisibility(h,key,savedProjection)
   assert.equal(h.api.camera(),h.saved);assert.equal(h.orbit.object,h.saved);assert.equal(h.tx.camera,h.saved)
   assert.deepEqual(h.saved.position.toArray(),h.original.position.toArray())
   assert.deepEqual(h.saved.up.toArray(),h.original.up.toArray())
   assert.deepEqual(h.saved.quaternion.toArray(),h.original.quaternion.toArray())
   assert.equal(h.saved.zoom,h.original.zoom);assert.deepEqual(h.orbit.target.toArray(),h.original.target.toArray())
   assert.deepEqual(h.current.position.toArray(),localEye);assert.deepEqual(h.current.up.toArray(),localUp)
   assert.deepEqual(h.current.quaternion.toArray(),localQuat);assert.deepEqual(h.current.projectionMatrix.toArray(),localProjection)
   assert.equal(h.surroundings.visible,true);assert.deepEqual(h.calls,['frustum','gizmo','choose'])
   assert.equal(h.api.localView(false),false)
  }
 })
}
