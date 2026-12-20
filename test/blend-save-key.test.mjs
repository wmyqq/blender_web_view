import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blendSaveKey,blendOpenKey} from '../src/blend-save-key.mjs'
test('only native Ctrl+S and Ctrl+Shift+S match file download, never scaling, repeat or alternate keys',()=>{
  const ctrl={code:'KeyS',ctrlKey:true}
  assert.equal(blendSaveKey(ctrl),'quick')
  assert.equal(blendSaveKey({...ctrl,shiftKey:true}),'named')
  for(const key of [{code:'KeyS'},{...ctrl,metaKey:true},{...ctrl,altKey:true},{...ctrl,repeat:true},{...ctrl,isComposing:true},{...ctrl,code:'KeyG'},null])
    assert.equal(blendSaveKey(key),null)
})

test('ordinary Ctrl+O only is routed to the Blender Link file chooser',()=>{
  const e={code:'KeyO',ctrlKey:true}
  assert.equal(blendOpenKey(e),true)
  for(const x of [null,{...e,shiftKey:true},{...e,altKey:true},{...e,metaKey:true},{...e,repeat:true},{...e,isComposing:true},{...e,ctrlKey:false},{...e,code:'KeyS'}])
    assert.equal(blendOpenKey(x),false)
})
