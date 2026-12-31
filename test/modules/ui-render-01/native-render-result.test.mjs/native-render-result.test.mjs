import test from 'node:test'
import assert from 'node:assert/strict'
import {validateNativeRenderResponse,MAX_NATIVE_RENDER_BYTES} from '../../../src/modules/ui-render-01/native-render-result.mjs'

const png='iVBORw0KGgo='
const base={
  kind:'headless-blender-render',source:'blender-headless',revision:3,sequence:7,
  scene:'Scene',camera:'Camera',frame:{requested:1.5,actual:1,subframe:.5},
  render:{engine:'BLENDER_EEVEE_NEXT',width:1,height:1,format:'PNG',colorSpace:'sRGB',channels:4,byteLength:8,sha256:'a'.repeat(64)},
  payload:{encoding:'base64',mimeType:'image/png',byteLength:8,data:png}
}

test('accepts native PNG bytes and exposes a direct data URL',()=>{
  const result=validateNativeRenderResponse(base,{revision:3,sequence:7,lastSequence:6})
  assert.equal(result.source,'blender-headless')
  assert.equal(result.render.colorSpace,'sRGB')
  assert.equal(result.imageSrc,'data:image/png;base64,'+png)
})

test('rejects stale revision and sequence before display',()=>{
  assert.throws(()=>validateNativeRenderResponse(base,{revision:4,sequence:7,lastSequence:6}),/项目版本已变化/)
  assert.throws(()=>validateNativeRenderResponse(base,{revision:3,sequence:8,lastSequence:7}),/已过期/)
  assert.throws(()=>validateNativeRenderResponse({...base,sequence:6},{revision:3,sequence:6,lastSequence:6}),/已过期/)
})

test('rejects wrong source, empty bytes, malformed base64, and size mismatch',()=>{
  assert.throws(()=>validateNativeRenderResponse({...base,source:'three-geometry'},{revision:3,sequence:7,lastSequence:6}),/来源不可核验/)
  assert.throws(()=>validateNativeRenderResponse({...base,payload:{...base.payload,data:''}},{revision:3,sequence:7,lastSequence:6}),/大小不可核验/)
  assert.throws(()=>validateNativeRenderResponse({...base,payload:{...base.payload,data:'not base64!' }},{revision:3,sequence:7,lastSequence:6}),/大小不可核验/)
  assert.throws(()=>validateNativeRenderResponse({...base,payload:{...base.payload,byteLength:9}},{revision:3,sequence:7,lastSequence:6}),/大小不可核验/)
})

test('rejects invalid dimensions and oversized payload metadata',()=>{
  assert.throws(()=>validateNativeRenderResponse({...base,render:{...base.render,width:8193}},{revision:3,sequence:7,lastSequence:6}),/尺寸超出范围/)
  assert.throws(()=>validateNativeRenderResponse({...base,render:{...base.render,byteLength:MAX_NATIVE_RENDER_BYTES+1},payload:{...base.payload,byteLength:MAX_NATIVE_RENDER_BYTES+1}},{revision:3,sequence:7,lastSequence:6}),/大小不可核验/)
})

test('surfaces explicit native render errors',()=>{
  assert.throws(()=>validateNativeRenderResponse({kind:'headless-blender-render-error',source:'blender-headless',error:{code:'RENDER_TIMEOUT',message:'bounded timeout'}},{revision:3,sequence:7,lastSequence:6}),/bounded timeout/)
})
