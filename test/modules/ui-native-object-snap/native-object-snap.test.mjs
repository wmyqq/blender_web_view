import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as native from '../../../src/modules/ui-native-object-snap/native-object-snap.mjs'
import * as context from '../../../src/modules/ui-object-context/object-context.mjs'
import * as keep from '../../../src/modules/snap-keep-offset/keep-offset-ui.mjs'
import * as individual from '../../../src/modules/snap-individual/individual-snap-ui.mjs'
import * as active from '../../../src/modules/snap-to-active/active-snap-ui.mjs'
import {snapSlots,pieSize,snapPieLayout} from '../../../src/snap-pie.mjs'
import {canSelectObject} from '../../../src/outliner-range.js'
import {fixture as individualFixture,fixtureState as individualState} from '../snap-individual/synthetic-ui-fixture.mjs'
import {fixture as activeFixture,fixtureState as activeState} from '../snap-to-active/synthetic-ui-fixture.mjs'
const {ref,shallowRef,computed,watch,nextTick}=createRequire(import.meta.url)('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const app=parseVueApp(sfc,'App.vue')
const extraction=appDeclarations(app,[
 'nativeObjectSnapMode','nativeObjectSnapSequence','nativeObjectSnapStyle','toggleNativeObjectSnapMode',
 'captureNativeObjectSnapIntent','nativeObjectSnapPortal','clearNativeObjectSnapOwner','cancelNativeObjectSnap',
 'nativeObjectSnapOpenChanged','nativeObjectSnapReturnFocus','openNativeObjectSnap','routeNativeObjectSnapShortcut','chooseNativeObjectSnap',
 'objectContextRoutePredicates','captureObjectContextScope',
 'keepOffsetGeneration','objectKeepOffsetLiveState','cancelKeepOffsetProof','closeKeepOffsetOwner','interruptKeepOffset','runKeepOffset',
 'individualSnapGeneration','objectIndividualSnapLiveState','cancelIndividualSnapProof','closeIndividualSnapOwner','interruptIndividualSnap','runIndividualSnap',
 'activeSnapGeneration','objectActiveSnapLiveState','cancelActiveSnapProof','closeActiveSnapOwner','interruptActiveSnap','runActiveSnap'
])
const order=['cursor-grid','selection-grid','cursor-selection','selection-cursor','selection-cursor-offset','selection-active','cursor-origin','cursor-active']
const directions=['w','e','s','n','nw','ne','sw','se']
const english=['Cursor to Grid','Selection to Grid','Cursor to Selected','Selection to Cursor','Selection to Cursor (Keep Offset)','Selection to Active','Cursor to World Origin','Cursor to Active']
const witness=JSON.parse(await readFile(new URL('../snap-keep-offset/native-plan-witnesses.json',import.meta.url),'utf8')).median
function keepState(p,after=false){
 const objects=p.members.map(m=>({name:m.object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
  renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],count:[...m.count],
  keepOffset:{block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100}}))
 const target=objects.find(o=>o.name===p.active)
 return {objectKeepOffsetEnabled:true,revision:7+Number(after),scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  objectSelection:structuredClone(p.archivedSelection),transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},
  objectKeepOffsetContext:{block:null,pivot:p.pivot,flags:{...p.flags},cursor:[...p.cursor],cursorBits:[...p.cursorBits]},objects,
  mesh:{name:p.active,count:[...target.count],editable:true,objectHidden:false,matrix:[...target.keepOffset.matrix],position:[...target.keepOffset.origin]},context:[],
  ...(after?{objectKeepOffset:{...structuredClone(p),archivedSelectionBefore:structuredClone(p.archivedSelection),archivedSelectionAfter:structuredClone(p.archivedSelection)}}:{})}
}
function resetMeta(state,needed=true,rotationOnly=false){
 const loc=rotationOnly?[0,0,0]:[...state.transformPivot.cursorWorld],q=rotationOnly?[.5,.5,.5,.5]:[1,0,0,0]
 const m=rotationOnly?[0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1]:[1,0,0,loc[0],0,1,0,loc[1],0,0,1,loc[2],0,0,0,1]
 state.transformPivot.cursorWorld=loc
 state.cursorOriginReset={rotationMode:'QUATERNION',location:loc,activeRotation:q,matrix:m,needed}
 return state
}
function source(kind='all',pivot='MEDIAN_POINT',single=false,after=false){
 if(kind==='keep'){const p=structuredClone(witness);return {p,state:keepState(p,after)}}
 if(kind==='individual'){const p=individualFixture(pivot,single);return {p,state:individualState(p,after)}}
 const p=activeFixture(pivot,single);const state=activeState(p,after)
 if(kind==='all'){
  state.objectKeepOffsetEnabled=true;state.objectIndividualSnapEnabled=true
  state.objectKeepOffsetContext=structuredClone(state.objectActiveSnapContext)
  state.objectIndividualSnapContext=structuredClone(state.objectActiveSnapContext)
  for(const o of state.objects){o.keepOffset=structuredClone(o.activeSnap);o.individualSnap=structuredClone(o.activeSnap)}
  resetMeta(state)
 }
 return {p,state}
}
function harness(kind='all',pivot='MEDIAN_POINT',single=false,mutate=s=>s){
 const sample=source(kind,pivot,single),state=shallowRef(mutate(sample.state)),mesh=computed(()=>state.value.mesh),
  selection=shallowRef({active:sample.p.active,selected:[...sample.p.objects]})
 const ownerKeep=shallowRef(null),ownerIndividual=shallowRef(null),ownerActive=shallowRef(null),busy=ref(false),peer=ref(false),foreign=[]
 const calls=[],edits=[],listeners=new Map(),body={},outside={isConnected:true},buttons={}
 let h,exposed,portal
 const on=(type,f)=>{if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(f)}
 const off=(type,f)=>listeners.get(type)?.delete(f)
 const emit=(type,event)=>{for(const f of [...(listeners.get(type)??[])])f(event)}
 const doc={body,activeElement:null,addEventListener:on,removeEventListener:off,
  querySelector(q){if(q.includes('data-native-object-snap-owner='))return exposed?.nativeObjectSnapOpen.value?portal:null
   return foreign.length?foreign[0]:exposed?.nativeObjectSnapOpen.value?portal:null},
  querySelectorAll(q){assert.match(q,/role="dialog"/);return [...(exposed?.nativeObjectSnapOpen.value?[portal]:[]),...foreign]}}
 const canvas={isConnected:true,ownerDocument:doc,focus(){doc.activeElement=canvas;emit('focusin',{target:canvas})}}
 doc.activeElement=canvas
 portal={isConnected:true,contains:t=>Object.values(buttons).includes(t),querySelector:q=>buttons[q.match(/"([^"]+)"/)?.[1]]}
 for(const id of order)buttons[id]={disabled:false,id}
 const host=shallowRef({querySelector:q=>q==='canvas'?canvas:null,getBoundingClientRect:()=>({left:0,top:0,right:1000,bottom:700})})
 const args={beautifyOwner:ref(null),beautifyEntry:null,ref,shallowRef,computed,watch,nextTick,...native,...context,...keep,...individual,...active,canSelectObject,pieSize,snapPieLayout,snapPointer:{x:500,y:350},
  state,mesh,objectSelection:selection,name:ref(sample.p.active),display:ref('object'),tool:ref('select'),
  vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),host,
  busy,online:ref(true),previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),readOnlyObject:ref(null),
  objectDeleteOpen:ref(false),menubarValue:ref(''),objectKeepOffsetOwner:ownerKeep,objectIndividualSnapOwner:ownerIndividual,objectActiveSnapOwner:ownerActive,
  objectDeleteCompeting:(_search,_ctx,k,i,a)=>peer.value||!!ownerKeep.value&&!k||!!ownerIndividual.value&&!i||!!ownerActive.value&&!a,
  pointerAddModalPresent:()=>foreign.length>0||!!exposed?.nativeObjectSnapOpen.value||peer.value,
  objectContextBlocked:()=>peer.value,canDuplicate:ref(false),joinPair:ref(null),canApplyTransform:ref(false),canRename:ref(false),modelLocked:ref(false),
  canPlaceCursor:computed(()=>!busy.value&&!!state.value.transformPivot?.cursorWorld),
  captureObjectShadeScope:()=>null,objectShadeLiveState:()=>({}),objectShadeAllowed:()=>false,
  captureObjectDeleteScope:()=>null,objectDeleteLiveState:()=>({}),
  captureGeometryOriginScope:()=>null,geometryOriginLiveState:()=>({}),captureAutoSmoothScope:()=>null,autoSmoothLiveState:()=>({}),
  auth:'test',status:ref(''),err:ref(''),
  globalThis:{window:{addEventListener:on,removeEventListener:off},document:doc},
  api(url,opts){const body=JSON.parse(opts.body);calls.push({url,body});if(url.includes('/cancel-'))return Promise.resolve({cancelled:true});return new Promise((resolve,reject)=>Object.assign(calls.at(-1),{resolve,reject}))},
  edit(op,data,object,authority){
   if(authority){
    assert.equal(authority.checkRequest(op,data,object),true)
    const receipt=source(kind,pivot,single,true).state
    assert.equal(authority.checkReceipt(receipt),true)
    assert.equal(authority.finish(),true)
    state.value=receipt
   }
   edits.push({op,data,object,authority:authority?.kind??null});return Promise.resolve(true)
  }
 }
 exposed=runAppExtraction(extraction,args,['nativeObjectSnapMode','nativeObjectSnapOpen','nativeObjectSnapOwner','nativeObjectSnapStyle','toggleNativeObjectSnapMode',
  'captureNativeObjectSnapIntent','openNativeObjectSnap','routeNativeObjectSnapShortcut','chooseNativeObjectSnap','cancelNativeObjectSnap','nativeObjectSnapOpenChanged',
  'interruptKeepOffset','interruptIndividualSnap','interruptActiveSnap'])
 function choose(id){
  const button=buttons[id];doc.activeElement=button
  return exposed.chooseNativeObjectSnap(id,{currentTarget:button})
 }
 h={args,exposed,calls,edits,state,mesh,selection,canvas,doc,portal,buttons,peer,foreign,outside,ownerKeep,ownerIndividual,ownerActive,busy,sample,choose,emit,listeners}
 return h
}
const flush=async()=>{await nextTick();await Promise.resolve();await nextTick()}
const key=(h,extra={})=>({target:h.canvas,code:'KeyS',shiftKey:true,ctrlKey:false,altKey:false,metaKey:false,repeat:false,...extra})
const enter=h=>{assert.equal(h.exposed.toggleNativeObjectSnapMode(),true);assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h)),true);assert.ok(h.exposed.nativeObjectSnapOwner.value)}
test('UI25 exact official eight slots + compact fallback all rows, explicit default legacy and independent source only',()=>{
 assert.deepEqual(native.nativeObjectSnapSlots.map(s=>s.id),order)
 assert.deepEqual(native.nativeObjectSnapSlots.map(s=>s.direction),directions)
 assert.deepEqual(native.nativeObjectSnapSlots.map(s=>s.english),english)
 assert.deepEqual(snapSlots.map(s=>s.id),order)
 const old=app.source.slice(app.source.indexOf('const snapDialog=ref('),app.source.indexOf('function placeCursorFromView'))
 assert.match(old,/originAvailable\.value\?\{target:'ORIGIN'\}:null/)
 assert.doesNotMatch(old,/ORIGIN_MATRIX|nativeObjectSnap|objects_to_cursor_individual/)
 assert.match(app.source,/const nativeSnap=routeNativeObjectSnapShortcut\(e\)\s*if\(nativeSnap!==null\)\{if\(nativeSnap\)e.preventDefault\(\);return\}\s*\}\s*if\(e.shiftKey&&k==='s'.*openSnap\(\)/)
 assert.match(sfc,/v-for="slot in nativeObjectSnapSlots"/)
 assert.match(sfc,/slot.id==='cursor-grid'\|\|slot.id==='selection-grid'">未实现/)
 assert.doesNotMatch(sfc.slice(sfc.indexOf('class="snap-head"',sfc.indexOf('class="native-object-snap-pie"')),sfc.indexOf('</DialogRoot>',sfc.indexOf('data-native-object-snap-owner'))),/filter\(/)
 const h=harness()
 assert.equal(h.exposed.nativeObjectSnapMode.value,false)
 assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h)),null)
 assert.equal(h.calls.length,0);assert.equal(h.edits.length,0)
 h.exposed.toggleNativeObjectSnapMode()
 h.args.display.value='edit'
 assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h)),null)
 h.args.display.value='object'
 assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h,{repeat:true})),true)
 assert.equal(h.exposed.nativeObjectSnapOwner.value,null)
 for(const extra of [{code:'KeyD'},{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:false},{isComposing:true},{keyCode:229},{target:h.outside}]){
  assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h,extra)),false)
  assert.equal(h.exposed.nativeObjectSnapOwner.value,null)
 }
 h.doc.activeElement=h.outside;assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h)),false)
 h.doc.activeElement=h.canvas
 h.exposed.toggleNativeObjectSnapMode()
 assert.equal(h.exposed.nativeObjectSnapMode.value,false)
})
test('UI25 all six exact authorities and two disabled grid rows; forged intent untrusted, no opening RPC',()=>{
 const h=harness();enter(h);const s=h.exposed.nativeObjectSnapOwner.value.scope
 assert.deepEqual(s.allowed,order.slice(2));assert.equal(h.busy.value,true)
 assert.equal(native.nativeObjectSnapAction({...s},'cursor-active'),null)
 for(const id of ['cursor-grid','selection-grid','bogus']){assert.equal(native.nativeObjectSnapAction(s,id),null);assert.equal(h.choose(id),false)}
 assert.equal(h.calls.length,0);assert.equal(h.edits.length,0)
 assert.equal(h.exposed.cancelNativeObjectSnap(),true);assert.equal(h.busy.value,false)
})
test('UI25 strict independent native capability, all supported pivot modes, disabled when gated or missing native witness',()=>{
 for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']){
  const h=harness('all',pivot);enter(h);const allowed=h.exposed.nativeObjectSnapOwner.value.scope.allowed
  assert.equal(allowed.includes('selection-cursor'),true);assert.equal(allowed.includes('selection-active'),true)
  assert.equal(allowed.includes('selection-cursor-offset'),pivot==='MEDIAN_POINT');assert.equal(allowed.includes('cursor-selection'),pivot==='MEDIAN_POINT')
  h.exposed.cancelNativeObjectSnap()
 }
 const one=harness('all','MEDIAN_POINT',true);enter(one);const a=one.exposed.nativeObjectSnapOwner.value.scope.allowed
 assert.equal(a.includes('selection-cursor'),true);assert.equal(a.includes('selection-active'),false);assert.equal(a.includes('selection-cursor-offset'),false)
 one.exposed.cancelNativeObjectSnap()
 for(const [cap,id] of [['objectKeepOffsetEnabled','selection-cursor-offset'],['objectIndividualSnapEnabled','selection-cursor'],['objectActiveSnapEnabled','selection-active']]){
  const h=harness('all','MEDIAN_POINT',false,s=>{delete s[cap];return s});enter(h)
  assert.equal(h.exposed.nativeObjectSnapOwner.value.scope.allowed.includes(id),false);assert.equal(h.choose(id),false);assert.equal(h.calls.length,0);h.exposed.cancelNativeObjectSnap()
 }
 const invalid=harness('all','MEDIAN_POINT',false,s=>{s.objects.find(o=>o.kind==='MESH').individualSnap.block='native blocked';return s});enter(invalid)
 assert.equal(invalid.exposed.nativeObjectSnapOwner.value.scope.allowed.includes('selection-cursor'),false)
 invalid.exposed.cancelNativeObjectSnap()
})
for(const [kind,id,route,op,target] of [
 ['keep','selection-cursor-offset','/api/preflight-objects-to-cursor-keep-offset','objects_to_cursor_keep_offset','OBJECT_SELECTION_KEEP_OFFSET'],
 ['individual','selection-cursor','/api/preflight-objects-to-cursor-individual','objects_to_cursor_individual','OBJECT_SELECTION_TO_CURSOR'],
 ['active','selection-active','/api/preflight-objects-to-active','objects_to_active','OBJECT_SELECTION_TO_ACTIVE']
]){
 test(`UI25 ${kind}: real App popup selection enters original one-use preflight and exact confirm once`,async()=>{
  const h=harness(kind);enter(h)
  assert.equal(h.calls.length,0);assert.equal(h.choose(id),true);assert.equal(h.choose(id),false)
  await flush();assert.equal(h.calls.length,1);assert.equal(h.calls[0].url,route)
  assert.deepEqual(h.calls[0].body,{object:h.sample.p.active,revision:7,sequence:1,selection:{target,objects:h.sample.p.objects,active:h.sample.p.active}})
  assert.equal(h.edits.length,0)
  h.calls[0].resolve({...structuredClone(h.sample.p),revision:7,sequence:1,proof:'a'.repeat(64)})
  await flush()
  assert.equal(h.edits.length,1);assert.equal(h.edits[0].op,op)
  assert.deepEqual(h.edits[0].data,{target,objects:h.sample.p.objects,active:h.sample.p.active,sequence:1,proof:'a'.repeat(64),confirm:true})
  assert.equal(h.state.value.revision,8);assert.equal(h.busy.value,false)
 })
 test(`UI25 ${kind}: refused and cancelled pending preflight do not edit; late proof cancels only exact token`,async()=>{
  const h=harness(kind);enter(h);assert.equal(h.choose(id),true);await flush()
  h.calls[0].reject(Error('Native no-op; no archive'));await flush()
  assert.equal(h.edits.length,0);assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false)
  assert.equal(h.exposed.openNativeObjectSnap(),true);assert.equal(h.choose(id),true);await flush()
  const pre=h.calls.at(-1);assert.equal(pre.url,route)
  const cancel=kind==='keep'?h.exposed.interruptKeepOffset:kind==='individual'?h.exposed.interruptIndividualSnap:h.exposed.interruptActiveSnap
  assert.equal(cancel(),true)
  pre.resolve({...structuredClone(h.sample.p),revision:7,sequence:2,proof:'b'.repeat(64)});await flush()
  const late=h.calls.at(-1);assert.equal(late.url,route.replace('/preflight-','/cancel-'))
  assert.deepEqual(late.body,{object:h.sample.p.active,revision:7,sequence:2,proof:'b'.repeat(64)})
  assert.equal(h.edits.length,0);assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false)
 })
}
test('UI25 cursor rows distinct from object movement; verified full ORIGIN_MATRIX rotation-only, never legacy ORIGIN',async()=>{
 for(const [id,target] of [['cursor-selection','OBJECT_SELECTION'],['cursor-active','OBJECT_ACTIVE'],['cursor-origin','ORIGIN_MATRIX']]){
  const h=harness('all');enter(h);assert.equal(h.choose(id),true);await flush()
  assert.equal(h.calls.length,0);assert.equal(h.edits.length,1);assert.equal(h.edits[0].op,'cursor_place');assert.equal(h.edits[0].data.target,target)
  if(id==='cursor-origin')assert.deepEqual(h.edits[0].data,{target})
  else {assert.deepEqual(h.edits[0].data.objects,h.sample.p.objects);if(id==='cursor-active')assert.equal(h.edits[0].data.active,h.sample.p.active)}
 }
 const rotation=harness('all','MEDIAN_POINT',false,s=>resetMeta(s,true,true))
 enter(rotation);assert.equal(rotation.exposed.nativeObjectSnapOwner.value.scope.allowed.includes('cursor-origin'),true)
 assert.equal(rotation.choose('cursor-origin'),true);await flush()
 assert.deepEqual(rotation.edits[0].data,{target:'ORIGIN_MATRIX'})
 for(const change of [s=>{delete s.cursorOriginReset;return s},s=>resetMeta(s,false)]){
  const h=harness('all','MEDIAN_POINT',false,change);enter(h);assert.equal(h.choose('cursor-origin'),false);assert.equal(h.edits.length,0);h.exposed.cancelNativeObjectSnap()
 }
})
test('UI25 foreign portal at click even if disappearing, ref/owner/focus ABA across close, disabled/wrong row no RPC',async()=>{
 const initial=harness();enter(initial);initial.foreign.push(initial.outside)
 assert.equal(initial.choose('selection-cursor'),false);initial.foreign.pop();await flush()
 assert.equal(initial.calls.length,0);assert.equal(initial.edits.length,0)
 assert.equal(initial.exposed.chooseNativeObjectSnap('selection-active',{currentTarget:initial.buttons['selection-cursor']}),false)
 initial.exposed.cancelNativeObjectSnap()
 for(const mutate of [
  h=>{const old=h.selection.value;h.selection.value={active:null,selected:[]};h.selection.value=old},
  h=>{const old=h.state.value;h.state.value={...old,revision:8};h.state.value=old},
  h=>{h.args.workspace.value='model';h.args.workspace.value='layout'},
  h=>{h.peer.value=true;h.peer.value=false},
  h=>{h.doc.activeElement=h.outside;h.emit('focusin',{target:h.outside});h.doc.activeElement=h.canvas},
  h=>{h.foreign.push(h.outside)},
  h=>{h.state.value.objects[0].individualSnap.block='unexpected raw metadata'}
 ]){
  const h=harness();enter(h);assert.equal(h.choose('selection-cursor'),true);mutate(h);await flush()
  assert.equal(h.calls.length,0,mutate.toString());assert.equal(h.edits.length,0);assert.equal(h.exposed.nativeObjectSnapOwner.value,null);assert.equal(h.busy.value,false)
 }
})

