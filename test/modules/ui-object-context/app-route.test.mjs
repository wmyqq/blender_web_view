import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import * as context from '../../../src/modules/ui-object-context/object-context.mjs'
import * as deletion from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
import * as keepOffset from '../../../src/modules/snap-keep-offset/keep-offset-ui.mjs'
import * as individualSnap from '../../../src/modules/snap-individual/individual-snap-ui.mjs'
import {fixture as geometryFixture,fixtureState as geometryFixtureState} from '../geometry-origin/synthetic-ui-fixture.mjs'
import {fixture as autoFixture,fixtureState as autoFixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
import * as stockAngle from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-ui.mjs'
import {autoSmoothAngleWitness,autoSmoothVersion,autoSmoothBuildHash} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import * as autoSmooth from '../../../src/modules/core-21-auto-smooth/auto-smooth-ui.mjs'
import {plan as originFixture,state as originFixtureState} from '../core-23-origin-to-geometry/synthetic-ui-fixture.mjs'
import * as originToGeometry from '../../../src/modules/core-23-origin-to-geometry/origin-to-geometry-ui.mjs'
import {plan as surfaceFixture,state as surfaceFixtureState} from '../core-24-origin-to-surface/synthetic-ui-fixture.mjs'
import * as originToSurface from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-ui.mjs'
import {createOriginToVolumeUiDraft} from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-ui-draft.mjs'
import {originToVolumeUiAdapter} from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
import {plan as volumeFixture,state as volumeFixtureState} from '../core-25-origin-to-volume/volume-ui-fixture.mjs'
import * as volumePortal from '../../../src/modules/core-25-origin-to-volume/volume-portal-guard.mjs'
import * as geometryOrigin from '../../../src/modules/geometry-origin/geometry-origin-ui.mjs'
import * as activeSnap from '../../../src/modules/snap-to-active/active-snap-ui.mjs'
import {fixture as activeFixture,fixtureState as activeFixtureState} from '../snap-to-active/synthetic-ui-fixture.mjs'
import {fixture,fixtureState} from '../snap-individual/synthetic-ui-fixture.mjs'
import * as objectShade from '../../../src/modules/core-16/object-shading-ui.mjs'
import {activeSelected} from '../../../src/object-selection.js'
import {canSelectObject} from '../../../src/outliner-range.js'
import {visibleViewport,fitPopup,fitMenuPair} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {ref,shallowRef,computed,watch,effectScope,nextTick}=Vue
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','launchOperator','executingSearch','objectDeleteOpen','objectContextRequest','objectKeepOffsetOwner','objectIndividualSnapOwner','objectActiveSnapOwner','geometryOriginOwner','originToGeometryOwner','originToSurfaceOwner','originToVolumeOwner','autoSmoothOwner','stockAngleOwner','nativeObjectSnapMode','pointerAddModalPresent','pointerMenuConflict','modePieModalPresent',
 'joinPair','canDuplicate','canApplyTransform','canRename','openJoin','openDuplicate','openRename','openOriginToCursor','cursorWorld','canPlaceCursor','pivotOverride','nativePivot','pivotMode']
const selected=appDeclarations(app,names).nodes
const core=appRange(app,app.source.indexOf('// CORE13 explicit object-delete confirmation'),app.source.indexOf('// Lasso is a one-shot browser-only selection.'))
const block=appRange(app,app.source.indexOf('// UI21: source-aligned Object context menu'),app.source.length)
const nodes=app.body.filter(n=>selected.includes(n)||core.nodes.includes(n)||block.nodes.includes(n))
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
const closedRefs=`wirePreviewOwner deleteLoopBusy faceMenuRequest edgeMenuRequest collapseOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvPinOpen uvResetOpen uvUnwrapOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest mergeMenuRequest addDialog deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog vertexMenuRequest`.split(' ')
const object='Target',row={name:object,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 renderHidden:false,selectableInView:true,count:[4,4,1],editable:true}
const survivor={...row,name:'Survivor'},cameraRow={...row,name:'Camera',kind:'CAMERA',count:null,editable:false}
const originalMesh={name:object,editable:true,objectHidden:false,count:[4,4,1],modifiers:[],
 transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
 matrix:[1,0,0,1,0,1,0,0,0,0,1,0,0,0,0,1],rotation:[0,0,0],scale:[1,1,1],
 vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[0,3]],faces:[[0,1,2,3]]}
