import assert from 'node:assert/strict'
import test from 'node:test'
import {stackMovePayload,stackMoveRequest,stackReorderReason,stackSelection} from '../../../src/modules/mod-16/modifier-stack.mjs'
import {MODIFIER_KIND_LABELS,modifierKindLabel} from '../../../src/modules/mod-16/modifier-kind-labels.mjs'

const array={name:'Array native #1',kind:'ARRAY',showViewport:true}
const subdiv={name:'Custom subdiv',kind:'SUBSURF',showViewport:true}
const options=[array,subdiv]
const state=(patch={})=>({options,objectName:'Model',revision:2,selected:array.name,
  disabled:false,block:null,...patch})

test('Stack panel sends the selected native name and exact order for a valid adjacent move',()=>{
  const down=stackMoveRequest(state(),'DOWN')
  assert.deepEqual(stackMovePayload(state(),down),{modifier:array.name,order:[array.name,subdiv.name],direction:'DOWN'})
  assert.equal(stackMoveRequest(state(),'UP'),null)
  assert.equal(stackMoveRequest(state({selected:subdiv.name}),'DOWN'),null)
  assert.deepEqual(stackMoveRequest(state({selected:subdiv.name}),'UP').payload,
    {modifier:subdiv.name,order:[array.name,subdiv.name],direction:'UP'})
  assert.equal(stackSelection([subdiv,array],array.name),array.name)
  assert.equal(stackSelection([subdiv],'removed'),subdiv.name)
  assert.equal(stackSelection([],'removed'),'')
})

test('Stack panel is read-only for unsupported, hidden or blocked stacks',()=>{
  for (const list of [[],[array],[array,array],[array,{...subdiv,showViewport:false}],
    [array,{...subdiv,kind:'MIRROR'}],[array,subdiv,{...subdiv,kind:'BEVEL'}]]) {
    assert.ok(stackReorderReason(list,null))
    assert.equal(stackMoveRequest(state({options:list}),'DOWN'),null)
  }
  assert.equal(stackReorderReason(options,'预览超出预算'),'预览超出预算')
  assert.equal(stackMoveRequest(state({block:'预览超出预算'}),'DOWN'),null)
  assert.equal(stackMoveRequest(state({disabled:true}),'DOWN'),null)
})

test('Stack panel rechecks object, revision, selection and order before emitting a captured action',()=>{
  const action=stackMoveRequest(state(),'DOWN')
  for (const patch of [{objectName:'Other'},{revision:3},{selected:subdiv.name},{options:[subdiv,array]},
    {options:[array,{...subdiv,name:'Another'}]},{disabled:true},{block:'已超限'}]) {
    assert.equal(stackMovePayload(state(patch),action),null)
  }
})

test('Stack panel exposes labels for every currently supported modifier kind',()=>{
  assert.deepEqual(Object.keys(MODIFIER_KIND_LABELS),[
    'ARRAY','BEVEL','BOOLEAN','DECIMATE','EDGE_SPLIT','MIRROR','SCREW','SOLIDIFY','SUBSURF','TRIANGULATE','WELD',
  ])
  for (const kind of Object.keys(MODIFIER_KIND_LABELS)) assert.notEqual(modifierKindLabel(kind),kind)
  assert.equal(modifierKindLabel('FUTURE_MODIFIER'),'FUTURE_MODIFIER')
})
