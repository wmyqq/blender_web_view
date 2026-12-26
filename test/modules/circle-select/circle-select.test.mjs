import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCirclePicker,createCircleVisibility,resizeCircleRadius,circleWheelDirection,circleStrokeCenters,updateCircleSelection} from '../../../src/modules/circle-select/circle-select.mjs'
import {createCircleGesture} from '../../../src/modules/circle-select/circle-gesture.mjs'
const matrix=new T.Matrix4(),width=400,height=400
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.z=10;camera.lookAt(0,0,0);camera.updateMatrixWorld()
const quad=y=>[[-1,y,-1],[1,y,-1],[1,y,1],[-1,y,1]]
const mesh={vertices:[...quad(0),...quad(2)],faces:[[0,1,2,3],[4,5,6,7]],
  edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4]],tri:[[0,1,2,0],[0,2,3,0],[4,5,6,1],[4,6,7,1]]}
const sourceGeometry=raw=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(raw.vertices.flatMap(([x,y,z])=>[x,z,-y]),3))
  g.setIndex(raw.tri.flatMap(t=>t.slice(0,3)))
  const o=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));o.updateMatrixWorld();return o
}
const solid=sourceGeometry(mesh)
const nearestSurface=(rc,o)=>rc.intersectObject(o,false)[0]?.point??null
const visibility=createCircleVisibility({camera,solid,occluders:[],triPicker:mesh.tri,width,height,nearestSurface})
const picker=(mode,xray,over={})=>createCirclePicker({mesh,camera,matrixWorld:matrix,width,height,mode,xray,visibility,...over})
test('native Xray v <= radius, e strict tangent and f center; front/back original IDs, no depth applied',()=>{
  assert.deepEqual(picker('v',true).pick({x:100,y:275},25),[0,4])
  assert.deepEqual(picker('v',true).pick({x:100,y:274},25),[])
  assert.deepEqual(picker('e',true).pick({x:200,y:275},25),[])
  assert.deepEqual(picker('e',true).pick({x:200,y:276},25),[0,4])
  assert.deepEqual(picker('f',true).pick({x:175,y:200},25),[0,1])
  assert.deepEqual(picker('f',true).pick({x:174,y:200},25),[])
  assert.deepEqual(picker('f',true).pick({x:175,y:200},25,id=>id===1),[1])
})
test('solid actual Three front-face ID ray proof and front point/edge depth, occluding context blocks all',()=>{
  assert.deepEqual(picker('v',false).pick({x:100,y:300},8),[0])
  assert.deepEqual(picker('e',false).pick({x:200,y:300},12),[0])
  assert.deepEqual(picker('f',false).pick({x:140,y:140},12),[0])
  // face center need not be touched in solid mode.
  assert.deepEqual(picker('f',false).pick({x:190,y:295},10),[0])
  const blocker=sourceGeometry({vertices:quad(-2).map(([x,y,z])=>[x*1.5,y,z*1.5]),tri:[[0,1,2,0],[0,2,3,0]]})
  const blocked=createCircleVisibility({camera,solid,occluders:[blocker],triPicker:mesh.tri,width,height,nearestSurface})
  for(const [mode,center] of [['v',{x:100,y:300}],['e',{x:200,y:300}],['f',{x:200,y:200}]]){
    assert.deepEqual(picker(mode,false,{visibility:blocked}).pick(center,14),[])
    assert(picker(mode,true,{visibility:blocked}).pick(center,14).length>0)
  }
  assert.equal(picker('v',false,{visibility:null}),null)
})
test('hidden native domains excluded, edge clip segment spans view and near clip; offscreen face center not selected',()=>{
  const hidden={...mesh,hidden:{v:[0],e:[4],f:[1]}}
  assert.deepEqual(picker('v',true,{mesh:hidden}).pick({x:100,y:300},8),[4])
  assert.deepEqual(picker('e',true,{mesh:hidden}).pick({x:200,y:300},12),[])
  assert.deepEqual(picker('f',true,{mesh:hidden}).pick({x:200,y:200},12),[])
  const segment={vertices:[[-8,0,0],[8,0,0]],edges:[[0,1]],faces:[],tri:[]}
  assert.deepEqual(picker('e',true,{mesh:segment}).pick({x:200,y:200},4),[0])
  const shifted=new T.Matrix4().makeTranslation(10,0,0)
  assert.deepEqual(picker('f',true,{matrixWorld:shifted}).pick({x:400,y:200},512),[])
})
test('radius wheel native integer growth, bounded continuous brush and no synthesized click history',()=>{
  assert.equal(resizeCircleRadius(25,1),29);assert.equal(resizeCircleRadius(25,-1),21)
  assert.equal(resizeCircleRadius(1,-1),1);assert.equal(resizeCircleRadius(512,1),512)
  assert.equal(circleWheelDirection({deltaX:0,deltaY:-2}),-1)
  const s=circleStrokeCenters({x:0,y:0},{x:40,y:0},10)
  assert.deepEqual(s.at(-1),{x:40,y:0});assert(s.length>=8)
  assert.deepEqual(updateCircleSelection([1,2],[2,1],[1,3],false),{selected:[1,2,3],history:[2,1]})
  assert.deepEqual(updateCircleSelection([1,2],[2,1],[1],true),{selected:[2],history:[2]})
})
test('C modal LMB add and Shift/MMB subtract, release retains circle, Esc/RMB finish retains selection, stale scope prevents writes/selection',()=>{
  let scope={epoch:4,revision:10,object:'网格',mode:'v',xray:true,viewKey:'front'}
  let selected=[1],history=[1],finishes=[],indicators=[]
  const c=createCircleGesture({getScope:()=>scope,makePicker:()=>({pick:(p,r,eligible)=>[Math.round(p.x/10)].filter(eligible)}),
    getSelection:()=>({selected,history}),onSelection:result=>({selected,history}=result),
    onIndicator:x=>indicators.push(x),onFinish:r=>finishes.push(r)})
  const ev=(button,shift=false)=>({button,shiftKey:shift,pointerType:'mouse',pointerId:5,buttons:button===1?4:1})
  assert(c.start({x:20,y:10}));assert.deepEqual(selected,[1])
  c.down(ev(0),{x:20,y:10});c.move(ev(0),{x:55,y:10});c.up(ev(0))
  assert(c.isActive());assert(selected.includes(2)&&selected.includes(6));assert.deepEqual(history,[1])
  c.down(ev(0,true),{x:10,y:10});c.up(ev(0));assert(!selected.includes(1));assert.deepEqual(history,[])
  c.down(ev(1),{x:20,y:10});c.up(ev(1));assert(!selected.includes(2))
  const before=[...selected];c.wheel({deltaX:0,deltaY:20});assert.equal(c.radius(),29);assert.deepEqual(selected,before)
  c.key({code:'Escape'});assert(!c.isActive());assert.deepEqual(selected,before)
  assert(c.start({x:10,y:10}));c.down(ev(2),{x:10,y:10});assert(!c.isActive())
  assert(c.start({x:10,y:10}));scope={...scope,revision:11};c.move(ev(0),{x:10,y:10});assert(!c.isActive());assert.deepEqual(selected,before)
  assert.deepEqual(finishes,['finish','finish','scope-changed']);assert.equal(indicators.at(-1),null)
})

