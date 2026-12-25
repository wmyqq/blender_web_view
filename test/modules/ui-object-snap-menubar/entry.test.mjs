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
import {canSelectObject} from '../../../src/outliner-range.js'
import {fixture as individualFixture,fixtureState as individualState} from '../snap-individual/synthetic-ui-fixture.mjs'
import {fixture as activeFixture,fixtureState as activeState} from '../snap-to-active/synthetic-ui-fixture.mjs'
const {ref,shallowRef,computed,watch,nextTick}=createRequire(import.meta.url)('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const app=parseVueApp(sfc,'App.vue')
const extraction=appDeclarations(app,[
 'objectMenuSnapIds','objectMenuSnapRows','objectMenuSnapTicket','captureObjectMenuSnapIntent','objectMenuSnapScope','objectMenuSnapWitness','sameObjectMenuSnapIntent','objectMenuSnapReturnFocus','launchObjectMenuSnap',
 'objectContextRoutePredicates','keepOffsetGeneration','objectKeepOffsetLiveState','cancelKeepOffsetProof','closeKeepOffsetOwner','interruptKeepOffset','runKeepOffset',
 'individualSnapGeneration','objectIndividualSnapLiveState','cancelIndividualSnapProof','closeIndividualSnapOwner','interruptIndividualSnap','runIndividualSnap',
 'activeSnapGeneration','objectActiveSnapLiveState','cancelActiveSnapProof','closeActiveSnapOwner','interruptActiveSnap','runActiveSnap'
])
const ids=['selection-grid','selection-cursor','selection-cursor-offset','selection-active','cursor-selection','cursor-origin','cursor-grid','cursor-active']
const english=['Selection to Grid','Selection to Cursor','Selection to Cursor (Keep Offset)','Selection to Active','Cursor to Selected','Cursor to World Origin','Cursor to Grid','Cursor to Active']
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
const all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
const marker=v=>'[role="menu"][data-state="open"][data-reka-menubar-content][data-object-snap-menu="'+v+'"]'
const menuTrigger='[role="menuitem"][data-object-snap-trigger="object"]',subTrigger='[role="menuitem"][data-reka-menubar-subtrigger][data-object-snap-trigger="snap"]'
function harness(kind='all',pivot='MEDIAN_POINT',single=false,mutate=s=>s){
 const sample=source(kind,pivot,single);sample.state.version='5.3.1';sample.state.buildHash='6dba84d904e6'
 const state=shallowRef(mutate(sample.state)),mesh=computed(()=>state.value.mesh),selection=shallowRef({active:sample.p.active,selected:[...sample.p.objects]})
 const ownerKeep=shallowRef(null),ownerIndividual=shallowRef(null),ownerActive=shallowRef(null),busy=ref(false),peer=ref(false),foreign=[],menubarValue=ref('object'),opSearchOpen=ref(false)
 const calls=[],edits=[],listeners=new Map(),body={},outside={isConnected:true},items={},extra={keep:false,root:false,sub:false,trigger:false,subTrigger:false,omitRoot:false,omitSub:false}
 const trigger={id:'rt',isConnected:true,getAttribute:k=>k==='aria-controls'?'root':null},childTrigger={id:'st',isConnected:true,getAttribute:k=>k==='aria-controls'?'sub':null}
 for(const id of ids)items[id]={id,isConnected:true,disabled:false,hasAttribute(k){return k==='data-disabled'&&this.disabled},getAttribute(k){return k==='aria-disabled'&&this.disabled?'true':null}}
 const root={id:'root',isConnected:true,getAttribute:k=>k==='aria-labelledby'?'rt':null,contains:t=>t===childTrigger,querySelectorAll:q=>q===subTrigger?[childTrigger,...(extra.subTrigger?[{...childTrigger}]:[])]:[]}
 const portal={id:'sub',isConnected:true,getAttribute:k=>k==='aria-labelledby'?'st':null,contains:t=>Object.values(items).includes(t),querySelectorAll:q=>Object.values(items).filter(x=>q==='[role="menuitem"][data-object-snap-action="'+x.id+'"]')}
 const on=(type,f)=>{if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(f)}
 const off=(type,f)=>listeners.get(type)?.delete(f)
 const emit=(type,event)=>{for(const f of [...(listeners.get(type)??[])])f(event)}
 const doc={body,activeElement:items['cursor-active'],addEventListener:on,removeEventListener:off,
  querySelectorAll(q){const visible=menubarValue.value==='object'||extra.keep,main=visible&&!extra.omitRoot?[root,...(extra.root?[{...root}]:[])]:[],subs=visible&&!extra.omitSub?[portal,...(extra.sub?[{...portal}]:[])]:[]
   if(q===marker('main'))return main;if(q===marker('snap'))return subs;if(q===menuTrigger)return [trigger,...(extra.trigger?[{...trigger}]:[])];assert.equal(q,all);return [...main,...subs,...foreign]},querySelector:q=>foreign.length?foreign[0]:null}
 const canvas={isConnected:true,ownerDocument:doc,focus(){doc.activeElement=canvas;emit('focusin',{target:canvas})}},host=shallowRef({querySelector:q=>q==='canvas'?canvas:null})
 const args={beautifyOwner:ref(null),beautifyEntry:null,ref,shallowRef,computed,watch,nextTick,...native,...context,...keep,...individual,...active,canSelectObject,state,mesh,objectSelection:selection,name:ref(sample.p.active),display:ref('object'),tool:ref('select'),
  vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),host,busy,menubarValue,opSearchOpen,
  online:ref(true),previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),readOnlyObject:ref(null),objectShadeMenuTicket:null,objectGroupMenuTicket:null,
  nativeObjectSnapOwner:ref(null),nativeObjectSnapOpen:ref(false),nativeObjectSnapMode:ref(false),objectDeleteOpen:ref(false),objectKeepOffsetOwner:ownerKeep,objectIndividualSnapOwner:ownerIndividual,objectActiveSnapOwner:ownerActive,
  objectDeleteCompeting:(_search,_ctx,k,i,a)=>peer.value||!!ownerKeep.value&&!k||!!ownerIndividual.value&&!i||!!ownerActive.value&&!a,
  pointerAddModalPresent:()=>!!doc.querySelectorAll(all).length||peer.value,
  vp:{hasGrab:()=>false,isLassoSelecting:()=>false,isCircleSelecting:()=>false},canDuplicate:ref(false),joinPair:ref(null),canApplyTransform:ref(false),canRename:ref(false),modelLocked:ref(false),
  canPlaceCursor:computed(()=>!busy.value&&!!state.value.transformPivot?.cursorWorld),captureObjectShadeScope:()=>null,objectShadeLiveState:()=>({}),objectShadeAllowed:()=>false,captureObjectDeleteScope:()=>null,objectDeleteLiveState:()=>({}),
  auth:'test',status:ref(''),err:ref(''),globalThis:{window:{addEventListener:on,removeEventListener:off},document:doc},
  api(url,opts){const body=JSON.parse(opts.body);calls.push({url,body});if(url.includes('/cancel-'))return Promise.resolve({cancelled:true});return new Promise((resolve,reject)=>Object.assign(calls.at(-1),{resolve,reject}))},
  edit(op,data,object,authority){if(authority){assert.equal(authority.checkRequest(op,data,object),true);const receipt=source(kind,pivot,single,true).state;assert.equal(authority.checkReceipt(receipt),true);assert.equal(authority.finish(),true);state.value=receipt}edits.push({op,data,object,authority:authority?.kind??null});return Promise.resolve(true)}}
 const ex=runAppExtraction(extraction,args,['objectMenuSnapRows','captureObjectMenuSnapIntent','objectMenuSnapScope','launchObjectMenuSnap','objectMenuSnapReturnFocus','objectKeepOffsetLiveState','objectIndividualSnapLiveState','objectActiveSnapLiveState','interruptKeepOffset','interruptIndividualSnap','interruptActiveSnap'])
 const event=()=>({type:'menu.itemSelect',defaultPrevented:false,preventDefault(){this.defaultPrevented=true}})
 const choose=(id,e=event())=>{doc.activeElement=items[id];return ex.launchObjectMenuSnap(id,e)}
 return {args,ex,state,mesh,selection,canvas,doc,root,portal,trigger,childTrigger,items,extra,peer,foreign,outside,body,calls,edits,ownerKeep,ownerIndividual,ownerActive,busy,sample,menubarValue,opSearchOpen,choose,event,emit,listeners}
}
const flush=async()=>{await nextTick();await Promise.resolve();await nextTick()}
function cursorOnly(s,withPeers=true){
 const entries=s.objects.filter(o=>o.kind==='MESH'&&o.name!==s.mesh.name)
 if(withPeers)s.context=entries.map(o=>({name:o.name,kind:o.kind,matrix:[...o.activeSnap.matrix]}))
 for(const k of ['objectKeepOffsetEnabled','objectIndividualSnapEnabled','objectActiveSnapEnabled'])delete s[k]
 for(const o of s.objects){delete o.keepOffset;delete o.individualSnap;delete o.activeSnap}
 delete s.cursorOriginReset;return s
}
test('UI28 exact official eight ordered native Object > Snap rows, separator and two strictly disabled Grid, no pie/default mode dependency',()=>{
 const h=harness();const rows=h.ex.objectMenuSnapRows;assert.deepEqual(rows.map(r=>r.id),ids);assert.deepEqual(rows.map(r=>r.english),english);assert.deepEqual(rows.filter(r=>!r.route).map(r=>r.id),['selection-grid','cursor-grid']);assert.deepEqual(rows.filter(r=>r.separator).map(r=>r.id),['cursor-selection'])
 assert.equal(h.args.nativeObjectSnapMode.value,false);assert.equal(h.ex.captureObjectMenuSnapIntent().intent.allowed.length,6)
 assert.match(sfc,/data-object-snap-trigger="snap">吸附/);assert.match(sfc,/:disabled="!row.route\|\|!objectMenuSnapScope\?\.intent.allowed.includes\(row.id\)"/);assert.match(sfc,/data-object-snap-menu="main"/);assert.match(sfc,/data-object-snap-menu="snap"/)
 for(const id of ['selection-grid','cursor-grid','bogus']){assert.equal(h.choose(id),false);assert.equal(h.calls.length,0);assert.equal(h.edits.length,0)}
 assert.equal(h.menubarValue.value,'object')
})
for(const [kind,id,route,op,target]of [['keep','selection-cursor-offset','/api/preflight-objects-to-cursor-keep-offset','objects_to_cursor_keep_offset','OBJECT_SELECTION_KEEP_OFFSET'],['individual','selection-cursor','/api/preflight-objects-to-cursor-individual','objects_to_cursor_individual','OBJECT_SELECTION_TO_CURSOR'],['active','selection-active','/api/preflight-objects-to-active','objects_to_active','OBJECT_SELECTION_TO_ACTIVE']]){
 test(`UI28 ${kind} prospective menu does not weaken closed-handler gate; exactly one native proof/commit after own submenu close`,async()=>{
  const h=harness(kind),e=h.event();const live=kind==='keep'?h.ex.objectKeepOffsetLiveState:kind==='individual'?h.ex.objectIndividualSnapLiveState:h.ex.objectActiveSnapLiveState;assert.equal(live().enabled,false);assert.ok(h.ex.captureObjectMenuSnapIntent().intent.allowed.includes(id));assert.equal(h.choose(id,e),true);assert.ok(e.defaultPrevented);assert.equal(h.choose(id),false);assert.equal(h.calls.length,0);assert.equal(h.edits.length,0);await flush();assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.calls.length,1);assert.equal(h.calls[0].url,route);assert.deepEqual(h.calls[0].body,{object:h.sample.p.active,revision:7,sequence:1,selection:{target,objects:h.sample.p.objects,active:h.sample.p.active}});assert.equal(h.edits.length,0)
  h.calls[0].resolve({...structuredClone(h.sample.p),revision:7,sequence:1,proof:'a'.repeat(64)});await flush();assert.equal(h.edits.length,1);assert.equal(h.edits[0].op,op);assert.deepEqual(h.edits[0].data,{target,objects:h.sample.p.objects,active:h.sample.p.active,sequence:1,proof:'a'.repeat(64),confirm:true});assert.equal(h.state.value.revision,8);assert.equal(h.busy.value,false)
 })
 test(`UI28 ${kind} old exact late cancel only, no write or retry after native rejection`,async()=>{
  const h=harness(kind);assert.equal(h.choose(id),true);await flush();h.calls[0].reject(Error('Native no-op'));await flush();assert.equal(h.edits.length,0);assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false)
  h.menubarValue.value='object';assert.equal(h.choose(id),true);await flush();const pre=h.calls.at(-1);assert.equal(pre.url,route);const cancel=kind==='keep'?h.ex.interruptKeepOffset:kind==='individual'?h.ex.interruptIndividualSnap:h.ex.interruptActiveSnap;assert.equal(cancel(),true);pre.resolve({...structuredClone(h.sample.p),revision:7,sequence:2,proof:'b'.repeat(64)});await flush();assert.deepEqual(h.calls.at(-1),{url:route.replace('/preflight-','/cancel-'),body:{object:h.sample.p.active,revision:7,sequence:2,proof:'b'.repeat(64)}});assert.equal(h.edits.length,0)
 })
}
test('UI28 three cursor actions reuse exact existing targets, no JS coordinate calculation or legacy ORIGIN',async()=>{
 for(const [id,target]of [['cursor-selection','OBJECT_SELECTION'],['cursor-active','OBJECT_ACTIVE'],['cursor-origin','ORIGIN_MATRIX']]){const h=harness();assert.equal(h.choose(id),true);assert.equal(h.edits.length,0);await flush();assert.equal(h.calls.length,0);assert.equal(h.edits.length,1);assert.equal(h.edits[0].op,'cursor_place');const data=target==='ORIGIN_MATRIX'?{target}:target==='OBJECT_ACTIVE'?{target,active:h.sample.p.active,objects:h.sample.p.objects}:{target,objects:h.sample.p.objects};assert.deepEqual(h.edits[0].data,data)}
 const h=harness('all','MEDIAN_POINT',false,s=>resetMeta(s,true,true));assert.ok(h.ex.captureObjectMenuSnapIntent().intent.allowed.includes('cursor-origin'));assert.equal(h.choose('cursor-origin'),true);await flush();assert.deepEqual(h.edits[0].data,{target:'ORIGIN_MATRIX'})
})
test('UI28 capability gates, independent cursor-only identity when movement disabled, pivot and missing/contradictory peer fail closed',async()=>{
 for(const [cap,id]of [['objectKeepOffsetEnabled','selection-cursor-offset'],['objectIndividualSnapEnabled','selection-cursor'],['objectActiveSnapEnabled','selection-active']]){const h=harness('all','MEDIAN_POINT',false,s=>{delete s[cap];return s});assert.ok(!h.ex.captureObjectMenuSnapIntent().intent.allowed.includes(id));assert.equal(h.choose(id),false);assert.equal(h.calls.length,0)}
 for(const withPeers of [true,false]){const h=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s,withPeers));assert.deepEqual(h.ex.captureObjectMenuSnapIntent().intent.allowed,withPeers?['cursor-selection','cursor-active']:['cursor-active']);assert.equal(h.choose('cursor-selection'),withPeers);await flush();assert.equal(h.edits.length,Number(withPeers))}
 const h=harness('all','BOUNDING_BOX_CENTER',false,s=>cursorOnly(s));h.args.projection.value='ortho';assert.deepEqual(h.ex.captureObjectMenuSnapIntent().intent.allowed,['cursor-active']);assert.equal(h.choose('cursor-selection'),false)
 const bad=harness('all','MEDIAN_POINT',false,s=>{cursorOnly(s);s.context[0].matrix.fill(0);return s});assert.deepEqual(bad.ex.captureObjectMenuSnapIntent().intent.allowed,['cursor-active'])
 const unknown=harness('all','MEDIAN_POINT',false,s=>{s.version='6.0';return s});assert.equal(unknown.ex.captureObjectMenuSnapIntent(),null)
})
test('UI28 actual ownership: unique linked root/sub portal and focused enabled item, every foreign menu at click refuses even if it vanishes',async()=>{
 for(const bad of [h=>{h.foreign.push({}, {})},h=>{h.extra.root=true},h=>{h.extra.sub=true},h=>{h.extra.trigger=true},h=>{h.extra.subTrigger=true},h=>{h.extra.omitRoot=true},h=>{h.extra.omitSub=true},h=>{h.trigger.id='other'},h=>{h.portal.id='other'},h=>{h.items['cursor-active'].disabled=true}]){const h=harness();bad(h);assert.equal(h.choose('cursor-active'),false);h.foreign.length=0;await flush();assert.equal(h.calls.length,0);assert.equal(h.edits.length,0)}
 const h=harness();h.doc.activeElement=h.trigger;assert.equal(h.ex.launchObjectMenuSnap('cursor-active',h.event()),false);h.doc.activeElement=h.items['cursor-active'];assert.equal(h.ex.launchObjectMenuSnap('cursor-active',{type:'click',preventDefault(){}}),false)
})
test('UI28 own close focus only, reactive selection/scene/owner/modal/portal ABA and pointer/focus/blur/resize before handoff refuse',async()=>{
 const exact=harness();assert.equal(exact.choose('cursor-active'),true);for(const p of [exact.root,exact.portal]){const e={target:p,prevented:false,preventDefault(){this.prevented=true}};exact.ex.objectMenuSnapReturnFocus(e);assert.ok(e.prevented)}const e={target:exact.outside,prevented:false,preventDefault(){this.prevented=true}};exact.ex.objectMenuSnapReturnFocus(e);assert.equal(e.prevented,false);await flush();assert.equal(exact.edits.length,1)
 for(const mutate of [h=>{const a=h.selection.value;h.selection.value={active:null,selected:[]};h.selection.value=a},h=>{const s=h.state.value;h.state.value=structuredClone(s);h.state.value=s},h=>{h.args.camera.value='front';h.args.camera.value='iso'},h=>{h.args.nativeObjectSnapOpen.value=true;h.args.nativeObjectSnapOpen.value=false},h=>{h.ownerActive.value={};h.ownerActive.value=null},h=>{h.peer.value=true;h.peer.value=false},h=>{h.menubarValue.value='view';h.menubarValue.value=''},h=>{h.opSearchOpen.value=true;h.opSearchOpen.value=false},h=>{h.emit('focusin',{target:h.outside});h.emit('focusin',{target:h.trigger})},h=>h.emit('pointerdown',{target:h.trigger}),h=>h.emit('blur',{}),h=>h.emit('resize',{}),h=>h.extra.keep=true,h=>h.foreign.push({}),h=>h.canvas.isConnected=false,h=>h.doc.activeElement=h.outside]){const h=harness();assert.equal(h.choose('cursor-active'),true);mutate(h);await flush();assert.equal(h.edits.length,0);assert.equal(h.calls.length,0);assert.equal([...h.listeners.values()].reduce((n,x)=>n+x.size,0),0)}
})
test('UI28 raw in-place native active/peer matrices, cursor/pivot/origin signed-zero, scene/revision/selection witnesses refuse, no JS fallback',async()=>{
 for(const [id,mutate]of [['cursor-active',h=>h.state.value.mesh.matrix[3]+=1],['cursor-active',h=>h.state.value.mesh.position[0]+=1],['cursor-selection',h=>h.state.value.context[0].matrix[3]+=1],['cursor-selection',h=>h.state.value.transformPivot.cursorWorld[0]+=1],['cursor-selection',h=>h.state.value.transformPivot.mode='CURSOR'],['cursor-active',h=>h.state.value.scene='Other'],['cursor-active',h=>h.state.value.revision++],['cursor-active',h=>h.selection.value.selected=[...h.selection.value.selected]],['cursor-selection',h=>h.state.value.context[0]={...h.state.value.context[0]}]]){const h=harness('all','MEDIAN_POINT',false,s=>cursorOnly(s));assert.equal(h.choose(id),true);mutate(h);await flush();assert.equal(h.edits.length,0,id);assert.equal(h.calls.length,0)}
 const reset=harness();assert.equal(reset.choose('cursor-origin'),true);reset.state.value.cursorOriginReset.activeRotation[1]=-0;await flush();assert.equal(reset.edits.length,0)
 const proof=harness();assert.equal(proof.choose('selection-cursor'),true);proof.state.value.objects[0].individualSnap.matrix[3]+=1;await flush();assert.equal(proof.calls.length,0);assert.equal(proof.edits.length,0)
})
test('UI28 prospective permission is exactly the closed-menu guard plus own Object menu, not a bypass; both supported runtime labels',()=>{
 for(const version of ['4.3.2','5.3.1']){const h=harness('all','MEDIAN_POINT',false,s=>{s.version=version;return s});assert.equal(h.ex.captureObjectMenuSnapIntent().intent.allowed.length,6);h.args.nativeObjectSnapMode.value=true;assert.equal(h.ex.captureObjectMenuSnapIntent().intent.allowed.length,6)}
 const conditions=[['online',false],['busy',true],['previewing',true],['pendingFrame',2],['inCamera',true],['localTarget','A'],['numericTransform',{}],['tool','move'],['readOnlyObject',{}],['display','edit'],['objectDeleteOpen',true],['nativeObjectSnapOpen',true],['nativeObjectSnapOwner',{}],['opSearchOpen',true]]
 for(const [key,value]of conditions){const h=harness();h.args[key].value=value;assert.equal(h.ex.captureObjectMenuSnapIntent(),null,key);assert.equal(h.choose('selection-cursor'),false);assert.equal(h.calls.length,0);assert.equal(h.edits.length,0)}
 for(const mutate of [h=>h.peer.value=true,h=>h.ownerKeep.value={},h=>h.ownerIndividual.value={},h=>h.ownerActive.value={},h=>h.args.vp.hasGrab=()=>true,h=>h.menubarValue.value='view',h=>h.state.value.timeline.frame=99,h=>h.state.value.transformPivot.mode='UNVERIFIED']){const h=harness();mutate(h);assert.equal(h.ex.captureObjectMenuSnapIntent(),null);assert.equal(h.choose('selection-cursor'),false)}
})