// All movement proof gates are off: the cursor-only branch must still
// retain independent source world-matrix and raw cursor identity.
function cursorOnly(state,withPeers=true){
 const entries=state.objects.filter(o=>o.kind==='MESH'&&o.name!==state.mesh.name)
 if(withPeers)state.context=entries.map(o=>({name:o.name,kind:o.kind,matrix:[...o.activeSnap.matrix]}))
 for(const k of ['objectKeepOffsetEnabled','objectIndividualSnapEnabled','objectActiveSnapEnabled'])delete state[k]
 for(const o of state.objects){delete o.keepOffset;delete o.individualSnap;delete o.activeSnap}
 delete state.cursorOriginReset
 return state
}
test('UI25 cursor-only gates off: actual copied source/cursor coordinates reject in-place drift, missing peer disables Selected without fake mean',async()=>{
 const full=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s));enter(full)
 const scope=full.exposed.nativeObjectSnapOwner.value.scope
 assert.deepEqual(scope.allowed,['cursor-selection','cursor-active'])
 assert.ok(Object.isFrozen(scope.witness.matrix)&&Object.isFrozen(scope.witness.peers))
 assert.equal(full.choose('cursor-selection'),true);await flush()
 assert.deepEqual(full.edits[0].data,{target:'OBJECT_SELECTION',objects:full.sample.p.objects})
 const missing=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s,false));enter(missing)
 assert.deepEqual(missing.exposed.nativeObjectSnapOwner.value.scope.allowed,['cursor-active'])
 assert.equal(missing.choose('cursor-selection'),false);missing.exposed.cancelNativeObjectSnap()
 for(const [id,mutate] of [
  ['cursor-active',h=>{h.state.value.mesh.matrix[3]+=1}],
  ['cursor-active',h=>{h.state.value.mesh.position[0]+=1}],
  ['cursor-selection',h=>{h.state.value.context[0].matrix[3]+=1}],
  ['cursor-selection',h=>{h.state.value.transformPivot.cursorWorld[1]+=1}]
 ]){
  const h=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s));enter(h);assert.equal(h.choose(id),true);mutate(h);await flush()
  assert.equal(h.edits.length,0,mutate.toString());assert.equal(h.calls.length,0)
 }
})

