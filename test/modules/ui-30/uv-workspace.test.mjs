import test from 'node:test'
import assert from 'node:assert/strict'
import {deriveUvWorkspace,factoryUvPanels,uvWorkspaceSplit} from '../../../src/modules/ui-30/uv-workspace.mjs'

const native={name:'UV Editing',screen:'UV Editing',areas:[
 {kind:'PROPERTIES',ui:'PROPERTIES',x:1587,y:20,w:333,h:851},
 {kind:'OUTLINER',ui:'OUTLINER',x:1587,y:872,w:333,h:182},
 {kind:'IMAGE_EDITOR',ui:'UV',x:0,y:20,w:802,h:1034},
 {kind:'VIEW_3D',ui:'VIEW_3D',x:803,y:20,w:783,h:1034},
]}
test('UV Editing derives native Blender area proportions, without timeline',()=>{
 const a=deriveUvWorkspace(native)
 assert.equal(a.source,true)
 assert.deepEqual({...a,source:false},factoryUvPanels)
 const altered=structuredClone(native)
 altered.areas[2].w=500;altered.areas[3].x=501;altered.areas[3].w=1085
 const b=deriveUvWorkspace(altered)
 assert.equal(b.source,true);assert.equal(b.uvSplit,100*500/(500+1085))
 assert.equal(b.left,a.left);assert.equal(b.timeline,null)
})
test('unrecognized, malformed and tiled native layout uses the truthful factory default',()=>{
 for(const bad of [undefined,{...native,name:'Layout'}, {...native,areas:[...native.areas,{kind:'NODE_EDITOR',x:0,y:0,w:5,h:8}]},
  {...native,areas:native.areas.map((a,i)=>i===2?{...a,ui:'VIEW'}:a)},
  {...native,areas:native.areas.map((a,i)=>i===3?{...a,x:39}:a)},
  {...native,areas:native.areas.map((a,i)=>i===0?{...a,h:NaN}:a)}]){
  assert.deepEqual(deriveUvWorkspace(bad),factoryUvPanels)
 }
})
test('side-by-side split uses one pixel seam, exact widths and feasible minima',()=>{
 const first=uvWorkspaceSplit(1586,factoryUvPanels.uvSplit)
 assert.deepEqual([first.left,first.right],[802,783])
 for(const width of [1160,669,539,320,120,2]){
  for(const percent of [-1,5,44,50,99,200]){
   const fit=uvWorkspaceSplit(width,percent)
   assert.equal(fit.left+fit.right+1,width)
   assert.ok(fit.left>=Math.min(160,Math.floor((width-1)/2)))
   assert.ok(fit.right>=Math.min(160,Math.floor((width-1)/2)))
  }
 }
 assert.deepEqual(uvWorkspaceSplit(539,Number.NaN),{left:269,right:269,percent:50})
})
