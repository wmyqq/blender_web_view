import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {captureDeleteScope,sameDeleteScope} from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import * as logic from '../../../src/modules/ui-vertex-menu/vertex-menu.mjs'
import {useVertexCrease} from '../../../src/modules/mesh-82/vertex-crease.mjs'
import {similarFaceMetric} from '../../../src/face-by-area.mjs'
import {similarFaceNormals} from '../../../src/face-by-normal.mjs'
import {similarFaceMaterials} from '../../../src/face-by-material.mjs'
import {similarEdgeLengths} from '../../../src/edge-by-length.mjs'
import {similarEdgeDirections} from '../../../src/edge-by-direction.mjs'
import {similarEdgeFaceCounts} from '../../../src/edge-by-face-count.mjs'
import {latestQueue} from '../../../src/frame-queue.js'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope,nextTick}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview',
 'modePieModalPresent','vertexMenuRequest','vertexCreaseOpen','vertexCrease','canVertexCrease','openVertexCrease','openOperatorSearch','launchOperator','executingSearch','canSmoothVertices','runSmoothVertices','canConnectVertexPath','runConnectVertexPath']
const selected=appDeclarations(app,names).nodes
const ranges=[
 appRange(app,app.source.indexOf('const slideVertexOpen='),app.source.indexOf('const joinPair=')),
 appRange(app,app.source.indexOf('// MESH82:'),app.source.indexOf('const edgeCreaseOpen=')),
 appRange(app,app.source.indexOf('// UI20: native Vertex menu'),app.source.indexOf('// UI18: native Edge menu'))
]
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n))),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`fillHolesOpen intersectFacesOpen offsetLoopsOpen sharpnessAngleOpen unsubdivideOpen gltfExportOpen meshFormatExportOpen objectContextRequest wirePreviewOwner deleteLoopBusy faceMenuRequest edgeMenuRequest edgeCreaseOpen similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest deleteDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen symmetrizeOpen limitedDissolveOpen collapseOpen uvViewProjectOpen uvFollowOpen`.split(' ').filter(Boolean)
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],edgeFaceCounts:[1,2,1,1,1,1,1],faceMaterialKeys:[0,0],hidden:{v:[],e:[],f:[]}}
function runtime(t){
 const calls=[],previews=[],flags={openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
 const doc={activeElement:null,querySelector:selector=>flags.openPopup&&selector.includes('[role="dialog"]')?{}:null}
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
 Object.assign(args,{openUvPointerMenu:()=>false,extrudeVertexMenuAvailable:ref(false),openEdgeMenu:()=>false,openFaceMenu:()=>false,selectHoveredLinked:()=>false,
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  useVertexCrease,ref,shallowRef,computed,watch,nextTick,...logic,captureDeleteScope,sameDeleteScope,similarFaceMetric,similarFaceNormals,similarFaceMaterials,similarEdgeLengths,similarEdgeDirections,similarEdgeFaceCounts,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({scope:null}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,canBlendShape:ref(false),canSmoothLaplacian:ref(false),opSearchQuery:ref(''),opSearchIndex:ref(0),opCatalog:shallowRef([]),loopOwnedKeys:[],
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>{calls.push(['edit',...v]);return true},
  openVertexBevel:()=>{calls.push(['vertex-bevel']);return true},

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>{if(!args.extrudeVertexMenuAvailable.value)return false;calls.push(['extrude-vertex']);return true},openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{weldPreview:()=>{},insetPreview:()=>{},isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,
  ['keyboard','pointerMenuConflict','vertexMenu','vertexMenuRequest','cancelVertexMenu','acceptVertexMenu','openVertexMenu','vertexMenuScope','vertexMenuActions',
   'vertexCrease','vertexCreaseOpen','canVertexCrease','openVertexCrease','openOperatorSearch','launchOperator','vertexMenuButton','vertexMenuButtonDisabled','openVertexMenuFromButton','slideVertexOpen','slideVertexResult','applySlideVertex','slideVertexTip','slideVertexRatio','cancelVertexSlide']))
 let popupOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelVertexMenu(popupOptions.request)}}
 api.vertexMenu.value=menu
 canvas.focus=()=>{doc.activeElement=canvas}
 const rowSource=app.source.split('\n').find(line=>line.includes("add('vertex-crease',"))
 scope.run(()=>watch(api.canVertexCrease,()=>{
   const rows=[]
   new Function('add','canVertexCrease','openVertexCrease',rowSource)((id,label,aliases,path,enabled,run)=>rows.push({id,label,aliases,path,enabled,run}),api.canVertexCrease,api.openVertexCrease)
   args.opCatalog.value=rows
 },{immediate:true,flush:'sync'}))
 const vertexButton=element('button',{},viewport)
 vertexButton.getBoundingClientRect=()=>({left:15,right:55,top:4,bottom:20})
 canvas.getBoundingClientRect=()=>({left:90,right:690,top:70,bottom:570})
 api.vertexMenuButton.value=vertexButton
 const keyFor={KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyV:'v',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyV',options={ctrlKey:true}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code]??code,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,vertexButton,options:()=>popupOptions}
}


const pressVertex=(h,extra={})=>h.press('KeyV',{ctrlKey:true,...extra})
const unsupported=['EXTRUDE','DUPLI_EXTRUDE_CURSOR','CONNECT_PAIRS','RIP','RIP_FILL','RIP_EXTEND','SMOOTH_LAPLACIAN','CREASE','BLEND_SHAPE','PROPAGATE_SHAPES','VERTEX_GROUPS','HOOKS','VERTEX_PARENT']
const flush=async()=>{for(let i=0;i<7;i++)await nextTick()}
test('actual App Ctrl+V only exact focused visible vertex selection, ordinary paste/text/IME untouched; offered rows follow preconditions',async t=>{
 const h=runtime(t);h.sel.value=[0,2];const before=h.snapshot()
 for(const target of [h.input,h.otherCanvas,h.outliner,h.uv,h.contenteditable,h.popupChild,h.button])assert.equal(pressVertex(h,{target}),false)
 assert.equal(pressVertex(h,{activeElement:h.input}),false)
 for(const flag of ['shiftKey','metaKey','altKey','isComposing','repeat'])assert.equal(pressVertex(h,{[flag]:true}),false)
 assert.equal(h.press('KeyV',{metaKey:true}),false);assert.equal(pressVertex(h,{keyCode:229}),false)
 for(const mode of ['e','f']){h.mode.value=mode;assert.equal(pressVertex(h),false)}
 h.mode.value='v';assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['NEW_EDGE_FACE','CONNECT_PATH','SMOOTH'])
 assert.deepEqual([h.options().clientX,h.options().clientY],[431,317]);assert.equal(h.options().viewport,h.canvas)
 h.unchanged(before)
 assert.equal(await h.acceptVertexMenu('CONNECT_PAIRS',h.options().request),false);h.unchanged(before)
 for(const id of unsupported){assert.ok(pressVertex(h));assert.equal(await h.acceptVertexMenu(id,h.options().request),false)}
 h.sel.value=[0,1];assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['SMOOTH']);h.menu.close()
 h.sel.value=[0,1,2];assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['SMOOTH']);h.menu.close()
 h.sel.value=[1];h.vertexBevelEligible.value={scope:{}};assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['BEVEL','SLIDE','SMOOTH']);h.menu.close()
 h.vertexBevelEligible.value={scope:null};h.mesh.value={...quad,hidden:{v:[],e:[0],f:[]}}
 assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,[]);h.menu.close()
 h.sel.value=[];assert.equal(pressVertex(h),false)
 h.mesh.value={...quad,hidden:{v:[1],e:[],f:[]}};h.sel.value=[1];assert.equal(pressVertex(h),false)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App native Vertex menu existing Make/Path/Smooth direct routes, bounded stage for bevel and actual slide preview + explicit Apply',async t=>{
 const h=runtime(t);h.sel.value=[0,2]
 for(const [kind,op] of [['NEW_EDGE_FACE','make'],['CONNECT_PATH','connect_vertex_path'],['SMOOTH','smooth_vertices']]){
  const before=h.calls.length;assert.ok(pressVertex(h));const req=h.options().request
  assert.equal(await h.acceptVertexMenu(kind,req),true);assert.deepEqual(h.calls.at(-1),['edit',op,{mode:'v',ids:[0,2]}])
  assert.equal(await h.acceptVertexMenu(kind,req),false);assert.equal(h.calls.length,before+1)
 }
 // Ctrl+V's native contextual row is deliberately narrower; ordinary
 // F keeps the existing ordered multi-point Web construction route.
 h.sel.value=[0,1,2];assert.ok(h.press('KeyF',{}))
 assert.deepEqual(h.calls.at(-1),['edit','make',{mode:'v',ids:[0,1,2]}])
 h.sel.value=[1];h.vertexBevelEligible.value={scope:{}};assert.ok(pressVertex(h));assert.equal(await h.acceptVertexMenu('BEVEL',h.options().request),true)
 assert.deepEqual(h.calls.at(-1),['vertex-bevel'])
 const before=h.calls.length
 assert.ok(pressVertex(h));const req=h.options().request
 assert.equal(await h.acceptVertexMenu('SLIDE',req),true);assert.equal(h.slideVertexOpen.value,true)
 const job=h.previews.at(-1);assert.equal(job.url,'/api/preview-vertex-slide')
 assert.deepEqual(job.wire.slide,{mode:'v',ids:[1],tip:0,factor:.5})
 h.applySlideVertex();assert.equal(h.calls.length,before)
 job.resolve({object:'Cube',revision:job.wire.revision,sequence:job.wire.sequence,from:[1,0,0],to:[.5,0,0],tip:[0,0,0],count:[6,7,2]});await flush()
 h.applySlideVertex();assert.deepEqual(h.calls.at(-1),['edit','vertex_slide',{mode:'v',ids:[1],tip:0,factor:.5},'Cube'])
 assert.equal(h.slideVertexOpen.value,false);h.applySlideVertex();assert.equal(h.calls.length,before+1)
 assert.equal(await h.acceptVertexMenu('SLIDE',req),false)
})
test('actual App Vertex menu mutual edge/face/CORE13/M43, other modal ownership, sticky ABA, current focus and capability recheck',async t=>{
 const h=runtime(t);h.sel.value=[0,2]
 for(const flag of ['deleteLoopBusy','objectDeleteOpen','collapseOpen','similarMenuRequest','mergeMenuRequest','deleteMenuRequest','edgeMenuRequest','faceMenuRequest',
  'outsetOpen','edgeLengthDialog','pointerAddRequest','viewPieRequest','pivotPieRequest']){
  h[flag].value=true;assert.equal(pressVertex(h),false,flag);h[flag].value=false
  assert.ok(pressVertex(h));const intent=h.options().request
  h[flag].value=true;h[flag].value=false
  assert.equal(h.vertexMenuRequest.value,null,flag);assert.equal(await h.acceptVertexMenu('SMOOTH',intent),false,flag)
 }
 for(const [flag,val] of [['sel',[0]],['mode','f'],['workspace','other'],['camera','front'],['projection','ortho'],['vertexGroupDocumentEpoch',4],
  ['state',{revision:2}],['mesh',structuredClone(quad)],['objectSelection',{active:'Other',selected:['Other']}]]){
  assert.ok(pressVertex(h));const intent=h.options().request,prior=h[flag].value
  h[flag].value=val;h[flag].value=prior;assert.equal(await h.acceptVertexMenu('SMOOTH',intent),false,flag)
 }
 assert.ok(pressVertex(h));const intent=h.options().request
 assert.ok(h.pointerMenuConflict('edge'));assert.ok(h.pointerMenuConflict('face'));assert.ok(h.pointerMenuConflict('delete-loop'));h.doc.activeElement=h.input
 assert.equal(await h.acceptVertexMenu('SMOOTH',intent),false);assert.equal(h.calls.length,0)
 assert.ok(pressVertex(h));h.flags.openPopup=true;assert.equal(await h.acceptVertexMenu('SMOOTH',h.options().request),false);h.flags.openPopup=false
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App vertex-only header fallback same scope, clamped anchoring, fresh DOM guard (no sticky disabled cache) and native paste outside',async t=>{
 const h=runtime(t);h.sel.value=[0,2]
 const click=(currentTarget=h.vertexButton,extra={})=>h.openVertexMenuFromButton({currentTarget,detail:0,...extra})
 h.doc.activeElement=h.vertexButton;assert.equal(h.vertexMenuButtonDisabled.value,false)
 assert.equal(click(h.button),false)
 h.flags.openPopup=true;assert.equal(click(),false);h.flags.openPopup=false
 assert.ok(click());assert.deepEqual([h.options().clientX,h.options().clientY],[90,70])
 assert.equal(h.options().viewport,h.canvas);assert.deepEqual(h.options().allowed,['NEW_EDGE_FACE','CONNECT_PATH','SMOOTH'])
 assert.equal(h.vertexMenuButtonDisabled.value,true)
 h.doc.activeElement=h.canvas;const intent=h.options().request
 assert.equal(await h.acceptVertexMenu('SMOOTH',intent),true);assert.deepEqual(h.calls,[['edit','smooth_vertices',{mode:'v',ids:[0,2]}]])
 h.doc.activeElement=h.vertexButton
 for(const flag of ['deleteLoopBusy','collapseOpen','objectDeleteOpen','outsetOpen','similarMenuRequest','edgeMenuRequest','faceMenuRequest']){
  h[flag].value=true;assert.equal(h.vertexMenuButtonDisabled.value,true);assert.equal(click(),false);h[flag].value=false
 }
 h.mode.value='e';assert.equal(h.vertexMenuButtonDisabled.value,true);assert.equal(click(),false);assert.equal(pressVertex(h),false)
 h.mode.value='v';h.sel.value=[];assert.equal(click(),false);h.sel.value=[1]
 assert.ok(click(h.vertexButton,{detail:1,clientX:800,clientY:200}));assert.deepEqual([h.options().clientX,h.options().clientY],[690,200]);h.menu.close()
 assert.equal(h.calls.length,1)
})

