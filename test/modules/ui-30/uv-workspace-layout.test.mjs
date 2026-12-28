import test from 'node:test'
import assert from 'node:assert/strict'
import {NATIVE_UV_WORKSPACE,DEFAULT_UV_RATIO,UV_STACK_BREAKPOINT,arrangeUvWorkspace,resizeUvWorkspace} from '../../../src/modules/ui-30/uv-workspace-layout.mjs'

test('UI-30 factory native UV and VIEW_3D exact editor band, excludes right inspector column',()=>{
 const {uv,viewport,outliner,properties}=NATIVE_UV_WORKSPACE
 assert.equal(uv.type,'IMAGE_EDITOR');assert.equal(uv.uiType,'UV');assert.equal(viewport.type,'VIEW_3D')
 const extent=viewport.x+viewport.width-uv.x
 const layout=arrangeUvWorkspace(extent,uv.height)
 assert.equal(layout.axis,'x')
 assert.deepEqual(layout.uv,{x:0,y:0,w:uv.width,h:uv.height})
 assert.deepEqual(layout.viewport,{x:viewport.x-uv.x,y:0,w:viewport.width,h:viewport.height})
 assert.deepEqual(layout.separator,{x:uv.width,y:0,w:1,h:uv.height})
 assert.ok(outliner.x>=extent&&properties.x>=extent)
 assert.equal(DEFAULT_UV_RATIO,uv.width/(uv.width+viewport.width))
})

test('UI-30 half-open editor regions cover real host without gaps beyond seam, overflow or negative areas',()=>{
 for(const width of [0,1,2,3,40,300,550,551,660,1366,1920])for(const height of [0,1,2,3,100,280,800,1080]){
  for(const ratio of [0,DEFAULT_UV_RATIO,.25,.75,1]){
   const l=arrangeUvWorkspace(width,height,ratio,true)
   assert.equal(l.axis,width>UV_STACK_BREAKPOINT?'x':'y')
   const areas=[l.uv,l.viewport,...l.separator?[l.separator]:[]]
   assert.equal(areas.reduce((a,r)=>a+r.w*r.h,0),width*height,JSON.stringify(l))
   for(const r of areas){
    assert.ok(r.w>=0&&r.h>=0&&r.x>=0&&r.y>=0)
    assert.ok(r.x+r.w<=width&&r.y+r.h<=height)
   }
   const x=l.axis==='x'
   const gap=l.separator?1:0
   assert.equal(x?l.viewport.x-l.uv.w:l.viewport.y-l.uv.h,gap)
   assert.ok(l.firstSize>=l.minFirst&&l.firstSize<=l.maxFirst)
  }
 }
})

test('UI-30 responsive width breakpoint, normal minima and constrained fallback',()=>{
 assert.equal(arrangeUvWorkspace(550,700).axis,'y')
 assert.equal(arrangeUvWorkspace(551,700).axis,'x')
 let l=arrangeUvWorkspace(900,500,0)
 assert.equal(l.uv.w,220);assert.equal(l.viewport.w,679)
 l=arrangeUvWorkspace(900,500,1)
 assert.equal(l.viewport.w,300);assert.equal(l.uv.w,599)
 l=arrangeUvWorkspace(450,700,0)
 assert.equal(l.uv.h,120);assert.equal(l.viewport.h,579)
 l=arrangeUvWorkspace(450,120,.85)
 assert.ok(l.uv.h>0&&l.viewport.h>0&&l.uv.h+l.viewport.h+1===120)
})

test('UI-30 requested split resize clamps and preserves preferred ratio when hosts constrained',()=>{
 const l=arrangeUvWorkspace(1000,600,.62)
 const target=resizeUvWorkspace(l,500)
 assert.equal(target,500/l.total)
 assert.equal(resizeUvWorkspace(l,-999),l.minFirst/l.total)
 assert.equal(resizeUvWorkspace(l,9000),l.maxFirst/l.total)
 const constrained=arrangeUvWorkspace(551,600,.99)
 assert.equal(resizeUvWorkspace(constrained,constrained.firstSize),.99)
 const closed=arrangeUvWorkspace(500,500,.73,false)
 assert.deepEqual(closed.viewport,{x:0,y:0,w:500,h:500})
 assert.equal(closed.uv,null);assert.equal(closed.separator,null)
 assert.equal(resizeUvWorkspace(closed,200),.73)
 for(const args of [[-1,600],[500,NaN],[500.5,500],[500,500,Infinity],[500,500,-.1]])
  assert.throws(()=>arrangeUvWorkspace(...args),RangeError)
 assert.throws(()=>resizeUvWorkspace(l,NaN),RangeError)
})