function runtime(t,{enabled=true,preserve=false,materialBearing=preserve,unsupported=false,shadeCount=null,shadeCapability=shadeCount!==null,shadeBlock=null,shadeFaces=2}={}){
 const requests=[],commits=[],commitOwners=[],scopeCalls=[],flags={grab:false,lasso:false,circle:false,popup:false,ownPortal:false,geometryPortal:false,originToGeometryPortal:false,originToSurfacePortal:false,autoSmoothPortal:false,stockAnglePortal:false}
 const listeners=new Map(),windowListeners=new Map(),volumeRecords=[]
 const doc={activeElement:null,addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:(k,fn)=>{if(listeners.get(k)===fn)listeners.delete(k)},
  querySelector:selector=>flags.stockAnglePortal&&selector.startsWith('[role="dialog"][data-state="open"].stock-angle-dialog')?stockAnglePortal:
   flags.stockAnglePortal&&selector.includes('[role="dialog"]')&&!selector.includes(':not(.stock-angle-dialog[')?stockAnglePortal:
   flags.autoSmoothPortal&&selector.startsWith('[role="dialog"][data-state="open"].auto-smooth-dialog')?autoSmoothPortal:
   flags.autoSmoothPortal&&selector.includes('[role="dialog"]')&&!selector.includes(':not(.auto-smooth-dialog[')?autoSmoothPortal:
   flags.geometryPortal&&selector.startsWith('[role="dialog"][data-state="open"].geometry-origin-dialog')?geometryPortal:
   flags.geometryPortal&&selector.includes('[role="dialog"]')&&!selector.includes(':not(.geometry-origin-dialog[')?geometryPortal:
   flags.popup&&selector.includes('[role="dialog"]')||
   flags.ownPortal&&selector.includes('[role="menu"]')&&!selector.includes(':not(.object-context-popup)')?{}:null}
 function element(tag,attrs={},parentNode=null){return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,isConnected:true,
  getAttribute:k=>attrs[k]??null,matches:sel=>sel===tag,closest:()=>null,isContentEditable:attrs.contenteditable==='true',
  focus(){doc.activeElement=this}}}
 doc.body=element('body');doc.documentElement=element('html');doc.defaultView={MutationObserver:class{constructor(fn){this.fn=fn;this.records=[];volumeRecords.push(this)}observe(){}takeRecords(){return this.records.splice(0)}disconnect(){this.closed=true}}}
 const region=element('div',{'data-ui-region':'viewport'},doc.body),canvas=element('canvas',{},region)
 const sidebar=element('div',{'data-ui-region':'sidebar'},doc.body),foreign=element('canvas',{},sidebar),input=element('input',{},sidebar)
 const geometryPortal=element('div',{},doc.body),geometryButton=element('button',{},geometryPortal)
 geometryPortal.contains=target=>target===geometryPortal||target===geometryButton
 const autoSmoothPortal=element('div',{},doc.body),autoSmoothButton=element('button',{},autoSmoothPortal)
 autoSmoothPortal.contains=target=>target===autoSmoothPortal||target===autoSmoothButton
 const originToGeometryPortal=element('div',{},doc.body),originToGeometryButton=element('button',{},originToGeometryPortal)
 originToGeometryPortal.contains=target=>target===originToGeometryPortal||target===originToGeometryButton
 const originToSurfacePortal=element('div',{},doc.body),originToSurfaceButton=element('button',{},originToSurfacePortal)
 const originToSurfaceCancel=element('button',{},originToSurfacePortal)
 originToSurfaceButton.disabled=false;originToSurfaceCancel.disabled=false
 originToSurfacePortal.contains=target=>target===originToSurfacePortal||target===originToSurfaceButton||target===originToSurfaceCancel
 originToSurfacePortal.querySelectorAll=q=>q==='button.origin-to-surface-confirm'?[originToSurfaceButton]:q==='button.origin-to-surface-close'?[originToSurfaceCancel]:[]
 const originToVolumePortal=element('div',{},doc.body),originToVolumeButton=element('button',{},originToVolumePortal),originToVolumeCancel=element('button',{},originToVolumePortal)
 originToVolumeButton.disabled=false;originToVolumeCancel.disabled=false
 originToVolumePortal.contains=target=>[originToVolumePortal,originToVolumeButton,originToVolumeCancel].includes(target)
 originToVolumePortal.querySelectorAll=q=>q==='button.origin-to-volume-confirm'?[originToVolumeButton]:q==='button.origin-to-volume-close'?[originToVolumeCancel]:[]
 doc.querySelectorAll=selector=>selector.includes('.origin-to-volume-dialog')?(flags.originToVolumePortal?[originToVolumePortal]:[]):selector.includes('.origin-to-surface-dialog')?(flags.originToSurfacePortal?[originToSurfacePortal]:[]):
  selector.includes('.origin-to-geometry-dialog')?(flags.originToGeometryPortal?[originToGeometryPortal]:[]):
   [...(flags.originToGeometryPortal?[originToGeometryPortal]:[]),...(flags.originToSurfacePortal?[originToSurfacePortal]:[]),...(flags.originToVolumePortal?[originToVolumePortal]:[])]
 const stockAnglePortal=element('div',{},doc.body),stockAngleApply=element('button',{},stockAnglePortal),stockAngleEntry=element('button',{},sidebar)
 stockAnglePortal.contains=target=>target===stockAnglePortal||target===stockAngleApply
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 args.beautifyOwner=ref(null);args.beautifyEntry=null // new independent draft default off
 const materialMesh=structuredClone(originalMesh)
 if(materialBearing)materialMesh.materialSlotInfo={activeIndex:0,slots:[{index:0,link:'DATA',dataMaterialName:'Exact Material',material:{name:'Exact Material',origin:unsupported?'LINKED':'LOCAL'}}]}
 if(shadeCount!==null||shadeBlock){
  materialMesh.count=[4,5,2];materialMesh.edges=[[0,1],[1,2],[2,3],[3,0],[0,2]];materialMesh.faces=[[0,1,2],[0,2,3]];
  materialMesh.tri=[[0,1,2,0],[0,2,3,1]];materialMesh.hidden={v:[],e:[],f:[]};
  if(shadeFaces===3){materialMesh.count=[4,6,3];materialMesh.edges.push([1,3]);materialMesh.faces.push([1,2,3]);materialMesh.tri.push([1,2,3,2])}
  materialMesh.objectShade={block:shadeBlock,smoothCount:shadeBlock?null:shadeCount,faceCount:shadeBlock?null:shadeFaces}
 }
 const selectedRow={...row,count:materialMesh.count}
 const state=shallowRef({objectDeleteEnabled:enabled,materialPreserveEnabled:preserve,objectShadeEnabled:shadeCapability,revision:7,scene:'Scene',frame:1,mesh:materialMesh,
  objects:[selectedRow,cameraRow,survivor],objectSelection:{active:object,selected:[object]},transformPivot:{mode:'MEDIAN_POINT',cursorWorld:[0,0,0]}})
 Object.assign(args,{...context,...deletion,...objectShade,...keepOffset,...individualSnap,...activeSnap,...geometryOrigin,...originToGeometry,...originToSurface,createOriginToVolumeUiDraft,originToVolumeUiAdapter,...volumePortal,...autoSmooth,...stockAngle,canSelectObject,activeSelected,getKeyboardContext,
  captureObjectContext(input){scopeCalls.push(input);return context.captureObjectContext(input)},
  ref,shallowRef,computed,watch,nextTick,onUnmounted(){},state,mesh:computed(()=>state.value.mesh),
  name:ref(object),display:ref('object'),mode:ref('v'),sel:ref([]),tool:ref('select'),workspace:ref('layout'),
  objectSelection:shallowRef({active:object,selected:[object]}),readOnlyObject:ref(null),numericTransform:shallowRef(null),
  online:ref(true),busy:ref(false),previewing:ref(false),inCamera:ref(false),localTarget:ref(null),pendingFrame:ref(null),
  camera:ref('iso'),projection:ref('persp'),mirror:ref(false),propTab:ref('object'),vertexGroupDocumentEpoch:ref(1),menubarValue:ref(''),
  pointerAddMenu:ref({isOpen:()=>false}),host:shallowRef({querySelector:()=>canvas}),globalThis:{document:doc,window:{addEventListener:(k,fn)=>windowListeners.set(k,fn),removeEventListener:(k,fn)=>{if(windowListeners.get(k)===fn)windowListeners.delete(k)}}},
  status:ref(''),err:ref(''),auth:'fixture',opCatalog:shallowRef([]),joinDraft:shallowRef(null),duplicateDraft:shallowRef(null),
  duplicateName:ref(''),duplicateOffsets:ref([]),duplicateLinked:ref(false),originDraft:shallowRef(null),renameDraft:shallowRef(null),renameText:ref(''),
  vp:{hasGrab:()=>flags.grab,isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle},
  api(url,opts){return new Promise((resolve,reject)=>requests.push({url,body:JSON.parse(opts.body),resolve,reject}))},
  edit(...args){
   commits.push(args);commitOwners.push(api.objectContextRequest.value)
   if(!['objects_to_cursor_keep_offset','objects_to_cursor_individual','objects_to_active','geometry_to_origin','origin_to_geometry','origin_to_surface','origin_to_volume','object_auto_smooth','object_auto_smooth_angle'].includes(args[0]))return true
   const [op,data,object,authority]=args
   const owner=op==='objects_to_cursor_keep_offset'?api.objectKeepOffsetOwner:op==='objects_to_cursor_individual'?api.objectIndividualSnapOwner:op==='objects_to_active'?api.objectActiveSnapOwner:op==='geometry_to_origin'?api.geometryOriginOwner:op==='origin_to_geometry'?api.originToGeometryOwner:op==='origin_to_surface'?api.originToSurfaceOwner:op==='origin_to_volume'?api.originToVolumeOwner:op==='object_auto_smooth_angle'?api.stockAngleOwner:api.autoSmoothOwner
   if(owner.value?.authority!==authority||!authority.checkRequest(op,data,object))return false
   runtimeArgs.busy.value=true
   return new Promise(resolve=>requests.push({url:'/api/edit',body:{op,data,object,revision:state.value.revision},resolve})).then(reply=>{
    if(!authority.checkReceipt(reply)||!authority.finish()){runtimeArgs.status.value='保留偏移结果需核验';return false}
    state.value=reply;return true
   }).finally(()=>{runtimeArgs.busy.value=false})
  },
 })
 const runtimeArgs=args
 args.objectPicked=computed(()=>args.objectSelection.value.selected.length===1&&activeSelected(args.objectSelection.value)===args.name.value)
 args.modelLocked=computed(()=>args.objectSelection.value.selected.length>1||!!args.readOnlyObject.value)
 args.writable=computed(()=>args.objectPicked.value&&args.mesh.value?.editable&&!args.busy.value&&args.online.value&&!args.previewing.value&&!args.inCamera.value)
 const owner=effectScope();t.after(()=>owner.stop())
 const exposed=['keyboard','launchOperator','autoSmoothLiveState','objectContextMenu','objectContextScope','objectContextRequest','cancelObjectContext','openObjectContext','acceptObjectContext',
  'objectDeleteOpen','objectDeleteScope','objectDeleteSession','objectDeleteProof','objectDeleteStage','objectDeleteSequence','openObjectDelete','closeObjectDelete','confirmObjectDelete',
  'pointerMenuConflict','pointerAddModalPresent','pivotOverride','pivotMode','objectShadeLiveState','runObjectShading','objectKeepOffsetOwner','runKeepOffset','interruptKeepOffset','objectIndividualSnapOwner','runIndividualSnap','interruptIndividualSnap','objectActiveSnapOwner','runActiveSnap','interruptActiveSnap','geometryOriginOwner','geometryOriginPlan','geometryOriginStage','runGeometryOrigin','interruptGeometryOrigin','confirmGeometryOrigin','originToGeometryOwner','originToGeometryPlan','originToGeometryStage','runOriginToGeometry','interruptOriginToGeometry','confirmOriginToGeometry','originToSurfaceOwner','originToSurfacePlan','originToSurfaceStage','runOriginToSurface','interruptOriginToSurface','confirmOriginToSurface','originToVolumeOwner','originToVolumePlan','confirmOriginToVolume','interruptOriginToVolume','autoSmoothOwner','autoSmoothAngle','autoSmoothAngleGeneration','autoSmoothPlan','autoSmoothPhase','autoSmoothStage','openAutoSmooth','changeAutoSmoothAngle','preflightAutoSmooth','confirmAutoSmooth','interruptAutoSmooth','autoSmoothReadback','stockAngleOwner','stockAngleButton','stockAngleDraft','stockAnglePlan','stockAnglePhase','stockAngleStage','stockAngleEligible','openStockAngle','changeStockAngle','preflightStockAngle','confirmStockAngle','interruptStockAngle']
 const api=owner.run(()=>runAppExtraction(extraction,args,exposed,{auditNames:[
  'launchOperator','autoSmoothPortal','autoSmoothPortalBlocked','autoSmoothOwnFocus','autoSmoothLiveState','cancelAutoSmoothProof','retireAutoSmoothAttempt','setAutoSmoothStage','closeAutoSmoothOwner','interruptAutoSmooth','openAutoSmooth','changeAutoSmoothAngle','preflightAutoSmooth','confirmAutoSmooth','autoSmoothReadback',
  'originToGeometryPortal','originToGeometryPortalBlocked','originToGeometryOwnFocus','originToGeometryLiveState','cancelOriginToGeometryProof','closeOriginToGeometryOwner','interruptOriginToGeometry','runOriginToGeometry','confirmOriginToGeometry',
  'originToSurfacePortal','originToSurfacePortalBlocked','originToSurfaceOwnFocus','originToSurfaceLiveState','cancelOriginToSurfaceProof','closeOriginToSurfaceOwner','interruptOriginToSurface','runOriginToSurface','confirmOriginToSurface',
  'geometryOriginPortal','geometryOriginPortalBlocked','geometryOriginOwnFocus','geometryOriginLiveState','cancelGeometryOriginProof','closeGeometryOriginOwner','interruptGeometryOrigin','runGeometryOrigin','confirmGeometryOrigin',
  'objectActiveSnapLiveState','runActiveSnap','interruptActiveSnap','closeActiveSnapOwner','objectIndividualSnapLiveState','runIndividualSnap','interruptIndividualSnap','closeIndividualSnapOwner','objectKeepOffsetLiveState','runKeepOffset','interruptKeepOffset','closeKeepOffsetOwner','objectShadeLiveState','runObjectShading','objectContextBlocked','objectContextRoutePredicates','captureObjectContextScope','objectContextScope','sameObjectContextIntent','cancelObjectContext','openObjectContext','acceptObjectContext',
  'objectDeleteCompeting','objectDeleteLiveState','objectDeleteScope','canObjectDeleteFromSearch','closeObjectDelete','cancelObjectDeletePreserveProof','returnObjectDeleteFocus','checkObjectDelete','openObjectDelete','launchObjectDeleteFromMenu','confirmObjectDelete','objectDeleteInterrupt',
  'stockAnglePortal','stockAnglePortalBlocked','stockAngleOwnFocus','stockAngleLiveState','stockAngleEligible','cancelStockAngleProof','retireStockAngleAttempt','setStockAngleStage','closeStockAngleOwner','interruptStockAngle','openStockAngle','changeStockAngle','preflightStockAngle','confirmStockAngle',
  'pointerMenuConflict','modePieModalPresent','pointerAddModalPresent','joinPair','canDuplicate','canApplyTransform','canRename','openJoin','openDuplicate','openRename','openOriginToCursor'
 ]}))
 api.stockAngleButton.value=stockAngleEntry
 let popup=null,closed=0,volumeChoice=null
 api.objectContextMenu.value={openAt(p){popup=p;flags.ownPortal=true;return true},close(){if(popup)api.cancelObjectContext(popup.request);flags.ownPortal=false;closed++},isOpen:()=>flags.ownPortal,consumeVolumeChoice(choice,req){if(!choice||choice!==volumeChoice||req!==choice.request)return false;volumeChoice=null;return true}}
 function open(extra={}){
  const target=extra.target??canvas;doc.activeElement=extra.activeElement??target
  return api.openObjectContext({type:'contextmenu',button:2,target,clientX:250,clientY:180,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,...extra})
 }
 function choose(kind,req=popup?.request,validProof=true){
  // The compiled component closes its portal and restores exact canvas focus
  // before emitting. Deliberately keep flags.ownPortal until nextTick witness.
  doc.activeElement=canvas
  volumeChoice=kind==='ORIGIN_CENTER_OF_VOLUME'&&validProof?Object.freeze({request:req,kind,document:doc,portals:Object.freeze([])}):null
  const result=api.acceptObjectContext(kind,req,volumeChoice)
  flags.ownPortal=false
  return result
 }
 function resetDialog(){for(const k of ['joinDialog','duplicateDialog','renameDialog','originDialog'])args[k].value=false}
 function noMutation(){assert.deepEqual(state.value.revision,7);assert.equal(commits.length,0)}
 const proof=q=>({revision:q.body.revision,sequence:q.body.sequence,object,data:'RawTargetMesh',collection:'Collection',count:[4,4,1],remainingObjectCount:2,
  nativeSelection:{active:null,selected:[]},expectedMesh:'Survivor',
  ...(q.url==='/api/preflight-material-preserve-delete'?{proof:String(q.body.sequence).padStart(64,'0'),material:{name:'Exact Material',users:1,realUsers:1,fakeUser:false,disposition:deletion.objectDeletePreservePolicy}}:{})})
 return {...args,...api,flags,requests,commits,commitOwners,scopeCalls,doc,canvas,foreign,input,geometryPortal,geometryButton,originToGeometryPortal,originToGeometryButton,originToSurfacePortal,originToSurfaceButton,originToSurfaceCancel,originToVolumePortal,originToVolumeButton,originToVolumeCancel,autoSmoothPortal,autoSmoothButton,stockAnglePortal,stockAngleApply,stockAngleEntry,listeners,windowListeners,volumeRecords,open,choose,resetDialog,noMutation,proof,options:()=>popup,closed:()=>closed}
}
test('actual App plain main-canvas RMB is read-only, exact allowed routes and genuine existing handlers after close',async t=>{
 const h=runtime(t),scope=h.objectSelection.value
 for(const extra of [{target:h.input},{target:h.foreign},{activeElement:h.input},{button:0},{type:'pointerdown'},{shiftKey:true},{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{repeat:true},{pointerType:'touch'}])
  assert.equal(h.open(extra),false)
 assert.ok(h.open());assert.deepEqual(h.options().scope.routes,['DUPLICATE','DUPLICATE_LINKED','RENAME','ORIGIN_CURSOR','DELETE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(h.options().clientX,250);assert.equal(h.objectSelection.value,scope)
 assert.equal(h.requests.length,0);h.noMutation()
 const key={target:h.canvas,code:'KeyX',key:'x',preventDefault(){this.defaultPrevented=true}}
 h.keyboard(key);assert.equal(key.defaultPrevented,undefined);assert.equal(h.requests.length,0)
 assert.equal(h.openObjectDelete(),false);assert.ok(h.pointerMenuConflict('edge'));assert.ok(h.pointerMenuConflict('subdivide-wire'))
 const intent=h.options().request
 assert.equal(await h.choose('COPY_OBJECTS',intent),false)
 for(const [id,dialog] of [['DUPLICATE','duplicateDialog'],['DUPLICATE_LINKED','duplicateDialog'],['RENAME','renameDialog'],['ORIGIN_CURSOR','originDialog']]){
  assert.ok(h.open());const req=h.options().request;assert.equal(await h.choose(id,req),true);assert.equal(h[dialog].value,true)
  if(id.startsWith('DUPLICATE')){assert.equal(h.duplicateLinked.value,id==='DUPLICATE_LINKED');assert.deepEqual(h.duplicateOffsets.value,[1,0,0])}
  if(id==='RENAME')assert.equal(h.renameText.value,object)
  if(id==='ORIGIN_CURSOR')assert.deepEqual(h.originDraft.value,{object,revision:7})
  assert.equal(await h.choose(id,req),false);h.resetDialog();h.noMutation()
 }
 h.objectSelection.value={active:object,selected:[object,'Survivor']}
 assert.equal(h.modelLocked.value,true);assert.ok(h.open());assert.deepEqual(h.options().scope.routes,['JOIN','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(await h.choose('JOIN'),true);assert.equal(h.joinDialog.value,true)
 assert.deepEqual(h.joinDraft.value,{object,source:'Survivor',revision:7});h.noMutation()
})
test('actual App sticky selection/ref/frame/camera/modal ABA, wrong focus and stale choices cannot dispatch',async t=>{
 const h=runtime(t)
 for(const flag of ['objectDeleteOpen','wirePreviewOwner','deleteLoopBusy','edgeMenuRequest','faceMenuRequest','vertexMenuRequest','collapseOpen','outsetOpen','opSearchOpen','menubarValue']){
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
  const deps={canvas,lassoPointer:null,lassoRightUntil:0,circle:{isActive:()=>false},tool:'select',rightModalUntil:0,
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
 h.globalThis.window=win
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
 return {flush,menuRow,preserveButton,submit,root,text,listeners,menu:()=>menuApi}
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

test('UI22 actual App native Snap children dispatch only cursor_place with exact one or multiple selected names after owner release',async t=>{
 const h=runtime(t),selected=h.objectSelection.value
 assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 for(const id of ['SNAP','SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID']){
  assert.equal(await h.choose(id),false,id);assert.equal(h.commits.length,0);assert.ok(h.open())
 }
 const one=h.options().request;assert.equal(await h.choose('SNAP_CURSOR_SELECTED',one),true)
 assert.deepEqual(h.commits,[['cursor_place',{target:'OBJECT_SELECTION',objects:[object]}]])
 assert.equal(h.commitOwners[0],null);assert.equal(h.objectSelection.value,selected)
 assert.equal(await h.choose('SNAP_CURSOR_SELECTED',one),false);assert.equal(h.commits.length,1)
 h.objectSelection.value={active:object,selected:['Survivor',object]};const two=h.objectSelection.value
 assert.equal(h.modelLocked.value,true);assert.ok(h.open())
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(await h.choose('SNAP_CURSOR_ACTIVE'),true)
 assert.deepEqual(h.commits.at(-1),['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:['Survivor',object]}])
 assert.equal(h.objectSelection.value,two)
 assert.ok(h.open());assert.equal(await h.choose('SNAP_CURSOR_SELECTED'),true)
 assert.deepEqual(h.commits.at(-1),['cursor_place',{target:'OBJECT_SELECTION',objects:['Survivor',object]}])
 assert.deepEqual(h.commitOwners,[null,null,null]);assert.equal(h.requests.length,0)
})
test('UI22 requires raw native median even if actual browser pivot fallback claims median, active route remains strict',async t=>{
 const h=runtime(t),s=h.state.value
 for(const mode of ['BOUNDING_BOX_CENTER','CURSOR','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','UNKNOWN',undefined,null]){
  h.state.value={...s,transformPivot:{...s.transformPivot,mode}}
  h.pivotOverride.value='MEDIAN_POINT';assert.equal(h.pivotMode.value,'MEDIAN_POINT')
  assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_ACTIVE'])
  assert.equal(await h.choose('SNAP_CURSOR_SELECTED'),false)
 }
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
  h.objectSelection.value=selection;assert.ok(h.open());assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),[]);h.objectContextMenu.value.close()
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
 // must offer only Active, not close itself from a stale computed cache.
 assert.ok(h.open());assert.ok(h.objectContextRequest.value)
 assert.deepEqual(context.objectContextSnapAllowed(h.options().scope),['SNAP_CURSOR_ACTIVE']);h.objectContextMenu.value.close()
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
 assert.deepEqual(h.commits,[['cursor_place',{target:'OBJECT_SELECTION',objects:[object]}]])
 assert.deepEqual(h.commitOwners,[null]);assert.equal(h.objectContextRequest.value,null)
 assert.equal(await h.confirmObjectDelete({scope:preflightScope,proof:h.proof(pending),sequence:pending.body.sequence,choice:deletion.objectDeletePreservePolicy}),false)
 late.resolve({cancelled:false});await mounted.flush()
 const fresh=await requestDelete();fresh.resolve(h.proof(fresh));await mounted.flush()
 assert.ok(h.objectDeleteProof.value);assert.equal(h.open(),false,'ready CORE14 dialog blocks competing Snap popup')
 assert.equal(await h.acceptObjectContext('SNAP_CURSOR_ACTIVE',snapIntent),false)
 assert.equal(h.commits.length,1);assert.equal(h.objectDeleteProof.value.proof,h.proof(fresh).proof)
 h.closeObjectDelete();await mounted.flush()
 const cancelled=h.requests.at(-1);assert.deepEqual(cancelled.body,{object,revision:7,sequence:fresh.body.sequence,proof:h.proof(fresh).proof})
 // A new native bounding-box pivot keeps only Active available, independent
 // of the browser fallback. The previous menu and material proof stay stale.
 h.state.value={...h.state.value,transformPivot:{...h.state.value.transformPivot,mode:'BOUNDING_BOX_CENTER'}}
 h.pivotOverride.value='MEDIAN_POINT';assert.ok(h.open());await mounted.flush()
 mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_CURSOR_SELECTED').props.disabled,true)
 assert.equal(mounted.menuRow('SNAP_CURSOR_ACTIVE').props.disabled,false)
 cancelled.resolve({cancelled:true});await mounted.flush()
 assert.ok(mounted.menu().isOpen());assert.equal(mounted.menu().submenu.value,'SNAP')
 mounted.menuRow('SNAP_CURSOR_ACTIVE').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits[1],['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:[object]}])
 assert.deepEqual(h.commitOwners,[null,null])
 assert.equal(h.requests.filter(x=>x.url==='/api/preflight-material-preserve-delete').length,2)
 assert.equal(h.commits.some(x=>x[0].includes('delete')),false)
})

test('CORE15 actual mounted Object Snap full reset: rotation at origin, raw metadata gate, immutable intent and one write',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),base=h.state.value
 const metadata={rotationMode:'QUATERNION',location:[0,0,0],activeRotation:[.5,.5,.5,.5],
  matrix:[0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1],needed:true}
 for(const meta of [undefined,null,{...metadata,needed:false},{...metadata,location:[1,0,0]},{...metadata,rotationMode:'UNKNOWN'}]){
  h.state.value={...base,cursorOriginReset:meta}
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_CURSOR_ORIGIN').props.disabled,true)
  h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.commits.length,0)
 }
 h.state.value={...base,cursorOriginReset:metadata}
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_CURSOR_ORIGIN').props.disabled,false)
 const req=h.objectContextRequest.value
 assert.equal(h.commits.length,0)
 // Changed raw pose at the same shallowRef identity still invalidates accept.
 metadata.activeRotation=[-.5,-.5,-.5,-.5]
 assert.equal(await h.acceptObjectContext('SNAP_CURSOR_ORIGIN',req),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.commits.length,0)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 const old=h.objectContextRequest.value
 h.state.value={...base,cursorOriginReset:{...metadata,needed:false}};h.state.value={...base,cursorOriginReset:metadata}
 assert.equal(h.objectContextRequest.value,null)
 assert.equal(await h.acceptObjectContext('SNAP_CURSOR_ORIGIN',old),false)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 mounted.menuRow('SNAP_CURSOR_ORIGIN').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits,[['cursor_place',{target:'ORIGIN_MATRIX'}]])
 assert.deepEqual(h.commitOwners,[null]);assert.equal(h.objectContextRequest.value,null)
 h.display.value='edit';assert.equal(h.open(),false)
 assert.equal(h.commits.length,1)
})

test('mounted CORE16 native Object menu Smooth/Flat use separate scope and keep-sharp command; exact receipt and stale ABA guarded',async t=>{
 const h=runtime(t,{shadeCount:1}),mounted=mountPolicyRoute(t,h)
 function reply(smooth){
  const source=h.state.value,mesh={...source.mesh,objectShade:{block:null,faceCount:2,smoothCount:smooth?2:0}}
  if(smooth)mesh.triNormals=mesh.tri.map(()=>[[0,0,1],[0,0,1],[0,0,1]])
  return {...source,revision:8,mesh,objectShading:{kind:'OBJECT_SHADING',object,smooth,keepSharpEdges:true,faceCount:2,smoothBefore:1,smoothAfter:smooth?2:0}}
 }
 assert.ok(h.open());await mounted.flush()
 const kinds=context.objectContextRows(h.objectContextRequest.value.scope).map(x=>x.kind)
 assert.deepEqual(kinds.slice(0,3),['SHADE_SMOOTH','SHADE_AUTO_SMOOTH','SHADE_FLAT'])
 assert.equal(mounted.menuRow('SHADE_SMOOTH').props.disabled,false)
 assert.equal(mounted.menuRow('SHADE_AUTO_SMOOTH').props.disabled,true)
 assert.equal(mounted.menuRow('SHADE_FLAT').props.disabled,false)
 assert.equal(h.commits.length,0);assert.equal(h.requests.length,0)
 // Native object shading is separate from that object's edit-face flags.
 mounted.menuRow('SHADE_SMOOTH').props.onClick();await mounted.flush()
 const command=h.commits[0],authority=command[3]
 assert.equal(command[0],'object_shading')
 assert.deepEqual(command[1],{mode:'OBJECT',selected:[object],smooth:true,keepSharpEdges:true})
 assert.equal(command[2],object);assert.equal(authority.kind,'OBJECT_SHADING');assert.deepEqual(h.commitOwners,[null])
 assert.ok(authority.checkRequest(command[0],command[1],object))
 assert.equal(authority.checkRequest('face_shading',{mode:'f',ids:[0],smooth:true},object),false)
 assert.ok(authority.checkReceipt(reply(true)))
 const good=reply(true)
 for(const bad of [{...good,revision:7},{...good,objectShadeEnabled:false},
  {...good,objectShading:{...good.objectShading,keepSharpEdges:false}},
  {...good,objectShading:{...good.objectShading,smoothBefore:0}},
  {...good,mesh:{...good.mesh,objectShade:{...good.mesh.objectShade,smoothCount:1}}},
  {...good,mesh:{...good.mesh,triNormals:[]}},
  {...good,mesh:{...good.mesh,vertices:[[9,9,9],...good.mesh.vertices.slice(1)]}},
  {...good,objectSelection:{active:'Survivor',selected:['Survivor']}}])
  assert.equal(authority.checkReceipt(bad),false)
 h.workspace.value='model';h.workspace.value='layout'
 assert.equal(authority.checkRequest(command[0],command[1],object),false)
 assert.equal(authority.checkReceipt(reply(true)),false)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SHADE_FLAT').props.onClick();await mounted.flush()
 const flat=h.commits[1];assert.deepEqual(flat[1],{mode:'OBJECT',selected:[object],smooth:false,keepSharpEdges:true})
 assert.ok(flat[3].checkReceipt(reply(false)));assert.deepEqual(h.commitOwners,[null,null])
})

test('CORE16 native capability/metadata and exact current singleton only, no-op disables one route, direct F3 handler cannot alias faces',async t=>{
 for(const cfg of [{shadeCount:0,allowed:['SHADE_SMOOTH']},{shadeCount:2,allowed:['SHADE_FLAT']},
  {shadeCount:1,shadeCapability:false,allowed:[]},{shadeCount:1,shadeBlock:'unsupported',allowed:[]}]){
  const h=runtime(t,cfg);assert.ok(h.open())
  const allowed=context.objectContextAllowed(h.options().scope).filter(id=>id.startsWith('SHADE_'))
  assert.deepEqual(allowed,cfg.allowed);h.objectContextMenu.value.close()
  assert.equal(h.commits.length,0)
 }
 const h=runtime(t,{shadeCount:1}),s=h.state.value
 h.objectSelection.value={active:object,selected:[object,'Survivor']}
 assert.ok(h.open());assert.deepEqual(context.objectContextAllowed(h.options().scope).filter(id=>id.startsWith('SHADE_')),[])
 h.objectContextMenu.value.close();h.objectSelection.value={active:object,selected:[object]}
 // Scope captured from the actual server metadata. In-place count change
 // while shallowRef menu owns scope is rechecked in call-time capture.
 assert.ok(h.open());const stale=h.options().request
 s.mesh.objectShade.smoothCount=2
 assert.equal(await h.choose('SHADE_SMOOTH',stale),false);assert.equal(h.commits.length,0)
 assert.ok(h.open());assert.ok(!context.objectContextAllowed(h.options().scope).includes('SHADE_SMOOTH'))
 h.objectContextMenu.value.close();s.mesh.objectShade.smoothCount=1
 // Generic direct handler is also the F3 route, but requires focused main
 // canvas, no menu/operation and object scope, never an edit-face operation.
 h.doc.activeElement=h.input;assert.equal(h.runObjectShading(true),false)
 h.doc.activeElement=h.canvas;h.display.value='edit';assert.equal(h.runObjectShading(true),false)
 h.display.value='object';h.opSearchOpen.value=true;assert.equal(h.runObjectShading(true),false)
 h.opSearchOpen.value=false;assert.equal(await h.runObjectShading(true),true)
 assert.equal(h.commits.length,1);assert.equal(h.commits[0][0],'object_shading')
 assert.match(app.source,/add\('shade-smooth-object'.*'物体'.*runObjectShading\(true\)/)
 assert.match(app.source,/add\('shade-flat-object'.*'物体'.*runObjectShading\(false\)/)
 assert.match(app.source,/add\('shade-smooth-faces'.*'网格 › 面'.*runFaceShading\(true\)/)
 assert.match(app.source,/add\('shade-flat-faces'.*'网格 › 面'.*runFaceShading\(false\)/)
})


test('CORE16 mixed-to-mixed in-place native shading count change cancels stale menu even when both rows remain enabled',async t=>{
 const h=runtime(t,{shadeCount:1,shadeFaces:3})
 assert.ok(h.open());const stale=h.options().request
 assert.deepEqual(context.objectContextAllowed(stale.scope).filter(x=>x.startsWith('SHADE_')),['SHADE_SMOOTH','SHADE_FLAT'])
 h.state.value.mesh.objectShade.smoothCount=2
 assert.equal(h.objectContextRequest.value,stale,'shallow state may not publish nested mutation before capture')
 assert.equal(await h.choose('SHADE_SMOOTH',stale),false);assert.equal(h.commits.length,0)
 assert.ok(h.open());const current=h.options().request
 assert.deepEqual(context.objectContextAllowed(current.scope).filter(x=>x.startsWith('SHADE_')),['SHADE_SMOOTH','SHADE_FLAT'])
 assert.notEqual(current.scope.key,stale.scope.key);assert.equal(await h.choose('SHADE_SMOOTH',current),true)
 assert.equal(h.commits.length,1);assert.deepEqual(h.commitOwners,[null])
})

test('CORE15 and gated CORE16 share native context but retain independent capability and mutual stale authority',async t=>{
 const h=runtime(t,{shadeCount:1,shadeFaces:3}),mounted=mountPolicyRoute(t,h)
 const source=h.state.value,pose={rotationMode:'QUATERNION',location:[0,0,0],activeRotation:[.5,.5,.5,.5],
  matrix:[0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1],needed:true}
 h.state.value={...source,cursorOriginReset:pose,objectShadeEnabled:false}
 assert.ok(h.open());await mounted.flush()
 assert.equal(mounted.menuRow('SHADE_SMOOTH').props.disabled,true)
 assert.equal(mounted.menuRow('SHADE_FLAT').props.disabled,true)
 mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_CURSOR_ORIGIN').props.disabled,false)
 h.objectContextMenu.value.close();await mounted.flush()
 assert.equal(h.commits.length,0)
 h.state.value={...source,cursorOriginReset:null}
 assert.ok(h.open());await mounted.flush()
 assert.equal(mounted.menuRow('SHADE_SMOOTH').props.disabled,false)
 mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_CURSOR_ORIGIN').props.disabled,true)
 h.objectContextMenu.value.close();await mounted.flush()
 h.state.value={...source,cursorOriginReset:pose}
 assert.ok(h.open());await mounted.flush();const old=h.objectContextRequest.value
 assert.equal(old.scope.shade[2],1);assert.ok(old.scope.reset)
 pose.activeRotation=[-.5,-.5,-.5,-.5]
 assert.equal(await h.acceptObjectContext('SHADE_SMOOTH',old),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.commits.length,0)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 const beforeShade=h.objectContextRequest.value
 h.state.value.mesh.objectShade.smoothCount=2
 assert.equal(await h.acceptObjectContext('SNAP_CURSOR_ORIGIN',beforeShade),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.commits.length,0)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 mounted.menuRow('SNAP_CURSOR_ORIGIN').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits,[['cursor_place',{target:'ORIGIN_MATRIX'}]])
 assert.deepEqual(h.commitOwners,[null]);assert.equal(h.objectContextRequest.value,null)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SHADE_FLAT').props.onClick();await mounted.flush()
 assert.equal(h.commits[1][0],'object_shading')
 assert.deepEqual(h.commits[1][1],{mode:'OBJECT',selected:[object],smooth:false,keepSharpEdges:true})
 assert.deepEqual(h.commitOwners,[null,null]);assert.equal(h.objectContextRequest.value,null)
})

const keepWitness=JSON.parse(await readFile(new URL('../snap-keep-offset/native-plan-witnesses.json',import.meta.url),'utf8')).median
function keepOffsetFixture(h){
 const p=structuredClone(keepWitness),rename=n=>({A:'Survivor',B:'Third',C:object})[n]
 p.objects=p.objects.map(rename);p.active=rename(p.active);p.nativeOrder=p.nativeOrder.map(rename)
 for(const m of p.members)m.object=rename(m.object)
 // Native saved selection deliberately differs from explicit browser order.
 p.archivedSelection={active:'Camera',selected:['Survivor']}
 function state(after=false){
  const rows=p.members.map(m=>({...row,name:m.object,count:[...m.count],keepOffset:{
   block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],
   matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100
  }}));rows.push(cameraRow)
  const target=rows.find(r=>r.name===object)
  return {objectKeepOffsetEnabled:true,objectDeleteEnabled:true,revision:after?8:7,scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
   objectSelection:structuredClone(p.archivedSelection),transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},
   objectKeepOffsetContext:{block:null,pivot:p.pivot,flags:{...p.flags},cursor:[...p.cursor],cursorBits:[...p.cursorBits]},
   objects:rows,mesh:{...originalMesh,name:object,count:[...target.count],position:[...target.keepOffset.origin],matrix:[...target.keepOffset.matrix]},
   context:after?p.members.filter(m=>m.object!==object).slice(0,1).map(m=>({name:m.object,kind:'MESH',matrix:[...m.matrixAfter]})):[],
   ...(after?{objectKeepOffset:{...structuredClone(p),archivedSelectionBefore:structuredClone(p.archivedSelection),archivedSelectionAfter:structuredClone(p.archivedSelection)}}:{})}
 }
 h.state.value=state();h.objectSelection.value={active:object,selected:[...p.objects]}
 const proof=(request,token='d'.repeat(64))=>({...structuredClone(p),revision:request.body.revision,sequence:request.body.sequence,proof:token})
 return {p,proof,result:()=>state(true)}
}

test('CORE17 actual mounted Snap child: capability and raw native scope gate, click-time proof only, exact authority and retained browser selection',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=keepOffsetFixture(h),source=h.state.value
 const select=h.objectSelection.value
 // No passive native proof on menu open or entering Snap, gate off disables.
 h.state.value={...source,objectKeepOffsetEnabled:false}
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.disabled,true)
 assert.equal(h.requests.length,0);h.objectContextMenu.value.close();await mounted.flush()
 h.state.value=source
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.disabled,false)
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.onClick();await mounted.flush()
 assert.equal(h.objectContextRequest.value,null);assert.equal(mounted.menu().isOpen(),false)
 assert.equal(h.busy.value,true);assert.ok(h.objectKeepOffsetOwner.value)
 assert.equal(h.pointerMenuConflict('add'),true);assert.equal(h.open(),false)
 assert.equal(h.openObjectDelete(),false)
 const q=h.requests[0]
 assert.equal(q.url,'/api/preflight-objects-to-cursor-keep-offset')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{target:'OBJECT_SELECTION_KEEP_OFFSET',objects:f.p.objects,active:object}})
 assert.equal(h.commits.length,0)
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.requests.length,2);assert.equal(h.requests[1].url,'/api/edit')
 assert.deepEqual(h.requests[1].body,{op:'objects_to_cursor_keep_offset',object,revision:7,
  data:{...q.body.selection,sequence:1,proof:'d'.repeat(64),confirm:true}})
 assert.equal(h.commits.length,1);assert.deepEqual(h.commitOwners,[null]);assert.equal(h.busy.value,true)
 assert.equal(h.open(),false);assert.equal(h.pointerMenuConflict('view'),true)
 h.requests[1].resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,8);assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,false)
 assert.equal(h.objectSelection.value,select);assert.deepEqual(h.state.value.objectSelection,f.p.archivedSelection)
 assert.equal(h.requests.length,2);assert.equal(mounted.listeners.size,0)
})

