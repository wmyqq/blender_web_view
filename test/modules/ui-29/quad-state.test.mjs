import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {QUAD_PANES,createQuadState,quadActivate,quadRects,quadDrag,quadWheel,quadSetSync,quadCamera} from '../../../src/modules/ui-29/quad-view-state.mjs'
const oracle=JSON.parse(readFileSync(new URL('native-axis-oracle.json',import.meta.url),'utf8'))
const pose={target:oracle.target,span:oracle.span,back:[1,.7,1],up:[0,1,0],lens:50,clipStart:.01,clipEnd:1000}
const approx=(a,b,eps=2e-6)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<eps,`${a[i]} != ${b[i]}`)}
test('native renderer rectangle ordering: top/user row, front/right row, no overlaps at odd dimensions',()=>{
 assert.deepEqual(QUAD_PANES.map(p=>p.key),['top','user','front','side'])
 const r=quadRects(801,601);assert.equal(r.reduce((sum,p)=>sum+p.w*p.h,0),801*601)
 assert.deepEqual(r.map(p=>[p.key,p.x,p.y,p.w,p.h,p.glY]),[['top',0,0,400,301,300],['user',400,0,401,301,300],['front',0,301,400,300,0],['side',400,301,401,300,0]])
})
test('real Blender 4.3.2 mathutils axes and 12 orthographic projections match',()=>{
 const s=createQuadState(pose);assert.ok(s)
 for(const key of ['top','front','side']){
  approx(s.panes[key].back,oracle.axes[key].back);approx(s.panes[key].up,oracle.axes[key].up)
  for(const [w,h] of [[480,360],[320,511]]){
   const c=quadCamera(s,key,w,h);assert.ok(c.isOrthographicCamera)
   for(const [i,p] of oracle.samples.entries())approx(new Vector3(...p).project(c).toArray().slice(0,2),oracle.axes[key].projection[`${w}x${h}`][i])
  }
 }
 assert.ok(quadCamera(s,'user',400,300).isPerspectiveCamera)
})
test('independent perspective and three orthos default, pan does not rotate locked axes',()=>{
 const s=createQuadState(pose),t=quadDrag(s,'top',30,20,400,300)
 assert.notDeepEqual(t.panes.top.target,s.panes.top.target)
 assert.deepEqual(t.panes.top.back,s.panes.top.back);assert.equal(quadDrag(s,'top',30,20,400,300,'orbit'),s)
 assert.deepEqual(t.panes.front,s.panes.front);assert.deepEqual(t.panes.side,s.panes.side);assert.deepEqual(t.panes.user,s.panes.user)
 const z=quadWheel(t,'front',-1);assert.ok(z.panes.front.span<t.panes.front.span);assert.deepEqual(z.panes.top,t.panes.top)
 assert.equal(z.userChanged,false)
})
test('Blender boxview shared axes + same distance; user independent',()=>{
 let s=quadSetSync(quadActivate(createQuadState(pose),'top'),true)
 const t=quadDrag(s,'top',40,20,400,300)
 assert.equal(t.panes.front.target[0],t.panes.top.target[0]);assert.equal(t.panes.side.target[2],t.panes.top.target[2])
 assert.equal(t.panes.front.target[2],s.panes.front.target[2]);assert.equal(t.panes.side.target[0],s.panes.side.target[0])
 assert.deepEqual(t.panes.user,s.panes.user)
 const z=quadWheel(t,'side',1)
 assert.equal(z.panes.top.span,z.panes.side.span);assert.equal(z.panes.front.span,z.panes.side.span);assert.equal(z.panes.user.span,s.panes.user.span)
})
test('user orbit and Shift pan are independent and flag final user pose for return',()=>{
 const s=createQuadState(pose),a=quadDrag(s,'user',28,12,400,300,'orbit')
 assert.equal(a.userChanged,true);assert.notDeepEqual(a.panes.user.back,s.panes.user.back)
 for(const k of ['top','front','side'])assert.deepEqual(a.panes[k],s.panes[k])
 const p=quadDrag(a,'user',30,20,400,300,'pan');assert.notDeepEqual(p.panes.user.target,a.panes.user.target)
 assert.deepEqual(p.panes.user.back,a.panes.user.back)
})
test('invalid inputs do not spawn corrupt cameras',()=>{
 assert.equal(createQuadState({...pose,back:[0,0,0]}),null)
 assert.equal(createQuadState({...pose,span:NaN}),null)
 const s=createQuadState(pose);assert.equal(quadDrag(s,'top',Infinity,1,400,300),s)
 assert.equal(quadWheel(s,'top',NaN),s)
})

test('native enabling side-view sync initializes from front, independent user and depth unchanged',()=>{
 let s=quadDrag(createQuadState(pose),'front',35,17,400,300)
 s=quadActivate(quadWheel(s,'side',1),'side')
 const t=quadSetSync(s,true)
 assert.equal(t.panes.top.span,s.panes.front.span);assert.equal(t.panes.side.span,s.panes.front.span)
 assert.equal(t.panes.top.target[0],s.panes.front.target[0]);assert.equal(t.panes.side.target[1],s.panes.front.target[1])
 assert.deepEqual(t.panes.user,s.panes.user)
})
