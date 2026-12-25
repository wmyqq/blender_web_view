import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {activeSelected} from '../../../src/object-selection.js'
import {canSelectObject} from '../../../src/outliner-range.js'
import {latestQueue} from '../../../src/frame-queue.js'
import * as deletion from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
import {objectShadeAllowed} from '../../../src/modules/core-16/object-shading-ui.mjs'
const require=createRequire(import.meta.url),{ref,shallowRef,computed,watch,nextTick,effectScope}=require('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),app=parseVueApp(sfc,'App.vue')
const names=['objectGroupKinds','objectGroupVisibilityKinds','objectGroupMenuTicket','objectGroupDeleteRows','objectGroupMenuScope','objectGroupMenuWitness','sameObjectGroupMenuScope','objectGroupMenuReturnFocus','launchObjectGroupMenu',
 'hideObjectTargets','canHideObjects','hideSelectedObjects','canHideUnselectedObjects','hideUnselectedObjects','canRevealObjects','revealHiddenObjects',
 'joinPair','joinDialog','joinMatching','joinQueue','openJoin','applyJoin','duplicatePlacement','duplicateDialog','duplicateName','confirmObjectDuplicateWhenReady','canDuplicate','duplicateParams','duplicateQueue','openDuplicate','applyDuplicate',
 'objectContextRoutePredicates','objectDeleteSession','objectDeleteGeneration','objectDeleteReceiptGeneration','objectDeleteLiveState','objectDeleteScope','cancelObjectDeletePreserveProof','closeObjectDelete','checkObjectDelete','openObjectDelete']
const selected=appDeclarations(app,names).nodes
// Watch only the actual duplicate/join native-preview input watchers. Their
// queue executes the unmodified native RPC request; no real HTTP is started.
const watched=app.body.filter(n=>n.type==='ExpressionStatement'&&['watch([joinDialog,joinMatching]','watch(duplicateParams'].some(x=>app.source.slice(n.start,n.end).startsWith(x)))
assert.equal(watched.length,2)
const nodes=app.body.filter(n=>selected.includes(n)||watched.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
const all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
const marker=v=>'[role="menu"][data-state="open"][data-reka-menubar-content][data-object-group-menu="'+v+'"]'
const subMarker='[role="menuitem"][data-reka-menubar-subtrigger][data-object-group-trigger="show-hide"]'
const vis=['reveal','hide','hide-unselected'],actions=['duplicate','linked','join',...vis,'delete','preserve']
const row=(name,extra={})=>({name,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,renderHidden:false,selectableInView:true,editable:true,count:[4,4,1],...extra})
function harness(t,kind='duplicate'){
 const chosen=kind==='join'?['A','D']:kind==='reveal'?[]:['A'],a=chosen.length?'A':null
 const material=kind==='preserve'?{slots:[{index:0,link:'DATA',dataMaterialName:'M',material:{name:'M',origin:'LOCAL'}}],activeIndex:0,block:null}:{slots:[],activeIndex:null,block:null}
 const initial={version:'5.3.1',buildHash:'6dba84d904e6',scene:'Scene',frame:1,timeline:{subframe:0},revision:7,objectDeleteEnabled:true,materialPreserveEnabled:true,objectSelection:{selected:[...chosen],active:a},
  objects:[row('A'),row('D'),row('H',{hidden:true,viewportHidden:true,selectableInView:false})],context:[],transformPivot:{mode:'MEDIAN_POINT',cursorWorld:[0,0,0]},
  mesh:{name:'A',editable:true,objectHidden:false,count:[4,4,1],vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],modifiers:[],modifierInfo:[],transformLocks:{position:[false,false,false]},matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],materialSlotInfo:material,meshUsers:1}}
 const state=shallowRef(initial),mesh=computed(()=>state.value.mesh),selection=shallowRef({active:a,selected:[...chosen]}),menubarValue=ref('object'),opSearchOpen=ref(false),busy=ref(false),peer=ref(false)
 const requests=[],edits=[],foreign=[],listeners=new Map(),windows=new Map(),extra={duplicateRoot:false,duplicateTrigger:false,duplicateSub:false,duplicateSubTrigger:false,keep:false}
 const body={},outside={},trigger={id:'tr',isConnected:true,getAttribute:k=>k==='aria-controls'?'root':null},subTrigger={id:'st',isConnected:true,getAttribute:k=>k==='aria-controls'?'sub':null}
 const items=Object.fromEntries(actions.map(k=>[k,{kind:k,isConnected:true,disabled:false,hasAttribute(k){return k==='data-disabled'&&this.disabled},getAttribute(k){return k==='aria-disabled'&&this.disabled?'true':null}}]))
 const root={id:'root',isConnected:true,getAttribute:k=>k==='aria-labelledby'?'tr':null,contains:e=>e===subTrigger||actions.filter(k=>!vis.includes(k)).some(k=>items[k]===e),querySelectorAll:q=>q===subMarker?[subTrigger,...(extra.duplicateSubTrigger?[{...subTrigger}]:[])]:actions.filter(k=>!vis.includes(k)&&q==='[role="menuitem"][data-object-group-action="'+k+'"]').map(k=>items[k])}
 const child={id:'sub',isConnected:true,getAttribute:k=>k==='aria-labelledby'?'st':null,contains:e=>vis.some(k=>items[k]===e),querySelectorAll:q=>vis.filter(k=>q==='[role="menuitem"][data-object-group-action="'+k+'"]').map(k=>items[k])}
 let showSub=vis.includes(kind)
 const doc={body,activeElement:items[kind],addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k,f)=>{if(listeners.get(k)===f)listeners.delete(k)},querySelectorAll(q){const visible=menubarValue.value==='object'||extra.keep
  const mains=visible?[root,...(extra.duplicateRoot?[{...root}]:[])]:[],subs=visible&&showSub?[child,...(extra.duplicateSub?[{...child}]:[])]:[]
  if(q===marker('main'))return mains;if(q===marker('show-hide'))return subs
  if(q==='[role="menuitem"][data-object-group-trigger="object"]')return [trigger,...(extra.duplicateTrigger?[{...trigger}]:[])]
  assert.equal(q,all);return [...mains,...subs,...foreign]}}
 const canvas={isConnected:true,ownerDocument:doc,focus(){doc.activeElement=canvas;listeners.get('focusin')?.({target:canvas})}},host=shallowRef({querySelector:q=>q==='canvas'?canvas:null})
 const closed=`insetActive weldDialog separateDialog boolPreviewDialog cursorDialog snapDialog viewSaveOpen renameDialog`.split(' ')
 const args={beautifyOwner:ref(null),beautifyEntry:null,...deletion,...Object.fromEntries(closed.map(k=>[k,ref(false)])),activeSelected,canSelectObject,latestQueue,objectShadeAllowed,ref,shallowRef,computed,watch,nextTick,
  state,mesh,objectSelection:selection,activeName:computed(()=>selection.value.active),name:ref('A'),display:ref('object'),tool:ref('select'),menubarValue,opSearchOpen,busy,host,
  online:ref(true),previewing:ref(false),pendingFrame:ref(null),localTarget:ref(null),inCamera:ref(false),numericTransform:ref(null),readOnlyObject:ref(null),
  vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),objectShadeMenuTicket:null,nativeObjectSnapOwner:ref(null),nativeObjectSnapOpen:ref(false),objectDeleteOpen:ref(false),
  objectPicked:computed(()=>selection.value.selected.length===1&&activeSelected(selection.value)==='A'),modelLocked:computed(()=>selection.value.selected.length>1),
  writable:computed(()=>selection.value.selected.length===1&&activeSelected(selection.value)==='A'&&mesh.value.editable&&!busy.value),canApplyTransform:ref(false),canRename:ref(false),canPlaceCursor:ref(false),
  vp:{hasGrab:()=>false,isLassoSelecting:()=>false,isCircleSelecting:()=>false},objectDeleteCompeting:()=>peer.value,pointerAddModalPresent:()=>!!doc.querySelectorAll(all).length,
  globalThis:{window:{addEventListener:(k,f)=>windows.set(k,f),removeEventListener:(k,f)=>{if(windows.get(k)===f)windows.delete(k)}}},auth:'test',status:ref(''),err:ref(''),
  api(url,opts){requests.push({url,body:JSON.parse(opts.body)});return new Promise(resolve=>requests.at(-1).resolve=resolve)},edit(...data){edits.push(data);return Promise.resolve(true)}}
 const effects=effectScope();t.after(()=>effects.stop())
 const ex=effects.run(()=>runAppExtraction(extraction,args,['objectGroupDeleteRows','objectGroupMenuScope','launchObjectGroupMenu','objectGroupMenuReturnFocus','duplicateDialog','duplicateLinked','joinDialog','applyDuplicate','applyJoin','objectDeleteOpen','closeObjectDelete']))
 const event=()=>({type:'menu.itemSelect',defaultPrevented:false,preventDefault(){this.defaultPrevented=true}})
 return {args,ex,state,selection,menubarValue,opSearchOpen,busy,peer,requests,edits,foreign,listeners,windows,extra,doc,canvas,root,child,trigger,subTrigger,items,body,outside,event,launch:(k=kind,e=event())=>ex.launchObjectGroupMenu(k,e),setSub(v){showSub=v}}
}
const flush=async()=>{await nextTick();await Promise.resolve();await nextTick();await Promise.resolve()}
test('UI27 native implemented groups and version-specific disabled Global; existing shade and Set Origin rows unchanged, no placeholder operators',t=>{
 const h=harness(t);assert.deepEqual(h.ex.objectGroupDeleteRows('4.3.2'),['delete','global']);assert.deepEqual(h.ex.objectGroupDeleteRows('5.3.1'),['global','delete']);assert.deepEqual(h.ex.objectGroupDeleteRows('6.0.0'),['delete']);assert.deepEqual(h.ex.objectGroupDeleteRows(null),['delete'])
 const from=sfc.indexOf('<MenubarMenu v-if="display===\'object\'" value="object">'),end=sfc.indexOf('<MenubarMenu value="view">',from),m=sfc.slice(from,end)
 assert.deepEqual([...m.matchAll(/data-object-group-action="([^"]+)"/g)].map(x=>x[1]),['duplicate','linked','join','reveal','hide','hide-unselected','delete','preserve'])
 assert.ok(m.indexOf('设置原点')<m.indexOf('data-object-group-action="duplicate"')&&m.indexOf('data-object-group-action="join"')<m.indexOf('data-object-shade-action="smooth"')&&m.indexOf('data-object-shade-action="flat"')<m.indexOf('data-object-group-trigger="show-hide"'))
 const subset=m.slice(m.indexOf('data-object-group-action="reveal"'),m.indexOf('data-object-group-action="hide-unselected"'));assert.ok(subset.indexOf('<MenubarSeparator')<subset.indexOf('data-object-group-action="hide"'))
 assert.match(m,/<MenubarItem v-if="entry==='global'" disabled title="Delete Global · 未实现">/);assert.match(m,/<MenubarLabel>Blender Link 扩展<\/MenubarLabel>/)
 assert.ok(m.indexOf('Blender Link 扩展')<m.indexOf('快速布尔'));assert.doesNotMatch(appDeclarations(app,['launchObjectGroupMenu']).code,/\b(?:edit|api)\(/)
})
test('UI27 genuine Duplicate Objects and Duplicate Linked handoff old distinct preview parameters; no write on menu click',async t=>{
 for(const [kind,linked] of [['duplicate',false],['linked',true]]){const h=harness(t,kind),e=h.event();assert.ok(h.ex.objectGroupMenuScope(kind));assert.equal(h.launch(kind,e),true);assert.ok(e.defaultPrevented);assert.equal(h.launch(),false);assert.equal(h.requests.length,0);assert.equal(h.edits.length,0);await flush();assert.equal(h.ex.duplicateDialog.value,true);assert.equal(h.ex.duplicateLinked.value,linked);assert.equal(h.requests.length,1);assert.equal(h.requests[0].url,'/api/preview-duplicate');assert.equal(h.requests[0].body.duplicate.linked,linked);assert.equal(h.requests[0].body.object,'A');assert.equal(h.edits.length,0);assert.equal(h.listeners.size,0)}
})
test('UI27 genuine two-object Join remains enabled despite singleton modelLocked; same native preview and no write',async t=>{
 const h=harness(t,'join');assert.equal(h.args.modelLocked.value,true);assert.equal(h.args.objectPicked.value,false);assert.ok(h.ex.objectGroupMenuScope('join'));assert.equal(h.ex.objectGroupMenuScope('duplicate'),null);assert.equal(h.launch(),true);assert.equal(h.requests.length,0);await flush();assert.ok(h.ex.joinDialog.value);assert.equal(h.requests.length,1);assert.equal(h.requests[0].url,'/api/preview-join');assert.deepEqual(h.requests[0].body,{...h.requests[0].body,object:'A',join:{source:'D'}});assert.equal(h.edits.length,0)
})
test('UI27 real Show/Hide child portal dispatches only old existing edit and exact arguments, reveal permits empty selection',async t=>{
 for(const [kind,expected] of [['reveal',['object_reveal_hidden',{}]],['hide',['object_hide_selected',{targets:['A']}]],['hide-unselected',['object_hide_unselected',{keep:['A'],active:'A'}]]]){
  const h=harness(t,kind);assert.ok(h.ex.objectGroupMenuScope(kind));assert.equal(h.launch(),true);assert.equal(h.edits.length,0);assert.equal(h.requests.length,0);await flush();assert.deepEqual(h.edits,[expected]);assert.equal(h.doc.activeElement,h.canvas)
 }
 const multi=harness(t,'hide');multi.selection.value={active:'A',selected:['A','D']};assert.equal(multi.args.modelLocked.value,true);assert.ok(multi.ex.objectGroupMenuScope('hide'));assert.equal(multi.launch(),true);await flush();assert.deepEqual(multi.edits,[['object_hide_selected',{targets:['A','D']}]])
})
test('UI27 ordinary Delete only certified zero-slot, preserve isolated distinct preflight, explicit confirmation unchanged',async t=>{
 for(const [kind,url] of [['delete','/api/preflight-object-delete'],['preserve','/api/preflight-material-preserve-delete']]){const h=harness(t,kind);assert.ok(h.ex.objectGroupMenuScope(kind));assert.equal(h.ex.objectGroupMenuScope(kind==='delete'?'preserve':'delete'),null);assert.equal(h.launch(),true);assert.equal(h.requests.length,0);await flush();assert.equal(h.ex.objectDeleteOpen.value,true);assert.equal(h.requests.length,1);assert.equal(h.requests[0].url,url);assert.equal(h.edits.length,0)}
 const h=harness(t,'preserve');h.state.value.materialPreserveEnabled=false;assert.equal(h.ex.objectGroupMenuScope('delete'),null);assert.equal(h.ex.objectGroupMenuScope('preserve'),null)
 const q=harness(t,'delete');q.state.value.mesh.materialSlotInfo.block='not witnessed';assert.equal(q.ex.objectGroupMenuScope('delete'),null);assert.equal(q.launch(),false)
})
test('UI27 actual own root/submenu ARIA identity and active item required; disappearing foreign portals at click refuse',async t=>{
 for(const [kind,bad] of [['duplicate',h=>h.foreign.push({}, {})],['duplicate',h=>h.extra.duplicateRoot=true],['duplicate',h=>h.extra.duplicateTrigger=true],['duplicate',h=>h.trigger.id='other'],['duplicate',h=>h.doc.activeElement=h.items.linked],['duplicate',h=>h.items.duplicate.disabled=true],['duplicate',h=>h.setSub(true)],['hide',h=>h.setSub(false)],['hide',h=>h.extra.duplicateSub=true],['reveal',h=>h.extra.duplicateSubTrigger=true],['hide-unselected',h=>h.child.id='other'],['reveal',h=>h.foreign.push({}, {})]]){
  const h=harness(t,kind);bad(h);assert.equal(h.launch(),false,kind);h.foreign.length=0;await flush();assert.equal(h.requests.length,0);assert.equal(h.edits.length,0)
 }
 const h=harness(t);assert.equal(h.launch('global'),false);assert.equal(h.launch('duplicate',{type:'click',preventDefault(){}}),false)
})
test('UI27 exact portal close focus listener, unrelated focus events untouched, reactive ABA and foreign focus/pointer/portal refuse',async t=>{
 const h=harness(t,'hide');assert.equal(h.launch(),true);for(const p of [h.root,h.child]){const e={target:p,prevented:false,preventDefault(){this.prevented=true}};h.ex.objectGroupMenuReturnFocus(e);assert.ok(e.prevented)}
 const e={target:h.outside,prevented:false,preventDefault(){this.prevented=true}};h.ex.objectGroupMenuReturnFocus(e);assert.equal(e.prevented,false);await flush();assert.deepEqual(h.edits,[['object_hide_selected',{targets:['A']}]]);h.ex.objectGroupMenuReturnFocus(e);assert.equal(e.prevented,false)
 for(const mutate of [h=>{const old=h.selection.value;h.selection.value={active:'D',selected:['D']};h.selection.value=old},h=>{const old=h.state.value;h.state.value=structuredClone(old);h.state.value=old},h=>{h.busy.value=true;h.busy.value=false},h=>{h.peer.value=true;h.peer.value=false},h=>{h.args.camera.value='front';h.args.camera.value='iso'},h=>{h.menubarValue.value='view';h.menubarValue.value=''},h=>{h.opSearchOpen.value=true;h.opSearchOpen.value=false},h=>{h.listeners.get('focusin')({target:h.outside});h.listeners.get('focusin')({target:h.trigger})},h=>h.listeners.get('pointerdown')({target:h.trigger}),h=>h.windows.get('blur')(),h=>h.windows.get('resize')(),h=>h.extra.keep=true,h=>h.foreign.push({}),h=>h.canvas.isConnected=false,h=>h.doc.activeElement=h.outside]){
  const x=harness(t,'hide');assert.equal(x.launch(),true);mutate(x);await flush();assert.equal(x.requests.length,0);assert.equal(x.edits.length,0);assert.equal(x.listeners.size,0);assert.equal(x.windows.size,0)
 }
})
test('UI27 same-ref scene peer drift and known eligibility loss refuse; ineligible join/duplicate/hide/reveal do not dispatch',async t=>{
 for(const [kind,mutate]of [['hide-unselected',h=>h.state.value.objects[1].hidden=true],['reveal',h=>h.state.value.objects[2].viewportHidden=false],['join',h=>h.state.value.objects[1].collections=['Other']],['duplicate',h=>h.state.value.mesh.matrix[1]=-0],['hide',h=>h.selection.value.selected=['A']],['join',h=>h.state.value.objects[1]={...h.state.value.objects[1]}],['delete',h=>h.state.value.mesh.materialSlotInfo.slots.push({})],['duplicate',h=>h.state.value.objectSelection.active='D']]){
 const h=harness(t,kind);assert.equal(h.launch(),true,kind);mutate(h);await flush();assert.equal(h.edits.length,0,kind);assert.equal(h.requests.length,0,kind)}
 for(const [kind,mutate]of [['join',h=>h.state.value.objects[1].editable=false],['linked',h=>h.state.value.mesh.modifiers=['MIRROR']],['duplicate',h=>h.selection.value={active:'A',selected:['A','D']}],['hide',h=>h.state.value.objects[0].selectableInView=false],['reveal',h=>h.state.value.objects[2].viewportGloballyHidden=true]]){const h=harness(t,kind);mutate(h);assert.equal(h.ex.objectGroupMenuScope(kind),null);assert.equal(h.launch(),false);assert.equal(h.requests.length,0);assert.equal(h.edits.length,0)}
})

test('UI27 v2 exact published triangulation and native display corner normals/marks cannot drift in-place before old preview',async t=>{
 for(const [kind,field,initial,mutate] of [
  ['duplicate','tri',[[0,1,2,0],[0,2,3,0]],v=>v[0][1]=3],
  ['linked','tri',[[0,1,2,0],[0,2,3,0]],v=>v[1][1]=1],
  ['duplicate','triNormals',[[[0,0,1],[0,0,1],[0,0,1]]],v=>v[0][1][1]=-0],
  ['join','sharpEdges',[0],v=>v[0]=1],
  ['duplicate','seamEdges',[0],v=>v[0]=1],
  ['linked','faceMaterialKeys',[0],v=>v[0]=1],
 ]){
  const h=harness(t,kind);h.state.value.mesh[field]=structuredClone(initial)
  assert.ok(h.ex.objectGroupMenuScope(kind),kind+' initial eligibility');assert.equal(h.launch(),true)
  mutate(h.state.value.mesh[field]);await flush();assert.equal(h.requests.length,0,kind+' '+field);assert.equal(h.edits.length,0)
 }
})
test('UI27 v2 Duplicate and Duplicate Linked require exactly three dense native false position locks, not empty/sparse/short/long/coerced tuples',async t=>{
 for(const kind of ['duplicate','linked']){
  for(const locks of [[],[false],[false,false],[false,false,false,false],Array(3),[false,,false],[false,0,false],[false,true,false],null]){
   const h=harness(t,kind);h.state.value.mesh.transformLocks.position=locks
   assert.equal(h.ex.objectGroupMenuScope(kind),null,kind+' '+JSON.stringify(locks));assert.equal(h.launch(),false);assert.equal(h.requests.length,0);assert.equal(h.edits.length,0)
  }
  const h=harness(t,kind);assert.ok(h.ex.objectGroupMenuScope(kind));assert.equal(h.launch(),true);await flush();assert.equal(h.requests.length,1);assert.equal(h.requests[0].url,'/api/preview-duplicate');assert.equal(h.edits.length,0)
 }
 // Join's native scope is deliberately not broadened or narrowed to the
 // Duplicate-only location lock contract; old Join preview decides.
 const h=harness(t,'join');h.state.value.mesh.transformLocks.position=[];assert.ok(h.ex.objectGroupMenuScope('join'));assert.equal(h.launch(),true);await flush();assert.equal(h.requests.length,1);assert.equal(h.requests[0].url,'/api/preview-join')
})