test('CORE17 mounted pending owner: peer/modal ABA and Escape cancel only own late proof; old cancel cannot suppress fresh exact request',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=keepOffsetFixture(h)
 async function choose(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.disabled,false)
  mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.onClick();await mounted.flush()
  assert.ok(h.objectKeepOffsetOwner.value);return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-cursor-keep-offset')
 }
 const old=await choose(),first=h.objectKeepOffsetOwner.value
 h.workspace.value='model';h.workspace.value='layout'
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,false)
 const fresh=await choose(),owner=h.objectKeepOffsetOwner.value;assert.notEqual(owner,first)
 old.resolve(f.proof(old,'a'.repeat(64)));await mounted.flush()
 const cancel=h.requests.find(x=>x.url==='/api/cancel-objects-to-cursor-keep-offset')
 assert.deepEqual(cancel.body,{object,revision:7,sequence:1,proof:'a'.repeat(64)})
 assert.equal(h.objectKeepOffsetOwner.value,owner);assert.equal(h.commits.length,0)
 cancel.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectKeepOffsetOwner.value,owner)
 let prevented=false
 h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,false)
 fresh.resolve(f.proof(fresh,'b'.repeat(64)));await mounted.flush()
 const second=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-keep-offset')
 assert.deepEqual(second.body,{object,revision:7,sequence:2,proof:'b'.repeat(64)})
 second.resolve({cancelled:true});await mounted.flush()
 assert.equal(h.commits.length,0);assert.equal(h.state.value.revision,7)
 const third=await choose()
 h.opSearchOpen.value=true;h.opSearchOpen.value=false
 assert.equal(h.objectKeepOffsetOwner.value,null)
 third.resolve(f.proof(third,'c'.repeat(64)));await mounted.flush()
 const last=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-keep-offset')
 assert.equal(last.body.sequence,3);assert.equal(last.body.proof,'c'.repeat(64));last.resolve({cancelled:true})
 await mounted.flush();assert.equal(h.commits.length,0);assert.equal(mounted.listeners.size,0)
})

