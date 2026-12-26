import test from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera} from 'three'
import {createObjectLassoProjection,nativeObjectLassoContains,selectObjectLasso} from '../../../src/object-lasso-select.mjs'
import {updateLassoSelection} from '../../../src/modules/lasso-select/lasso-select.mjs'
import {createLassoGesture,lassoMode} from '../../../src/modules/lasso-select/lasso-gesture.mjs'
const point=(x,y)=>({x,y}),square=(x,y,r)=>[point(x-r,y-r),point(x+r,y-r),point(x+r,y+r),point(x-r,y+r)]
const origins=[{name:'front',world:[0,0,2]},{name:'back',world:[0,0,-2]},{name:'offset',world:[2,1,0]}]
function projection(){
  const camera=new OrthographicCamera(-5,5,5,-5,.1,100)
  camera.position.set(0,10,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  return createObjectLassoProjection(origins,camera,100,100)
}
test('native integer crossing truncates toward zero in bottom-left region pixels, rather than floats or a strict boundary veto',()=>{
  const polygon=[point(0,0),point(0,6),point(5,3)]
  assert.equal(nativeObjectLassoContains(polygon,point(1,1)),false)
  assert.equal(nativeObjectLassoContains([...polygon].reverse(),point(1,1)),true)
  assert.equal(nativeObjectLassoContains(square(10,10,4),point(6,10)),true)
  assert.equal(nativeObjectLassoContains(square(10,10,4),point(14,10)),false)
})
test('native true origin hit ignores depths, handles concavity/SET and no surface-intersection approximation',()=>{
  const p=projection(),sel=['offset']
  assert.deepEqual(selectObjectLasso(p,square(50,50,4),{mode:'ADD',selected:sel}).ids,['front','back'])
  assert.deepEqual(selectObjectLasso(p,square(70,40,4),{mode:'SUB',selected:sel}).ids,['offset'])
  const concave=[point(40,40),point(60,40),point(60,44),point(44,44),point(44,60),point(40,60)]
  assert.deepEqual(selectObjectLasso(p,concave,{mode:'SET',selected:sel}).ids,[])
  assert.deepEqual(selectObjectLasso(p,square(70,40,4),{mode:'SET',selected:sel}).ids,['offset'])
  assert.equal(selectObjectLasso(p,[point(20,20),point(30,30)],{mode:'SET',selected:sel}).ok,false)
})
test('object tool SET/ADD/SUB applies upon release, Esc or invalid path retains original selection',()=>{
  const p=projection(),scope={mode:'object',xray:false,origins}
  let selected=['offset'],count=0
  const c=createLassoGesture({getScope:()=>scope,makeProjection:()=>p,getSelection:()=>({selected,history:[]}),
    onResult:r=>{selected=r.selected;count++}})
  const ev=(button=0,extra={})=>({pointerType:'mouse',pointerId:1,button,buttons:button===0?1:2,shiftKey:false,ctrlKey:false,...extra})
  const path=square(50,50,6)
  assert.equal(lassoMode(ev(0,{shiftKey:true}),'tool',true),'ADD')
  assert.equal(lassoMode(ev(0,{ctrlKey:true}),'tool',true),'SUB')
  assert.equal(lassoMode(ev(0,{shiftKey:true}),'tool',false),null)
  assert.ok(c.start(ev(),'tool',path[0]))
  for(const point of path.slice(1))c.move(ev(),point)
  assert.deepEqual(selected,['offset']);c.cancel();assert.equal(count,0)
  assert.ok(c.start(ev(),'tool',path[0]))
  for(const point of path.slice(1))c.move(ev(),point)
  c.release(ev(),path.at(-1));assert.deepEqual(selected,['front','back']);assert.equal(count,1)
  assert.ok(c.start(ev(),'tool',point(50,50)))
  c.release(ev(),point(50,50));assert.equal(count,1);assert.deepEqual(selected,['front','back'])
})

test('Object AND traverses all selectable bases, even with clipped origins; nonparticipating bases stay untouched',()=>{
  const p=projection(),selected=['front','offset','offscreen','hidden']
  p.eligible.push('offscreen')
  const and=selectObjectLasso(p,square(50,50,4),{mode:'AND',selected})
  assert.deepEqual(updateLassoSelection(selected,[],and,'AND').selected,['front','hidden'])
  const xor=selectObjectLasso(p,square(50,50,4),{mode:'XOR',selected})
  assert.deepEqual(updateLassoSelection(selected,[],xor,'XOR').selected,['offset','offscreen','hidden','back'])
})
