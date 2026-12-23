import assert from 'node:assert/strict'
import test from 'node:test'
import {bevelAngleApplies,bevelLimitOptions,bevelLimitPatch,bevelWeightInfo,displayBevelAngle} from '../../../src/modules/mod-13/bevel-limit.mjs'

test('Bevel panel limit drafts preserve imported settings and send only active differences',()=>{
  const native = degrees => Math.fround(degrees * (Math.PI / 180)) * (180 / Math.PI)
  const angle={limitMethod:'ANGLE',angleLimit:native(30)}
  const vertexGroup={limitMethod:'VGROUP',angleLimit:native(30)}
  const weighted={limitMethod:'WEIGHT',angleLimit:native(180)}

  assert.deepEqual(bevelLimitOptions.map(option=>option.value),['NONE','ANGLE','WEIGHT'])
  assert.equal(displayBevelAngle(angle.angleLimit),30)
  assert.equal(displayBevelAngle(weighted.angleLimit),180)
  assert.equal(displayBevelAngle(undefined),null)
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:30}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:30.0000009}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:45.25}),{angleLimit:45.25})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'ANGLE',angleLimit:181}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'NONE',angleLimit:89}),{limitMethod:'NONE'})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'WEIGHT',angleLimit:89}),{limitMethod:'WEIGHT'})
  assert.deepEqual(bevelLimitPatch(vertexGroup,{limitMethod:'VGROUP',angleLimit:89}),{})
  assert.deepEqual(bevelLimitPatch(angle,{limitMethod:'VGROUP',angleLimit:30}),{})
  assert.deepEqual(bevelLimitPatch(vertexGroup,{limitMethod:'ANGLE',angleLimit:0}),{limitMethod:'ANGLE',angleLimit:0})
  assert.deepEqual(bevelLimitPatch(weighted,{limitMethod:'ANGLE',angleLimit:180}),{limitMethod:'ANGLE'})
})

test('Bevel panel excludes vertex-only angle patches and describes each weight domain',()=>{
  const vertices={affect:'VERTICES',limitMethod:'ANGLE',angleLimit:30,edgeWeight:'bevel_weight_edge',vertexWeight:'my_point_weight'}
  const edges={...vertices,affect:'EDGES'}
  assert.equal(bevelAngleApplies('VERTICES','ANGLE'),false)
  assert.equal(bevelAngleApplies('EDGES','ANGLE'),true)
  assert.equal(bevelAngleApplies('EDGES','WEIGHT'),false)
  assert.deepEqual(bevelLimitPatch(vertices,{limitMethod:'ANGLE',angleLimit:45}),{})
  assert.deepEqual(bevelLimitPatch({...vertices,limitMethod:'WEIGHT'},{limitMethod:'ANGLE',angleLimit:45}),{limitMethod:'ANGLE'})
  assert.deepEqual(bevelLimitPatch(vertices,{limitMethod:'WEIGHT',angleLimit:45}),{limitMethod:'WEIGHT'})
  assert.deepEqual(bevelWeightInfo(vertices),{
    domain:'点域',title:'Vertex Weight Attribute',name:'my_point_weight',hint:'F3 边倒角权重不影响点域。',
  })
  assert.deepEqual(bevelWeightInfo(edges),{
    domain:'边域',title:'Edge Weight Attribute',name:'bevel_weight_edge',hint:'可用 F3 设置边倒角权重。',
  })
  assert.equal(bevelWeightInfo({...edges,edgeWeight:'my_edge_weight'}).name,'my_edge_weight')
  assert.match(bevelWeightInfo({...edges,edgeWeight:'my_edge_weight'}).hint,/默认边属性/)
  assert.equal(bevelWeightInfo({...edges,edgeWeight:''}).name,'')
  assert.equal(bevelWeightInfo({}),null)
})
