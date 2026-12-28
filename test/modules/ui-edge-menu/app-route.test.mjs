import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {captureDeleteScope,sameDeleteScope} from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import * as logic from '../../../src/modules/ui-edge-menu/edge-menu.mjs'
import * as faceLogic from '../../../src/modules/ui-face-menu/face-menu.mjs'
import {linkedPickSelection} from '../../../src/linked-select.mjs'
import {similarFaceMetric} from '../../../src/face-by-area.mjs'
import {similarFaceNormals} from '../../../src/face-by-normal.mjs'
import {similarFaceMaterials} from '../../../src/face-by-material.mjs'
import {similarEdgeLengths} from '../../../src/edge-by-length.mjs'
import {similarEdgeDirections} from '../../../src/edge-by-direction.mjs'
import {similarEdgeFaceCounts} from '../../../src/edge-by-face-count.mjs'
import {latestQueue} from '../../../src/frame-queue.js'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
import {edgeCreaseF9Scope,sameEdgeCreaseF9Scope,edgeCreaseF9Command} from '../../../src/modules/ui-31/edge-crease-f9.mjs'
import {edgeBevelWeightF9Scope,sameEdgeBevelWeightF9Scope,edgeBevelWeightF9Command} from '../../../src/modules/ui-31/edge-bevel-weight-f9.mjs'
const {ref,shallowRef,computed,watch,effectScope,nextTick,toRaw}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview','modePieModalPresent','edgeMenuRequest','faceMenuRequest','selectHoveredLinked','labels','meshPickHistory','canInset','canPokeFaces','runPokeFaces','canFaceShading','runFaceShading','canExtrude','canBevel','canBridgeRims','canRotateSelectedEdge','runRotateSelectedEdge','canEdgeSharp','runEdgeSeam','runEdgeSharp','canEdgeCrease','canUnsubdivide','openUnsubdivide','edgeCreaseOpen','applyUnsubdivide','unsubdivideOpen','unsubdivideIterations','edgeCreaseF9Live','edgeBevelWeightF9Live','canAdjustLastEdgeCrease','canAdjustLastEdgeBevelWeight','edgeCreaseF9Dialog','edgeCreaseValid','edgeCreaseMatching','openEdgeCrease','openEdgeBevelWeight','openEdgeAttribute','applyEdgeCrease']
const selected=appDeclarations(app,names).nodes
const ranges=[appRange(app,app.source.indexOf('// UI18: native Edge menu'),app.source.indexOf('// CORE13 explicit object-delete confirmation'))]
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n)))
  // The modal declaration is outside this fixture's selected runtime; provide a stable mock below.
  .filter(n=>!app.source.slice(n.start,n.end).includes('const intersectFacesOpen=')),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`gridFillDraft gridFillSession vertexCreaseOpen gltfExportOpen meshFormatExportOpen wirePreviewOwner deleteLoopBusy similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest deleteDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen limitedDissolveOpen collapseOpen vertexMenuRequest objectContextRequest uvViewProjectOpen uvFollowOpen`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],edgeFaceCounts:[1,2,1,1,1,1,1],faceMaterialKeys:[0,0],hidden:{v:[],e:[],f:[]}}