// V2: malformed matrices are not native world-matrix evidence. The cursor
// routes never invent an origin, and a peer failure must not disable an
// independently witnessed Cursor to Active. Affine singular scale is legal.
test('UI25 V2 rejects nonaffine, non-f32 and incomplete peer evidence without narrowing independently valid cursor-active',async()=>{
 const malformed=[
  m=>m.fill(0),m=>{m[12]=.25},m=>{m[15]=2},m=>{m[3]=.1},
  m=>{m[7]=Infinity},m=>{delete m[3]}
 ]
 for(const mutate of malformed){
  const h=harness('all','MEDIAN_POINT',false,s=>{cursorOnly(s);mutate(s.context[0].matrix);return s})
  enter(h)
  assert.deepEqual(h.exposed.nativeObjectSnapOwner.value.scope.allowed,['cursor-active'],mutate.toString())
  assert.equal(h.choose('cursor-selection'),false);assert.equal(h.choose('cursor-active'),true);await flush()
  assert.deepEqual(h.edits[0]?.data,{target:'OBJECT_ACTIVE',active:h.sample.p.active,objects:h.sample.p.objects})
 }
 const legal=harness('all','MEDIAN_POINT',false,s=>{
  cursorOnly(s);s.context[0].matrix[0]=0;s.context[0].matrix[3]=Math.fround(.1);s.context[0].matrix[12]=-0
  // Local location differs from world origin for a parented active object.
  s.mesh.position[0]=Math.fround(.3);return s
 })
 enter(legal);assert.deepEqual(legal.exposed.nativeObjectSnapOwner.value.scope.allowed,['cursor-selection','cursor-active'])
 assert.equal(legal.choose('cursor-selection'),true);await flush();assert.equal(legal.edits.length,1)
})
test('UI25 V2 strict active matrix and peer-only invalidation across close; existing native proof movement gates unaffected',async()=>{
 for(const [kind,mutate] of [
  ['matrix',m=>{m[15]=0}],
  ['position',m=>{m[0]=.1}]
 ]){
  const h=harness('all','MEDIAN_POINT',false,s=>{cursorOnly(s);mutate(s.mesh[kind]);return s})
  assert.equal(h.exposed.toggleNativeObjectSnapMode(),true)
  assert.equal(h.exposed.routeNativeObjectSnapShortcut(key(h)),true)
  assert.deepEqual(h.exposed.nativeObjectSnapOwner.value.scope.allowed,[])
  assert.equal(h.choose('cursor-active'),false);assert.equal(h.choose('cursor-selection'),false)
  assert.equal(h.edits.length,0);assert.equal(h.calls.length,0);h.exposed.cancelNativeObjectSnap()
 }
 const h=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s))
 enter(h);assert.equal(h.choose('cursor-selection'),true);h.state.value.context[0].matrix.fill(0);await flush()
 assert.equal(h.edits.length,0);assert.equal(h.calls.length,0)
 const proof=harness('all','MEDIAN_POINT',false,s=>{s.context=[{name:s.objects[0].name,kind:'MESH',matrix:Array(16).fill(0)}];return s})
 enter(proof)
 const allowed=proof.exposed.nativeObjectSnapOwner.value.scope.allowed
 assert.equal(allowed.includes('cursor-selection'),false)
 assert.equal(allowed.includes('selection-cursor'),true);assert.equal(allowed.includes('selection-cursor-offset'),true);assert.equal(allowed.includes('selection-active'),true)
 proof.exposed.cancelNativeObjectSnap()
})
test('UI25 V2 CORE15 immutable raw rotation/matrix signed-zero identity before click and after close',async()=>{
 for(const field of ['activeRotation','matrix']){
  for(const moment of ['before-click','after-close']){
   const h=harness();enter(h)
   const old=h.exposed.nativeObjectSnapOwner.value.scope
   const meta=h.state.value.cursorOriginReset
   const index=meta[field].findIndex(v=>Object.is(v,0))
   assert.ok(index>=0)
   if(moment==='after-close')assert.equal(h.choose('cursor-origin'),true)
   meta[field][index]=-0
   // Old context key serializes the valid signed-zero poses identically.
   const live=context.captureCursorOriginReset(meta,h.state.value.transformPivot.cursorWorld)
   assert.equal(JSON.stringify(old.context.reset),JSON.stringify(live))
   assert.equal(Object.is(old.context.reset[field==='activeRotation'?2:3][index],0),true)
   if(moment==='before-click')assert.equal(h.choose('cursor-origin'),true)
   await flush();assert.equal(h.edits.length,0,field+' '+moment);assert.equal(h.calls.length,0)
  }
 }
 const location=harness('all','MEDIAN_POINT',false,s=>{resetMeta(s,true,true);s.cursorOriginReset.location=[...s.cursorOriginReset.location];return s})
 enter(location);const old=location.exposed.nativeObjectSnapOwner.value.scope
 assert.equal(location.choose('cursor-origin'),true)
 location.state.value.cursorOriginReset.location[0]=-0
 assert.ok(Object.is(old.witness.cursor[0],0))
 await flush();assert.equal(location.edits.length,0);assert.equal(location.calls.length,0)
})
test('UI25 V2 reset preserves raw native rotation modes and signed zeros, rejects non-f32 without unrelated route narrowing',async()=>{
 for(const [mode,rotation] of [['XYZ',[0,-0,0]],['AXIS_ANGLE',[-0,0,1,0]],['QUATERNION',[1,0,-0,0]]]){
  const h=harness('all','MEDIAN_POINT',false,s=>{s.cursorOriginReset.rotationMode=mode;s.cursorOriginReset.activeRotation=rotation;return s})
  enter(h);assert.equal(h.exposed.nativeObjectSnapOwner.value.scope.allowed.includes('cursor-origin'),true)
  assert.equal(h.choose('cursor-origin'),true);await flush();assert.deepEqual(h.edits[0]?.data,{target:'ORIGIN_MATRIX'})
 }
 const h=harness('all','MEDIAN_POINT',false,s=>{
  s.cursorOriginReset.activeRotation=[Math.sqrt(1-.1*.1),.1,0,0];return s
 })
 enter(h);assert.equal(h.exposed.nativeObjectSnapOwner.value.scope.allowed.includes('cursor-origin'),false)
 assert.equal(h.exposed.nativeObjectSnapOwner.value.scope.allowed.includes('cursor-active'),true)
 assert.equal(h.choose('cursor-origin'),false);h.exposed.cancelNativeObjectSnap()
})