test('CORE17 actual mounted menus reject stale native metadata before click and during proof; stale committed reply never updates or retries',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=keepOffsetFixture(h)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 const old=h.objectContextRequest.value
 // Native basis signed zero change while all eligibility predicates remain true.
 const m=h.state.value.objects[0].keepOffset,i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i))
 const raw=m.matrixBits[i];m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 assert.equal(await h.acceptObjectContext('SNAP_SELECTION_CURSOR_OFFSET',old),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.requests.length,0)
 m.matrixBits[i]=raw
 async function click(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.onClick();await mounted.flush()
  return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-cursor-keep-offset')
 }
 const q=await click()
 m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.commits.length,0)
 const cancel=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-keep-offset')
 assert.equal(cancel.body.sequence,1);cancel.resolve({cancelled:true});m.matrixBits[i]=raw;await mounted.flush()
 const next=await click();next.resolve(f.proof(next));await mounted.flush()
 assert.equal(h.commits.length,1);assert.equal(h.busy.value,true)
 // Real pointer focus interruption while commit is pending; can't claim undo.
 mounted.listeners.get('doc:focusin')({target:h.foreign})
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,true)
 const retired=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-keep-offset')
 assert.equal(retired.body.sequence,2);retired.resolve({cancelled:false})
 h.requests.findLast(x=>x.url==='/api/edit').resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false);assert.match(h.status.value,/需核验/)
 assert.equal(h.commits.length,1);assert.equal(mounted.listeners.size,0)
})

function individualSnapFixture(h,p=fixture('CURSOR')){
 function state(after=false){
  const raw=fixtureState(p,after)
  return {...raw,mesh:{...originalMesh,...raw.mesh}}
 }
 h.state.value=state();h.objectSelection.value={active:object,selected:[...p.objects]}
 const proof=(request,token='d'.repeat(64))=>({...structuredClone(p),revision:request.body.revision,sequence:request.body.sequence,proof:token})
 return {p,proof,result:()=>state(true)}
}
test('CORE18 actual mounted Snap child: capability and raw native scope gate, click-time proof only, exact authority and retained browser selection',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=individualSnapFixture(h),source=h.state.value
 const select=h.objectSelection.value
 // No passive native proof on menu open or entering Snap, gate off disables.
 h.state.value={...source,objectIndividualSnapEnabled:false}
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR').props.disabled,true)
 assert.equal(h.requests.length,0);h.objectContextMenu.value.close();await mounted.flush()
 h.state.value=source
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR').props.disabled,false)
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 mounted.menuRow('SNAP_SELECTION_CURSOR').props.onClick();await mounted.flush()
 assert.equal(h.objectContextRequest.value,null);assert.equal(mounted.menu().isOpen(),false)
 assert.equal(h.busy.value,true);assert.ok(h.objectIndividualSnapOwner.value)
 assert.equal(h.pointerMenuConflict('add'),true);assert.equal(h.open(),false)
 assert.equal(h.openObjectDelete(),false)
 const q=h.requests[0]
 assert.equal(q.url,'/api/preflight-objects-to-cursor-individual')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{target:'OBJECT_SELECTION_TO_CURSOR',objects:f.p.objects,active:object}})
 assert.equal(h.commits.length,0)
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.requests.length,2);assert.equal(h.requests[1].url,'/api/edit')
 assert.deepEqual(h.requests[1].body,{op:'objects_to_cursor_individual',object,revision:7,
  data:{...q.body.selection,sequence:1,proof:'d'.repeat(64),confirm:true}})
 assert.equal(h.commits.length,1);assert.deepEqual(h.commitOwners,[null]);assert.equal(h.busy.value,true)
 assert.equal(h.open(),false);assert.equal(h.pointerMenuConflict('view'),true)
 h.requests[1].resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,8);assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.busy.value,false)
 assert.equal(h.objectSelection.value,select);assert.deepEqual(h.state.value.objectSelection,f.p.archivedSelection)
 assert.equal(h.requests.length,2);assert.equal(mounted.listeners.size,0)
})

test('CORE18 mounted pending owner: peer/modal ABA and Escape cancel only own late proof; old cancel cannot suppress fresh exact request',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=individualSnapFixture(h)
 async function choose(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR').props.disabled,false)
  mounted.menuRow('SNAP_SELECTION_CURSOR').props.onClick();await mounted.flush()
  assert.ok(h.objectIndividualSnapOwner.value);return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-cursor-individual')
 }
 const old=await choose(),first=h.objectIndividualSnapOwner.value
 h.workspace.value='model';h.workspace.value='layout'
 assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.busy.value,false)
 const fresh=await choose(),owner=h.objectIndividualSnapOwner.value;assert.notEqual(owner,first)
 old.resolve(f.proof(old,'a'.repeat(64)));await mounted.flush()
 const cancel=h.requests.find(x=>x.url==='/api/cancel-objects-to-cursor-individual')
 assert.deepEqual(cancel.body,{object,revision:7,sequence:1,proof:'a'.repeat(64)})
 assert.equal(h.objectIndividualSnapOwner.value,owner);assert.equal(h.commits.length,0)
 cancel.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectIndividualSnapOwner.value,owner)
 let prevented=false
 h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.busy.value,false)
 fresh.resolve(f.proof(fresh,'b'.repeat(64)));await mounted.flush()
 const second=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-individual')
 assert.deepEqual(second.body,{object,revision:7,sequence:2,proof:'b'.repeat(64)})
 second.resolve({cancelled:true});await mounted.flush()
 assert.equal(h.commits.length,0);assert.equal(h.state.value.revision,7)
 const third=await choose()
 h.opSearchOpen.value=true;h.opSearchOpen.value=false
 assert.equal(h.objectIndividualSnapOwner.value,null)
 third.resolve(f.proof(third,'c'.repeat(64)));await mounted.flush()
 const last=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-individual')
 assert.equal(last.body.sequence,3);assert.equal(last.body.proof,'c'.repeat(64));last.resolve({cancelled:true})
 await mounted.flush();assert.equal(h.commits.length,0);assert.equal(mounted.listeners.size,0)
})

test('CORE18 actual mounted menus reject stale native metadata before click and during proof; stale committed reply never updates or retries',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=individualSnapFixture(h)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 const old=h.objectContextRequest.value
 // Native basis signed zero change while all eligibility predicates remain true.
 const m=h.state.value.objects[0].individualSnap,i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i))
 const raw=m.matrixBits[i];m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 assert.equal(await h.acceptObjectContext('SNAP_SELECTION_CURSOR',old),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.requests.length,0)
 m.matrixBits[i]=raw
 async function click(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  mounted.menuRow('SNAP_SELECTION_CURSOR').props.onClick();await mounted.flush()
  return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-cursor-individual')
 }
 const q=await click()
 m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.commits.length,0)
 const cancel=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-individual')
 assert.equal(cancel.body.sequence,1);cancel.resolve({cancelled:true});m.matrixBits[i]=raw;await mounted.flush()
 const next=await click();next.resolve(f.proof(next));await mounted.flush()
 assert.equal(h.commits.length,1);assert.equal(h.busy.value,true)
 // Real pointer focus interruption while commit is pending; can't claim undo.
 mounted.listeners.get('doc:focusin')({target:h.foreign})
 assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.busy.value,true)
 const retired=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-cursor-individual')
 assert.equal(retired.body.sequence,2);retired.resolve({cancelled:false})
 h.requests.findLast(x=>x.url==='/api/edit').resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false);assert.match(h.status.value,/需核验/)
 assert.equal(h.commits.length,1);assert.equal(mounted.listeners.size,0)
})

