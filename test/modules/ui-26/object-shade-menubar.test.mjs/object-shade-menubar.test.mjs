import test from 'node:test'
import assert from 'node:assert/strict'
import {
  objectShadeActions,
  objectShadeActionIds,
  objectShadeActionKinds,
  objectShadeMenuRows
} from '../../../src/modules/ui-26/object-shade-menubar.mjs'

test('UI-26 exposes exactly the native Object shading order',()=>{
  assert.deepEqual(objectShadeActionIds,['shade-smooth-object','shade-auto-smooth-object','shade-flat-object'])
  assert.deepEqual(objectShadeActionKinds,['smooth','auto','flat'])
  assert.deepEqual(objectShadeActions.map(({label,english})=>({label,english})),[
    {label:'平滑着色（保留锐边）',english:'Shade Smooth'},
    {label:'自动平滑着色…',english:'Shade Auto Smooth'},
    {label:'平直着色（保留锐边）',english:'Shade Flat'}
  ])
  assert.equal(objectShadeActions.some(({id})=>/angle/i.test(id)),false)
})

test('UI-26 evaluates injected predicates against the current context only',()=>{
  const context=Object.freeze({object:'Cube',revision:7})
  const calls=[]
  const rows=objectShadeMenuRows({context,routes:{
    smooth:(value,action)=>{calls.push([action.kind,value]);return value.object==='Cube'},
    auto:(value,action)=>{calls.push([action.kind,value]);return value.revision===7},
    flat:false
  }})
  assert.deepEqual(rows.map(row=>row.enabled),[true,true,false])
  assert.deepEqual(calls.map(([kind])=>kind),['smooth','auto'])
  assert.equal(calls.every(([,value])=>value===context),true)
  assert.deepEqual(rows.map(({id})=>id),objectShadeActionIds)
})

test('UI-26 handlers are injected and disabled rows cannot dispatch',()=>{
  const calls=[]
  const rows=objectShadeMenuRows({context:{object:'Cube'},routes:{smooth:true,auto:()=>false,flat:true},handlers:{
    smooth:(value)=>calls.push(['smooth',value]),auto:()=>calls.push(['auto']),flat:()=>calls.push(['flat'])
  }})
  assert.equal(rows[0].run('proof'),1)
  assert.equal(rows[1].run('proof'),false)
  assert.equal(rows[2].run(),2)
  assert.deepEqual(calls,[['smooth','proof'],['flat']])
})

test('UI-26 has no handler or route fallback',()=>{
  const rows=objectShadeMenuRows({context:{object:'Cube'},handlers:{smooth:()=>true}})
  assert.deepEqual(rows.map(row=>row.enabled),[false,false,false])
  assert.equal(rows.every(row=>row.run()===false),true)
})

test('UI-26 model and descriptors are immutable',()=>{
  const rows=objectShadeMenuRows({routes:{smooth:true,auto:true,flat:true}})
  assert.equal(Object.isFrozen(rows),true)
  assert.equal(rows.every(Object.isFrozen),true)
  assert.equal(Object.isFrozen(objectShadeActions),true)
  assert.throws(()=>{rows[0].label='changed'},TypeError)
})
