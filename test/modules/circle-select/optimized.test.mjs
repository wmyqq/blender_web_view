import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {nearestLoopHit,nearestLoopSurface} from '../../../src/loop-depth-pick.mjs'
import {createCirclePicker,createCircleVisibility} from '../../../src/modules/circle-select/circle-select.mjs'
import {createCircleGesture} from '../../../src/modules/circle-select/circle-gesture.mjs'
const camera=new T.OrthographicCamera(-2,2,2,-2,.01,100);camera.position.z=5;camera.lookAt(0,0,0);camera.updateMatrixWorld()
const raw={vertices:[],edges:[],faces:[],tri:[]}
for(let j=0;j<=20;j++)for(let i=0;i<=20;i++)raw.vertices.push([-1+i/10,0,-1+j/10])
for(let j=0;j<20;j++)for(let i=0;i<20;i++){
  const a=j*21+i,id=raw.faces.length;raw.faces.push([a,a+1,a+22,a+21]);raw.tri.push([a,a+1,a+22,id],[a,a+22,a+21,id])
}
const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(raw.vertices.flatMap(([x,y,z])=>[x,z,-y]),3))
geo.setIndex(raw.tri.flatMap(t=>t.slice(0,3)))
const cage=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));cage.updateMatrixWorld()
test('reuse existing indexed BVH gives same real source triangle ID and nearest world point as stock Three raycaster',()=>{
  const raycaster=new T.Raycaster()
  for(let i=0;i<120;i++){
    raycaster.setFromCamera(new T.Vector2(-.47+((i*29)%91)/100,-.46+((i*73)%91)/100),camera)
    const expected=raycaster.intersectObject(cage,false)[0]??null
    const fast=nearestLoopHit(raycaster,cage)
    assert.equal(fast?.faceIndex,expected?.faceIndex)
    assert.equal(!!fast,!!expected)
    if(fast){assert(fast.point.distanceTo(expected.point)<1e-9);assert(nearestLoopSurface(raycaster,cage).distanceTo(expected.point)<1e-9)}
  }
})
test('real fast face ID witness and tile index agree with old source on deterministic brush positions',async()=>{
  const {createCirclePicker:oldPicker,createCircleVisibility:oldVisibility}=await import('../../../qa/modules/circle-select/reference-picker.mjs')
  const old=oldPicker({mesh:raw,camera,matrixWorld:new T.Matrix4(),width:400,height:400,mode:'f',xray:false,
    visibility:oldVisibility({camera,solid:cage,triPicker:raw.tri,width:400,height:400,nearestSurface:nearestLoopSurface})})
  const fast=createCirclePicker({mesh:raw,camera,matrixWorld:new T.Matrix4(),width:400,height:400,mode:'f',xray:false,
    visibility:createCircleVisibility({camera,solid:cage,triPicker:raw.tri,width:400,height:400,nearestSurface:nearestLoopSurface,nearestFace:nearestLoopHit})})
  for(let i=0;i<25;i++){
    const center={x:90+(i*31%220),y:90+(i*59%220)},r=1+(i*7%80)
    assert.deepEqual(fast.pick(center,r),old.pick(center,r))
  }
  assert.equal(fast.pick({x:200,y:200},100,()=>true,{remaining:1,deadline:Infinity}),null)
})
test('budget refusal discards entire event (including prior centers) and next event resumes, no partial selected IDs/history',()=>{
  const scope={epoch:1,revision:2,object:'Cube',mode:'f',xray:false,viewKey:'front'}
  let selected=[0],history=[0],calls=0,warning=[]
  const c=createCircleGesture({getScope:()=>scope,makePicker:()=>({pick:(p,r,f,budget)=>{
    assert(budget.remaining>=0);calls++;if(calls===3)return null;return calls<3?[calls]:[7]
  }}),getSelection:()=>({selected,history}),onSelection:r=>({selected,history}=r),onBudgetExceeded:m=>warning.push(m)})
  c.start({x:0,y:0})
  const e={button:0,buttons:1,pointerType:'mouse',pointerId:1}
  c.down(e,{x:0,y:0});assert.deepEqual(selected,[0,1])
  c.move(e,{x:50,y:0});assert.deepEqual(selected,[0,1]);assert.equal(warning.length,1)
  c.move(e,{x:51,y:0});assert.deepEqual(selected,[0,1,7]);assert.deepEqual(history,[0])
})

test('dense 4096 V / 7168 E / 3136 F (two layers): tile/BVH result parity across all domains/Xray, and bounded scope ends without late selection',async()=>{
  const {createCirclePicker:oldPicker,createCircleVisibility:oldVisibility}=await import('../../../qa/modules/circle-select/reference-picker.mjs')
  const mesh={vertices:[],edges:[],faces:[],tri:[]}
  for(let layer=0;layer<2;layer++)for(let ty=0;ty<4;ty++)for(let tx=0;tx<8;tx++){
    const start=mesh.vertices.length
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)mesh.vertices.push([-1.6+3.2*(tx+i/7.8)/8,layer*.18,-1.6+3.2*(ty+j/7.8)/4])
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const b=start+j*8+i
      if(i<7)mesh.edges.push([b,b+1]);if(j<7)mesh.edges.push([b,b+8])
      if(i<7&&j<7){const id=mesh.faces.length;mesh.faces.push([b,b+1,b+9,b+8]);mesh.tri.push([b,b+1,b+9,id],[b,b+9,b+8,id])}
    }
  }
  assert.deepEqual([mesh.vertices.length,mesh.edges.length,mesh.faces.length,mesh.tri.length],[4096,7168,3136,6272])
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(mesh.vertices.flatMap(([x,y,z])=>[x,z,-y]),3))
  geo.setIndex(mesh.tri.flatMap(t=>t.slice(0,3)))
  const solid=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));solid.updateMatrixWorld()
  const shared={mesh,camera,matrixWorld:new T.Matrix4(),width:1280,height:720}
  const visibility={camera,solid,triPicker:mesh.tri,width:1280,height:720,nearestSurface:nearestLoopSurface}
  for(const mode of ['v','e','f'])for(const xray of [false,true]){
    const orig=oldPicker({...shared,mode,xray,visibility:oldVisibility(visibility)})
    const fast=createCirclePicker({...shared,mode,xray,visibility:createCircleVisibility({...visibility,nearestFace:nearestLoopHit})})
    for(const c of [{x:241,y:185},{x:630,y:373},{x:895,y:245},{x:1061,y:577}]){
      assert.deepEqual(fast.pick(c,25),orig.pick(c,25),mode+':'+xray)
    }
  }
  let scope={epoch:1,revision:2,object:'Cube',mode:'f',xray:false,viewKey:'front'},selected=[]
  let calls=0
  const c=createCircleGesture({getScope:()=>scope,makePicker:()=>({pick(){calls++;return calls===1?[2]:null}}),
    getSelection:()=>({selected,history:[]}),onSelection:r=>selected=r.selected})
  c.start({x:0,y:0});const e={button:0,pointerType:'mouse',pointerId:1,buttons:1}
  c.down(e,{x:0,y:0});c.move(e,{x:50,y:0});scope={...scope,revision:3}
  c.move(e,{x:55,y:0});assert.deepEqual(selected,[2]);assert(!c.isActive())
})