test('CORE17 / CORE18 mounted native rows have exclusive proof owners; cross-kind stale exact cancel never retires peer',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=individualSnapFixture(h,fixture('MEDIAN_POINT'))
 // A single native-shaped scene can advertise both independent capabilities.
 h.state.value={...h.state.value,objectKeepOffsetEnabled:true,objectKeepOffsetContext:structuredClone(h.state.value.objectIndividualSnapContext),
  objects:h.state.value.objects.map(o=>({...o,keepOffset:structuredClone(o.individualSnap)}))}
 async function choose(kind){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR').props.disabled,false)
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.disabled,false)
  const intent=h.objectContextRequest.value
  mounted.menuRow(kind).props.onClick();await mounted.flush()
  return {intent,request:h.requests.at(-1)}
 }
 const old=await choose('SNAP_SELECTION_CURSOR')
 assert.ok(h.objectIndividualSnapOwner.value);assert.equal(h.objectKeepOffsetOwner.value,null)
 assert.equal(await h.runKeepOffset(old.intent.scope.keep),false)
 assert.equal(h.requests.length,1);assert.equal(h.openObjectDelete(),false)
 h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){}})
 assert.equal(h.objectIndividualSnapOwner.value,null)
 const peer=await choose('SNAP_SELECTION_CURSOR_OFFSET'),owner=h.objectKeepOffsetOwner.value
 assert.ok(owner);assert.equal(h.objectIndividualSnapOwner.value,null)
 assert.equal(await h.runIndividualSnap(peer.intent.scope.individual),false)
 old.request.resolve(f.proof(old.request,'a'.repeat(64)));await mounted.flush()
 const cancel=h.requests.at(-1)
 assert.equal(cancel.url,'/api/cancel-objects-to-cursor-individual')
 assert.deepEqual(cancel.body,{object,revision:7,sequence:1,proof:'a'.repeat(64)})
 cancel.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectKeepOffsetOwner.value,owner)
 h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){}})
 peer.request.reject(Error('Retired native proof'));await mounted.flush()
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,false);assert.equal(h.commits.length,0)
 const fresh=await choose('SNAP_SELECTION_CURSOR')
 fresh.request.resolve(f.proof(fresh.request,'b'.repeat(64)));await mounted.flush()
 assert.equal(h.requests.at(-1).url,'/api/edit')
 assert.equal(h.requests.at(-1).body.op,'objects_to_cursor_individual')
 // The committed reply must still match full native authority and real selection.
 h.requests.at(-1).resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,8);assert.equal(h.objectKeepOffsetOwner.value,null)
 assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.commits.length,1)
})

test('CORE18 singleton and all five pivots through mounted menu, one click-time proof and no passive network',async t=>{
 for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']){
  const h=runtime(t),mounted=mountPolicyRoute(t,h),f=individualSnapFixture(h,fixture(pivot,true))
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR').props.disabled,false)
  assert.equal(mounted.menuRow('SNAP_SELECTION_CURSOR_OFFSET').props.disabled,true)
  assert.equal(h.requests.length,0)
  mounted.menuRow('SNAP_SELECTION_CURSOR').props.onClick();await mounted.flush()
  const q=h.requests[0];assert.deepEqual(q.body.selection,{target:'OBJECT_SELECTION_TO_CURSOR',objects:[object],active:object})
  q.resolve(f.proof(q));await mounted.flush();assert.equal(h.requests[1].url,'/api/edit')
  h.requests[1].resolve(f.result());await mounted.flush();assert.equal(h.state.value.revision,8)
  assert.equal(h.busy.value,false);assert.equal(h.objectIndividualSnapOwner.value,null)
 }
})
function activeSnapFixture(h,p=activeFixture('CURSOR')){
 function state(after=false){
  const raw=activeFixtureState(p,after)
  return {...raw,mesh:{...originalMesh,...raw.mesh}}
 }
 h.state.value=state();h.objectSelection.value={active:object,selected:[...p.objects]}
 const proof=(request,token='d'.repeat(64))=>({...structuredClone(p),revision:request.body.revision,sequence:request.body.sequence,proof:token})
 return {p,proof,result:()=>state(true)}
}
test('CORE19 actual mounted Snap child: capability and raw native scope gate, click-time proof only, exact authority and retained browser selection',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=activeSnapFixture(h),source=h.state.value
 const select=h.objectSelection.value
 // No passive native proof on menu open or entering Snap, gate off disables.
 h.state.value={...source,objectActiveSnapEnabled:false}
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_ACTIVE').props.disabled,true)
 assert.equal(h.requests.length,0);h.objectContextMenu.value.close();await mounted.flush()
 h.state.value=source
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_ACTIVE').props.disabled,false)
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 mounted.menuRow('SNAP_SELECTION_ACTIVE').props.onClick();await mounted.flush()
 assert.equal(h.objectContextRequest.value,null);assert.equal(mounted.menu().isOpen(),false)
 assert.equal(h.busy.value,true);assert.ok(h.objectActiveSnapOwner.value)
 assert.equal(h.pointerMenuConflict('add'),true);assert.equal(h.open(),false)
 assert.equal(h.openObjectDelete(),false)
 const q=h.requests[0]
 assert.equal(q.url,'/api/preflight-objects-to-active')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{target:'OBJECT_SELECTION_TO_ACTIVE',objects:f.p.objects,active:object}})
 assert.equal(h.commits.length,0)
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.requests.length,2);assert.equal(h.requests[1].url,'/api/edit')
 assert.deepEqual(h.requests[1].body,{op:'objects_to_active',object,revision:7,
  data:{...q.body.selection,sequence:1,proof:'d'.repeat(64),confirm:true}})
 assert.equal(h.commits.length,1);assert.deepEqual(h.commitOwners,[null]);assert.equal(h.busy.value,true)
 assert.equal(h.open(),false);assert.equal(h.pointerMenuConflict('view'),true)
 h.requests[1].resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,8);assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.busy.value,false)
 assert.equal(h.objectSelection.value,select);assert.deepEqual(h.state.value.objectSelection,f.p.archivedSelection)
 assert.equal(h.requests.length,2);assert.equal(mounted.listeners.size,0)
})

test('CORE19 mounted pending owner: peer/modal ABA and Escape cancel only own late proof; old cancel cannot suppress fresh exact request',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=activeSnapFixture(h)
 async function choose(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_ACTIVE').props.disabled,false)
  mounted.menuRow('SNAP_SELECTION_ACTIVE').props.onClick();await mounted.flush()
  assert.ok(h.objectActiveSnapOwner.value);return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-active')
 }
 const old=await choose(),first=h.objectActiveSnapOwner.value
 h.workspace.value='model';h.workspace.value='layout'
 assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.busy.value,false)
 const fresh=await choose(),owner=h.objectActiveSnapOwner.value;assert.notEqual(owner,first)
 old.resolve(f.proof(old,'a'.repeat(64)));await mounted.flush()
 const cancel=h.requests.find(x=>x.url==='/api/cancel-objects-to-active')
 assert.deepEqual(cancel.body,{object,revision:7,sequence:1,proof:'a'.repeat(64)})
 assert.equal(h.objectActiveSnapOwner.value,owner);assert.equal(h.commits.length,0)
 cancel.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectActiveSnapOwner.value,owner)
 let prevented=false
 h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){prevented=true}})
 assert.equal(prevented,true);assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.busy.value,false)
 fresh.resolve(f.proof(fresh,'b'.repeat(64)));await mounted.flush()
 const second=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-active')
 assert.deepEqual(second.body,{object,revision:7,sequence:2,proof:'b'.repeat(64)})
 second.resolve({cancelled:true});await mounted.flush()
 assert.equal(h.commits.length,0);assert.equal(h.state.value.revision,7)
 const third=await choose()
 h.opSearchOpen.value=true;h.opSearchOpen.value=false
 assert.equal(h.objectActiveSnapOwner.value,null)
 third.resolve(f.proof(third,'c'.repeat(64)));await mounted.flush()
 const last=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-active')
 assert.equal(last.body.sequence,3);assert.equal(last.body.proof,'c'.repeat(64));last.resolve({cancelled:true})
 await mounted.flush();assert.equal(h.commits.length,0);assert.equal(mounted.listeners.size,0)
})

test('CORE19 actual mounted menus reject stale native metadata before click and during proof; stale committed reply never updates or retries',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=activeSnapFixture(h)
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 const old=h.objectContextRequest.value
 // Native basis signed zero change while all eligibility predicates remain true.
 const m=h.state.value.objects.find(o=>o.name===object).activeSnap,i=m.matrix.findIndex((v,i)=>v===0&&![3,7,11].includes(i))
 const raw=m.matrixBits[i];m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 assert.equal(await h.acceptObjectContext('SNAP_SELECTION_ACTIVE',old),false)
 h.objectContextMenu.value.close();await mounted.flush();assert.equal(h.requests.length,0)
 m.matrixBits[i]=raw
 async function click(){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  mounted.menuRow('SNAP_SELECTION_ACTIVE').props.onClick();await mounted.flush()
  return h.requests.findLast(x=>x.url==='/api/preflight-objects-to-active')
 }
 const q=await click()
 m.matrixBits[i]=raw==='00000000'?'00000080':'00000000'
 q.resolve(f.proof(q));await mounted.flush()
 assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.commits.length,0)
 const cancel=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-active')
 assert.equal(cancel.body.sequence,1);cancel.resolve({cancelled:true});m.matrixBits[i]=raw;await mounted.flush()
 const next=await click();next.resolve(f.proof(next));await mounted.flush()
 assert.equal(h.commits.length,1);assert.equal(h.busy.value,true)
 // Real pointer focus interruption while commit is pending; can't claim undo.
 mounted.listeners.get('doc:focusin')({target:h.foreign})
 assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.busy.value,true)
 const retired=h.requests.findLast(x=>x.url==='/api/cancel-objects-to-active')
 assert.equal(retired.body.sequence,2);retired.resolve({cancelled:false})
 h.requests.findLast(x=>x.url==='/api/edit').resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,7);assert.equal(h.busy.value,false);assert.match(h.status.value,/需核验/)
 assert.equal(h.commits.length,1);assert.equal(mounted.listeners.size,0)
})


test('CORE17 / CORE18 / CORE19 simultaneous capabilities keep independent exclusive UI owners; exact late cancels never retire peers',async t=>{
 const h=runtime(t),mounted=mountPolicyRoute(t,h),f=activeSnapFixture(h,activeFixture('MEDIAN_POINT'))
 h.state.value={...h.state.value,objectKeepOffsetEnabled:true,objectIndividualSnapEnabled:true,
  objectKeepOffsetContext:structuredClone(h.state.value.objectActiveSnapContext),
  objectIndividualSnapContext:structuredClone(h.state.value.objectActiveSnapContext),
  objects:h.state.value.objects.map(o=>({...o,keepOffset:structuredClone(o.activeSnap),individualSnap:structuredClone(o.activeSnap)}))}
 const cancel=()=>h.keyboard({code:'Escape',target:h.canvas,keyCode:27,preventDefault(){}})
 async function choose(kind){
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  for(const row of ['SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE'])assert.equal(mounted.menuRow(row).props.disabled,false)
  const intent=h.objectContextRequest.value
  mounted.menuRow(kind).props.onClick();await mounted.flush()
  return {intent,request:h.requests.at(-1)}
 }
 const old=await choose('SNAP_SELECTION_ACTIVE')
 assert.ok(h.objectActiveSnapOwner.value);assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.objectKeepOffsetOwner.value,null)
 assert.equal(await h.runIndividualSnap(old.intent.scope.individual),false)
 assert.equal(await h.runKeepOffset(old.intent.scope.keep),false)
 assert.equal(h.requests.length,1);assert.equal(h.openObjectDelete(),false)
 cancel();assert.equal(h.objectActiveSnapOwner.value,null)
 const individual=await choose('SNAP_SELECTION_CURSOR'),owner=h.objectIndividualSnapOwner.value
 assert.ok(owner);assert.equal(h.objectActiveSnapOwner.value,null);assert.equal(h.objectKeepOffsetOwner.value,null)
 assert.equal(await h.runActiveSnap(individual.intent.scope.activeSnap),false)
 assert.equal(await h.runKeepOffset(individual.intent.scope.keep),false)
 old.request.resolve(f.proof(old.request,'a'.repeat(64)));await mounted.flush()
 const retired=h.requests.at(-1);assert.equal(retired.url,'/api/cancel-objects-to-active')
 assert.deepEqual(retired.body,{object,revision:7,sequence:1,proof:'a'.repeat(64)})
 retired.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectIndividualSnapOwner.value,owner)
 cancel();assert.equal(h.objectIndividualSnapOwner.value,null)
 const offset=await choose('SNAP_SELECTION_CURSOR_OFFSET'),offsetOwner=h.objectKeepOffsetOwner.value
 assert.ok(offsetOwner);assert.equal(h.objectActiveSnapOwner.value,null)
 assert.equal(await h.runActiveSnap(offset.intent.scope.activeSnap),false)
 assert.equal(await h.runIndividualSnap(offset.intent.scope.individual),false)
 // Synthetic native-shaped individual plan for this exact same source
 // scene, not generated geometry: all coords are small exact integers and
 // the individual destination is the separately recorded cursor.
 const {anchor,anchorBits,...oldPlan}=structuredClone(f.p)
 oldPlan.kind='OBJECT_INDIVIDUAL_SNAP';oldPlan.target='OBJECT_SELECTION_TO_CURSOR'
 oldPlan.changed=[...oldPlan.nativeOrder]
 for(const m of oldPlan.members){
  m.after=[...oldPlan.cursor];m.afterBits=[...oldPlan.cursorBits]
  m.matrixAfter=[...m.matrixBefore];m.matrixAfterBits=[...m.matrixBeforeBits]
  for(const [i,j] of [[3,0],[7,1],[11,2]]){m.matrixAfter[i]=m.after[j];m.matrixAfterBits[i]=m.afterBits[j]}
 }
 individual.request.resolve({...oldPlan,revision:7,sequence:1,proof:'b'.repeat(64)});await mounted.flush()
 const late=h.requests.at(-1);assert.equal(late.url,'/api/cancel-objects-to-cursor-individual')
 assert.deepEqual(late.body,{object,revision:7,sequence:1,proof:'b'.repeat(64)})
 late.resolve({cancelled:true});await mounted.flush();assert.equal(h.objectKeepOffsetOwner.value,offsetOwner)
 cancel();offset.request.reject(Error('Retired native proof'));await mounted.flush()
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.busy.value,false);assert.equal(h.commits.length,0)
 const fresh=await choose('SNAP_SELECTION_ACTIVE')
 fresh.request.resolve(f.proof(fresh.request,'c'.repeat(64)));await mounted.flush()
 assert.equal(h.requests.at(-1).url,'/api/edit');assert.equal(h.requests.at(-1).body.op,'objects_to_active')
 h.requests.at(-1).resolve(f.result());await mounted.flush()
 assert.equal(h.state.value.revision,8);assert.deepEqual(h.state.value.transformPivot.cursorWorld,f.p.cursor)
 assert.deepEqual(h.state.value.mesh.position,f.p.anchor);assert.equal(h.objectActiveSnapOwner.value,null)
 assert.equal(h.objectKeepOffsetOwner.value,null);assert.equal(h.objectIndividualSnapOwner.value,null);assert.equal(h.commits.length,1)
})

