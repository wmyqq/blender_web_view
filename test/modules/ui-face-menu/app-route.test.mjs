import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {captureDeleteScope,sameDeleteScope} from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import * as logic from '../../../src/modules/ui-face-menu/face-menu.mjs'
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
 'modePieModalPresent','faceMenuRequest','canBeautifyFaces','runBeautifyFaces','canExtrude','canInset','canPokeFaces','runPokeFaces','canFaceShading','runFaceShading']
const selected=appDeclarations(app,names).nodes
const ranges=[
 appRange(app,app.source.indexOf('const triPairDialog='),app.source.indexOf('const knifeScope=')),
 appRange(app,app.source.indexOf('// UI19: exact native Face menu'),app.source.indexOf('// CORE13 explicit object-delete confirmation'))
]
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n))),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`gridFillDraft gridFillSession fillHolesOpen offsetLoopsOpen sharpnessAngleOpen unsubdivideOpen sharpnessDraft vertexCreaseOpen gltfExportOpen meshFormatExportOpen wirePreviewOwner deleteLoopBusy edgeMenuRequest edgeCreaseOpen similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest deleteDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen limitedDissolveOpen collapseOpen vertexMenuRequest objectContextRequest uvViewProjectOpen uvFollowOpen`.split(' ').filter(Boolean)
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
 Object.assign(args,{openUvPointerMenu:()=>false,bridgeEdgeLoopsMenuAvailable:ref(false),openBridgeEdgeLoops:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('f'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,...logic,captureDeleteScope,sameDeleteScope,similarFaceMetric,similarFaceNormals,similarFaceMaterials,similarEdgeLengths,similarEdgeDirections,similarEdgeFaceCounts,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  canWireframe:ref(false),canIntersectBoolean:ref(false),
  gridFillEligible:ref({scope:null}),openGridFill:()=>{calls.push(['grid-fill']);return true},
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>{calls.push(['edit',...v]);return true},
  extrudeNormalsEligible:ref({scope:{}}),individualExtrudeEligible:ref({scope:{}}),solidifyFacesEligible:ref({scope:{}}),
  openInset:(...args)=>{calls.push(['inset',...args]);return true},
  openExtrudeNormals:()=>{calls.push(['extrude-normals']);return true},
  openIndividualExtrude:()=>{calls.push(['extrude-individual']);return true},
  openSolidifyFaces:()=>{calls.push(['solidify']);return true},

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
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
  ['keyboard','pointerMenuConflict','faceMenu','faceMenuRequest','cancelFaceMenu','acceptFaceMenu','openFaceMenu','faceMenuScope','faceMenuActions','faceMenuButton','faceMenuButtonDisabled','openFaceMenuFromButton','canBeautifyFaces','runBeautifyFaces',
   'triPairDialog','triPairResult','applyJoinTriPair','triangulateDialog','triangulateResult','applyTriangulateFaces']))
 let popupOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelFaceMenu(popupOptions.request)}}
 api.faceMenu.value=menu
 const faceButton=element('button',{},viewport)
 faceButton.getBoundingClientRect=()=>({left:15,right:55,top:4,bottom:20})
 canvas.getBoundingClientRect=()=>({left:90,right:690,top:70,bottom:570})
 api.faceMenuButton.value=faceButton
 const keyFor={KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyF',options={ctrlKey:true}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code]??code,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,faceButton,options:()=>popupOptions}
}


