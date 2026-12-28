import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {DEFAULT_UV_RATIO,NATIVE_UV_WORKSPACE} from '../../../src/modules/ui-30/uv-workspace-layout.mjs'

const script=fileURLToPath(new URL('./probe_native_uv_workspace.py',import.meta.url))
test('UI-30 native Blender startup UV Editing left and right Area/Region geometry', {timeout:120_000},()=>{
 const result=spawnSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','1','--python',script],
  {encoding:'utf8',timeout:110_000,maxBuffer:2*1024*1024})
 assert.ifError(result.error)
 assert.equal(result.status,0,[result.stdout,result.stderr].join('\n'))
 const line=result.stdout.split('\n').find(s=>s.startsWith('UI30_NATIVE_EVIDENCE '))
 assert.ok(line,result.stdout)
 const native=JSON.parse(line.slice('UI30_NATIVE_EVIDENCE '.length))
 assert.equal(native.workspace,'UV Editing')
 assert.equal(native.uv.uiType,'UV')
 assert.equal(native.viewport.type,'VIEW_3D')
 // Compare normalized native ratios; never equate the web-host dimensions
 // with headless window (zero) or include sidebars/outliner in the split.
 assert.equal(native.uv.height,native.viewport.height)
 assert.equal(native.viewport.x-native.uv.x-native.uv.width,native.seam)
 assert.ok(native.ratio>.35&&native.ratio<.65)
 if(native.version===NATIVE_UV_WORKSPACE.blender){
  assert.equal(DEFAULT_UV_RATIO,native.ratio)
  for(const [actual,expected] of [[native.uv,NATIVE_UV_WORKSPACE.uv],[native.viewport,NATIVE_UV_WORKSPACE.viewport]])
   for(const field of ['type','uiType','x','y','width','height'])assert.equal(actual[field],expected[field],field)
 }else assert.ok(Math.abs(DEFAULT_UV_RATIO-native.ratio)<.03,'different native build split ratio differs: '+JSON.stringify(native))
 console.log('UI30_NATIVE_EVIDENCE '+JSON.stringify(native))
})
