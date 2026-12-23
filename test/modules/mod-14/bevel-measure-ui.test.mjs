import assert from 'node:assert/strict'
import test from 'node:test'
import {bevelAffectOptions,bevelCrossesUnits,bevelMeasureDraft,bevelOffsetInfo,bevelOffsetOptions} from '../../../src/modules/mod-14/bevel-measure.mjs'
import {bevelLimitPatch,bevelWeightInfo} from '../../../src/modules/mod-13/bevel-limit.mjs'

const initial={affect:'EDGES',offsetType:'OFFSET',width:.25,limitMethod:'ANGLE',angleLimit:30,
  edgeWeight:'custom_edge_weight',vertexWeight:'custom_point_weight'}
const draft=(current,changes={})=>({...current,targetWidth:'',...changes})

test('Bevel UI retains the distance scalar on a same-unit offset type switch and edits against the target limits',()=>{
  assert.deepEqual(bevelAffectOptions.map(option=>option.value),['EDGES','VERTICES'])
  assert.deepEqual(bevelOffsetOptions.map(option=>option.value),['OFFSET','WIDTH','DEPTH','PERCENT','ABSOLUTE'])
  assert.equal(bevelOffsetInfo('PERCENT').field,'倒角百分比')
  assert.equal(bevelOffsetInfo('ABSOLUTE').field,'倒角绝对距离')
  assert.deepEqual(bevelMeasureDraft(initial,draft(initial)).patch,{})
  assert.deepEqual(bevelMeasureDraft(initial,draft(initial,{width:.25000000001})).patch,{})
  assert.deepEqual(bevelMeasureDraft(initial,draft(initial,{offsetType:'DEPTH'})).patch,{offsetType:'DEPTH'})
  assert.deepEqual(bevelMeasureDraft(initial,draft(initial,{offsetType:'WIDTH',width:3})).patch,{offsetType:'WIDTH',width:3})
  assert.equal(bevelMeasureDraft(initial,draft(initial,{offsetType:'ABSOLUTE',width:1000.01})).valid,false)
  assert.equal(bevelMeasureDraft(initial,draft(initial,{width:NaN})).valid,false)
  assert.equal(bevelCrossesUnits('OFFSET','DEPTH'),false)
})

test('Bevel UI demands explicitly entered numbers in both directions across percent and distance',()=>{
  for(const targetWidth of ['', ' ', '-1', '101', 'Infinity', '2%']) {
    assert.deepEqual(bevelMeasureDraft(initial,draft(initial,{offsetType:'PERCENT',targetWidth,width:.5})),{
      patch:{},crossingUnits:true,percentage:true,widthMax:100,valid:false,
    })
  }
  for(const [text,number] of [['0',0],['.25',.25],['1e2',100],['12.5',12.5]]) {
    assert.deepEqual(bevelMeasureDraft(initial,draft(initial,{offsetType:'PERCENT',targetWidth:text,width:.5})).patch,
      {offsetType:'PERCENT',width:number})
  }
  const percentage={...initial,offsetType:'PERCENT',width:25}
  assert.equal(bevelMeasureDraft(percentage,draft(percentage,{offsetType:'ABSOLUTE'})).valid,false)
  assert.deepEqual(bevelMeasureDraft(percentage,draft(percentage,{offsetType:'ABSOLUTE',targetWidth:'25'})).patch,
    {offsetType:'ABSOLUTE',width:25})
  assert.deepEqual(bevelMeasureDraft(percentage,draft(percentage,{offsetType:'ABSOLUTE',targetWidth:'0'})).patch,
    {offsetType:'ABSOLUTE',width:0})
  assert.equal(bevelCrossesUnits('PERCENT','OFFSET'),true)
  assert.equal(bevelCrossesUnits('OFFSET','PERCENT'),true)
})

test('Bevel UI sends affect only when changed and uses draft scope for angle and weight guidance',()=>{
  const vertices=draft(initial,{affect:'VERTICES',angleLimit:45})
  assert.deepEqual(bevelMeasureDraft(initial,vertices).patch,{affect:'VERTICES'})
  const prospective={...initial,affect:vertices.affect}
  assert.deepEqual(bevelLimitPatch(prospective,vertices),{})
  assert.equal(bevelWeightInfo(prospective).name,'custom_point_weight')
  assert.equal(bevelWeightInfo(initial).name,'custom_edge_weight')
  const edge=draft(prospective,{affect:'EDGES',angleLimit:45})
  assert.deepEqual(bevelLimitPatch({...prospective,affect:edge.affect},edge),{angleLimit:45})
  assert.deepEqual(bevelMeasureDraft(prospective,edge).patch,{affect:'EDGES'})
  const imported={...initial,limitMethod:'VGROUP'}
  assert.deepEqual(bevelLimitPatch({...imported,affect:vertices.affect},draft(imported,{affect:'VERTICES'})),{})
})