test('toolbar circle SET then ADD on one stroke, Shift adds, Ctrl subtracts, release finishes and radius stays independent',()=>{
  const scope={epoch:1,revision:1,object:'Mesh',mode:'object',xray:false,viewKey:'top'}
  let selected=['old'],history=['old'],finishes=[],radiusChanges=[],refuse=false
  const c=createCircleGesture({getScope:()=>scope,makePicker:()=>({pick:(p,r,eligible)=>refuse?null:[String(p.x)].filter(eligible)}),
    getSelection:()=>({selected,history}),onSelection:r=>({selected,history}=r),onFinish:r=>finishes.push(r),onPersistentRadius:r=>radiusChanges.push(r)})
  const ev=(shift=false,ctrl=false)=>({button:0,shiftKey:shift,ctrlKey:ctrl,pointerType:'mouse',pointerId:7,buttons:1})
  const p=x=>({x,y:10})
  const start=()=>assert(c.start(p(10),{persistent:true,radius:33}))
  start();refuse=true;c.down(ev(),p(10));assert.deepEqual(selected,['old'])
  refuse=false;c.move(ev(),p(20));assert.deepEqual(selected,['20']);assert.deepEqual(history,[])
  c.move(ev(),p(30));assert.deepEqual(selected,['20','30'])
  c.wheel({deltaX:0,deltaY:1});assert.equal(c.radius(),38);assert.deepEqual(radiusChanges,[38])
  c.up(ev());assert(!c.isActive());assert.equal(c.radius(),25)
  start();c.down(ev(true),p(40));c.up(ev(true));assert.deepEqual(selected,['20','30','40'])
  start();c.down(ev(false,true),p(20));c.up(ev(false,true));assert.deepEqual(selected,['30','40'])
  start();c.down(ev(),p(50));c.leave();assert(!c.isActive());assert.deepEqual(selected,['50'])
  assert.deepEqual(finishes,['stroke-end','stroke-end','stroke-end','stroke-end'])
  assert(c.start(p(10)));c.down(ev(true),p(50));c.up(ev(true));assert(c.isActive());assert.deepEqual(selected,[])
})
