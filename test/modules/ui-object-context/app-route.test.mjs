import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import * as context from '../../../src/modules/ui-object-context/object-context.mjs'
import * as deletion from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
import {activeSelected} from '../../../src/object-selection.js'
import {canSelectObject} from '../../../src/outliner-range.js'
import {visibleViewport,fitPopup,fitMenuPair} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {ref,shallowRef,computed,watch,effectScope,nextTick}=Vue
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','objectDeleteOpen','objectContextRequest','pointerAddModalPresent','pointerMenuConflict','modePieModalPresent',
 'joinPair','canDuplicate','canApplyTransform','canRename','openJoin','openDuplicate','openRename','openOriginToCursor','openOriginToGeometry','openGeometryToOrigin','openOriginToSurface','openOriginToVolume','openOrigin','canOriginToGeometry','canOriginToSurface','canOriginToVolume','cursorWorld','canPlaceCursor','originAvailable','unitGridScopeAvailable','cursorGridAvailable','pivotOverride','nativePivot','pivotMode']
const selected=appDeclarations(app,names).nodes
const core=appRange(app,app.source.indexOf('// CORE13 explicit object-delete confirmation'),app.source.indexOf('// Lasso is a one-shot browser-only selection.'))
const block=appRange(app,app.source.indexOf('// UI21: source-aligned Object context menu'),app.source.length)
// The independent U-menu block is covered by UV-11 real pointer tests, not
// by this object-only runtime extraction.
const uvBlock=appRange(app,app.source.indexOf('// UV-11 U menu uses'),app.source.indexOf('function runEditViewportAux'))
const nodes=app.body.filter(n=>!uvBlock.nodes.includes(n)&&(selected.includes(n)||core.nodes.includes(n)||block.nodes.includes(n)))
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
const closedRefs=`gltfExportOpen meshFormatExportOpen wirePreviewOwner deleteLoopBusy faceMenuRequest edgeMenuRequest collapseOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvPinOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog vertexMenuRequest`.split(' ')
const object='Target',row={name:object,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 renderHidden:false,selectableInView:true,cursorSnapSelectedEligible:true,count:[4,4,1],editable:true}
const survivor={...row,name:'Survivor'},cameraRow={...row,name:'Camera',kind:'CAMERA',count:null,editable:false}
const originalMesh={name:object,editable:true,objectHidden:false,count:[4,4,1],modifiers:[],
 transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
 matrix:[1,0,0,1,0,1,0,0,0,0,1,0,0,0,0,1],rotation:[0,0,0],scale:[1,1,1],
 vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[0,3]],faces:[[0,1,2,3]]}