test('actual App suppresses impossible Slide and clipped Smooth rows without changing direct paths, selection or archive',async t=>{
 const h=runtime(t)
 const radial={...quad,vertices:[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[-1,-1,-1]],
  edges:[[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]],
  faces:[[0,1,2],[0,1,3],[0,1,4],[0,2,3],[0,2,4],[0,3,4]],
  edgeFaceCounts:[3,3,3,3,1,1,1,1,1,1],hidden:{v:[],e:[],f:[]}}
 h.sel.value=[0];h.mesh.value=radial
 const before=h.snapshot()
 assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['SMOOTH'])
 assert.equal(await h.acceptVertexMenu('SLIDE',h.options().request),false)
 h.unchanged(before);assert.equal(h.previews.length,0)
 h.mesh.value={...radial,vertices:[...radial.vertices,[2,2,2]],edges:[...radial.edges,[0,5]],edgeFaceCounts:[...radial.edgeFaceCounts,0]}
 assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,['SLIDE','SMOOTH']);h.menu.close()
 const active={kind:'MIRROR',showViewport:true,mirror:{clipping:true,axes:[true,false,false]}}
 for(const [modifier,allowed] of [[active,['SLIDE']],
    [{...active,showViewport:false},['SLIDE','SMOOTH']],
    [{...active,mirror:{clipping:true,axes:[false,false,false]}},['SLIDE','SMOOTH']]]){
  h.mesh.value={...quad,modifierInfo:[modifier]}
  assert.ok(pressVertex(h));assert.deepEqual(h.options().allowed,allowed);h.menu.close()
 }
 h.unchanged(before);assert.equal(h.previews.length,0)
})