test('CORE19 pair and all five pivots through mounted menu; singleton disabled and Cursor to Active remains distinct',async t=>{
 for(const pivot of ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']){
  const h=runtime(t),mounted=mountPolicyRoute(t,h),p=activeFixture(pivot)
  p.objects=p.objects.filter(n=>n!=='Third');p.nativeOrder=p.nativeOrder.filter(n=>n!=='Third');p.members=p.members.filter(m=>m.object!=='Third')
  const f=activeSnapFixture(h,p),before=h.state.value.mesh
  assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
  assert.equal(mounted.menuRow('SNAP_SELECTION_ACTIVE').props.disabled,false)
  assert.equal(mounted.menuRow('SNAP_CURSOR_ACTIVE').props.disabled,false)
  assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
  mounted.menuRow('SNAP_SELECTION_ACTIVE').props.onClick();await mounted.flush()
  const q=h.requests[0];assert.deepEqual(q.body.selection,{target:'OBJECT_SELECTION_TO_ACTIVE',objects:p.objects,active:object})
  q.resolve(f.proof(q));await mounted.flush();assert.equal(h.requests[1].url,'/api/edit')
  h.requests[1].resolve(f.result());await mounted.flush();assert.equal(h.state.value.revision,8)
  assert.deepEqual(h.state.value.mesh.matrix,before.matrix);assert.deepEqual(h.state.value.mesh.position,before.position)
  assert.deepEqual(h.state.value.transformPivot.cursorWorld,p.cursor)
  assert.equal(h.busy.value,false);assert.equal(h.objectActiveSnapOwner.value,null)
 }
 const h=runtime(t),mounted=mountPolicyRoute(t,h)
 activeSnapFixture(h,activeFixture('CURSOR',true))
 assert.ok(h.open());await mounted.flush();mounted.menuRow('SNAP').props.onClick();await mounted.flush()
 assert.equal(mounted.menuRow('SNAP_SELECTION_ACTIVE').props.disabled,true)
 assert.equal(mounted.menuRow('SNAP_CURSOR_ACTIVE').props.disabled,false)
 mounted.menuRow('SNAP_SELECTION_ACTIVE').props.onClick();await mounted.flush();assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 mounted.menuRow('SNAP_CURSOR_ACTIVE').props.onClick();await mounted.flush()
 assert.deepEqual(h.commits,[['cursor_place',{target:'OBJECT_ACTIVE',active:object,objects:[object]}]])
 assert.equal(h.requests.length,0);assert.equal(h.objectActiveSnapOwner.value,null)
})

function installGeometry(h,p=geometryFixture()){
 h.state.value=geometryFixtureState(p);h.name.value=p.object
 h.objectSelection.value={active:p.object,selected:[p.object]};h.doc.activeElement=h.canvas
 return p
}
const nativeGeometryReply=(p,q)=>({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:String(q.body.sequence).padStart(64,'a')})
const lastGeometry=(h,url)=>h.requests.filter(q=>q.url===url).at(-1)
const geomPre='/api/preflight-geometry-to-origin',geomCancel='/api/cancel-geometry-to-origin'
async function geometryReady(h,p){
 assert.ok(h.open());assert.ok(context.objectContextOriginAllowed(h.options().scope).includes('GEOMETRY_ORIGIN'))
 const promise=h.choose('GEOMETRY_ORIGIN');await nextTick()
 const q=lastGeometry(h,geomPre);assert.ok(q);assert.equal(h.busy.value,true)
 h.flags.geometryPortal=true;h.doc.activeElement=h.geometryButton
 h.listeners.get('focusin')?.({type:'focusin',target:h.geometryButton})
 assert.ok(h.geometryOriginOwner.value,'own real portal focus must not cancel')
 const rawReply=nativeGeometryReply(p,q)
 q.resolve(rawReply);assert.equal(await promise,true)
 // Transport envelope is mutable, but the READY owner has an exact immutable
 // canonical token/plan. Altering the original transport object cannot
 // change the confirmation or cancellation authority.
 rawReply.proof='f'.repeat(64);rawReply.positionsBeforeBits[0][0]='00000000'
 assert.equal(Object.isFrozen(h.geometryOriginOwner.value.reply),true)
 assert.equal(h.geometryOriginOwner.value.reply.proof,nativeGeometryReply(p,q).proof)
 assert.deepEqual(h.geometryOriginOwner.value.reply.positionsBeforeBits,p.positionsBeforeBits)
 assert.equal(h.commits.length,0);assert.equal(h.busy.value,true)
 return q
}
test('CORE20 actual App/menu owner preflights only, explicit native plan Apply after own dialog focus, old Origin to Cursor unchanged',async t=>{
 const h=runtime(t),p=installGeometry(h,geometryFixture('CURSOR',[5,3,1]))
 assert.ok(h.open());assert.ok(context.objectContextOriginAllowed(h.options().scope).includes('GEOMETRY_ORIGIN'))
 assert.equal(h.requests.length,0);assert.equal(h.commits.length,0)
 h.cancelObjectContext(h.options().request);h.flags.ownPortal=false
 const q=await geometryReady(h,p),plan=h.geometryOriginPlan.value
 assert.deepEqual(q.body,{object:p.object,revision:5,sequence:q.body.sequence,selection:{target:'GEOMETRY_ORIGIN',object:p.object}})
 assert.deepEqual(plan,p)
 assert.equal(h.openObjectDelete(),false);assert.equal(h.open(),false);assert.ok(h.pointerMenuConflict('edge'))
 h.doc.activeElement=h.geometryButton
 assert.equal(await h.confirmGeometryOrigin({sequence:q.body.sequence+1,plan}),false)
 assert.equal(h.commits.length,0)
 const pending=h.confirmGeometryOrigin({sequence:q.body.sequence,plan});await nextTick()
 const edit=lastGeometry(h,'/api/edit')
 assert.deepEqual(edit.body,{op:'geometry_to_origin',object:p.object,revision:5,data:{target:'GEOMETRY_ORIGIN',object:p.object,sequence:q.body.sequence,proof:nativeGeometryReply(p,q).proof,confirm:true}})
 assert.equal(await h.confirmGeometryOrigin({sequence:q.body.sequence,plan}),false)
 const result=geometryFixtureState(p,true);edit.resolve(result)
 assert.equal(await pending,true);assert.equal(h.state.value.revision,6)
 assert.equal(h.geometryOriginOwner.value,null);assert.equal(h.busy.value,false);assert.deepEqual(h.objectSelection.value,{active:p.object,selected:[p.object]})
 h.flags.geometryPortal=false;await nextTick()
 // Native post actionBlock no-op disables only the new row, not old cursor origin.
 assert.ok(h.open());assert.ok(!context.objectContextOriginAllowed(h.options().scope).includes('GEOMETRY_ORIGIN'))
})
test('CORE20 actual pending/ready exclusive owner cancel, late proof exact cleanup, invalidated ABA and outside input',async t=>{
 for(const where of ['pending','ready','foreign-modal','resize','blur','outside','raw-drift']){
  const h=runtime(t),p=installGeometry(h)
  let q,pending
  if(where==='pending'){assert.ok(h.open());pending=h.choose('GEOMETRY_ORIGIN');await nextTick();q=lastGeometry(h,geomPre)}
  else q=await geometryReady(h,p)
  const proof=nativeGeometryReply(p,q),plan=h.geometryOriginPlan.value
  if(where==='pending'||where==='ready')h.keyboard({code:'Escape',target:h.geometryButton,preventDefault(){}})
  if(where==='foreign-modal'){h.originDialog.value=true;h.originDialog.value=false}
  if(where==='resize'||where==='blur')h.windowListeners.get(where)()
  if(where==='outside')h.listeners.get('pointerdown')({type:'pointerdown',target:h.input,preventDefault(){},stopImmediatePropagation(){}})
  if(where==='raw-drift'){
   h.state.value.mesh.geometryOrigin.protectedDigest='d'.repeat(64)
   assert.equal(await h.confirmGeometryOrigin({sequence:q.body.sequence,plan}),false)
  }
  assert.equal(h.geometryOriginOwner.value,null,where);assert.equal(h.busy.value,false);assert.equal(h.commits.length,0)
  if(pending){q.resolve(proof);assert.equal(await pending,false)}
  assert.deepEqual(lastGeometry(h,geomCancel).body,{object:p.object,revision:5,sequence:q.body.sequence,proof:proof.proof})
  assert.equal(h.state.value.revision,5)
 }
})
test('CORE20 native receipt stale after explicit submission not accepted; never auto-retry or claim rollback',async t=>{
 const h=runtime(t),p=installGeometry(h),q=await geometryReady(h,p)
 const work=h.confirmGeometryOrigin({sequence:q.body.sequence,plan:h.geometryOriginPlan.value});await nextTick()
 assert.equal(h.busy.value,true)
 h.vertexGroupDocumentEpoch.value++;assert.equal(h.geometryOriginOwner.value,null)
 assert.match(h.status.value,/已提交；结果需核验/)
 lastGeometry(h,'/api/edit').resolve(geometryFixtureState(p,true))
 assert.equal(await work,false);assert.equal(h.state.value.revision,5);assert.equal(h.commits.length,1)
})

test('CORE20 late old proof exact cleanup does not close fresh confirmation; prior native peer owner prevents new preflight',async t=>{
 const h=runtime(t),p=installGeometry(h)
 for(const ref of [h.objectKeepOffsetOwner,h.objectIndividualSnapOwner,h.objectActiveSnapOwner]){
  ref.value={stage:'preflight'};assert.equal(h.open(),false);ref.value=null
 }
 assert.ok(h.open());const first=h.choose('GEOMETRY_ORIGIN');await nextTick()
 const old=lastGeometry(h,geomPre);assert.ok(h.interruptGeometryOrigin());await nextTick()
 const current=await geometryReady(h,p),owner=h.geometryOriginOwner.value,plan=h.geometryOriginPlan.value
 old.resolve(nativeGeometryReply(p,old));assert.equal(await first,false)
 assert.equal(h.geometryOriginOwner.value,owner);assert.equal(h.geometryOriginPlan.value,plan);assert.equal(h.busy.value,true)
 assert.equal(lastGeometry(h,geomCancel).body.sequence,old.body.sequence)
 assert.notEqual(old.body.sequence,current.body.sequence)
 for(const peer of ['SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','ORIGIN_CURSOR','DELETE']){
  assert.equal(await h.acceptObjectContext(peer,h.options().request),false)
 }
 assert.equal(h.commits.length,0);assert.equal(h.interruptGeometryOrigin(),true)
 assert.equal(lastGeometry(h,geomCancel).body.sequence,current.body.sequence)
})

