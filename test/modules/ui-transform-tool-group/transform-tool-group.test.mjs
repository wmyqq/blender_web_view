import test from 'node:test'
import assert from 'node:assert/strict'
import {TRANSFORM_TOOL_ROWS,resolveTransformTool} from '../../../src/modules/ui-transform-tool-group/transform-tool-group.mjs'

test('basic transform toolbar keeps Blender T-tool order',()=>{
  assert.deepEqual(TRANSFORM_TOOL_ROWS.map(row=>row.id),['move','rotate','scale'])
  assert.equal(resolveTransformTool('rotate',{move:true,rotate:true,scale:true}).id,'rotate')
  assert.equal(resolveTransformTool('rotate',{move:true,rotate:false,scale:true}).id,'move')
})

test('transform toolbar never resolves to a disabled tool',()=>{
  assert.equal(resolveTransformTool('scale',{move:false,rotate:true,scale:false}).id,'rotate')
  assert.equal(resolveTransformTool('scale',{move:false,rotate:false,scale:false}).id,'move')
})