test('actual Vertex menu only offers native Extrude Vertices on gated bare endpoint and dispatches distinct numeric draft entry',async t=>{
 const h=runtime(t);h.sel.value=[0]
 h.extrudeVertexMenuAvailable.value=true
 assert.ok(pressVertex(h));assert.ok(!h.options().allowed.includes('EXTRUDE'));h.menu.close()
 h.mesh.value={...quad,vertices:[[0,0,0],[2,0,0]],edges:[[0,1]],faces:[],edgeFaceCounts:[0],extrudeVertexBlock:null,extrudeVertexCandidates:[0,1]}
 assert.ok(pressVertex(h));assert.ok(h.options().allowed.includes('EXTRUDE'))
 assert.equal(await h.acceptVertexMenu('EXTRUDE',h.options().request),true);assert.deepEqual(h.calls,[['extrude-vertex']])
})

test('MESH82 actual App Ctrl+V, visible button and F3 open same native-gated numeric draft; cancel/capability ABA/selection stale do not write',async t=>{
 const h=runtime(t);h.mesh.value={...quad,meshUsers:1,vertexCreases:[[2,0.25]]}
 h.sel.value=[2,0];h.state.value={revision:1,vertexCreaseEnabled:true}
 assert.equal(h.canVertexCrease.value,true)
 assert.ok(pressVertex(h));assert.ok(h.options().allowed.includes('CREASE'))
 assert.equal(await h.acceptVertexMenu('CREASE',h.options().request),true)
 assert.equal(h.vertexCreaseOpen.value,true);assert.equal(h.calls.length,0)
 assert.equal(h.press('KeyG',{}),false);assert.equal(h.openOperatorSearch(),false);assert.equal(h.vertexMenuButtonDisabled.value,true)
 h.vertexCrease.setValue(0.361111111);assert.equal(h.vertexCrease.apply(),true)
 assert.deepEqual(h.calls,[['edit','vertex_crease',{mode:'v',ids:[2,0],value:0.361111111},'Cube']])
 assert.equal(h.vertexCrease.apply(),false)
 assert.ok(h.openVertexMenuFromButton({currentTarget:h.vertexButton,detail:0}));assert.ok(h.options().allowed.includes('CREASE'))
 assert.equal(await h.acceptVertexMenu('CREASE',h.options().request),true);h.vertexCrease.cancel()
 assert.equal(h.vertexCreaseOpen.value,false);assert.equal(h.calls.length,1)
 assert.ok(h.press('F3',{}));h.launchOperator('vertex-crease');await flush()
 assert.equal(h.vertexCreaseOpen.value,true);h.sel.value=[0,2];assert.equal(h.vertexCreaseOpen.value,false)
 assert.equal(h.vertexCrease.apply(),false);assert.equal(h.calls.length,1)
 assert.ok(pressVertex(h));const req=h.options().request;h.state.value={revision:1}
 assert.equal(await h.acceptVertexMenu('CREASE',req),false)
 assert.equal(h.canVertexCrease.value,false);assert.equal(h.calls.length,1)
})
