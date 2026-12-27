import assert from 'node:assert/strict'
import test from 'node:test'
import {ref,computed} from 'vue'
import {Matrix4,OrthographicCamera,PerspectiveCamera,Vector3,Vector4} from 'three'
import {presetAxes,shortSideRatio,verticalFov} from '../../../src/view-camera.js'
import {
  captureProjectionView,defaultProjectFromViewSettings,projectFromViewEligibility,projectFromViewCommand,
  projectFromViewSnapshot,projectFromViewSettings,sameProjectFromViewScope,sameProjectionView,createProjectionViewObserver,
} from '../../../src/modules/uv-15/project-from-view.mjs'

const keys=['front','back','left','side','top','bottom']
const dims={width:800,height:450}
function cameraFor(key='iso',width=dims.width,height=dims.height,zoom=1){
  const span=8*shortSideRatio(width,height)
  const cam=key==='iso'?new PerspectiveCamera(verticalFov(50,width,height),width/height,.01,2e5):
    new OrthographicCamera(-span*width/height/2,span*width/height/2,span/2,-span/2,.01,2e5)
  const {back,up}=presetAxes(key)
  const target=new Vector3(.3,.1,-.7)
  cam.position.copy(target).addScaledVector(back,12)
  cam.up.copy(up);cam.lookAt(target);cam.zoom=zoom;cam.updateProjectionMatrix()
  return cam
}
function close(a,b){
  assert.equal(a.length,b.length)
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<1e-8,JSON.stringify({a,b,i}))
}
function compareNdc(camera,view){
  // Compare against the rendered Three camera's projection, not our helper's
  // matrix construction. Include non-axis-aligned Blender Z-up coordinates.
  for(const [x,y,z] of [[.8,-1.1,.3],[1.8,-2.2,-.5],[-.25,1.02,-1.9]]){
    const expected=new Vector3(x,z,-y).project(camera).toArray()
    const clip=new Vector4(x,y,z,1)
      .applyMatrix4(new Matrix4().set(...view.viewMatrix))
      .applyMatrix4(new Matrix4().set(...view.projectionMatrix))
    close([clip.x/clip.w,clip.y/clip.w,clip.z/clip.w],expected)
  }
}
const state=(extra={})=>({
  display:'edit',mode:'f',enabled:true,object:'Fixture',epoch:1,revision:23,
  projectFromViewBlock:null,projectFromViewLimit:30000,viewerOpen:false,
  uvInfo:{active:'UVMap',maps:['UVMap','Other'],block:null},
  faces:[[0,1,2,3],[0,4,5],[6,7,8,9]],ids:[1,0],hidden:{f:[2]},
  view:captureProjectionView(cameraFor(),dims.width,dims.height),...extra,
})
test('capture exactly maps six Blender-axis views and real perspective to Three clip and CSS viewport',()=>{
  const seen=[]
  for(const key of [...keys,'iso']){
    const cam=cameraFor(key),v=captureProjectionView(cam,dims.width,dims.height)
    assert.ok(v,key);assert.equal(v.kind,key==='iso'?'PERSP':'ORTHO')
    assert.equal(v.width,dims.width);assert.equal(v.height,dims.height)
    assert.ok(Object.isFrozen(v)&&Object.isFrozen(v.viewMatrix)&&Object.isFrozen(v.projectionMatrix))
    compareNdc(cam,v);seen.push(v)
  }
  assert.equal(new Set(seen.map(v=>v.viewMatrix.map(x=>x.toFixed(8)).join(','))).size,7)
  const portraitCam=cameraFor('iso',410,760,1.2),v=captureProjectionView(portraitCam,410,760)
  compareNdc(portraitCam,v);assert.ok(!sameProjectionView(v,seen.at(-1)))
  assert.equal(captureProjectionView(portraitCam,800,450),null)
})

