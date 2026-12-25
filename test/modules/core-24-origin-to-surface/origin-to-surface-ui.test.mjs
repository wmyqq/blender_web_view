import test from 'node:test'
import assert from 'node:assert/strict'
import * as ui from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-ui.mjs'
import {plan,state,token} from './synthetic-ui-fixture.mjs'
const fixture=()=>{
 const p=plan(),s=state(p),live={enabled:true,state:s,mesh:s.mesh,object:'A',selection:{active:'A',selected:['A']},display:'object',tool:'select',epoch:2,generation:3,
  workspace:'layout',camera:'front',projection:'ortho',canvas:{isConnected:true,ownerDocument:{}}}
 const scope=ui.captureOriginToSurfaceScope(live),reply={...structuredClone(p),revision:7,sequence:5,proof:token}
 assert.ok(scope)
 const ready=ui.acceptOriginToSurfacePreflight(reply,scope,live,5)
 assert.ok(ready)
 const confirmation={confirm:true,sequence:5,plan:ready.plan}
 const authority=(extra={})=>ui.createOriginToSurfaceAuthority({ready,scope,sequence:5,confirmation,liveNow:()=>live,...extra})
 return {p,s,live,scope,reply,ready,confirmation,authority}
}
test('CORE24 singleton explicit gate, strict current owner, native before and signed-zero witness',()=>{
 for(const mutate of [h=>{h.live.enabled=false},h=>{h.s.originToSurfaceEnabled=false},h=>{h.live.display='edit'},h=>{h.live.selection.selected.push('D')},
  h=>{h.live.canvas.isConnected=false},h=>{h.s.mesh.originToSurface.actionBlock='native blocked'},h=>{h.s.buildHash='unknown'},
  h=>{h.s.mesh.originToSurface.positionsBits[0][0]='00000000'},h=>{h.s.objects[0].hidden=true},h=>{h.s.mesh.uvInfo.maps[0].pins[0]=0},
  h=>{h.s.context[0].vertices[0][0]=99},h=>{h.s.mesh.vertices[0][0]=99},h=>{h.live.generation++}]){
  const h=fixture();mutate(h);assert.equal(ui.originToSurfacePreflightCommand(h.scope,h.live,5),null)
  assert.equal(h.authority(),null)
 }
})
test('immutable READY witness exact issue identity, explicit plan, current scope, and one receipt only',()=>{
 const h=fixture()
 assert.ok(Object.isFrozen(h.ready.before.display.peers[0].vertices[0]))
 assert.equal(h.authority({ready:{...h.ready}}),null)
 assert.equal(h.authority({confirmation:{...h.confirmation,plan:structuredClone(h.ready.plan)}}),null)
 assert.equal(h.authority({confirmation:{...h.confirmation,confirm:false}}),null)
 assert.equal(h.authority({sequence:6}),null)
 h.reply.proof='1'.repeat(64);h.reply.positionsBeforeBits[0][0]='00000000'
 const a=h.authority();assert.ok(a);assert.equal(h.authority(),null)
 assert.equal(a.kind,'ORIGIN_SURFACE_MOVE');const {op,data,object}=a.command
 assert.equal(data.proof,token);assert.equal(a.checkRequest(op,data,object),true)
 assert.equal(a.checkRequest(op,data,object),false)
 assert.equal(a.checkReceipt(state(h.p,true)),true)
 assert.equal(a.checkReceipt(state(h.p,true)),false)
 assert.deepEqual(a.cancel(),{object:'A',revision:7,sequence:5,proof:token});assert.equal(a.cancel(),null)
})
test('native post receipt cannot accept correlated tampered peer/UV/old direction or stale scope; no one-shot reuse',()=>{
 for(const mutate of [s=>{s.mesh.vertices[0][0]=99},s=>{s.context[0].vertices[0][0]=99},s=>{s.mesh.uvInfo.maps[0].pins[0]=0},
  s=>{s.objectOriginToSurface.native.worldBits[0][0]='00000000'},s=>{s.objectGeometryOrigin={}},s=>{s.objectOriginToGeometry={}},s=>{s.revision=9}]){
  const h=fixture(),a=h.authority(),{op,data,object}=a.command
  assert.equal(a.checkRequest(op,data,object),true)
  const result=state(h.p,true);mutate(result);assert.equal(a.checkReceipt(result),false);assert.equal(a.checkReceipt(state(h.p,true)),false)
 }
 const h=fixture(),a=h.authority();assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),true)
 h.live.generation++;assert.equal(a.checkReceipt(state(h.p,true)),false)
 const old=fixture();assert.equal(ui.originToSurfaceCancelCommand(old.reply,old.scope,6),null)
 assert.deepEqual(ui.originToSurfaceCancelCommand(old.reply,old.scope,5),{object:'A',revision:7,sequence:5,proof:token})
})

test('local display eligibility uses exact native Python ties-even presentation, not tolerance or target arithmetic',()=>{
 const p=plan({p:[[1/256,0,0],[1/256,6,0],[1/256,0,6]],centre:[1/256,2,2],t:[2,0,0],top:{edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],hidden:{v:[],e:[],f:[]}}})
 const s=state(p),h=fixture()
 Object.assign(h.live,{state:s,mesh:s.mesh})
 assert.equal(s.mesh.vertices[0][0],.0039062)
 assert.ok(ui.captureOriginToSurfaceScope(h.live))
 s.mesh.vertices[0][0]=.0039063
 assert.equal(ui.captureOriginToSurfaceScope(h.live),null)
})

test('Surface prospective route rejects nontriangle/ordered tri drift and otherwise unsupported mesh before request',()=>{
 for(const mutate of [h=>{h.s.mesh.faces[0]=[0,1,2,3]},h=>{h.s.mesh.tri[0]=[0,2,1,0]},
  h=>{h.s.mesh.meshUsers=2},h=>{h.s.mesh.sharedObjectTransform=true},h=>{h.s.mesh.modifierInfo=[{type:'MIRROR'}]},
  h=>{h.s.mesh.evaluated={}},h=>{h.s.mesh.rotation[0]=1},h=>{h.s.mesh.transformLocks.rotation[2]=true},
  h=>{h.s.objects[1].parent='A'},h=>{h.s.originToSurfaceContext.centerSource='MEDIAN'}]){
  const h=fixture();mutate(h);assert.equal(ui.captureOriginToSurfaceScope(h.live),null)
 }
})