function runtime(t,{enabled=true,preserve=false,materialBearing=preserve,unsupported=false}={}){
 const requests=[],commits=[],commitOwners=[],scopeCalls=[],flags={grab:false,lasso:false,circle:false,popup:false,ownPortal:false}
 const doc={activeElement:null,querySelector:selector=>flags.popup&&selector.includes('[role="dialog"]')||
   flags.ownPortal&&selector.includes('[role="menu"]')&&!selector.includes(':not(.object-context-popup)')?{}:null}
 function element(tag,attrs={},parentNode=null){return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,isConnected:true,
  getAttribute:k=>attrs[k]??null,matches:sel=>sel===tag,closest:()=>null,isContentEditable:attrs.contenteditable==='true',
  focus(){doc.activeElement=this}}}
 doc.body=element('body');doc.documentElement=element('html')
 const region=element('div',{'data-ui-region':'viewport'},doc.body),canvas=element('canvas',{},region)
 const sidebar=element('div',{'data-ui-region':'sidebar'},doc.body),foreign=element('canvas',{},sidebar),input=element('input',{},sidebar)
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 args.refImageDialog=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''}))
 args.shapeCageOwner=null
 const materialMesh=structuredClone(originalMesh)
 if(materialBearing)materialMesh.materialSlotInfo={activeIndex:0,slots:[{index:0,link:'DATA',dataMaterialName:'Exact Material',material:{name:'Exact Material',origin:unsupported?'LINKED':'LOCAL'}}]}
 const state=shallowRef({cursorObjectSelectedAvailable:true,objectDeleteEnabled:enabled,materialPreserveEnabled:preserve,revision:7,scene:'Scene',frame:1,mesh:materialMesh,
  objects:[row,cameraRow,survivor],objectSelection:{active:object,selected:[object]},transformPivot:{mode:'MEDIAN_POINT',cursorWorld:[0,0,0]}})
 Object.assign(args,{...context,...deletion,canSelectObject,activeSelected,getKeyboardContext,
  captureObjectContext(input){scopeCalls.push(input);return context.captureObjectContext(input)},
  ref,shallowRef,computed,watch,nextTick,onUnmounted(){},state,mesh:computed(()=>state.value.mesh),
  name:ref(object),display:ref('object'),mode:ref('v'),sel:ref([]),tool:ref('select'),workspace:ref('layout'),
  objectSelection:shallowRef({active:object,selected:[object]}),readOnlyObject:ref(null),numericTransform:shallowRef(null),
  online:ref(true),busy:ref(false),previewing:ref(false),inCamera:ref(false),localTarget:ref(null),pendingFrame:ref(null),
  camera:ref('iso'),projection:ref('persp'),grid:ref(true),VIEWPORT_GRID_UNIT:1,vertexGroupDocumentEpoch:ref(1),menubarValue:ref(''),
  pointerAddMenu:ref({isOpen:()=>false}),host:shallowRef({querySelector:()=>canvas}),globalThis:{document:doc},
  status:ref(''),err:ref(''),auth:'fixture',joinDraft:shallowRef(null),duplicateDraft:shallowRef(null),
  duplicateName:ref(''),duplicateOffsets:ref([]),duplicateLinked:ref(false),originDraft:shallowRef(null),renameDraft:shallowRef(null),renameText:ref(''),
  vp:{hasGrab:()=>flags.grab,isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle},
  api(url,opts){return new Promise((resolve,reject)=>requests.push({url,body:JSON.parse(opts.body),resolve,reject}))},
  edit(...args){commits.push(args);commitOwners.push(api.objectContextRequest.value);return true},
 })
 args.objectPicked=computed(()=>args.objectSelection.value.selected.length===1&&activeSelected(args.objectSelection.value)===args.name.value)
 args.modelLocked=computed(()=>args.objectSelection.value.selected.length>1||!!args.readOnlyObject.value)
 args.writable=computed(()=>args.objectPicked.value&&args.mesh.value?.editable&&!args.busy.value&&args.online.value&&!args.previewing.value&&!args.inCamera.value)
 const owner=effectScope();t.after(()=>owner.stop())
 const exposed=['keyboard','objectContextMenu','objectContextScope','objectContextRequest','cancelObjectContext','openObjectContext','acceptObjectContext',
  'objectDeleteOpen','objectDeleteScope','objectDeleteSession','objectDeleteProof','objectDeleteStage','objectDeleteSequence','openObjectDelete','closeObjectDelete','confirmObjectDelete',
  'pointerMenuConflict','pointerAddModalPresent','pivotOverride','pivotMode','topSnapIntent','topSnapAllowed','updateTopSnap','chooseTopSnap','returnTopSnapFocus']
 const api=owner.run(()=>runAppExtraction(extraction,args,exposed,{auditNames:[
  'objectContextBlocked','objectContextRoutePredicates','captureObjectContextScope','objectContextScope','sameObjectContextIntent','cancelObjectContext','openObjectContext','acceptObjectContext',
  'objectDeleteCompeting','objectDeleteLiveState','objectDeleteScope','canObjectDeleteFromSearch','closeObjectDelete','cancelObjectDeletePreserveProof','returnObjectDeleteFocus','checkObjectDelete','openObjectDelete','launchObjectDeleteFromMenu','confirmObjectDelete','objectDeleteInterrupt',
  'pointerMenuConflict','modePieModalPresent','pointerAddModalPresent','joinPair','canDuplicate','canApplyTransform','canRename','openJoin','openDuplicate','openRename','openOriginToCursor'
 ]}))
 let popup=null,closed=0
 api.objectContextMenu.value={openAt(p){popup=p;flags.ownPortal=true;return true},close(){if(popup)api.cancelObjectContext(popup.request);flags.ownPortal=false;closed++},isOpen:()=>flags.ownPortal}
 function open(extra={}){
  const target=extra.target??canvas;doc.activeElement=extra.activeElement??target
  return api.openObjectContext({type:'contextmenu',button:2,target,clientX:250,clientY:180,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,...extra})
 }
 function choose(kind,req=popup?.request){
  // The compiled component closes its portal and restores exact canvas focus
  // before emitting. Deliberately keep flags.ownPortal until nextTick witness.
  doc.activeElement=canvas
  const result=api.acceptObjectContext(kind,req)
  flags.ownPortal=false
  return result
 }
 function resetDialog(){for(const k of ['joinDialog','duplicateDialog','renameDialog','originDialog'])args[k].value=false}
 function noMutation(){assert.deepEqual(state.value.revision,7);assert.equal(commits.length,0)}
 const proof=q=>({revision:q.body.revision,sequence:q.body.sequence,object,data:'RawTargetMesh',collection:'Collection',count:[4,4,1],remainingObjectCount:2,
  nativeSelection:{active:null,selected:[]},expectedMesh:'Survivor',
  ...(q.url==='/api/preflight-material-preserve-delete'?{proof:String(q.body.sequence).padStart(64,'0'),material:{name:'Exact Material',users:1,realUsers:1,fakeUser:false,disposition:deletion.objectDeletePreservePolicy}}:{})})
 return {...args,...api,flags,requests,commits,commitOwners,scopeCalls,doc,canvas,foreign,input,open,choose,resetDialog,noMutation,proof,options:()=>popup,closed:()=>closed}
}
test('actual App plain main-canvas RMB is read-only, exact allowed routes and genuine existing handlers after close',async t=>{
 const h=runtime(t),scope=h.objectSelection.value
 for(const extra of [{target:h.input},{target:h.foreign},{activeElement:h.input},{button:0},{type:'pointerdown'},{shiftKey:true},{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{repeat:true},{pointerType:'touch'}])
  assert.equal(h.open(extra),false)
 assert.ok(h.open());assert.deepEqual(h.options().scope.routes,['DUPLICATE','DUPLICATE_LINKED','RENAME','GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS','DELETE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(h.options().clientX,250);assert.equal(h.objectSelection.value,scope)
 assert.equal(h.requests.length,0);h.noMutation()
 const key={target:h.canvas,code:'KeyX',key:'x',preventDefault(){this.defaultPrevented=true}}
 h.keyboard(key);assert.equal(key.defaultPrevented,undefined);assert.equal(h.requests.length,0)
 assert.equal(h.openObjectDelete(),false);assert.ok(h.pointerMenuConflict('edge'));assert.ok(h.pointerMenuConflict('subdivide-wire'))
 const intent=h.options().request
 assert.equal(await h.choose('COPY_OBJECTS',intent),false)
 for(const [id,dialog] of [['DUPLICATE','duplicateDialog'],['DUPLICATE_LINKED','duplicateDialog'],['RENAME','renameDialog'],['ORIGIN_CURSOR','originDialog'],['ORIGIN_GEOMETRY','originDialog'],['GEOMETRY_ORIGIN','originDialog'],['ORIGIN_CENTER_OF_MASS','originDialog']]){
  assert.ok(h.open());const req=h.options().request;assert.equal(await h.choose(id,req),true);assert.equal(h[dialog].value,true)
  if(id.startsWith('DUPLICATE')){assert.equal(h.duplicateLinked.value,id==='DUPLICATE_LINKED');assert.deepEqual(h.duplicateOffsets.value,[1,0,0])}
  if(id==='RENAME')assert.equal(h.renameText.value,object)
  if(id.startsWith('ORIGIN_')||id==='GEOMETRY_ORIGIN')assert.deepEqual(h.originDraft.value,{object,revision:7,kind:id==='ORIGIN_CURSOR'?'cursor':id==='GEOMETRY_ORIGIN'?'geometry-origin':id==='ORIGIN_CENTER_OF_MASS'?'surface':id==='ORIGIN_CENTER_OF_VOLUME'?'volume':'geometry'})
  assert.equal(await h.choose(id,req),false);h.resetDialog();h.noMutation()
 }
 h.objectSelection.value={active:object,selected:[object,'Survivor']}
 assert.equal(h.modelLocked.value,true);assert.ok(h.open());assert.deepEqual(h.options().scope.routes,['JOIN','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(await h.choose('JOIN'),true);assert.equal(h.joinDialog.value,true)
 assert.deepEqual(h.joinDraft.value,{object,source:'Survivor',revision:7});h.noMutation()
})
test('actual App Volume origin requires plausible closed-shell counts, then dispatches only its distinct preview',async t=>{
 const h=runtime(t);assert.ok(h.open());assert.ok(!h.options().scope.routes.includes('ORIGIN_CENTER_OF_VOLUME'));h.objectContextMenu.value.close()
 h.state.value={...h.state.value,mesh:{...originalMesh,count:[8,12,6]}}
 assert.ok(h.open());assert.ok(h.options().scope.routes.includes('ORIGIN_CENTER_OF_VOLUME'))
 assert.equal(await h.choose('ORIGIN_CENTER_OF_VOLUME',h.options().request),true)
 assert.equal(h.originDialog.value,true)
 assert.deepEqual(h.originDraft.value,{object,revision:7,kind:'volume'})
 h.noMutation()
})

test('actual App sticky selection/ref/frame/camera/modal ABA, wrong focus and stale choices cannot dispatch',async t=>{
 const h=runtime(t)
 for(const flag of ['objectDeleteOpen','wirePreviewOwner','deleteLoopBusy','edgeMenuRequest','faceMenuRequest','vertexMenuRequest','collapseOpen','outsetOpen','opSearchOpen','primitiveHeightDraft','menubarValue']){
  h[flag].value=true;assert.equal(h.open(),false,flag);h[flag].value=false
  assert.ok(h.open());const req=h.options().request;h[flag].value=true;h[flag].value=false
  assert.equal(h.objectContextRequest.value,null,flag);assert.equal(await h.choose('RENAME',req),false,flag)
 }
 for(const [flag,val] of [['state',{...h.state.value,frame:2}],['state',{...h.state.value}],['workspace','model'],['display','edit'],
  ['camera','front'],['projection','ortho'],['name','Other'],['objectSelection',{...h.objectSelection.value}],
  ['objectSelection',{active:'Survivor',selected:['Survivor']}],['pendingFrame',2],['online',false],['busy',true],['vertexGroupDocumentEpoch',2]]){
  assert.ok(h.open());const req=h.options().request,old=h[flag].value;h[flag].value=val;h[flag].value=old
  assert.equal(h.objectContextRequest.value,null,flag);assert.equal(await h.choose('RENAME',req),false,flag)
 }
 assert.ok(h.open());const stale=h.options().request;h.doc.activeElement=h.input;h.flags.ownPortal=false
 assert.equal(await h.acceptObjectContext('RENAME',stale),false)
 assert.ok(h.open());h.flags.popup=true;assert.equal(await h.choose('RENAME'),false);h.flags.popup=false
 assert.equal(h.requests.length,0);h.noMutation()
})
test('actual App CORE13 menu Delete remains preflight+confirm only, capability disabled and exact own modal exemption',async t=>{
 const off=runtime(t,{enabled:false});assert.ok(off.open());assert.ok(!off.options().scope.routes.includes('DELETE'));assert.equal(await off.choose('DELETE'),false)
 assert.equal(off.requests.length,0);off.noMutation()
 const h=runtime(t);assert.ok(h.open());assert.ok(h.options().scope.routes.includes('DELETE'))
 assert.equal(h.objectDeleteScope.value,null,'own menu blocks direct CORE13 open')
 assert.equal(h.openObjectDelete(),false);assert.equal(h.requests.length,0)
 assert.equal(await h.choose('DELETE'),true);assert.equal(h.objectDeleteOpen.value,true);assert.equal(h.requests.length,1)
 const q=h.requests[0];assert.equal(q.url,'/api/preflight-object-delete')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{mode:'OBJECT',selected:[object]}})
 const scope=h.objectDeleteSession.value;assert.equal(await h.confirmObjectDelete({scope,proof:null,sequence:1}),false);h.noMutation()
 h.closeObjectDelete();q.resolve({object,data:'RawTargetMesh'});await nextTick();assert.equal(h.objectDeleteProof.value,null);h.noMutation()
})
test('actual App no active or unselected active, locked/unsupported object and known native blockers do not become fake operations',async t=>{
 const h=runtime(t)
 h.objectSelection.value={active:null,selected:[]};assert.ok(h.open());assert.deepEqual(h.options().scope.routes,[]);h.objectContextMenu.value.close()
 h.objectSelection.value={active:object,selected:[]};assert.ok(h.open());assert.deepEqual(h.options().scope.routes,[]);h.objectContextMenu.value.close()
 h.objectSelection.value={active:'Camera',selected:['Camera']};assert.equal(h.open(),false)
 h.objectSelection.value={active:object,selected:[object]}
 for(const change of [{modifiers:['MIRROR']},{transformLocks:{position:[true,false,false]}},{count:[0,0,0]}]){
  h.state.value={...h.state.value,mesh:{...originalMesh,...change}};assert.ok(h.open())
  assert.ok(!h.options().scope.routes.includes('DUPLICATE'));assert.ok(!h.options().scope.routes.includes('ORIGIN_CURSOR'));h.objectContextMenu.value.close()
 }
 h.state.value={...h.state.value,mesh:originalMesh,transformPivot:{cursorWorld:[1,0,0]}};assert.ok(h.open())
 assert.ok(!h.options().scope.routes.includes('ORIGIN_CURSOR'));h.objectContextMenu.value.close()
 h.objectSelection.value={active:object,selected:[object,'Survivor','Camera']};assert.ok(h.open());assert.deepEqual(h.options().scope.routes,[]);h.objectContextMenu.value.close()
 assert.equal(h.requests.length,0);h.noMutation()
})
test('real viewport contextmenu callback dispatches object vs edit, preserves modified RMB and modal cooldown',async()=>{
 const source=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8'),start=source.indexOf("canvas.addEventListener('contextmenu',e=>{")
 const end=source.indexOf('},true)',start)+7;assert.ok(start>=0&&end>start)
 function run(display='object',extra={}){
  const calls=[],flags={};let handler
  const canvas={addEventListener(type,fn,capture){assert.equal(type,'contextmenu');assert.equal(capture,true);handler=fn}}
  const deps={canvas,shapeKeyCage:{active:()=>false},lassoPointer:null,lassoRightUntil:0,circle:{isActive:()=>false},tool:'select',rightModalUntil:0,
   performance:{now:()=>100},display,busy:false,moving:false,sceneView:null,localPoint:()=>[7,9],
   handlers:{objectContextMenu:e=>{calls.push(['object',e]);return !extra.refuse},contextMenu:p=>{calls.push(['edit',p]);return true}},
   ...extra.deps}
  new Function(...Object.keys(deps),source.slice(start,end))(...Object.values(deps))
  const event={button:2,clientX:250,clientY:180,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,
   preventDefault(){flags.prevented=true},stopImmediatePropagation(){flags.stopped=true},...extra.event}
  handler(event);return {calls,flags,event}
 }
 const o=run();assert.deepEqual(o.calls,[['object',o.event]]);assert.deepEqual(o.flags,{prevented:true,stopped:true})
 assert.deepEqual(run('edit').calls,[['edit',[7,9]]])
 const cage=run('edit',{deps:{shapeKeyCage:{active:()=>true}}});assert.deepEqual(cage.calls,[]);assert.deepEqual(cage.flags,{prevented:true,stopped:true})
 for(const event of [{shiftKey:true},{ctrlKey:true},{altKey:true},{metaKey:true},{button:0}]){const r=run('object',{event});assert.deepEqual(r.calls,[]);assert.deepEqual(r.flags,{})}
 for(const deps of [{busy:true},{moving:true},{sceneView:{}},{rightModalUntil:101},{lassoPointer:{}},{circle:{isActive:()=>true}},{tool:'loop'}])assert.deepEqual(run('object',{deps}).calls,[])
 assert.deepEqual(run('object',{refuse:true}).flags,{})
})

test('actual shallowRef App scope lazy while closed, but open request observes real identity ABA synchronously',async t=>{
 const h=runtime(t)
 let modifierReads=0
 const old=h.state.value
 const mesh={...old.mesh}
 Object.defineProperty(mesh,'modifiers',{get(){modifierReads++;return []},enumerable:true})
 const changed={...old,mesh}
 // The actual capture function is merely counted, never replaced by a fake.
 // The route-specific modifier getter detects even a scan preceding capture.
 assert.equal(h.scopeCalls.length,0)
 h.state.value=changed;h.objectSelection.value={active:object,selected:[]}
 h.objectSelection.value={active:object,selected:[object]}
 assert.equal(h.scopeCalls.length,0);assert.equal(modifierReads,0)
 assert.ok(h.open());const intent=h.options().request;assert.ok(h.scopeCalls.length>0);assert.ok(modifierReads>0)
 const selected=h.objectSelection.value
 h.objectSelection.value={active:'Survivor',selected:['Survivor']};h.objectSelection.value=selected
 assert.equal(h.objectContextRequest.value,null);assert.equal(await h.choose('RENAME',intent),false)
 const snapshots=h.scopeCalls.length,reads=modifierReads
 h.state.value={...changed,revision:8};h.state.value=changed
 h.objectSelection.value={active:null,selected:[]};h.objectSelection.value=selected
 assert.equal(h.scopeCalls.length,snapshots);assert.equal(modifierReads,reads)
 assert.ok(h.open());const fresh=h.options().request
 h.state.value={...changed,mesh:{...changed.mesh}};h.state.value=changed
 assert.equal(h.objectContextRequest.value,null);assert.equal(await h.choose('RENAME',fresh),false)
 assert.equal(h.requests.length,0);h.noMutation()
})

// Mount both actual SFC templates/scripts against the same actual extracted
// App ownership callbacks. Fake DOM/transport only; no substitute menu
// controller, policy or proof logic. Existing CORE14 App tests exercise the
// full edit/receipt path; this test observes its exact outgoing command.
const sfc=async rel=>{
 const source=await readFile(new URL('../../../'+rel,import.meta.url),'utf8')
 const {parse,compileScript,compileTemplate}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
 const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
 const script=compileScript(descriptor,{id:rel})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,id:rel,filename:rel,compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
 return {script:descriptor.scriptSetup.content.replace(/^import.*$/gm,''),render:new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)}
}
const menuSFC=await sfc('src/modules/ui-object-context/ObjectContextMenu.vue')
const dialogSFC=await sfc('src/modules/core-object-delete/ObjectDeleteDialog.vue')
function mountPolicyRoute(t,h){
 const listeners=new Map(),doc=h.doc
 doc.addEventListener=(kind,fn)=>listeners.set('doc:'+kind,fn)
 doc.removeEventListener=(kind,fn)=>{if(listeners.get('doc:'+kind)===fn)listeners.delete('doc:'+kind)}
 const win={innerWidth:1000,innerHeight:800,addEventListener:(kind,fn)=>listeners.set('win:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('win:'+kind)===fn)listeners.delete('win:'+kind)}}
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
 function node(tag,text=''){return {tag,text,children:[],parent:null,props:{},isConnected:true,
  focus(){doc.activeElement=this},contains(n){return this===n||this.children.some(c=>c.contains(n))},
  get offsetHeight(){return 420},getBoundingClientRect(){return {top:180}},scrollIntoView(){},
  querySelector(sel){const match=/data-object-context-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-object-context-kind']===match?.[1])[0]}}}
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root')
 h.canvas.getBoundingClientRect=()=>({left:90,top:70,right:810,bottom:650})
 doc.querySelector=s=>{
  if(s.includes('[role="dialog"]')&&h.objectDeleteOpen.value)return walk(root,n=>n.tag==='stub-Content')[0]??null
  if(s.includes('[role="menu"]')&&!s.includes(':not(.object-context-popup)'))return walk(body,n=>n.props.role==='menu')[0]??null
  return null
 }
 let menuApi
 const Menu=Vue.defineComponent({emits:['choose','cancel'],render:menuSFC.render,setup(_,ctx){
  const args={...context,visibleViewport,fitPopup,fitMenuPair,computed,nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref,shallowRef,
   defineEmits:()=>ctx.emit,defineExpose:()=>{},window:win,document:doc,ResizeObserver:undefined}
  menuApi=new Function(...Object.keys(args),menuSFC.script+'\nreturn {session,main,origin,layer,active,activeOrigin,position,originPosition,mainStyle,originStyle,subOpen,compact,maskStyle,openAt,close,choose,chooseOrigin,selectMain,keys,outside,enabled,rows,isOpen,objectContextOriginRows,originEnabled,closeOrigin,submenu,subRows,subTitle,subAllowed,childEnabled,childTitle,chooseChild,chooseSnap,snapEnabled,closeSubmenu}')(...Object.values(args))
  h.objectContextMenu.value=menuApi
  return menuApi
 }})
 const Dialog=Vue.defineComponent({props:['open','session','preflight','sequence','stage'],emits:['update:open','confirm','return-focus'],render:dialogSFC.render,
  setup(p,ctx){const args={...deletion,computed,shallowRef,nextTick,defineProps:()=>p,defineEmits:()=>ctx.emit}
   return {...args,...new Function(...Object.keys(args),dialogSFC.script+'\nreturn {valid,preserve,apply,applyPreserve,focusCancel,cancelButton,emit}')(...Object.values(args))}}})
 const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:s=>s==='body'?body:null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}})
 const app=renderer.createApp({setup:()=>()=>[
  Vue.h(Menu,{onChoose:(kind,intent)=>void h.acceptObjectContext(kind,intent),onCancel:h.cancelObjectContext}),
  Vue.h(Dialog,{open:h.objectDeleteOpen.value,session:h.objectDeleteSession.value,preflight:h.objectDeleteProof.value,
   sequence:h.objectDeleteSequence.value,stage:h.objectDeleteStage.value,onConfirm:x=>void h.confirmObjectDelete(x),
   'onUpdate:open':v=>{if(!v)h.closeObjectDelete()}})
 ]})
 // Reka's actual browser focus/portal is separately tested physically; stub
 // its host wrappers only. Actual application policy buttons remain mounted.
 app.component('DialogRoot',Vue.defineComponent({props:['open'],setup(p,{slots}){return ()=>p.open?Vue.h('stub-Root',slots.default?.()):null}}))
 for(const n of ['Portal','Overlay','Content','Title','Description','Close'])app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root);t.after(()=>app.unmount())
 const flush=async()=>{for(let i=0;i<8;i++)await nextTick()}
 const menuRow=kind=>walk(body,n=>n.props['data-object-context-kind']===kind)[0]
 const preserveButton=()=>walk(root,n=>n.tag==='button'&&text(n)==='删除对象并保留材质（Fake User）')[0]
 const submit=()=>walk(root,n=>n.tag==='form')[0].props.onSubmit({preventDefault(){}})
 return {flush,menuRow,preserveButton,submit,root,text,menu:()=>menuApi}
}

test('mounted UI21 menu → CORE14 distinct dialog: generic submit is inert; pending/ready ABA cancels exact old token only; new proof and explicit click send once',async t=>{
 const h=runtime(t,{preserve:true}),mounted=mountPolicyRoute(t,h)
 async function chooseDelete(){
  assert.ok(h.open());await mounted.flush()
  assert.equal(h.objectDeleteScope.value,null,'UI21 owner blocks direct deletion even with material capability')
  assert.equal(h.openObjectDelete(),false)
  const row=mounted.menuRow('DELETE');assert.equal(row.props.disabled,false);row.props.onClick()
  await mounted.flush()
  assert.equal(h.objectContextRequest.value,null);assert.equal(mounted.menu().isOpen(),false)
  assert.equal(h.objectDeleteOpen.value,true)
  const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-material-preserve-delete')
  assert.deepEqual(q.body.selection,{mode:'OBJECT',selected:[object]})
  assert.equal(mounted.preserveButton().props.disabled,true);return q
 }
 const first=await chooseDelete(),oldScope=h.objectDeleteSession.value
 assert.equal(h.open(),false,'pending material dialog blocks RMB')
 h.workspace.value='model';h.workspace.value='layout';await mounted.flush()
 assert.equal(h.objectDeleteOpen.value,false);assert.equal(h.requests.length,1)
 assert.ok(h.open());await mounted.flush();const freshMenu=h.objectContextRequest.value
 first.resolve(h.proof(first));await mounted.flush()
 const late=h.requests.at(-1);assert.equal(late.url,'/api/cancel-material-preserve-delete')
 assert.deepEqual(late.body,{object,revision:7,sequence:first.body.sequence,proof:h.proof(first).proof})
 assert.equal(h.objectContextRequest.value,freshMenu);assert.equal(mounted.menu().isOpen(),true)
 mounted.menuRow('DELETE').props.onClick();await mounted.flush()
 const second=h.requests.at(-1);assert.notEqual(second,first);assert.equal(second.url,'/api/preflight-material-preserve-delete')
 second.resolve(h.proof(second));await mounted.flush()
 late.resolve({cancelled:false});await mounted.flush()
 assert.ok(h.objectDeleteProof.value);assert.equal(h.objectDeleteProof.value.proof,h.proof(second).proof)
 assert.equal(h.open(),false,'ready material dialog blocks RMB')
 assert.match(mounted.text(mounted.root),/原生独占材质：Exact Material/)
 assert.equal(mounted.preserveButton().props.type,'button');assert.equal(mounted.preserveButton().props.disabled,false)
 mounted.submit();assert.equal(h.commits.length,0)
 assert.equal(await h.confirmObjectDelete({scope:oldScope,proof:h.proof(first),sequence:first.body.sequence,choice:deletion.objectDeletePreservePolicy}),false)
 const secondScope=h.objectDeleteSession.value
 // Simulate a real scope ABA, not a fabricated menu open during the dialog.
 h.objectSelection.value={active:'Survivor',selected:['Survivor']};h.objectSelection.value={active:object,selected:[object]}
 await mounted.flush();assert.equal(h.objectDeleteOpen.value,false)
 const retired=h.requests.at(-1);assert.equal(retired.url,'/api/cancel-material-preserve-delete')
 assert.deepEqual(retired.body,{object,revision:7,sequence:second.body.sequence,proof:h.proof(second).proof})
 const third=await chooseDelete();third.resolve(h.proof(third));await mounted.flush()
 retired.resolve({cancelled:true});await mounted.flush()
 assert.equal(h.objectDeleteProof.value.proof,h.proof(third).proof)
 assert.equal(await h.confirmObjectDelete({scope:secondScope,proof:h.proof(second),sequence:second.body.sequence,choice:deletion.objectDeletePreservePolicy}),false)
 const button=mounted.preserveButton();assert.equal(button.props.disabled,false)
 button.props.onClick();button.props.onClick();await mounted.flush()
 assert.equal(h.commits.length,1);assert.equal(h.commits[0][0],'delete_mesh_object_preserve_material');assert.equal(h.commits[0][2],object)
 assert.deepEqual(h.commits[0][1],{mode:'OBJECT',selected:[object],confirm:true,material:'Exact Material',
  materialDisposition:deletion.objectDeletePreservePolicy,sequence:third.body.sequence,proof:h.proof(third).proof})
 assert.equal(h.objectDeleteOpen.value,false);assert.equal(h.objectContextRequest.value,null)
})

test('UI21 generic Delete on material-bearing object keeps default-off ordinary refusal; opted-in unsupported material never falls back',async t=>{
 const off=runtime(t,{preserve:false,materialBearing:true})
 assert.ok(off.open());assert.ok(off.options().scope.routes.includes('DELETE'));assert.equal(await off.choose('DELETE'),true)
 const q=off.requests[0];assert.equal(q.url,'/api/preflight-object-delete');assert.equal(off.objectDeleteSession.value.material,null)
 q.reject(Error('首版拒绝带材质槽的目标'));await nextTick();assert.equal(off.objectDeleteProof.value,null);off.closeObjectDelete();off.noMutation()
 const unsupported=runtime(t,{preserve:true,unsupported:true})
 assert.ok(unsupported.open());assert.ok(!unsupported.options().scope.routes.includes('DELETE'))
 assert.equal(await unsupported.choose('DELETE'),false);assert.equal(unsupported.requests.length,0);unsupported.noMutation()
 const enabled=runtime(t,{preserve:true})
 assert.ok(enabled.open());assert.equal(await enabled.choose('DELETE'),true)
 const refused=enabled.requests[0];assert.equal(refused.url,'/api/preflight-material-preserve-delete')
 refused.reject(Error('不支持原生材质来源信息'));await nextTick()
 assert.equal(enabled.objectDeleteProof.value,null);assert.equal(enabled.requests.length,1);enabled.closeObjectDelete();enabled.noMutation()
})

test('UI22 actual App native Snap children dispatch distinct selected/active cursor actions with exact one or multiple selected names after owner release',async t=>{
 const h=runtime(t),selected=h.objectSelection.value
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 for(const id of ['SNAP','SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID']){
  assert.equal(await h.choose(id),false,id);assert.equal(h.commits.length,0);assert.ok(h.open())
 }
 const one=h.options().request;assert.equal(await h.choose('SNAP_CURSOR_SELECTED',one),true)
 assert.deepEqual(h.commits,[['cursor_to_objects_selected',{objects:[object]}]])
 assert.equal(h.commitOwners[0],null);assert.equal(h.objectSelection.value,selected)
 assert.equal(await h.choose('SNAP_CURSOR_SELECTED',one),false);assert.equal(h.commits.length,1)
 h.objectSelection.value={active:object,selected:['Survivor',object]};const two=h.objectSelection.value
 assert.equal(h.modelLocked.value,true);assert.ok(h.open())
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(await h.choose('SNAP_CURSOR_ACTIVE'),true)
 assert.deepEqual(h.commits.at(-1),['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:['Survivor',object]}])
 assert.equal(h.objectSelection.value,two)
 assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_SELECTED'),true)
 assert.deepEqual(h.commits.at(-1),['cursor_to_objects_selected',{objects:['Survivor',object]}])
 assert.deepEqual(h.commitOwners,[null,null,null]);assert.equal(h.requests.length,0)
})
test('UI22 uses explicit native pivot despite browser fallback, active route remains strict',async t=>{
 const h=runtime(t),s=h.state.value
 for(const mode of ['UNKNOWN',undefined,null]){
  h.state.value={...s,transformPivot:{...s.transformPivot,mode}}
  h.pivotOverride.value='MEDIAN_POINT';assert.equal(h.pivotMode.value,'MEDIAN_POINT')
  assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_ACTIVE'])
  assert.equal(await h.choose('SNAP_CURSOR_SELECTED'),false)
 }
 for(const mode of ['BOUNDING_BOX_CENTER','CURSOR','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS']){
  h.state.value={...s,transformPivot:{...s.transformPivot,mode}}
  assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE']);h.objectContextMenu.value.close()
 }
 h.state.value={...s,cursorObjectSelectedAvailable:false};assert.ok(h.open())
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_ACTIVE']);h.objectContextMenu.value.close()
 h.state.value={...s,transformPivot:{cursorWorld:[NaN,0,0],mode:'MEDIAN_POINT'}}
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),[]);h.objectContextMenu.value.close()
 h.state.value={...s,transformPivot:{cursorWorld:[0,0,0],mode:'MEDIAN_POINT'}}
 const selected=h.objectSelection.value
 for(const rows of [[{...row,hidden:true},cameraRow,survivor],[{...row,hidden:undefined},cameraRow,survivor],
  [{...row,viewportHidden:undefined},cameraRow,survivor],[{...row,viewportGloballyHidden:true},cameraRow,survivor],
  [{...row,selectableInView:undefined},cameraRow,survivor],[{...row,editable:false},cameraRow,survivor]]){
  h.state.value={...s,objects:rows};assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),[]);h.objectContextMenu.value.close()
 }
 h.state.value=s
 for(const selection of [{active:null,selected:[object]},{active:object,selected:['Survivor']},{active:object,selected:[object,'Camera']}]){
  h.objectSelection.value=selection;assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),selection.selected.includes('Camera')?[]:['SNAP_CURSOR_SELECTED']);h.objectContextMenu.value.close()
 }
 const many=Array.from({length:64},(_,i)=>({...row,name:'Other'+i}))
 h.state.value={...s,objects:[row,...many]};h.objectSelection.value={active:object,selected:[object,...many.map(x=>x.name)]}
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),[]);h.objectContextMenu.value.close()
 h.objectSelection.value={active:object,selected:[object,...many.slice(0,63).map(x=>x.name)]}
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE']);h.objectContextMenu.value.close()
 h.objectSelection.value=selected;h.state.value=s;assert.equal(h.commits.length,0);assert.equal(h.requests.length,0)
})
test('UI22 late choose, true shallowRef ABA and in-place stale native pivot cannot dispatch a cursor write',async t=>{
 const h=runtime(t),old=h.state.value,selection=h.objectSelection.value
 assert.ok(h.open());const req=h.options().request
 const pending=h.choose('SNAP_CURSOR_SELECTED',req)
 h.state.value={...old,transformPivot:{...old.transformPivot,mode:'CURSOR'}};h.state.value=old
 assert.equal(h.objectContextRequest.value,null);assert.equal(await pending,false)
 assert.ok(h.open());const second=h.options().request
 h.objectSelection.value={active:object,selected:[object,'Survivor']};h.objectSelection.value=selection
 assert.equal(await h.choose('SNAP_CURSOR_ACTIVE',second),false)
 assert.ok(h.open());const stale=h.options().request;old.transformPivot.mode='CURSOR'
 // Real shallowRef doesn't publish an in-place nested mutation. Call-time
 // fresh capture must still reject the previous selected-pivot intent.
 assert.equal(h.objectContextRequest.value,stale)
 assert.equal(await h.choose('SNAP_CURSOR_SELECTED',stale),false)
 // Re-opening with the same shallow object but changed nested raw pivot
 // must offer both supported actions, not close itself from a stale computed cache.
 assert.ok(h.open());assert.ok(h.objectContextRequest.value)
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE']);h.objectContextMenu.value.close()
 old.transformPivot.mode='MEDIAN_POINT'
 assert.ok(h.open());const stale2=h.options().request
 h.flags.popup=true;assert.equal(await h.choose('SNAP_CURSOR_ACTIVE',stale2),false);h.flags.popup=false
 assert.equal(h.requests.length,0);h.noMutation()
})