test('arbitrary oblique Three camera normalizes only machine-scale affine inversion roundoff',()=>{
  const width=744,height=526,cam=new PerspectiveCamera(45,width/height,.01,100)
  cam.position.set(3,5,7);cam.lookAt(1,.5,-.4)
  cam.updateWorldMatrix(true,false)
  assert.notEqual(cam.matrixWorldInverse.elements[15],1)
  const view=captureProjectionView(cam,width,height)
  assert.ok(view)
  assert.deepEqual(view.viewMatrix.slice(12),[0,0,0,1])
  compareNdc(cam,view)
  const rounded={...view,viewMatrix:[...view.viewMatrix.slice(0,12),Number.EPSILON,-Number.EPSILON,0,1+Number.EPSILON]}
  assert.deepEqual(projectFromViewSnapshot(rounded),view)
  assert.equal(rounded.viewMatrix[15],1+Number.EPSILON)
  for(const [i,delta] of [[12,1e-10],[13,-1e-8],[14,.005],[15,1e-12]]){
    const changed={...view,viewMatrix:view.viewMatrix.map((x,j)=>i===j?x+delta:x)}
    assert.equal(projectFromViewSnapshot(changed),null)
  }
})
test('snapshot rejects missing, malformed, non-rigid, sparse and mismatched dimensions without mutation',()=>{
  const {view}=state()
  for(const bad of [null,{...view,kind:'CAMERA'},{...view,width:0},{...view,height:1.25},
    {...view,viewMatrix:[...view.viewMatrix.slice(0,15),NaN]}, {...view,kind:'ORTHO'},
    {...view,projectionMatrix:Array(16).fill(0)},{...view,projectionMatrix:Array(16)},
    {...view,width:view.width+1},{...view,viewMatrix:view.viewMatrix.map((x,i)=>i===0?x*2:x)},
    {...view,projectionMatrix:view.projectionMatrix.map((x,i)=>i===2?1e100:x)},
  ])assert.equal(projectFromViewSnapshot(bad),null)
  assert.equal(captureProjectionView(null,800,450),null)
  const copy=projectFromViewSnapshot(view)
  assert.ok(sameProjectionView(view,copy));assert.notEqual(copy.viewMatrix,view.viewMatrix)
})
test('normal and Bounds presets faithfully differ only in scale to bounds',()=>{
  assert.deepEqual(defaultProjectFromViewSettings(),{
    orthographic:false,cameraBounds:false,correctAspect:true,clipToBounds:false,scaleToBounds:false,
  })
  assert.deepEqual(defaultProjectFromViewSettings(true),{...defaultProjectFromViewSettings(),scaleToBounds:true})
  for(const bad of [null,{}, {...defaultProjectFromViewSettings(),cameraBounds:true},
    {...defaultProjectFromViewSettings(),correctAspect:1}])assert.equal(projectFromViewSettings(bad),null)
  assert.ok(projectFromViewSettings({...defaultProjectFromViewSettings(),orthographic:true,clipToBounds:true,scaleToBounds:true}))
})
test('only a current editable selection and writable active map with a real view may project',()=>{
  for(const extra of [{display:'object'},{mode:'e'},{enabled:false},{ids:[]},{ids:[0,0]},{ids:[2]},
    {ids:[7]},{viewerOpen:true,viewedMap:'Other'},{view:null},{projectFromViewBlock:'locked'},
    {projectFromViewLimit:1},{uvInfo:{active:null,maps:[],block:null}},{epoch:-1},
  ])assert.equal(projectFromViewEligibility(state(extra)).scope,null,JSON.stringify(extra))
  const {scope}=projectFromViewEligibility(state())
  assert.deepEqual(scope.ids,[0,1]);assert.equal(scope.loopCount,7)
})
test('rechecking scope rejects resize, pan, zoom, orbit, changed IDs, UV map and revision',()=>{
  const before=state(),{scope}=projectFromViewEligibility(before),settings=defaultProjectFromViewSettings(true)
  assert.ok(sameProjectFromViewScope(scope,projectFromViewEligibility(state({ids:[0,1]})).scope))
  const pan=cameraFor(),zoom=cameraFor('iso',800,450,1.01)
  pan.position.x+=.02
  for(const after of [state({view:captureProjectionView(pan,800,450)}),
    state({view:captureProjectionView(zoom,800,450)}),state({view:captureProjectionView(cameraFor('front'),800,450)}),
    state({view:captureProjectionView(cameraFor('iso',900,700),900,700)}),state({revision:24}),state({ids:[0]}),
    state({uvInfo:{active:'Other',maps:['UVMap','Other'],block:null}}),state({view:null}),
  ])assert.equal(projectFromViewCommand({scope,settings},after),null)
  assert.equal(projectFromViewCommand({scope,settings,invalidated:true},before),null)
  const command=projectFromViewCommand({scope,settings},before)
  assert.deepEqual(command,{op:'uv_project_from_view',object:'Fixture',revision:23,
    data:{mode:'f',ids:[0,1],uvMap:'UVMap',...settings,view:before.view}})
  assert.notEqual(command.data.view.viewMatrix,before.view.viewMatrix)
  assert.ok(sameProjectionView(command.data.view,scope.view))
})

test('completed viewport frames recover cached UV eligibility even when the valid view is unchanged',()=>{
 const revision=ref(0),selection=ref([1,0])
 const observer=createProjectionViewObserver(()=>revision.value++)
 const initial=state().view
 let live=initial
 observer.render(live)
 const eligible=computed(()=>{
  void revision.value
  return projectFromViewEligibility(state({ids:selection.value,view:observer.read(live)}))
 })
 assert.ok(eligible.value.scope)
 // A selection/header update can trigger Vue's computed evaluation while
 // the ResizeObserver is pending and currentProjectionView must reject it.
 live=null;selection.value=[0]
 assert.equal(eligible.value.scope,null)
 // Another direct read of a settled projection must not hide the recovery
 // notification needed by the cached computed.
 live=initial;assert.ok(observer.read(live))
 assert.equal(eligible.value.scope,null)
 const before=revision.value;observer.render(live)
 assert.equal(revision.value,before+1)
 assert.ok(eligible.value.scope)
 observer.render(live);assert.equal(revision.value,before+1)
 // Real view changes and repeated invalid frames propagate once each.
 live=captureProjectionView(cameraFor('top',900,700),900,700)
 observer.render(live);assert.equal(revision.value,before+2)
 assert.equal(eligible.value.scope.view.width,900)
 live=null;observer.render(live);assert.equal(eligible.value.scope,null)
 const invalid=revision.value;observer.render(live);assert.equal(revision.value,invalid)
 live=initial;observer.render(live);assert.equal(revision.value,invalid+1)
 assert.ok(eligible.value.scope)
})
