import test from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera} from 'three'
import {objectCircleOrigins,createObjectCirclePicker} from '../../../src/object-circle-select.mjs'
import {createCircleGesture} from '../../../src/modules/circle-select/circle-gesture.mjs'
const matrix=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z,0,0,0,1]
const row=name=>({name,kind:'MESH',hidden:false,selectableInView:true,objectBoxEligible:true})
const state={objects:[row('front'),row('back'),row('offset')],mesh:{name:'front',matrix:matrix(0,0,2)},
  context:[{name:'back',matrix:matrix(0,0,-2)},{name:'offset',matrix:matrix(2,1,0)}]}
test('true source origins from native row matrices; never geometry bounds and incomplete unrestricted objects refuse',()=>{
  assert.deepEqual(objectCircleOrigins(state),[{name:'front',world:[0,0,2]},{name:'back',world:[0,0,-2]},{name:'offset',world:[2,1,0]}])
  assert.equal(objectCircleOrigins({...state,context:state.context.slice(0,1)}),null)
  assert.equal(objectCircleOrigins({...state,objects:[...state.objects,{...row('camera'),kind:'CAMERA'}]}),null)
  assert.equal(objectCircleOrigins({...state,objects:[...state.objects,{...row('camera'),kind:'CAMERA',hidden:true}]}).length,3)
})
test('native circular pixel origin comparison includes actual boundary and overlapping depths, no square or surface test',()=>{
  const camera=new OrthographicCamera(-5,5,5,-5,.1,100)
  camera.position.set(0,10,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  const picker=createObjectCirclePicker(objectCircleOrigins(state),camera,100,100)
  assert.deepEqual(picker.pick({x:53,y:54},5),['front','back']) // exact 3-4-5 boundary
  assert.deepEqual(picker.pick({x:54,y:54},5),[])
  assert.deepEqual(picker.pick({x:70,y:40},5),['offset'])
})
test('object modal actual pointer event samples, no interpolation, finish retains additive/subtractive selection',()=>{
  const scope={mode:'object',xray:false,origins:objectCircleOrigins(state)}
  let sel=['offset'],end=null
  const c=createCircleGesture({getScope:()=>scope,makePicker:()=>({pick:(p,r,eligible)=>(
      p.x===0?['front','back']:p.x===50?['offset']:[]).filter(eligible)}),
    getSelection:()=>({selected:sel,history:[]}),onSelection:result=>sel=result.selected,onFinish:r=>end=r})
  const event=(button=0,extra={})=>({pointerId:1,pointerType:'mouse',button,buttons:button===1?4:1,...extra})
  assert.ok(c.start({x:0,y:0}))
  c.down(event(0),{x:0,y:0});c.move(event(0),{x:100,y:0});c.up(event(0));assert.deepEqual(sel,['offset','front','back'])
  c.down(event(1),{x:50,y:0});c.up(event(1));assert.deepEqual(sel,['front','back'])
  c.key({code:'Escape'});assert.deepEqual(sel,['front','back']);assert.equal(end,'finish')
})
