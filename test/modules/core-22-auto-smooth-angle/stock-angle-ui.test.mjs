import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as u from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-ui.mjs'
import {fixture,fixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
import {autoSmoothAngleWitness,autoSmoothVersion,autoSmoothBuildHash} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
const clone=structuredClone
const inputSchema={angle:{type:'FLOAT',subtype:'ANGLE',unit:'ROTATION',isArray:false,readonly:false,mode:'VALUE',attributeName:'',
 hardMinBits:float32Bits(0),hardMaxBits:float32Bits(Math.fround(Math.PI)),softMinBits:float32Bits(0),softMaxBits:float32Bits(Math.fround(Math.PI))},
 ignore:{type:'BOOLEAN',isArray:false,readonly:false,mode:'VALUE',attributeName:''}}
const protectedDigest='a'.repeat(64),readMetadata={block:null,inputSchema,protectedDigest}
function state(angle=10,revision=5){
 const s=fixtureState(fixture(angle,4),true)
 delete s.objectAutoSmooth
 s.objectAutoSmoothAngleEnabled=true;s.revision=revision;s.mesh.objectAutoSmoothAngleStock=clone(readMetadata)
 return s
}
function live(){
 const s=state()
 return {enabled:true,state:s,mesh:s.mesh,selection:{active:'A',selected:['A']},object:'A',
  display:'object',tool:'select',epoch:1,generation:1,workspace:'layout',camera:'front',projection:'ortho',canvas:{isConnected:true},
  button:{isConnected:true},angleDegrees:30,angleGeneration:1}
}
function setup(){
 const l=live(),scope=u.captureStockAngleScope(l),intent=u.captureStockAngleIntent(scope,l)
 const request=u.stockAnglePreflightCommand(intent,l,1)
 const plan={kind:'OBJECT_AUTO_SMOOTH_ANGLE',object:'A',...request.selection,...autoSmoothAngleWitness(30),nativeVersion:[...autoSmoothVersion],buildHash:autoSmoothBuildHash,
  stockBefore:clone(l.state.mesh.objectAutoSmoothStock),context:clone(l.state.objectAutoSmoothContext),protectedDigest,inputSchema:clone(inputSchema)}
 const reply={...plan,revision:5,sequence:1,proof:'b'.repeat(64)}
 const ready=u.acceptStockAnglePreflight(reply,intent,l,1)
 const a=u.createStockAngleAuthority({ready,intent,sequence:1,confirmation:{plan:ready.approval.plan,sequence:1,confirm:true},liveNow:()=>l})
 const post=state(30,6)
 post.objectAutoSmoothAngle={...clone(plan),stockAfter:clone(post.mesh.objectAutoSmoothStock),actualProtectedDigest:protectedDigest,inputSchemaAfter:clone(inputSchema)}
 return {l,scope,intent,request,plan,reply,ready,a,post}
}
test('stock eligibility default-off and detached/multi-select/edit/unverified source refuses; no-op raw float32',()=>{
 const l=live(),scope=u.captureStockAngleScope(l);assert.ok(scope)
 for(const k of ['state','mesh','selection','canvas','button'])assert.equal(scope[k],l[k])
 for(const altered of [{...l,enabled:false},{...l,display:'edit'},{...l,tool:'move'},{...l,button:{isConnected:false}},
  {...l,selection:{active:'A',selected:['A','B']}},{...l,mesh:clone(l.mesh)}])assert.equal(u.captureStockAngleScope(altered),null)
 l.state.objectAutoSmoothAngleEnabled=false;assert.equal(u.captureStockAngleScope(l),null);l.state.objectAutoSmoothAngleEnabled=true
 l.state.mesh.objectAutoSmoothAngleStock.inputSchema.angle.mode='ATTRIBUTE';assert.equal(u.captureStockAngleScope(l),null)
 assert.equal(u.stockAngleTarget(scope,10.0000000001),null)
 for(const value of [-0,-1,180.0001,NaN,null,'20'])assert.equal(u.stockAngleTarget(scope,value),null)
 assert.ok(u.stockAngleTarget(scope,0));assert.ok(u.stockAngleTarget(scope,180))
})
test('native readiness tied to locally immutable before and single explicit command; public tampering refuses',()=>{
 const {a,ready,intent,l,post}=setup();assert.ok(a);assert.ok(Object.isFrozen(ready.before.display.source.vertices))
 assert.equal(u.createStockAngleAuthority({ready:clone(ready),intent,sequence:1,confirmation:{plan:ready.approval.plan,sequence:1,confirm:true},liveNow:()=>l}),null)
 assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),true)
 assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),false)
 assert.equal(a.checkReceipt(post),true);assert.equal(a.checkReceipt(post),false)
 const b=setup(),tamper=clone(b.post);tamper.mesh.vertices[0][0]+=1;tamper.mesh.evaluated.vertices[0][0]+=1
 assert.equal(b.a.checkRequest(b.a.command.op,b.a.command.data,b.a.command.object),true)
 assert.equal(b.a.checkReceipt(tamper),false)
})
test('draft away/back, scope and worker/focus ABA and stale reply cancellation retain exact own proof',()=>{
 for(const mutate of [
  l=>l.angleGeneration++,l=>l.generation++,l=>l.epoch++,l=>l.workspace='modeling',l=>l.camera='side',
  l=>l.projection='perspective',l=>l.selection={active:'A',selected:['A']},l=>l.button={isConnected:true},
  l=>l.state.mesh.vertices[0][0]+=1,l=>l.state.objectAutoSmoothAngleEnabled=false
 ]){
  const {l,intent,reply,a}=setup();mutate(l)
  assert.equal(u.stockAnglePreflightCommand(intent,l,1),null)
  assert.equal(u.acceptStockAnglePreflight(reply,intent,l,1),null)
  assert.deepEqual(u.stockAngleCancelCommand(reply,intent,1),{object:'A',revision:5,sequence:1,proof:'b'.repeat(64)})
  assert.equal(a.checkRequest(a.command.op,a.command.data,a.command.object),false)
 }
 const x=setup();assert.equal(u.stockAngleCancelCommand({...x.reply,sequence:2},x.intent,1),null)
 assert.deepEqual(x.a.cancel(),{object:'A',revision:5,sequence:1,proof:'b'.repeat(64)});assert.equal(x.a.cancel(),null)
})
test('App source distinct property entry, owner exclusion, READY modal, exact API, no CORE21 menu or generic NODES edits',async()=>{
 const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const dialog=await readFile(new URL('../../../src/modules/core-22-auto-smooth-angle/ObjectStockAngleDialog.vue',import.meta.url),'utf8')
 assert.match(app,/autoSmoothReadback&&state\?\.objectAutoSmoothAngleEnabled===true/)
 assert.match(app,/class="wide stock-angle-edit"/);assert.match(app,/stockAngleOwner.value&&op!=='object_auto_smooth_angle'/)
 assert.match(app,/allowStockAngle=false/);assert.match(app,/captureStockAngleScope\(stockAngleLiveState\(\)\)/)
 assert.match(app,/\/api\/preflight-object-auto-smooth-angle/);assert.match(app,/\/api\/cancel-object-auto-smooth-angle/)
 assert.match(app,/if\(op==='object_auto_smooth_angle'\)/);assert.match(app,/object_auto_smooth.*明确确认或原生预检/s)
 assert.match(dialog,/phase==='ready'/);assert.match(dialog,/@keydown.enter.prevent.stop/);assert.match(dialog,/target.value.angleBits!==props.current.angleBits/)
 assert.match(dialog,/Ignore Sharpness：false（只读）/)
})
test('actual App edit transport requires independent commit owner and verified public receipt before accept; undo/peers refuse',async()=>{
 const {createRequire}=await import('node:module'),{parseVueApp,appDeclarations,runAppExtraction}=await import('../core-12/app-extraction.mjs')
 const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
 const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
 function harness(){
  const {a,l,post}=setup(),requests=[],accepted=[],current=shallowRef(l.state),owner=shallowRef(null),busy=ref(false)
  const args={beautifyOwner:ref(null),beautifyEntry:null,name:ref('A'),objectDeleteOpen:ref(false),autoSmoothOwner:ref(null),stockAngleOwner:owner,geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),
   objectActiveSnapOwner:ref(null),objectIndividualSnapOwner:ref(null),objectKeepOffsetOwner:ref(null),localTarget:ref(null),numericTransform:ref(null),
   previewing:ref(false),inCamera:ref(false),online:ref(true),busy,state:current,readOnlyObject:ref(null),modelLocked:ref(false),
   objectPicked:ref(true),status:ref(''),err:ref(''),objectSelection:shallowRef(l.selection),mesh:computed(()=>current.value.mesh),
   mode:ref('v'),display:ref('object'),sel:ref([]),auth:'test',
   api(url,opts){return new Promise(resolve=>requests.push({url,body:JSON.parse(opts.body),resolve}))},
   accept(reply,fit,ids){accepted.push({reply,fit,ids,owner:owner.value});current.value=reply}}
  const transport=runAppExtraction(appDeclarations(app,['edit','desc']),args,['edit'],{auditNames:['desc']})
  const authority=Object.freeze({...a,finish:()=>{if(owner.value?.authority!==authority)return false;owner.value=null;return true}})
  owner.value={stage:'ready',authority}
  return {transport,args,authority,requests,accepted,owner,post}
 }
 const bad=harness(),{op,data,object}=bad.authority.command
 assert.equal(await bad.transport.edit(op,data,object,bad.authority),false)
 bad.owner.value.stage='commit'
 for(const peer of ['object_auto_smooth','geometry_to_origin','objects_to_active','cursor_place','undo','redo','history'])
  assert.equal(await bad.transport.edit(peer,{},object,bad.authority),false)
 assert.equal(await bad.transport.edit(op,data,object),false);assert.equal(bad.requests.length,0)
 const pending=bad.transport.edit(op,data,object,bad.authority)
 const tamper=clone(bad.post);tamper.mesh.vertices[0][0]+=1;tamper.mesh.evaluated.vertices[0][0]+=1
 bad.requests[0].resolve(tamper);assert.equal(await pending,false);assert.equal(bad.accepted.length,0)
 const ok=harness();ok.owner.value.stage='commit';const promise=ok.transport.edit(op,data,object,ok.authority)
 assert.deepEqual(ok.requests[0].body,ok.authority.command);ok.requests[0].resolve(ok.post)
 assert.equal(await promise,true);assert.equal(ok.accepted[0].owner,null);assert.equal(ok.accepted[0].reply,ok.post)
 assert.equal(await ok.transport.edit(op,data,object,ok.authority),false);assert.equal(ok.requests.length,1)
})