const pressFace=(h,extra={})=>h.press('KeyF',{ctrlKey:true,...extra})
const all=['EXTRUDE','EXTRUDE_NORMALS','EXTRUDE_INDIVIDUAL','INSET','POKE','TRIANGULATE','TRIS_TO_QUADS','SOLIDIFY','SHADE_SMOOTH','SHADE_FLAT','MARK_FREESTYLE_FACE','CLEAR_FREESTYLE_FACE','AVERAGE_NORMALS']
const unavailable=['WIREFRAME','FILL','FILL_GRID','BEAUTIFY_FILL','INTERSECT','INTERSECT_BOOLEAN','FACE_SPLIT_BY_EDGES','FACE_DATA']
const flush=async()=>{for(let i=0;i<7;i++)await nextTick()}
test('actual App Ctrl+F exact focused main canvas, face selection only, supports only real native-shaped rows; cancellation is read-only',async t=>{
 const h=runtime(t),before=h.snapshot()
 for(const target of [h.input,h.otherCanvas,h.outliner,h.uv,h.contenteditable,h.popupChild,h.button])assert.equal(pressFace(h,{target}),false)
 assert.equal(pressFace(h,{activeElement:h.input}),false)
 for(const flag of ['shiftKey','metaKey','altKey','isComposing','repeat'])assert.equal(pressFace(h,{[flag]:true}),false)
 assert.equal(pressFace(h,{keyCode:229}),false)
 for(const mode of ['v','e']){h.mode.value=mode;assert.equal(pressFace(h),false)}
 h.mode.value='f'
 assert.ok(pressFace(h));assert.deepEqual(h.options().allowed,all)
 assert.deepEqual([h.options().clientX,h.options().clientY],[431,317])
 assert.equal(h.options().viewport,h.canvas);h.unchanged(before)
 assert.equal(await h.acceptFaceMenu('FACE_SPLIT_BY_EDGES',h.options().request),false);h.unchanged(before)
 for(const id of unavailable){
  assert.ok(pressFace(h));assert.equal(await h.acceptFaceMenu(id,h.options().request),false)
 }
 assert.ok(pressFace(h));h.menu.close();h.unchanged(before)
 for(const key of ['extrudeNormalsEligible','individualExtrudeEligible','solidifyFacesEligible'])h[key].value={scope:null}
 h.sel.value=[0];assert.ok(pressFace(h))
 assert.deepEqual(h.options().allowed,['EXTRUDE','INSET','POKE','TRIANGULATE','SHADE_SMOOTH','SHADE_FLAT','MARK_FREESTYLE_FACE','CLEAR_FREESTYLE_FACE','AVERAGE_NORMALS']);h.menu.close()
 h.sel.value=[];assert.equal(pressFace(h),false)
 h.sel.value=[1];h.mesh.value={...quad,hidden:{v:[],e:[],f:[1]}};assert.equal(pressFace(h),false)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App face menu routes existing staged functions, actual triangulate/triangle-pair preview and explicit Apply, direct shading/Poke native request',async t=>{
 const h=runtime(t)
 for(const [id,expected] of [['EXTRUDE',['extrude']],['EXTRUDE_NORMALS',['extrude-normals']],['EXTRUDE_INDIVIDUAL',['extrude-individual']],
   ['INSET',['inset',h.canvas,false]],['SOLIDIFY',['solidify']]]){
  assert.ok(pressFace(h));assert.equal(await h.acceptFaceMenu(id,h.options().request),true)
  assert.deepEqual(h.calls.at(-1),expected)
 }
 // These existing actual App functions contain the same preview queues and
 // Apply pathways already independently validated with native Blender.
 for(const [id,dialog,apply,url,field,op] of [
  ['TRIANGULATE','triangulateDialog','applyTriangulateFaces','/api/preview-triangulate-faces','triangulate','triangulate_faces'],
  ['TRIS_TO_QUADS','triPairDialog','applyJoinTriPair','/api/preview-join-tri-pair','triPair','join_tri_pair']
 ]){
  const before=h.calls.length;assert.ok(pressFace(h));const req=h.options().request
  assert.equal(await h.acceptFaceMenu(id,req),true);assert.equal(h[dialog].value,true)
  const job=h.previews.at(-1);assert.equal(job.url,url);assert.deepEqual(job.wire[field],{mode:'f',ids:[0,1]})
  h[apply]();assert.equal(h.calls.length,before)
  job.resolve({object:'Cube',revision:job.wire.revision,sequence:job.wire.sequence});await flush()
  h[apply]();assert.deepEqual(h.calls.at(-1),['edit',op,{mode:'f',ids:[0,1]},'Cube']);assert.equal(h[dialog].value,false)
  h[apply]();assert.equal(h.calls.length,before+1);assert.equal(await h.acceptFaceMenu(id,req),false)
 }
 for(const [id,op,data] of [['POKE','poke_faces',{mode:'f',ids:[0,1]}],
  ['SHADE_SMOOTH','face_shading',{mode:'f',ids:[0,1],smooth:true}],['SHADE_FLAT','face_shading',{mode:'f',ids:[0,1],smooth:false}]]){
  const before=h.calls.length;assert.ok(pressFace(h));const req=h.options().request
  assert.equal(await h.acceptFaceMenu(id,req),true);assert.deepEqual(h.calls.at(-1),['edit',op,data])
  assert.equal(await h.acceptFaceMenu(id,req),false);assert.equal(h.calls.length,before+1)
 }
})
test('actual App CORE13/M43 and competing pointer/modal ownership, ABA on view/object/domain/revision, no stale dispatch',async t=>{
 const h=runtime(t)
 for(const flag of ['vertexMenuRequest','deleteLoopBusy','edgeMenuRequest','objectDeleteOpen','collapseOpen','similarMenuRequest','mergeMenuRequest','deleteMenuRequest','outsetOpen','edgeLengthDialog','pointerAddRequest','viewPieRequest','pivotPieRequest']){
  h[flag].value=true;assert.equal(pressFace(h),false,flag);h[flag].value=false
  assert.ok(pressFace(h));const intent=h.options().request
  h[flag].value=true;h[flag].value=false
  assert.equal(h.faceMenuRequest.value,null,flag);assert.equal(await h.acceptFaceMenu('POKE',intent),false,flag)
 }
 for(const [flag,val] of [['sel',[0]],['mode','e'],['workspace','other'],['camera','front'],['projection','ortho'],['vertexGroupDocumentEpoch',4],
  ['state',{revision:2}],['mesh',structuredClone(quad)],['objectSelection',{active:'Other',selected:['Other']}]]){
  assert.ok(pressFace(h));const intent=h.options().request,prior=h[flag].value
  h[flag].value=val;h[flag].value=prior;assert.equal(await h.acceptFaceMenu('POKE',intent),false,flag)
 }
 assert.ok(pressFace(h));const intent=h.options().request
 assert.ok(h.pointerMenuConflict('merge'));h.doc.activeElement=h.input
 assert.equal(await h.acceptFaceMenu('POKE',intent),false);assert.equal(h.calls.length,0)
 assert.ok(pressFace(h));h.flags.openPopup=true;assert.equal(await h.acceptFaceMenu('POKE',h.options().request),false);h.flags.openPopup=false
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App visible face-only Ctrl+F fallback uses same popup and clamped anchor; native browser find remains available outside valid scope',async t=>{
 const h=runtime(t)
 assert.equal(h.faceMenuButtonDisabled.value,false)
 const click=(currentTarget=h.faceButton,extra={})=>h.openFaceMenuFromButton({currentTarget,detail:0,...extra})
 h.doc.activeElement=h.faceButton
 assert.equal(click(h.button),false)
 assert.ok(click());assert.deepEqual([h.options().clientX,h.options().clientY],[90,70])
 assert.equal(h.options().viewport,h.canvas);assert.deepEqual(h.options().allowed,all)
 assert.equal(h.faceMenuButtonDisabled.value,true)
 h.doc.activeElement=h.canvas;const intent=h.options().request
 assert.equal(await h.acceptFaceMenu('SHADE_FLAT',intent),true)
 assert.deepEqual(h.calls,[['edit','face_shading',{mode:'f',ids:[0,1],smooth:false}]])
 h.doc.activeElement=h.faceButton
 for(const flag of ['vertexMenuRequest','deleteLoopBusy','edgeMenuRequest','collapseOpen','objectDeleteOpen','outsetOpen','similarMenuRequest']){
  h[flag].value=true;assert.equal(h.faceMenuButtonDisabled.value,true);assert.equal(click(),false);h[flag].value=false
 }
 h.mode.value='e';assert.equal(h.faceMenuButtonDisabled.value,true);assert.equal(click(),false);assert.equal(pressFace(h),false)
 h.mode.value='f';h.sel.value=[];assert.equal(click(),false);h.sel.value=[1]
 assert.ok(click(h.faceButton,{detail:1,clientX:800,clientY:200}));assert.deepEqual([h.options().clientX,h.options().clientY],[690,200]);h.menu.close()
 assert.equal(h.calls.length,1)
})

test('MESH84 App face route dispatches one guarded operation and retires stale selection before edit',async t=>{
 const h=runtime(t)
 h.mesh.value={...quad,faces:[[0,1,2],[0,2,3]],edges:[[0,1],[1,2],[2,3],[3,0],[0,2]],uvInfo:{maps:[]}}
 h.sel.value=[0,1];h.state.value={revision:1,beautifyFacesEnabled:true}
 assert.equal(h.canBeautifyFaces.value,true)
 assert.equal(h.runBeautifyFaces(),true);h.sel.value=[1,0]
 await flush();assert.equal(h.calls.length,0)
 h.sel.value=[0,1];assert.equal(h.runBeautifyFaces(),true);await flush()
 assert.deepEqual(h.calls,[['edit','beautify_faces',{mode:'f',ids:[0,1]},'Cube']])
})