function installAutoSmooth(h,p=autoFixture()){
 h.state.value=autoFixtureState(p);h.name.value=p.object
 h.objectSelection.value={active:p.object,selected:[p.object]};h.doc.activeElement=h.canvas
 return p
}
const autoPre='/api/preflight-object-auto-smooth',autoCancel='/api/cancel-object-auto-smooth'
const lastAuto=(h,url)=>h.requests.filter(q=>q.url===url).at(-1)
const autoReply=(p,q)=>({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:String(q.body.sequence).padStart(64,'b')})
async function openAuto(h){
 assert.ok(h.open());assert.ok(context.objectContextAllowed(h.options().scope).includes('SHADE_AUTO_SMOOTH'))
 assert.equal(await h.choose('SHADE_AUTO_SMOOTH'),true)
 assert.equal(h.autoSmoothPhase.value,'params');assert.equal(h.autoSmoothAngle.value,30)
 assert.equal(h.busy.value,true);assert.equal(h.commits.length,0)
 h.flags.autoSmoothPortal=true;h.doc.activeElement=h.autoSmoothButton
 h.listeners.get('focusin')?.({type:'focusin',target:h.autoSmoothButton})
 assert.ok(h.autoSmoothOwner.value)
 return h.autoSmoothOwner.value
}
function startAuto(h,owner){
 return h.preflightAutoSmooth({ownerId:owner.id,angle:h.autoSmoothAngle.value})
}
async function readyAuto(h,owner,p){
 const pre=startAuto(h,owner);await nextTick()
 const q=lastAuto(h,autoPre);assert.ok(q)
 const response=autoReply(p,q);q.resolve(response);assert.equal(await pre,true)
 assert.equal(h.autoSmoothPhase.value,'ready');assert.ok(h.autoSmoothPlan.value)
 return {q,response}
}
function confirmAuto(h,owner,q){
 return h.confirmAutoSmooth({ownerId:owner.id,sequence:q.body.sequence,plan:h.autoSmoothPlan.value,confirm:true})
}
test('CORE21 actual App native row and exclusive parameter→preflight→explicit Apply, true evaluated stock readback after receipt',async t=>{
 const h=runtime(t),p=installAutoSmooth(h)
 const o=await openAuto(h)
 assert.equal(h.requests.length,0,'menu open/child only opens parameter dialog')
 assert.equal(h.autoSmoothReadback.value,null)
 assert.equal(await h.confirmAutoSmooth({ownerId:o.id,sequence:1,plan:null,confirm:true}),false)
 assert.equal(h.openObjectDelete(),false);assert.ok(h.pointerMenuConflict('edge'));assert.equal(h.open(),false);h.doc.activeElement=h.autoSmoothButton
 // Outside pointerdown cannot dismiss then pass a later click into a peer.
 let stopped=false,prevented=false
 h.listeners.get('pointerdown')({type:'pointerdown',target:h.input,preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}})
 assert.ok(stopped&&prevented);assert.equal(h.autoSmoothOwner.value,o);assert.equal(h.commits.length,0)
 const {q,response}=await readyAuto(h,o,p)
 assert.deepEqual(q.body,{object:'A',revision:5,sequence:q.body.sequence,selection:{mode:'OBJECT',selected:['A'],angleDegrees:30}})
 assert.ok(Object.isFrozen(o.attempt.approval));response.proof='f'.repeat(64);response.sourceDigest='f'.repeat(64)
 assert.equal(await h.confirmAutoSmooth({ownerId:o.id,sequence:q.body.sequence,plan:h.autoSmoothPlan.value,confirm:false}),false)
 assert.equal(h.commits.length,0);assert.equal(h.busy.value,true)
 const pending=confirmAuto(h,o,q);await nextTick()
 const rq=lastAuto(h,'/api/edit');assert.ok(rq)
 assert.deepEqual(rq.body,{op:'object_auto_smooth',object:'A',revision:5,data:{mode:'OBJECT',selected:['A'],angleDegrees:30,sequence:q.body.sequence,proof:autoReply(p,q).proof,confirm:true}})
 assert.equal(await confirmAuto(h,o,q),false);assert.equal(h.commits.length,1)
 rq.resolve(autoFixtureState(p,true));assert.equal(await pending,true)
 assert.equal(h.state.value.revision,6);assert.equal(h.autoSmoothOwner.value,null);assert.equal(h.busy.value,false)
 assert.equal(h.mirror.value,true);assert.equal(h.propTab.value,'mods')
 assert.equal(h.autoSmoothReadback.value.angleBits,p.angleBits);assert.equal(h.autoSmoothReadback.value.ignoreSharpness,false)
 assert.equal(h.autoSmoothReadback.value.modifier.pinLast,true);assert.deepEqual(h.objectSelection.value,{active:'A',selected:['A']})
 h.flags.autoSmoothPortal=false;assert.ok(h.open());assert.ok(!context.objectContextAllowed(h.options().scope).includes('SHADE_AUTO_SMOOTH'))
})
test('CORE21 parameter and READY angle/sequence ABA retires exact own proof; pending late proof cannot touch fresh owner',async t=>{
 const h=runtime(t),p=installAutoSmooth(h),o=await openAuto(h)
 assert.equal(h.changeAutoSmoothAngle({ownerId:o.id,value:-0}),true);assert.equal(await startAuto(h,o),false)
 assert.equal(h.requests.length,0)
 h.changeAutoSmoothAngle({ownerId:o.id,value:30});const first=startAuto(h,o);await nextTick()
 const old=lastAuto(h,autoPre)
 h.changeAutoSmoothAngle({ownerId:o.id,value:60});h.changeAutoSmoothAngle({ownerId:o.id,value:30})
 const {q}=await readyAuto(h,o,p)
 old.resolve(autoReply(p,old));assert.equal(await first,false)
 assert.equal(h.autoSmoothOwner.value,o);assert.equal(h.autoSmoothPhase.value,'ready')
 assert.equal(lastAuto(h,autoCancel).body.sequence,old.body.sequence)
 assert.equal(h.commits.length,0)
 h.changeAutoSmoothAngle({ownerId:o.id,value:180})
 assert.equal(lastAuto(h,autoCancel).body.sequence,q.body.sequence);assert.equal(h.autoSmoothPlan.value,null)
 const alternate=autoFixture(180,2),fresh=await readyAuto(h,o,alternate)
 assert.equal(h.autoSmoothPlan.value.angleDegrees,180);assert.equal(h.autoSmoothPhase.value,'ready')
 h.keyboard({target:h.autoSmoothButton,code:'Escape',preventDefault(){}})
 assert.equal(h.autoSmoothOwner.value,null);assert.equal(h.busy.value,false);assert.equal(h.state.value.revision,5)
 assert.equal(lastAuto(h,autoCancel).body.sequence,fresh.q.body.sequence);assert.equal(h.commits.length,0)
})
test('CORE21 peer owner/foreign-modal/focus/blur/resize and source ABA cannot commit; submitted cancellation requires readback',async t=>{
 for(const where of ['peer','focus','blur','resize','raw-drift','epoch','commit']){
  const h=runtime(t),p=installAutoSmooth(h)
  if(where==='peer'){
   for(const peer of [h.objectKeepOffsetOwner,h.objectIndividualSnapOwner,h.objectActiveSnapOwner,h.geometryOriginOwner]){
    peer.value={stage:'preflight'};assert.equal(h.open(),false);peer.value=null
   }
  }
  const o=await openAuto(h),{q}=await readyAuto(h,o,p)
  if(where==='peer'){h.originDialog.value=true;h.originDialog.value=false}
  if(where==='focus')h.listeners.get('focusin')({type:'focusin',target:h.input})
  if(where==='blur'||where==='resize')h.windowListeners.get(where)()
  if(where==='raw-drift'){h.state.value.mesh.objectAutoSmooth.protectedDigest='f'.repeat(64);assert.equal(await confirmAuto(h,o,q),false)}
  if(where==='epoch')h.vertexGroupDocumentEpoch.value++
  if(where==='commit'){
   const pending=confirmAuto(h,o,q);await nextTick()
   h.vertexGroupDocumentEpoch.value++;assert.match(h.status.value,/已提交；结果需核验/)
   lastAuto(h,'/api/edit').resolve(autoFixtureState(p,true));assert.equal(await pending,false)
  }
  assert.equal(h.autoSmoothOwner.value,null,where);assert.equal(h.state.value.revision,5)
  assert.equal(h.busy.value,false);assert.equal(lastAuto(h,autoCancel).body.sequence,q.body.sequence)
  assert.equal(h.commits.length,Number(where==='commit'))
 }
})
test('CORE21 actual F3 catalog branch separately gated; native launchOperator fresh scope opens parameter only',async t=>{
 const h=runtime(t),p=installAutoSmooth(h)
 // Execute actual narrowly extracted object-shading catalog branch, not a
 // duplicate synthetic row. No unrelated catalog dependencies for this test.
 const code=app.source.slice(app.source.indexOf("  if(display.value==='object'&&(state.value?.objectShadeEnabled"),app.source.indexOf("  add('smooth-vertices'"))
 assert.match(code,/shade-auto-smooth-object/)
 const rows=[]
 const fill=new Function('display','state','captureObjectShadeScope','objectShadeLiveState','objectShadeAllowed','runObjectShading',
  'captureAutoSmoothScope','autoSmoothLiveState','openAutoSmooth','add',code)
 fill(h.display,h.state,()=>null,()=>null,()=>false,()=>false,autoSmooth.captureAutoSmoothScope,h.autoSmoothLiveState,h.openAutoSmooth,
  (id,label,aliases,path,enabled,run)=>rows.push({id,enabled,run}))
 assert.deepEqual(rows.map(r=>r.id),['shade-auto-smooth-object'])
 assert.equal(rows[0].enabled,true)
 h.opCatalog.value=rows;h.opSearchOpen.value=true;h.doc.activeElement=h.input
 h.launchOperator('shade-auto-smooth-object');await nextTick();await nextTick()
 assert.ok(h.autoSmoothOwner.value);assert.equal(h.autoSmoothPhase.value,'params');assert.equal(h.requests.length,0)
 h.interruptAutoSmooth();await nextTick()
 h.state.value.objectAutoSmoothEnabled=false
 rows.length=0
 fill(h.display,h.state,()=>null,()=>null,()=>false,()=>false,autoSmooth.captureAutoSmoothScope,h.autoSmoothLiveState,h.openAutoSmooth,
  (id,label,aliases,path,enabled,run)=>rows.push({id,enabled,run}))
 assert.deepEqual(rows,[])
})

const stockSchema={angle:{type:'FLOAT',subtype:'ANGLE',unit:'ROTATION',isArray:false,readonly:false,mode:'VALUE',attributeName:'',
 hardMinBits:float32Bits(0),hardMaxBits:float32Bits(Math.fround(Math.PI)),softMinBits:float32Bits(0),softMaxBits:float32Bits(Math.fround(Math.PI))},
 ignore:{type:'BOOLEAN',isArray:false,readonly:false,mode:'VALUE',attributeName:''}}
const stockDigest='a'.repeat(64)
function stockState(angle=10,revision=5){
 const s=autoFixtureState(autoFixture(angle,4),true)
 delete s.objectAutoSmooth
 s.objectAutoSmoothAngleEnabled=true;s.revision=revision;s.mesh.objectAutoSmoothAngleStock={block:null,inputSchema:structuredClone(stockSchema),protectedDigest:stockDigest}
 return s
}
function startStock(h,{enabled=true}={}){
 const s=stockState();s.objectAutoSmoothAngleEnabled=enabled;h.state.value=s
 h.name.value='A';h.objectSelection.value={active:'A',selected:['A']};h.propTab.value='mods';h.doc.activeElement=h.stockAngleEntry
 return s
}
function openStock(h){
 assert.equal(h.stockAngleEligible.value,true)
 assert.equal(h.openStockAngle({currentTarget:h.stockAngleEntry}),true)
 h.flags.stockAnglePortal=true;h.doc.activeElement=h.stockAngleApply
 return h.stockAngleOwner.value
}
function stockReply(h,q){
 const plan={kind:'OBJECT_AUTO_SMOOTH_ANGLE',object:q.body.object,...q.body.selection,...autoSmoothAngleWitness(q.body.selection.angleDegrees),
  nativeVersion:[...autoSmoothVersion],buildHash:autoSmoothBuildHash,stockBefore:structuredClone(h.state.value.mesh.objectAutoSmoothStock),
  context:structuredClone(h.state.value.objectAutoSmoothContext),protectedDigest:stockDigest,inputSchema:structuredClone(stockSchema)}
 return {...plan,revision:q.body.revision,sequence:q.body.sequence,proof:String(q.body.sequence).padStart(64,'b')}
}
async function stockReady(h,o,angle=30){
 assert.equal(h.changeStockAngle({ownerId:o.id,value:angle}),true)
 const pending=h.preflightStockAngle({ownerId:o.id,angle});await nextTick()
 const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-object-auto-smooth-angle')
 q.resolve(stockReply(h,q));assert.equal(await pending,true);assert.equal(h.stockAnglePhase.value,'ready')
 return {ownerId:o.id,sequence:o.attempt.sequence,plan:h.stockAnglePlan.value,confirm:true}
}
function stockPost(event){
 const s=stockState(event.plan.angleDegrees,6)
 s.objectAutoSmoothAngle={...structuredClone(event.plan),stockAfter:structuredClone(s.mesh.objectAutoSmoothStock),
  actualProtectedDigest:stockDigest,inputSchemaAfter:structuredClone(stockSchema)}
 return s
}
test('CORE22 actual App modifier panel: default-off and raw f32 no-op; exact READY and Apply, readback only, peer menus blocked',async t=>{
 const h=runtime(t);startStock(h,{enabled:false});assert.equal(h.stockAngleEligible.value,false);assert.equal(h.openStockAngle({currentTarget:h.stockAngleEntry}),false)
 startStock(h);const o=openStock(h)
 assert.equal(h.requests.length,0);assert.equal(h.stockAngleDraft.value,null);assert.equal(h.busy.value,true)
 assert.equal(h.pointerMenuConflict('object-context'),true);assert.equal(h.openObjectDelete(),false)
 assert.equal(await h.confirmStockAngle({ownerId:o.id,confirm:true}),false)
 h.changeStockAngle({ownerId:o.id,value:10.0000000001});assert.equal(await h.preflightStockAngle({ownerId:o.id,angle:10.0000000001}),false)
 const ev=await stockReady(h,o,30);assert.equal(h.requests.length,1)
 const send=h.confirmStockAngle(ev);await nextTick()
 const q=h.requests.at(-1);assert.equal(q.url,'/api/edit');assert.equal(q.body.op,'object_auto_smooth_angle');assert.equal(q.body.data.angleDegrees,30)
 assert.equal(await h.confirmStockAngle(ev),false);q.resolve(stockPost(ev));assert.equal(await send,true);h.flags.stockAnglePortal=false
 assert.equal(h.state.value.revision,6);assert.equal(h.stockAngleOwner.value,null);assert.equal(h.busy.value,false)
 assert.equal(h.autoSmoothReadback.value.angleBits,ev.plan.angleBits);assert.equal(h.commits.length,1)
})
test('CORE22 actual modal and peer ABA, pending late exact cancel does not touch newer attempt; submitted result is not retried',async t=>{
 const h=runtime(t);startStock(h);let o=openStock(h)
 h.changeStockAngle({ownerId:o.id,value:30});const pending=h.preflightStockAngle({ownerId:o.id,angle:30});await nextTick();const q=h.requests.at(-1)
 const lateReply=stockReply(h,q)
 h.changeStockAngle({ownerId:o.id,value:60})
 const newer=h.preflightStockAngle({ownerId:o.id,angle:60});await nextTick();const q2=h.requests.at(-1)
 q.resolve(lateReply);assert.equal(await pending,false);const lateCancel=h.requests.at(-1)
 assert.equal(lateCancel.url,'/api/cancel-object-auto-smooth-angle');assert.equal(lateCancel.body.proof,lateReply.proof);lateCancel.resolve({})
 q2.resolve(stockReply(h,q2));assert.equal(await newer,true);assert.equal(h.stockAnglePlan.value.angleDegrees,60)
 // Outside pointer is blocked, not passed through underlying control.
 let stopped=false,prevented=false
 h.listeners.get('pointerdown')({type:'pointerdown',target:h.input,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}})
 assert.ok(stopped&&prevented&&h.stockAngleOwner.value===o)
 h.geometryOriginOwner.value={stage:'preflight'}
 assert.equal(h.stockAngleOwner.value,null);h.geometryOriginOwner.value=null;h.flags.stockAnglePortal=false
 const retired=h.requests.at(-1);assert.equal(retired.url,'/api/cancel-object-auto-smooth-angle');retired.resolve({})
 assert.equal(h.commits.length,0)
 h.joinDialog.value=false
 o=openStock(h);const event=await stockReady(h,o,180)
 const send=h.confirmStockAngle(event);await nextTick();const editReq=h.requests.at(-1)
 h.workspace.value='other';h.workspace.value='layout';h.flags.stockAnglePortal=false
 editReq.resolve(stockPost(event));assert.equal(await send,false);assert.equal(h.state.value.revision,5);assert.equal(h.commits.length,1)
})