function runtime(t){
 const calls=[],previews=[],picks=[],flags={seed:0,edgePortal:false,facePortal:false,openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
 const doc={activeElement:null,querySelector:selector=>(flags.openPopup&&selector.includes('[role="dialog"]')||flags.edgePortal&&selector.includes('[role="menu"]')&&!selector.includes(':not(.edge-pointer-popup)')||flags.facePortal&&selector.includes('[role="menu"]')&&!selector.includes(':not(.face-pointer-popup)'))?{}:null}
 function element(tag,attrs={},parentNode=null){
  return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,getAttribute:k=>attrs[k]??null,
   matches:sel=>sel===tag,closest:()=>null,isContentEditable:attrs.contenteditable==='true'}
 }
 doc.body=element('body');doc.documentElement=element('html')
 const viewport=element('div',{'data-ui-region':'viewport'},doc.body)
 const canvas=element('canvas',{},viewport),sidebar=element('div',{'data-ui-region':'sidebar'},doc.body)
 const otherCanvas=element('canvas',{},sidebar),outliner=element('div',{'data-ui-region':'outliner'},doc.body)
 const input=element('input',{},sidebar),button=element('button',{},sidebar),contenteditable=element('div',{contenteditable:'true'},sidebar)
 const popup=element('div',{role:'menu'},doc.body),popupChild=element('div',{},popup)
 const uv=element('canvas',{'data-ui-region':'uv-plane'},doc.body)
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 args.refImageDialog=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''}))
 args.shapeCageOwner=null
 args.shapeKeyCage={active:()=>false}
 Object.assign(args,{openUvPointerMenu:()=>false,subdivideMeshMenuAvailable:ref(false),openSubdivideMesh:()=>{calls.push(["subdivide-mesh"]);return true},bridgeEdgeLoopsMenuAvailable:ref(false),subdivideWireMenuAvailable:ref(false),openSubdivideWire:()=>{calls.push(['subdivide-wire']);return true},
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('e'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,toRaw,edgeCreaseF9Scope,sameEdgeCreaseF9Scope,edgeCreaseF9Command,edgeBevelWeightF9Scope,sameEdgeBevelWeightF9Scope,edgeBevelWeightF9Command,linkedPickSelection,...logic,...faceLogic,captureDeleteScope,sameDeleteScope,similarFaceMetric,similarFaceNormals,similarFaceMaterials,similarEdgeLengths,similarEdgeDirections,similarEdgeFaceCounts,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shading:ref('SOLID'),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  // Current main exposes these capability refs in edgeMenuActions; keep them explicit in the test fixture.
  canScrew:ref(true),canEdgeSplit:ref(true),gridFillEligible:ref({scope:null}),canIntersectBoolean:ref(false),canWireframe:ref(false),intersectFacesOpen:ref(false),intersectDraft:shallowRef(null),intersectSeparateMode:ref('ALL'),intersectThreshold:ref(.0001),intersectSolver:ref('FAST'),
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>{calls.push(['edit',...v]);return true},
  extrudeNormalsEligible:ref({scope:{}}),individualExtrudeEligible:ref({scope:{}}),solidifyFacesEligible:ref({scope:{}}),canTriangulateFaces:ref(true),canJoinTriPair:ref(true),
  openExtrudeNormals:()=>{calls.push(['extrude-normals']);return true},openIndividualExtrude:()=>{calls.push(['individual-extrude']);return true},openTriangulateFaces:()=>{calls.push(['triangulate']);return true},openJoinTriPair:()=>{calls.push(['tri-pair']);return true},openSolidifyFaces:()=>{calls.push(['solidify']);return true},
  loopContext:ref('ready'),openInset:(...args)=>{calls.push(['bevel',...args]);return true},openBridgeRims:()=>{calls.push(['bridge']);return true},quickCut:()=>{calls.push(['loop']);return true},

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{hoveredLinkedElement:(source,raw,domain)=>{picks.push({source,raw,domain});return flags.seed},weldPreview:()=>{},insetPreview:()=>{},isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','pointerMenuConflict','edgeMenu','edgeMenuRequest','cancelEdgeMenu','acceptEdgeMenu','openEdgeMenu','edgeMenuScope','edgeMenuActions','edgeMenuButton','edgeMenuButtonDisabled','openEdgeMenuFromButton','canUnsubdivide','openUnsubdivide','edgeCreaseOpen','applyUnsubdivide','unsubdivideOpen','unsubdivideIterations','edgeCreaseOpen','edgeCreaseValue','applyEdgeCrease','faceMenu','faceMenuRequest','cancelFaceMenu','acceptFaceMenu','openFaceMenu','faceMenuButton','faceMenuButtonDisabled','openFaceMenuFromButton','meshPickHistory']))
 let popupOptions=null,faceOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelEdgeMenu(popupOptions.request)}}
 api.edgeMenu.value=menu
 const faceMenu={openAt(o){faceOptions=o;return !flags.refuseOpen},close(){if(faceOptions)api.cancelFaceMenu(faceOptions.request)}}
 api.faceMenu.value=faceMenu
 const edgeButton=element('button',{},viewport)
 edgeButton.getBoundingClientRect=()=>({left:15,right:55,top:4,bottom:20})
 canvas.getBoundingClientRect=()=>({left:90,right:690,top:70,bottom:570})
 api.edgeMenuButton.value=edgeButton
 const faceButton=element('button',{},viewport);faceButton.getBoundingClientRect=edgeButton.getBoundingClientRect;api.faceMenuButton.value=faceButton
 const keyFor={KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e',KeyL:'l'}
 function press(code='KeyE',options={ctrlKey:true}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code]??code,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,picks,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,edgeButton,faceButton,faceMenu,faceOptions:()=>faceOptions,options:()=>popupOptions}
}


const pressEdge=(h,extra={})=>h.press('KeyE',{ctrlKey:true,...extra})
const single=['EXTRUDE','BEVEL','SCREW','ROTATE_CW','ROTATE_CCW','EDGE_COLLAPSE','EDGE_SPLIT','LOOP_CUT','BEVEL_WEIGHT','CREASE','MARK_SEAM','CLEAR_SEAM','MARK_SHARP','CLEAR_SHARP','MARK_FREESTYLE','CLEAR_FREESTYLE']
test('actual App Ctrl+E exact main canvas edge scope, unchanged selection on open/cancel, existing capability rows only',async t=>{
 const h=runtime(t);h.sel.value=[1]
 const before=h.snapshot()
 for(const target of [h.input,h.otherCanvas,h.outliner,h.uv])assert.equal(pressEdge(h,{target}),false)
 assert.equal(pressEdge(h,{activeElement:h.input}),false)
 for(const flag of ['shiftKey','metaKey','altKey','isComposing','repeat'])assert.equal(pressEdge(h,{[flag]:true}),false)
 for(const mode of ['v','f']){h.mode.value=mode;assert.equal(pressEdge(h),false)}
 h.mode.value='e'
 assert.ok(pressEdge(h));assert.deepEqual(h.options().allowed,single)
 assert.deepEqual([h.options().clientX,h.options().clientY],[431,317])
 assert.equal(h.options().viewport,h.canvas);h.unchanged(before)
 assert.equal(await h.acceptEdgeMenu('SUBDIVIDE',h.options().request),false);h.unchanged(before)
 assert.ok(pressEdge(h));h.menu.close();h.unchanged(before)
 h.sel.value=[0,1,2,3,4,5];assert.ok(pressEdge(h))
 assert.ok(h.options().allowed.includes('BRIDGE'));assert.ok(!h.options().allowed.includes('BEVEL'));h.menu.close()
 h.sel.value=[];assert.equal(pressEdge(h),false)
 h.sel.value=[1];h.mesh.value={...quad,hidden:{v:[],e:[1],f:[]}};assert.equal(pressEdge(h),false)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App connects precise existing preview/parameter and native attribute routes with no immediate writes on staged choices',async t=>{
 const h=runtime(t);h.sel.value=[1]
 for(const [id,expected] of [['EXTRUDE',['extrude']],['BEVEL',['bevel',h.canvas,false,'bevel_edge']],['LOOP_CUT',['loop']]]){
  assert.ok(pressEdge(h));assert.equal(await h.acceptEdgeMenu(id,h.options().request),true)
  assert.deepEqual(h.calls.at(-1),expected)
 }
 h.sel.value=[0,1,2,3,4,5];assert.ok(pressEdge(h));assert.equal(await h.acceptEdgeMenu('BRIDGE',h.options().request),true);assert.deepEqual(h.calls.at(-1),['bridge'])
 h.sel.value=[1]
 for(const [id,op] of [['BEVEL_WEIGHT','edge_bevel_weight'],['CREASE','edge_crease']]){
  const before=h.calls.length;assert.ok(pressEdge(h));assert.equal(await h.acceptEdgeMenu(id,h.options().request),true)
  assert.equal(h.edgeCreaseOpen.value,true);assert.equal(h.calls.length,before)
  h.edgeCreaseValue.value=.35;h.applyEdgeCrease();assert.deepEqual(h.calls.at(-1),['edit',op,{mode:'e',ids:[1],value:.35},'Cube'])
 }
 for(const [id,op,field,value] of [['ROTATE_CW','rotate_edge','ccw',false],['ROTATE_CCW','rotate_edge','ccw',true],['MARK_SEAM','edge_seam_native','clear',false],['CLEAR_SEAM','edge_seam_native','clear',true],['MARK_SHARP','edge_sharp_native','clear',false],['CLEAR_SHARP','edge_sharp_native','clear',true]]){
  assert.ok(pressEdge(h));const intent=h.options().request;assert.equal(await h.acceptEdgeMenu(id,intent),true)
  assert.deepEqual(h.calls.at(-1),['edit',op,{mode:'e',ids:[1],[field]:value}])
  const n=h.calls.length;assert.equal(await h.acceptEdgeMenu(id,intent),false);assert.equal(h.calls.length,n)
 }
})
test('actual App shared modal ownership and synchronous ABA cancel stale edge menu, no dispatch from wrong focus',async t=>{
 const h=runtime(t);h.sel.value=[1]
 for(const flag of ['vertexMenuRequest','deleteLoopBusy','faceMenuRequest','objectDeleteOpen','collapseOpen','similarMenuRequest','mergeMenuRequest','deleteMenuRequest','outsetOpen','edgeLengthDialog','pointerAddRequest']){
  h[flag].value=true;assert.equal(pressEdge(h),false,flag);h[flag].value=false
  assert.ok(pressEdge(h));const intent=h.options().request
  h[flag].value=true;h[flag].value=false
  assert.equal(h.edgeMenuRequest.value,null,flag);assert.equal(await h.acceptEdgeMenu('MARK_SEAM',intent),false,flag)
 }
 for(const [flag,val] of [['sel',[0]],['workspace','other'],['camera','front'],['projection','ortho'],['state',{revision:2}],['mesh',structuredClone(quad)]]){
  assert.ok(pressEdge(h));const intent=h.options().request,prior=h[flag].value
  h[flag].value=val;h[flag].value=prior;assert.equal(await h.acceptEdgeMenu('MARK_SEAM',intent),false,flag)
 }
 assert.ok(pressEdge(h));const intent=h.options().request
 assert.ok(h.pointerMenuConflict('merge'));assert.ok(h.pointerMenuConflict('linked'));
 assert.equal(h.press('KeyL',{}),false);assert.equal(h.press('KeyL',{shiftKey:true}),false);h.doc.activeElement=h.input
 assert.equal(await h.acceptEdgeMenu('MARK_SEAM',intent),false);assert.equal(h.calls.length,0)
})

test('actual App visible scoped Ctrl+E fallback uses same menu and clamped button anchor, never bypasses modal or selection gates',async t=>{
 const h=runtime(t);h.sel.value=[1]
 assert.equal(h.edgeMenuButtonDisabled.value,false)
 const click=(currentTarget=h.edgeButton,extra={})=>h.openEdgeMenuFromButton({currentTarget,detail:0,...extra})
 h.doc.activeElement=h.edgeButton
 assert.equal(click(h.button),false)
 assert.ok(click());assert.deepEqual([h.options().clientX,h.options().clientY],[90,70])
 assert.equal(h.options().viewport,h.canvas);assert.deepEqual(h.options().allowed,single)
 assert.equal(h.edgeMenuButtonDisabled.value,true)
 h.doc.activeElement=h.canvas
 const intent=h.options().request;assert.equal(await h.acceptEdgeMenu('MARK_SEAM',intent),true)
 assert.deepEqual(h.calls,[['edit','edge_seam_native',{mode:'e',ids:[1],clear:false}]])
 h.doc.activeElement=h.edgeButton
 for(const flag of ['vertexMenuRequest','deleteLoopBusy','faceMenuRequest','collapseOpen','objectDeleteOpen','outsetOpen','similarMenuRequest']){
  h[flag].value=true;assert.equal(h.edgeMenuButtonDisabled.value,true);assert.equal(click(),false);h[flag].value=false
 }
 h.mode.value='v';assert.equal(h.edgeMenuButtonDisabled.value,true);assert.equal(click(),false)
 h.mode.value='e';h.sel.value=[];assert.equal(click(),false);h.sel.value=[1]
 assert.ok(click(h.edgeButton,{detail:1,clientX:800,clientY:200}));assert.deepEqual([h.options().clientX,h.options().clientY],[690,200]);h.menu.close()
 assert.equal(h.calls.length,1)
})

test('actual App both edge and face controllers share exclusive DOM and fallback scope with real L/Shift+L selector, including stale domain switch',async t=>{
 const h=runtime(t);h.sel.value=[1]
 const clickEdge=()=>h.openEdgeMenuFromButton({currentTarget:h.edgeButton,detail:0})
 const clickFace=()=>h.openFaceMenuFromButton({currentTarget:h.faceButton,detail:0})
 const pressFace=()=>h.press('KeyF',{ctrlKey:true})
 h.flags.facePortal=true;assert.equal(pressEdge(h),false);assert.equal(clickEdge(),false);h.flags.facePortal=false
 assert.ok(pressEdge(h));const edge=h.options().request
 h.flags.edgePortal=true;assert.equal(h.edgeMenuRequest.value,edge)
 assert.equal(pressFace(),false);assert.equal(clickFace(),false);assert.equal(h.press('KeyL',{}),false)
 assert.equal(h.press('KeyL',{shiftKey:true}),false);assert.equal(h.picks.length,0)
 h.mode.value='f';h.sel.value=[0];h.flags.edgePortal=false
 assert.equal(h.edgeMenuRequest.value,null);assert.equal(await h.acceptEdgeMenu('MARK_SEAM',edge),false)
 h.flags.edgePortal=true;assert.equal(pressFace(),false);assert.equal(clickFace(),false);h.flags.edgePortal=false
 h.doc.activeElement=h.faceButton;assert.ok(clickFace());const face=h.faceOptions().request
 h.flags.facePortal=true;assert.equal(h.faceMenuRequest.value,face)
 assert.equal(pressEdge(h),false);assert.equal(clickEdge(),false)
 assert.equal(h.press('KeyL',{}),false);assert.equal(h.press('KeyL',{shiftKey:true}),false)
 h.mode.value='e';h.sel.value=[1];h.flags.facePortal=false
 assert.equal(h.faceMenuRequest.value,null);assert.equal(await h.acceptFaceMenu('SHADE_FLAT',face),false)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0);assert.equal(h.picks.length,0)
 assert.ok(h.press('KeyL',{}));assert.equal(h.picks.length,1);assert.equal(h.picks[0].domain,'e')
 assert.deepEqual([...h.sel.value].sort((a,b)=>a-b),[0,1,2,3,4,5,6])
 assert.ok(h.press('KeyL',{shiftKey:true}));assert.deepEqual(h.sel.value,[])
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})

