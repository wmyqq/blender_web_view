import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_NATIVE_PROJECTION as Defaults,UV_PROJECTION_MAX_SIZE,UV_PROJECTION_MIN_VIEW_RADIUS,
  nativeProjectionEligibility,nativeProjectionSettings,nativeProjectionCommand} from '../../../src/modules/uv-12/native-projection.mjs'
import {exportViewPose} from '../../../src/view-pose-export.mjs'
import {axesFromNative} from '../../../src/view-camera.js'
import {Matrix4,Quaternion,Vector3} from 'three'

const a=Math.SQRT1_2
const state={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'RotatedObject',
  nativeProjectionBlock:null,nativeProjectionLimit:30000,
  uvInfo:{block:null,active:'原生 UV',maps:['原生 UV','Other']},viewerOpen:false,
  faces:[[0,1,2],[2,3,4,5],[3,4,5]],hidden:{f:[2]},ids:[1,0],viewRotation:[a,a,0,0]}
const scope=nativeProjectionEligibility(state).scope

test('cube auto sizing has null sentinel and exact command excludes unrelated options and viewport',()=>{
 const cmd=nativeProjectionCommand({scope,projection:'CUBE',settings:{...Defaults.CUBE,radius:5,direction:'VIEW_ON_POLES'}},state)
 assert.deepEqual(cmd,{op:'uv_native_projection',object:'RotatedObject',revision:4,
  data:{mode:'f',ids:[0,1],uvMap:'原生 UV',projection:'CUBE',cubeSize:null,correctAspect:true,clipToBounds:false,scaleToBounds:false}})
 assert.deepEqual(nativeProjectionSettings('CUBE',{...Defaults.CUBE,cubeSize:0}),{...Defaults.CUBE,cubeSize:0})
})

test('radial RNA defaults; VIEW_ON_POLES and all settings transmitted, with radius only for cylinder',()=>{
 for(const projection of ['CYLINDER','SPHERE']){
   const settings={...Defaults[projection],align:'POLAR_ZY',pole:'FAN',direction:'VIEW_ON_POLES',
     seam:true,correctAspect:false,clipToBounds:true,scaleToBounds:true}
   const cmd=nativeProjectionCommand({scope,projection,settings},state)
   assert.equal(cmd.data.projection,projection)
   assert.ok(cmd.data.viewRotation.every((x,i)=>Math.abs(x-[a,a,0,0][i])<1e-12))
   assert.deepEqual(Object.fromEntries(Object.keys(settings).map(k=>[k,cmd.data[k]])),settings)
   assert.equal(Object.hasOwn(cmd.data,'radius'),projection==='CYLINDER')
   assert.equal(Defaults[projection].direction,'VIEW_ON_EQUATOR')
 }
})

test('relative projections require valid captured/current orientations and reject changed viewport',()=>{
 for(const projection of ['CYLINDER','SPHERE']){
   const input={scope,projection,settings:Defaults[projection]}
   for(const viewRotation of [null,[0,0,0,0],[1,0,0,0],[2,0,0,0],[1,0,0,Infinity],['1',0,0,0],Array(4),{}]){
     const bad={...state,viewRotation}
     assert.equal(nativeProjectionCommand(input,bad),null)
     if(viewRotation?.[0]!==1)assert.equal(nativeProjectionCommand({...input,scope:nativeProjectionEligibility(bad).scope},state),null)
   }
   assert.ok(nativeProjectionCommand(input,{...state,viewRotation:state.viewRotation.map(x=>-x)}))
   const noView={...state,viewRotation:null},align={...Defaults[projection],direction:'ALIGN_TO_OBJECT'}
   if(projection==='CYLINDER')align.radius=0
   const a0=nativeProjectionCommand({scope:nativeProjectionEligibility(noView).scope,projection,settings:align},noView)
   const a1=nativeProjectionCommand({scope,projection,settings:align},{...state,viewRotation:[1,0,0,0]})
   assert.deepEqual(a0,a1)
   assert.ok(!Object.hasOwn(a0.data,'viewRotation'))
 }
})

test('view-pose export roundtrips Blender WXYZ axes for two orientations',()=>{
 for(const native of [[1,0,0,0],[.5,.5,.5,.5]]){
   const {back,up}=axesFromNative(native)
   const right=up.clone().cross(back).normalize()
   const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,back)).toArray()
   const pose=exportViewPose(q,[1,2,3],9,50,.01,100,true)
   const updated={...state,viewRotation:pose.rotation}
   const req=nativeProjectionCommand({scope:nativeProjectionEligibility(updated).scope,projection:'SPHERE',settings:Defaults.SPHERE},updated)
   const v=req.data.viewRotation
   assert.ok(Math.abs(v.reduce((sum,x,i)=>sum+x*native[i],0))>1-1e-12)
   assert.ok(new Vector3(0,0,1).applyQuaternion(new Quaternion(v[1],v[2],v[3],v[0])).length()>0.99)
 }
})

test('malformed config is rejected without silent coercion; configured upper bound is enforced',()=>{
 for(const cubeSize of [undefined,'',NaN,Infinity,-1,UV_PROJECTION_MAX_SIZE+1,'1'])
   assert.equal(nativeProjectionSettings('CUBE',{...Defaults.CUBE,cubeSize}),null)
 for(const patch of [{direction:'TOP'},{align:'ZX'},{pole:'EQUATOR'},{radius:0},{radius:1e-40},{radius:NaN},
   {seam:1},{correctAspect:null},{clipToBounds:0},{scaleToBounds:undefined}])
   assert.equal(nativeProjectionSettings('CYLINDER',{...Defaults.CYLINDER,...patch}),null)
 assert.ok(nativeProjectionSettings('CYLINDER',{...Defaults.CYLINDER,radius:UV_PROJECTION_MIN_VIEW_RADIUS}))
 for(const kind of ['__proto__','constructor','cube',null,['CUBE']])assert.equal(nativeProjectionSettings(kind,Defaults.CUBE),null)
})

test('native permission, exact selection, active layer, reload and cancellation fence the write',()=>{
 const input={scope,projection:'CUBE',settings:Defaults.CUBE}
 for(const patch of [{epoch:2},{revision:5},{object:'Other'},{ids:[0]},{ids:[1,1]},{ids:[2]},
   {mode:'e'},{display:'object'},{hidden:{f:[0]}},{nativeProjectionBlock:undefined},{nativeProjectionBlock:'Shared'},
   {viewerOpen:true,viewedMap:'Other'},{uvInfo:{block:null,active:'Other',maps:['Other']}}])
   assert.equal(nativeProjectionCommand(input,{...state,...patch}),null)
 assert.equal(nativeProjectionCommand({...input,invalidated:true},state),null)
 const large={...state,faces:Array.from({length:3300},()=>[0,1,2,3]),ids:Array.from({length:3300},(_,i)=>i),hidden:null}
 assert.equal(nativeProjectionEligibility(large).scope.loopCount,13200)
 assert.equal(nativeProjectionEligibility({...large,nativeProjectionLimit:3000}).scope,null)
})