test('mounted UI22 Snap + CORE14 default-on share modal ownership: late preserve cancel cannot cancel fresh Snap; stale Snap cannot overwrite current preserve',async t=>{
 const h=runtime(t,{preserve:true}),mounted=mountPolicyRoute(t,h)
 async function requestDelete(){
  assert.ok(h.open());await mounted.flush()
  assert.equal(h.openObjectDelete(),false,'RMB menu owns the scope')
  mounted.menuRow('DELETE').props.onClick();await mounted.flush()
  assert.ok(h.objectDeleteOpen.value);assert.equal(h.objectContextRequest.value,null)
  const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-material-preserve-delete');return q
 }
 const pending=await requestDelete(),preflightScope=h.objectDeleteSession.value
 assert.equal(h.open(),false,'pending CORE14 dialog blocks competing Snap popup')
 h.workspace.value='model';h.workspace.value='layout';await mounted.flush()
 assert.equal(h.objectDeleteOpen.value,false)
 assert.ok(h.open());await mounted.flush()
 const snapIntent=h.objectContextRequest.value
 const parent=mounted.menuRow('SNAP');assert.equal(parent.props.disabled,false);parent.props.onClick();await mounted.flush()
 assert.equal(h.commits.length,0,'opening native parent cannot write')
 assert.equal(mounted.menu().submenu.value,'SNAP')
 assert.equal(mounted.menuRow('SNAP_CURSOR_SELECTED').props.disabled,false)
 pending.resolve(h.proof(pending));await mounted.flush()
 const late=h.requests.at(-1);assert.equal(late.url,'/api/cancel-material-preserve-delete')
 assert.deepEqual(late.body,{object,revision:7,sequence:pending.body.sequence,proof:h.proof(pending).proof})
 assert.equal(h.objectContextRequest.value,snapIntent)
 assert.equal(mounted.menu().submenu.value,'SNAP')
 mounted.menuRow('SNAP_CURSOR_SELECTED').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits,[['cursor_to_objects_selected',{objects:[object]}]])
 assert.deepEqual(h.commitOwners,[null]);assert.equal(h.objectContextRequest.value,null)
 assert.equal(await h.confirmObjectDelete({scope:preflightScope,proof:h.proof(pending),sequence:pending.body.sequence,choice:deletion.objectDeletePreservePolicy}),false)
 late.resolve({cancelled:false});await mounted.flush()
 const fresh=await requestDelete();fresh.resolve(h.proof(fresh));await mounted.flush()
 assert.ok(h.objectDeleteProof.value);assert.equal(h.open(),false,'ready CORE14 dialog blocks competing Snap popup')
 assert.equal(await h.acceptObjectContext('SNAP_CURSOR_ACTIVE',snapIntent),false)
 assert.equal(h.commits.length,1);assert.equal(h.objectDeleteProof.value.proof,h.proof(fresh).proof)
 h.closeObjectDelete();await mounted.flush()
 const cancelled=h.requests.at(-1);assert.deepEqual(cancelled.body,{object,revision:7,sequence:fresh.body.sequence,proof:h.proof(fresh).proof})
 // A new native bounding-box pivot keeps both cursor actions available, independent
 // of the browser fallback. The previous menu and material proof stay stale.
 h.state.value={...h.state.value,transformPivot:{...h.state.value.transformPivot,mode:'BOUNDING_BOX_CENTER'}}
 h.pivotOverride.value='MEDIAN_POINT';assert.ok(h.open());await mounted.flush()
 mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_CURSOR_SELECTED').props.disabled,false)
 assert.equal(mounted.menuRow('SNAP_CURSOR_ACTIVE').props.disabled,false)
 cancelled.resolve({cancelled:true});await mounted.flush()
 assert.ok(mounted.menu().isOpen());assert.equal(mounted.menu().submenu.value,'SNAP')
 mounted.menuRow('SNAP_CURSOR_ACTIVE').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits[1],['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:[object]}])
 assert.deepEqual(h.commitOwners,[null,null])
 assert.equal(h.requests.filter(x=>x.url==='/api/preflight-material-preserve-delete').length,2)
 assert.equal(h.commits.some(x=>x[0].includes('delete')),false)
})