test('CORE23 actual RMB owner routes native second item only and confirms with exact actual public before receipt',async t=>{
 const h=runtime(t),p=originFixture()
 h.state.value=originFixtureState(p);h.name.value=p.object
 h.objectSelection.value={active:p.object,selected:[p.object]}
 assert.ok(h.open());assert.ok(context.objectContextOriginAllowed(h.options().scope).includes('ORIGIN_GEOMETRY'))
 assert.ok(!context.objectContextOriginAllowed(h.options().scope).includes('GEOMETRY_ORIGIN'))
 assert.equal(h.requests.length,0)
 const preview=h.choose('ORIGIN_GEOMETRY');await nextTick()
 const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-origin-to-geometry')
 assert.deepEqual(q.body.selection,{target:'ORIGIN_GEOMETRY',object:'A'})
 h.flags.originToGeometryPortal=true;h.doc.activeElement=h.originToGeometryButton
 h.listeners.get('focusin')?.({type:'focusin',target:h.originToGeometryButton})
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToGeometryPlan.value
 assert.deepEqual(plan.transformBefore.origin,[10,-5,2]);assert.deepEqual(plan.transformAfterExpected.origin,[13,-4,2.5])
 assert.equal(await h.confirmOriginToGeometry({sequence:q.body.sequence,plan}),false)
 assert.equal(h.commits.length,0)
 const pending=h.confirmOriginToGeometry({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1)
 assert.equal(edit.url,'/api/edit');assert.equal(edit.body.op,'origin_to_geometry')
 edit.resolve(originFixtureState(p,true));assert.equal(await pending,true)
 assert.equal(h.originToGeometryOwner.value,null);assert.equal(h.state.value.revision,8)
 assert.equal(h.geometryOriginOwner.value,null)
 assert.deepEqual(h.state.value.mesh.originToGeometry.worldBits,p.worldBits)
})

test('CORE23 submitted actual receipt cannot be accepted after connected own portal disappears before transport resolves',async t=>{
 const h=runtime(t),p=originFixture()
 h.state.value=originFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 const original=h.state.value
 assert.ok(h.open());const preview=h.choose('ORIGIN_GEOMETRY');await nextTick()
 const q=h.requests.at(-1);h.flags.originToGeometryPortal=true;h.doc.activeElement=h.originToGeometryButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToGeometryPlan.value,pending=h.confirmOriginToGeometry({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1);assert.equal(edit.url,'/api/edit')
 h.flags.originToGeometryPortal=false;h.doc.activeElement=h.canvas
 edit.resolve(originFixtureState(p,true));assert.equal(await pending,false)
 assert.equal(h.state.value,original);assert.equal(h.state.value.revision,7)
 assert.equal(h.originToGeometryOwner.value,null);assert.match(h.status.value,/核验/)
})

test('CORE24 actual RMB owner routes native fourth Surface item only and confirms with exact actual public before receipt',async t=>{
 const h=runtime(t),p=surfaceFixture()
 h.state.value=surfaceFixtureState(p);h.name.value=p.object
 h.objectSelection.value={active:p.object,selected:[p.object]}
 assert.ok(h.open());assert.ok(context.objectContextOriginAllowed(h.options().scope).includes('ORIGIN_CENTER_OF_MASS'))
 assert.ok(!context.objectContextOriginAllowed(h.options().scope).includes('GEOMETRY_ORIGIN'))
 assert.ok(!context.objectContextOriginAllowed(h.options().scope).includes('ORIGIN_GEOMETRY'))
 assert.ok(!context.objectContextOriginAllowed(h.options().scope).includes('ORIGIN_CENTER_OF_VOLUME'))
 assert.equal(h.requests.length,0)
 const preview=h.choose('ORIGIN_CENTER_OF_MASS');await nextTick()
 const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-origin-to-surface')
 assert.deepEqual(q.body.selection,{target:'ORIGIN_CENTER_OF_MASS',object:'A'})
 h.flags.originToSurfacePortal=true;h.doc.activeElement=h.originToSurfaceButton
 h.listeners.get('focusin')?.({type:'focusin',target:h.originToSurfaceButton})
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToSurfacePlan.value
 assert.deepEqual(plan.transformBefore.origin,[10,-5,2]);assert.deepEqual(plan.transformAfterExpected.origin,[23,1.5,2])
 assert.equal(await h.confirmOriginToSurface({sequence:q.body.sequence,plan}),false)
 assert.equal(h.commits.length,0)
 const pending=h.confirmOriginToSurface({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1)
 assert.equal(edit.url,'/api/edit');assert.equal(edit.body.op,'origin_to_surface')
 edit.resolve(surfaceFixtureState(p,true));assert.equal(await pending,true)
 assert.equal(h.originToSurfaceOwner.value,null);assert.equal(h.state.value.revision,8)
 assert.equal(h.geometryOriginOwner.value,null)
 assert.deepEqual(h.state.value.mesh.originToSurface.worldBits,p.worldBits)
})

test('CORE24 submitted actual receipt cannot be accepted after connected own portal disappears before transport resolves',async t=>{
 const h=runtime(t),p=surfaceFixture()
 h.state.value=surfaceFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 const original=h.state.value
 assert.ok(h.open());const preview=h.choose('ORIGIN_CENTER_OF_MASS');await nextTick()
 const q=h.requests.at(-1);h.flags.originToSurfacePortal=true;h.doc.activeElement=h.originToSurfaceButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToSurfacePlan.value,pending=h.confirmOriginToSurface({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1);assert.equal(edit.url,'/api/edit')
 h.flags.originToSurfacePortal=false;h.doc.activeElement=h.canvas
 edit.resolve(surfaceFixtureState(p,true));assert.equal(await pending,false)
 assert.equal(h.state.value,original);assert.equal(h.state.value.revision,7)
 assert.equal(h.originToSurfaceOwner.value,null);assert.match(h.status.value,/核验/)
})


test('CORE24 RMB actual submitted receipt refuses canvas focus-away/back while still connected; no retry or accept',async t=>{
 const h=runtime(t),p=surfaceFixture()
 h.state.value=surfaceFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 const original=h.state.value
 assert.ok(h.open());const preview=h.choose('ORIGIN_CENTER_OF_MASS');await nextTick()
 const q=h.requests.at(-1);h.flags.originToSurfacePortal=true;h.doc.activeElement=h.originToSurfaceButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToSurfacePlan.value,pending=h.confirmOriginToSurface({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1);assert.equal(edit.url,'/api/edit')
 h.doc.activeElement=h.canvas;h.listeners.get('focusin')?.({type:'focusin',target:h.canvas})
 assert.equal(h.originToSurfaceOwner.value,null)
 h.doc.activeElement=h.originToSurfaceButton
 edit.resolve(surfaceFixtureState(p,true));assert.equal(await pending,false)
 assert.equal(h.state.value,original);assert.equal(h.state.value.revision,7);assert.equal(h.commits.length,1)
})


test('CORE24 actual Close during submitted request retires local receipt, does not claim undone or retry',async t=>{
 const h=runtime(t),p=surfaceFixture()
 h.state.value=surfaceFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 const original=h.state.value
 assert.ok(h.open());const preview=h.choose('ORIGIN_CENTER_OF_MASS');await nextTick()
 const q=h.requests.at(-1);h.flags.originToSurfacePortal=true;h.doc.activeElement=h.originToSurfaceButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true)
 const plan=h.originToSurfacePlan.value,pending=h.confirmOriginToSurface({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const edit=h.requests.at(-1);assert.equal(edit.url,'/api/edit')
 assert.equal(h.doc.activeElement,h.originToSurfaceCancel);assert.equal(h.busy.value,true)
 assert.equal(h.interruptOriginToSurface(),true);assert.equal(h.busy.value,true)
 assert.match(h.status.value,/已提交；结果需核验/);assert.doesNotMatch(h.status.value,/未写入/)
 const cancel=h.requests.at(-1);assert.equal(cancel.url,'/api/cancel-origin-to-surface');cancel.resolve({cancelled:false})
 edit.resolve(surfaceFixtureState(p,true));assert.equal(await pending,false)
 assert.equal(h.state.value,original);assert.equal(h.commits.length,1);assert.equal(h.busy.value,false)
})

test('CORE25 actual App RMB routing consumes component proof then accepts only matching own Volume preflight and actual public receipt',async t=>{
 const h=runtime(t),p=volumeFixture()
 h.state.value=volumeFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 assert.ok(h.open());assert.ok(context.objectContextOriginAllowed(h.options().scope).includes('ORIGIN_CENTER_OF_VOLUME'))
 assert.equal(await h.choose('ORIGIN_CENTER_OF_VOLUME',h.options().request,false),false);assert.equal(h.requests.length,0)
 assert.ok(h.open());const preview=h.choose('ORIGIN_CENTER_OF_VOLUME');await nextTick()
 const q=h.requests.at(-1);assert.equal(q.url,'/api/preflight-origin-to-volume');assert.deepEqual(q.body.selection,{target:'ORIGIN_CENTER_OF_VOLUME',object:'A'})
 h.flags.originToVolumePortal=true;h.doc.activeElement=h.originToVolumeButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)})
 assert.equal(await preview,true);assert.equal(h.state.value.revision,7)
 const plan=h.originToVolumePlan.value,edit=h.confirmOriginToVolume({sequence:q.body.sequence,plan,confirm:true})
 await nextTick();const r=h.requests.at(-1);assert.equal(r.url,'/api/edit');assert.equal(r.body.op,'origin_to_volume');assert.equal(h.doc.activeElement,h.originToVolumeCancel)
 r.resolve(volumeFixtureState(p,true));assert.equal(await edit,true);assert.equal(h.state.value.revision,8);assert.equal(h.originToVolumeOwner.value,null)
})

test('CORE25 actual App RMB await-nextTick bridge sticky focus/portal/pointer/window ABA prevents preflight, never revives original scope',async t=>{
 const h=runtime(t),p=volumeFixture()
 h.state.value=volumeFixtureState(p);h.name.value=p.object;h.objectSelection.value={active:p.object,selected:[p.object]}
 for(const fault of ['focus','portal','pointer','blur','resize','scroll']){
  assert.ok(h.open(),fault);const req=h.options().request,pending=h.choose('ORIGIN_CENTER_OF_VOLUME',req)
  if(fault==='focus'){
   h.doc.activeElement=h.input;h.listeners.get('focusin')?.({type:'focusin',target:h.input})
   h.doc.activeElement=h.canvas;h.listeners.get('focusin')?.({type:'focusin',target:h.canvas})
  }else if(fault==='portal'){const rogue={matches:()=>true,querySelectorAll:()=>[]};const observer=h.volumeRecords.at(-1);assert.ok(observer&&!observer.closed);observer.records.push({type:'childList',addedNodes:[rogue],removedNodes:[rogue]})}
  else if(fault==='pointer'){assert.ok(h.listeners.has('pointerdown'));h.listeners.get('pointerdown')({type:'pointerdown',target:h.canvas})}
  else{assert.ok(h.windowListeners.has(fault));h.windowListeners.get(fault)()}
  await nextTick();assert.equal(h.requests.length,0,fault+' must not launch preflight');assert.equal(await pending,false,fault);assert.equal(h.objectContextRequest.value,null);assert.equal(h.originToVolumeOwner.value,null)
  assert.equal(await h.choose('ORIGIN_CENTER_OF_VOLUME',req),false);assert.equal(h.requests.length,0)
  assert.equal(h.listeners.has('focusin'),false);assert.equal(h.windowListeners.has('blur'),false)
 }
 assert.ok(h.open());const preview=h.choose('ORIGIN_CENTER_OF_VOLUME');await nextTick();assert.equal(h.requests.at(-1).url,'/api/preflight-origin-to-volume')
 const q=h.requests.at(-1);h.flags.originToVolumePortal=true;h.doc.activeElement=h.originToVolumeButton
 q.resolve({...structuredClone(p),revision:q.body.revision,sequence:q.body.sequence,proof:'a'.repeat(64)});assert.equal(await preview,true)
 assert.equal(h.interruptOriginToVolume(),true);assert.equal(h.state.value.revision,7)
})