test('actual Edge menu offers Subdivide only on explicit capability and dispatches distinct preview entry',async t=>{
 const h=runtime(t);h.sel.value=[0]
 h.mesh.value={...quad,vertices:[[0,0,0],[2,0,0]],edges:[[0,1]],faces:[],edgeFaceCounts:[0],subdivideWireBlock:null,subdivideWireCandidates:[0]}
 h.subdivideWireMenuAvailable.value=true
 assert.ok(h.press('KeyE',{ctrlKey:true}));assert.ok(h.options().allowed.includes('SUBDIVIDE'))
 assert.equal(await h.acceptEdgeMenu('SUBDIVIDE',h.options().request),true);assert.deepEqual(h.calls,[['subdivide-wire']])
})


test('actual Ctrl+E routes a surface edge to general Subdivide only with its own native capability',async t=>{
 const h=runtime(t);h.sel.value=[0];h.subdivideWireMenuAvailable.value=true
 assert.ok(h.press('KeyE',{ctrlKey:true}));assert.ok(!h.options().allowed.includes('SUBDIVIDE'))
 h.cancelEdgeMenu(h.options().request)
 h.subdivideMeshMenuAvailable.value=true
 assert.ok(h.press('KeyE',{ctrlKey:true}));assert.ok(h.options().allowed.includes('SUBDIVIDE'))
 assert.equal(await h.acceptEdgeMenu('SUBDIVIDE',h.options().request),true)
 assert.deepEqual(h.calls,[['subdivide-mesh']]);assert.equal(h.previews.length,0)
})