test('top Object Snap uses the same scoped commands; stale or unsupported choices never write',t=>{
 const h=runtime(t)
 h.menubarValue.value='object';h.updateTopSnap(true)
 assert.deepEqual(h.topSnapAllowed.value,['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(h.chooseTopSnap('SNAP_CURSOR_GRID'),false);h.noMutation()
 h.updateTopSnap(true);h.objectSelection.value={active:object,selected:[object,'Survivor']}
 assert.equal(h.topSnapIntent.value,null);assert.equal(h.chooseTopSnap('SNAP_CURSOR_SELECTED'),false);h.noMutation()
 h.updateTopSnap(true);assert.equal(h.chooseTopSnap('SNAP_CURSOR_SELECTED'),true)
 assert.deepEqual(h.commits,[['cursor_to_objects_selected',{objects:[object,'Survivor']}]]);assert.equal(h.menubarValue.value,'')
 let prevented=false;h.returnTopSnapFocus({preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.equal(h.doc.activeElement,h.canvas)
 h.state.value={...h.state.value,transformPivot:{...h.state.value.transformPivot,mode:'BOUNDING_BOX_CENTER'}}
 h.menubarValue.value='object';h.updateTopSnap(true)
 assert.deepEqual(h.topSnapAllowed.value,['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE']);assert.equal(h.chooseTopSnap('SNAP_CURSOR_ACTIVE'),true)
 assert.deepEqual(h.commits.at(-1),['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:[object,'Survivor']}])
})

test('Selection to Active exact verified two-object scope uses one new native op from RMB and top Snap',async t=>{
 const h=runtime(t)
 h.state.value={...h.state.value,objects:h.state.value.objects.map(o=>({...o,snapToActiveEligible:o.kind==='MESH'}))}
 h.objectSelection.value={selected:[object,'Survivor'],active:object}
 assert.ok(h.open())
 assert.ok(context.objectContextSnapAllowed(h.options().scope).includes('SNAP_SELECTION_ACTIVE'))
 assert.equal(await h.choose('SNAP_SELECTION_ACTIVE'),true)
 assert.deepEqual(h.commits,[['objects_to_active',{objects:[object,'Survivor'],active:object}]])
 h.menubarValue.value='object'
 h.updateTopSnap(true)
 assert.ok(h.topSnapAllowed.value.includes('SNAP_SELECTION_ACTIVE'))
 assert.equal(h.chooseTopSnap('SNAP_SELECTION_ACTIVE'),true)
 assert.deepEqual(h.commits.at(-1),['objects_to_active',{objects:[object,'Survivor'],active:object}])
 h.menubarValue.value='object';h.updateTopSnap(true)
 h.state.value={...h.state.value,objects:h.state.value.objects.map(o=>o.name==='Survivor'?{...o,snapToActiveEligible:false}:o)}
 assert.equal(h.chooseTopSnap('SNAP_SELECTION_ACTIVE'),false)
 assert.equal(h.commits.length,2)
})

test('Selection to Cursor uses a separate no-offset native op, same single-object scope from RMB/top',async t=>{
 const h=runtime(t)
 h.state.value={...h.state.value,objects:h.state.value.objects.map(o=>({...o,snapToActiveEligible:o.kind==='MESH'}))}
 assert.ok(h.open())
 assert.ok(context.objectContextSnapAllowed(h.options().scope).includes('SNAP_SELECTION_CURSOR'))
 assert.ok(context.objectContextSnapAllowed(h.options().scope).includes('SNAP_SELECTION_CURSOR_OFFSET'))
 assert.equal(await h.choose('SNAP_SELECTION_CURSOR'),true)
 assert.deepEqual(h.commits,[['objects_to_cursor_individual',{objects:[object],active:object}]])
 h.menubarValue.value='object';h.updateTopSnap(true)
 assert.ok(h.topSnapAllowed.value.includes('SNAP_SELECTION_CURSOR'))
 assert.equal(h.chooseTopSnap('SNAP_SELECTION_CURSOR'),true)
 assert.deepEqual(h.commits.at(-1),['objects_to_cursor_individual',{objects:[object],active:object}])
 assert.equal(h.commits.length,2)
})

test('native world-origin reset is distinct from cursor_place and works without selected objects only when metadata is true',async t=>{
 const h=runtime(t)
 h.state.value={...h.state.value,cursorOriginSnapAvailable:true}
 h.objectSelection.value={active:null,selected:[]}
 assert.ok(h.open())
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_ORIGIN'])
 assert.equal(await h.choose('SNAP_CURSOR_ORIGIN'),true)
 assert.deepEqual(h.commits,[['cursor_to_world_origin',{}]])
 assert.equal(h.commitOwners[0],null)
 h.state.value={...h.state.value,cursorOriginSnapAvailable:false}
 assert.ok(h.open())
 assert.equal(await h.choose('SNAP_CURSOR_ORIGIN'),false)
 assert.equal(h.commits.length,1)
})

test('native Keep Offset dispatches distinct command with actual selected active and raw pivot eligibility',async t=>{
 const h=runtime(t)
 h.state.value={...h.state.value,transformPivot:{...h.state.value.transformPivot,mode:'ACTIVE_ELEMENT'},
  objects:h.state.value.objects.map(o=>({...o,snapToActiveEligible:o.kind==='MESH'}))}
 h.objectSelection.value={selected:[object,'Survivor'],active:object}
 assert.ok(h.open())
 assert.ok(context.objectContextSnapAllowed(h.options().scope).includes('SNAP_SELECTION_CURSOR_OFFSET'))
 assert.equal(await h.choose('SNAP_SELECTION_CURSOR_OFFSET'),true)
 assert.deepEqual(h.commits,[['objects_to_cursor_keep_offset',{objects:[object,'Survivor'],active:object}]])
 h.menubarValue.value='object';h.updateTopSnap(true)
 assert.ok(h.topSnapAllowed.value.includes('SNAP_SELECTION_CURSOR_OFFSET'))
 assert.equal(h.chooseTopSnap('SNAP_SELECTION_CURSOR_OFFSET'),true)
 assert.equal(h.commits.length,2)
 h.state.value={...h.state.value,cursorObjectSelectedAvailable:false}
 h.menubarValue.value='object';h.updateTopSnap(true)
 assert.ok(!h.topSnapAllowed.value.includes('SNAP_SELECTION_CURSOR_OFFSET'))
 assert.equal(h.chooseTopSnap('SNAP_SELECTION_CURSOR_OFFSET'),false)
 assert.equal(h.commits.length,2)
})

test('native one-unit Cursor to Grid requires perspective and visible matching grid; no selection needed',async t=>{
 const h=runtime(t),original=h.state.value
 h.state.value={...original,cursorGridSnapStep:1,transformPivot:{...original.transformPivot,cursorWorld:[.49,-1.5,.49]}}
 h.objectSelection.value={active:null,selected:[]}
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_GRID'])
 assert.equal(await h.choose('SNAP_CURSOR_GRID'),true)
 assert.deepEqual(h.commits,[['cursor_to_grid',{}]])
 h.projection.value='ortho';assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_GRID'),false)
 h.projection.value='persp';h.grid.value=false;assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_GRID'),false)
 h.grid.value=true;h.state.value={...h.state.value,cursorGridSnapStep:2};assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_GRID'),false)
 h.state.value={...original,cursorGridSnapStep:1,transformPivot:{...original.transformPivot,cursorWorld:[0,-1,0]}}
 assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_GRID'),false)
 assert.equal(h.commits.length,1)
})

test('native Selection to Grid exact per-object proof and shared visible perspective unit; cursor may already be integer',async t=>{
 const h=runtime(t),original=h.state.value
 h.state.value={...original,cursorGridSnapStep:1,objects:original.objects.map(o=>({...o,snapToActiveEligible:o.kind==='MESH',gridSnapNeedsMove:o.name===object}))}
 h.objectSelection.value={active:object,selected:[object,'Survivor']}
 assert.ok(h.open());assert.ok(context.objectContextSnapAllowed(h.options().scope).includes('SNAP_SELECTION_GRID'))
 assert.equal(await h.choose('SNAP_SELECTION_GRID'),true)
 assert.deepEqual(h.commits,[['objects_to_grid',{objects:[object,'Survivor'],active:object}]])
 h.projection.value='ortho';assert.ok(h.open());assert.equal(await h.choose('SNAP_SELECTION_GRID'),false)
 h.projection.value='persp';h.grid.value=false;assert.ok(h.open());assert.equal(await h.choose('SNAP_SELECTION_GRID'),false)
 h.grid.value=true;h.state.value={...h.state.value,objects:h.state.value.objects.map(o=>({...o,gridSnapNeedsMove:false}))}
 assert.ok(h.open());assert.equal(await h.choose('SNAP_SELECTION_GRID'),false)
 assert.equal(h.commits.length,1)
})