test('Ctrl+E cannot take keyboard ownership while the UV U popup owns it',async t=>{
 const h=runtime(t);h.sel.value=[0];h.uvPointerRequest.value={owner:'UV'}
 assert.equal(h.press('KeyE',{ctrlKey:true}),false)
 assert.equal(h.options(),null);assert.deepEqual(h.calls,[]);assert.equal(h.previews.length,0)
})

test('each read-only export dialog owns keyboard and header pointer menu before its DOM portal mounts',t=>{
 const h=runtime(t);h.sel.value=[1];const before=h.snapshot()
 for(const key of ['gltfExportOpen','meshFormatExportOpen']){
  h[key].value=true;assert.equal(h.pointerMenuConflict('edge'),true);assert.equal(pressEdge(h),false);assert.equal(h.openEdgeMenuFromButton({currentTarget:h.edgeButton,detail:0}),false);assert.equal(h.options(),null);h.unchanged(before);h[key].value=false
 }
 assert.equal(h.pointerMenuConflict('edge'),false);assert.ok(pressEdge(h));h.unchanged(before)
})

test('MESH86 App edge route stages iterations 1/2 and rejects stale all-edge scope before one write',async t=>{
 const h=runtime(t)
 h.mesh.value={...quad,edges:Array.from({length:12},(_,i)=>[i%8,(i+1)%8]),faces:Array.from({length:6},()=>[0,1,2,3]),edgeFaceCounts:Array(12).fill(2),hidden:{v:[],e:[],f:[]},uvInfo:{maps:[]}}
 h.sel.value=Array.from({length:12},(_,i)=>i);h.state.value={revision:1,unsubdivideEnabled:true}
 assert.equal(h.canUnsubdivide.value,true)
 assert.ok(pressEdge(h));assert.ok(h.options().allowed.includes('UNSUBDIVIDE'))
 assert.equal(await h.acceptEdgeMenu('UNSUBDIVIDE',h.options().request),true)
 assert.equal(h.unsubdivideOpen.value,true);h.unsubdivideIterations.value=2
 h.sel.value=[0];for(let i=0;i<5;i++)await nextTick();assert.equal(h.unsubdivideOpen.value,false);assert.equal(h.calls.length,0)
 h.sel.value=Array.from({length:12},(_,i)=>i);assert.equal(h.openUnsubdivide(),true);h.unsubdivideIterations.value=2
 h.applyUnsubdivide();assert.deepEqual(h.calls,[['edit','unsubdivide',{mode:'e',ids:Array.from({length:12},(_,i)=>i),iterations:2},'Cube']])
})
