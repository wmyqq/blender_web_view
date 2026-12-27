import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {captureDeleteScope,sameDeleteScope} from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import * as logic from '../../../src/modules/ui-similar-menu/similar-menu.mjs'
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
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview','modePieModalPresent','canSelectBySides','edgeSelectReady','canInvertMeshSelection','canSelectNativeTrait','canSelectNonManifold','canSelectLoose','canSelectInteriorFaces','canSelectNativeBySides','selectNativeMeshTrait']
const selected=appDeclarations(app,names).nodes
const ranges=[
 appRange(app,app.source.indexOf('const areaDialog='),app.source.indexOf('const canSelectBoundary=')),
 appRange(app,app.source.indexOf('const similarMenu='),app.source.indexOf('watch([shortestPathEligible,'))
]
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n))),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest deleteDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen limitedDissolveOpen collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
const quad={name:'Cube',editable:true,count:[6,7,2],vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],edgeFaceCounts:[1,2,1,1,1,1,1],faceMaterialKeys:[0,0],hidden:{v:[],e:[],f:[]}}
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
 Object.assign(args,{openFaceMenu:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1,nativeFreestyleEdgeAvailable:true,nativeFreestyleFaceAvailable:true}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,meshPickHistory:shallowRef([]),regionEpoch:1,labels:{v:'点',e:'边',f:'面'},err:ref(''),...logic,captureDeleteScope,sameDeleteScope,similarFaceMetric,similarFaceNormals,similarFaceMaterials,similarEdgeLengths,similarEdgeDirections,similarEdgeFaceCounts,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>calls.push(['edit',...v]),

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
   ['keyboard','pointerMenuConflict','similarMenu','similarMenuRequest','cancelSimilarMenu','acceptSimilarMenu',
    'openSimilarEdgeLength','openSimilarEdgeDirection','openSimilarEdgeFaceCount','openSimilarFaceMetric','selectBySimilarMaterial',
    'areaDialog','areaThreshold','faceMetric','applySimilarArea','edgeLengthDialog','edgeLengthTolerance','applySimilarEdgeLength',
    'edgeDirectionDialog','applySimilarEdgeDirection','edgeFaceCountDialog','applySimilarEdgeFaceCount']))
 let popupOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelSimilarMenu(popupOptions.request)}}
 api.similarMenu.value=menu
 const keyFor={KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyG',options={shiftKey:true}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code]??code,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,options:()=>popupOptions}
}

const edgeActions=['EDGE_LENGTH','EDGE_DIR','EDGE_FACES','EDGE_FACE_ANGLE','EDGE_CREASE','EDGE_BEVEL','EDGE_SEAM','EDGE_SHARP','EDGE_FREESTYLE']
const faceActions=['FACE_MATERIAL','FACE_AREA','FACE_SIDES','FACE_PERIMETER','FACE_NORMAL','FACE_COPLANAR','FACE_SMOOTH','FACE_FREESTYLE']
const pressSimilar=(h,options={})=>h.press('KeyG',{shiftKey:true,...options})
test('actual App Shift+G opens current domain menu; only implemented matching metrics available, no selection/write on open or cancel',async t=>{
 const h=runtime(t)
 for(const [mode,allowed] of [['v',['VERT_NORMAL','VERT_FACES','VERT_GROUPS','VERT_EDGES','VERT_CREASE']],['e',edgeActions],['f',faceActions]]){
  h.mode.value=mode;h.sel.value=[0];const before=h.snapshot()
  assert.ok(pressSimilar(h));assert.deepEqual(h.options().allowed,allowed)
  assert.equal(h.options().mode,mode);assert.equal(h.options().viewport,h.canvas)
  assert.deepEqual([h.options().clientX,h.options().clientY],[431,317])
  h.unchanged(before);assert.equal(h.previews.length,0)
  assert.equal(await h.acceptSimilarMenu('FACE_REGIONS',h.options().request),false);h.unchanged(before)
  assert.ok(pressSimilar(h));h.menu.close();h.unchanged(before)
 }
 h.mode.value='e';h.sel.value=[0];h.mesh.value={...quad,matrix:null}
 assert.ok(pressSimilar(h));assert.deepEqual(h.options().allowed,['EDGE_FACES','EDGE_CREASE','EDGE_BEVEL','EDGE_SEAM','EDGE_SHARP','EDGE_FREESTYLE']);h.menu.close()
 h.mode.value='f';h.mesh.value={...quad,matrix:null,faceMaterialKeys:null}
 assert.ok(pressSimilar(h));assert.deepEqual(h.options().allowed,['FACE_MATERIAL','FACE_SIDES','FACE_SMOOTH','FACE_FREESTYLE']);h.menu.close()
 h.mode.value='e';h.mesh.value={...quad,count:[6,8,2]}
 assert.ok(pressSimilar(h));assert.deepEqual(h.options().allowed,[]);h.menu.close()
 h.mode.value='f';h.mesh.value={...quad,count:[6,7,3]}
 assert.ok(pressSimilar(h));assert.deepEqual(h.options().allowed,[]);h.menu.close()
 h.mesh.value=structuredClone(quad)
 h.display.value='object';assert.equal(pressSimilar(h),false)
 h.display.value='edit';h.sel.value=[];assert.equal(pressSimilar(h),false)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App routes all twelve choices through existing read-only selection functions, with existing thresholds and direct paths',async t=>{
 const h=runtime(t)
 for(const [kind,dialog,apply,expected] of [
  ['VERT_NORMAL','areaDialog','applySimilarArea',[0,1]],
  ['VERT_FACES','areaDialog','applySimilarArea',[0,1]],
  ['VERT_EDGES','areaDialog','applySimilarArea',[0,1]],
  ['VERT_CREASE','areaDialog','applySimilarArea',[0,1]],
  ['VERT_GROUPS',null,null,[0,1]],
  ['EDGE_LENGTH','edgeLengthDialog','applySimilarEdgeLength',[0,1,2,3,4,5,6]],
  ['EDGE_DIR','edgeDirectionDialog','applySimilarEdgeDirection',[0,2,4,6]],
  ['EDGE_FACES','edgeFaceCountDialog','applySimilarEdgeFaceCount',[0,2,3,4,5,6]],
  ['EDGE_FACE_ANGLE','areaDialog','applySimilarArea',[0,1]],
  ['EDGE_CREASE','areaDialog','applySimilarArea',[0,1]],
  ['EDGE_BEVEL','areaDialog','applySimilarArea',[0,1]],
  ['EDGE_SEAM',null,null,[0,1]],
  ['EDGE_SHARP',null,null,[0,1]],
  ['EDGE_FREESTYLE',null,null,[0,1]],
  ['FACE_AREA','areaDialog','applySimilarArea',[0,1]],
  ['FACE_SIDES','areaDialog','applySimilarArea',[0,1]],
  ['FACE_PERIMETER','areaDialog','applySimilarArea',[0,1]],
  ['FACE_NORMAL','areaDialog','applySimilarArea',[0,1]],
  ['FACE_COPLANAR','areaDialog','applySimilarArea',[0,1]],
  ['FACE_SMOOTH',null,null,[0,1]],
  ['FACE_FREESTYLE',null,null,[0,1]],
  ['FACE_MATERIAL',null,null,[0,1]]
 ]){
  h.mode.value=kind.startsWith('VERT')?'v':kind.startsWith('EDGE')?'e':'f';h.sel.value=[0]
  const before=h.snapshot();assert.ok(pressSimilar(h))
  assert.equal(await h.acceptSimilarMenu(kind,h.options().request),true)
  if(dialog){
    assert.equal(h[dialog].value,true);h.unchanged(before)
    if(dialog==='areaDialog')assert.equal(h.faceMetric.value,kind.startsWith('VERT')||kind==='EDGE_FACE_ANGLE'||kind==='EDGE_CREASE'||kind==='EDGE_BEVEL'?kind:kind.slice(5))
    h[apply]();assert.equal(h[dialog].value,false)
    if(kind==='VERT_NORMAL'||kind==='VERT_FACES'||kind==='VERT_EDGES'||kind==='VERT_CREASE'||kind==='EDGE_LENGTH'||kind==='EDGE_DIR'||kind==='EDGE_FACES'||kind==='EDGE_FACE_ANGLE'||kind==='EDGE_CREASE'||kind==='EDGE_BEVEL'||kind==='FACE_AREA'||kind==='FACE_PERIMETER'||kind==='FACE_NORMAL'||kind==='FACE_COPLANAR'||kind==='FACE_SIDES'){
      assert.deepEqual(h.sel.value,[0]);assert.equal(h.previews.length,1)
      const req=h.previews.pop(),nativeKind=kind==='VERT_NORMAL'?'SIMILAR_VERT_NORMAL':kind==='VERT_FACES'?'SIMILAR_VERT_FACES':kind==='VERT_CREASE'?'SIMILAR_VERT_CREASE':kind==='VERT_EDGES'?'SIMILAR_VERT_EDGES':kind==='FACE_SIDES'?'SIMILAR_FACE_SIDES':kind==='FACE_COPLANAR'?'SIMILAR_FACE_COPLANAR':kind==='FACE_NORMAL'?'SIMILAR_FACE_NORMAL':kind==='FACE_PERIMETER'?'SIMILAR_FACE_PERIMETER':kind==='EDGE_BEVEL'?'SIMILAR_EDGE_BEVEL':kind==='EDGE_CREASE'?'SIMILAR_EDGE_CREASE':kind==='EDGE_FACE_ANGLE'?'SIMILAR_EDGE_FACE_ANGLE':kind==='EDGE_FACES'?'SIMILAR_EDGE_FACES':kind==='EDGE_DIR'?'SIMILAR_EDGE_DIRECTION':kind==='EDGE_LENGTH'?'SIMILAR_EDGE_LENGTH':'SIMILAR_FACE_AREA',domain=kind.startsWith('VERT')?'v':kind.startsWith('EDGE')?'e':'f'
      assert.equal(req.url,'/api/select-region')
      assert.deepEqual(req.wire,{object:'Cube',revision:1,selection:{kind:nativeKind,mode:domain,ids:[0],history:[],...(kind==='VERT_FACES'||kind==='VERT_EDGES'||kind==='EDGE_FACES'||kind==='FACE_SIDES'?{}:{threshold:.01}),compare:'EQUAL'}})
      req.resolve({object:'Cube',revision:1,kind:nativeKind,mode:domain,ids:expected,history:[],...(kind==='VERT_FACES'||kind==='VERT_EDGES'||kind==='EDGE_FACES'||kind==='FACE_SIDES'?{}:{threshold:.01}),compare:'EQUAL',extend:true})
      await new Promise(resolve=>setImmediate(resolve))
    }
  }
  if(kind==='FACE_MATERIAL'||kind==='EDGE_SEAM'||kind==='EDGE_SHARP'||kind==='FACE_SMOOTH'||kind==='VERT_GROUPS'||kind==='EDGE_FREESTYLE'||kind==='FACE_FREESTYLE'){
    assert.deepEqual(h.sel.value,[0]);assert.equal(h.previews.length,1)
    const req=h.previews.pop(),nativeKind=kind==='FACE_FREESTYLE'?'SIMILAR_FACE_FREESTYLE':kind==='EDGE_FREESTYLE'?'SIMILAR_EDGE_FREESTYLE':kind==='VERT_GROUPS'?'SIMILAR_VERT_GROUPS':kind==='FACE_SMOOTH'?'SIMILAR_FACE_SMOOTH':kind==='EDGE_SHARP'?'SIMILAR_EDGE_SHARPNESS':kind==='EDGE_SEAM'?'SIMILAR_EDGE_SEAM':'SIMILAR_FACE_MATERIAL',domain=kind==='VERT_GROUPS'?'v':kind.startsWith('EDGE')?'e':'f';assert.equal(req.url,'/api/select-region')
    assert.deepEqual(req.wire,{object:'Cube',revision:1,selection:{kind:nativeKind,mode:domain,ids:[0],history:[]}})
    req.resolve({object:'Cube',revision:1,kind:nativeKind,mode:domain,ids:expected,history:[],extend:true})
    await new Promise(resolve=>setImmediate(resolve))
  }
  assert.deepEqual(h.sel.value,expected,kind)
  assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
 }
 h.mode.value='e';h.sel.value=[0]
 assert.ok(h.openSimilarEdgeLength());assert.equal(h.edgeLengthTolerance.value,.01)
 h.edgeLengthDialog.value=false;assert.ok(h.openSimilarEdgeDirection());h.edgeDirectionDialog.value=false
 assert.ok(h.openSimilarEdgeFaceCount());h.edgeFaceCountDialog.value=false
 h.mode.value='f';assert.ok(h.openSimilarFaceMetric('AREA'));h.areaDialog.value=false
 assert.ok(h.selectBySimilarMaterial())
 const matRequest=h.previews.pop();assert.equal(matRequest.wire.selection.kind,'SIMILAR_FACE_MATERIAL')
 matRequest.resolve({object:'Cube',revision:1,kind:'SIMILAR_FACE_MATERIAL',mode:'f',ids:[0,1],history:[],extend:true})
 await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(h.sel.value,[0,1])
 assert.equal(h.calls.length,0)
})
test('actual App strict main-canvas focus, modifier/IME, pre-DOM competing pointer and selection dialogs, stale scope/cancel refuse dispatch',async t=>{
 const h=runtime(t);h.mode.value='e';h.sel.value=[0];const before=h.snapshot()
 for(const target of [h.otherCanvas,h.sidebar,h.outliner,h.input,h.button,h.contenteditable,h.popupChild,h.uv]){
  assert.equal(pressSimilar(h,{target}),false);h.unchanged(before)
 }
 assert.equal(pressSimilar(h,{activeElement:h.sidebar}),false)
 for(const flag of ['ctrlKey','altKey','metaKey','repeat','isComposing'])assert.equal(pressSimilar(h,{[flag]:true}),false)
 assert.equal(pressSimilar(h,{keyCode:229}),false)
 for(const f of ['mergeMenuRequest','pivotPieRequest','viewPieRequest','pointerAddRequest','deleteMenuRequest','vertexBevelOpen','outsetOpen','opSearchOpen','areaDialog','edgeLengthDialog','edgeDirectionDialog','edgeFaceCountDialog']){
  h[f].value=true;assert.equal(pressSimilar(h),false,f);h[f].value=false
 }
 h.flags.openPopup=true;assert.equal(pressSimilar(h),false);h.flags.openPopup=false
 for(const [key,change] of [['workspace','layout'],['vertexGroupDocumentEpoch',4],['name','Other'],['mode','f'],['sel',[1]],['mesh',{...quad}]]){
  assert.ok(pressSimilar(h));const request=h.options().request,old=h[key].value
  h[key].value=change;h[key].value=old
  assert.equal(h.similarMenuRequest.value,null,key);assert.equal(await h.acceptSimilarMenu('EDGE_LENGTH',request),false)
 }
 assert.ok(pressSimilar(h));const req=h.options().request
 for(const owner of ['add','view','pivot','merge','delete'])assert.ok(h.pointerMenuConflict(owner),owner)
 for(const code of ['KeyF','KeyX','Delete','KeyM','Backquote','Tab'])assert.equal(h.press(code),false,code)
 assert.equal(h.calls.length,0)
 h.deleteMenuRequest.value=true;assert.equal(await h.acceptSimilarMenu('EDGE_LENGTH',req),false);h.deleteMenuRequest.value=false
 assert.ok(pressSimilar(h));const stale=h.options().request;h.menu.close()
 assert.ok(pressSimilar(h));const current=h.options().request
 assert.equal(await h.acceptSimilarMenu('EDGE_LENGTH',stale),false);assert.equal(h.similarMenuRequest.value,current)
 assert.equal(await h.acceptSimilarMenu('EDGE_LENGTH',current),true)
 assert.equal(h.edgeLengthDialog.value,true);h.edgeLengthDialog.value=false
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0);h.unchanged(before)
})

test('Shift+G keeps Freestyle edge disabled when backend build capability is false or missing',async t=>{
 const h=runtime(t);h.mode.value='e';h.sel.value=[0]
 for(const state of [{revision:1},{revision:1,nativeFreestyleEdgeAvailable:false}]){
   h.state.value=state;assert.ok(pressSimilar(h));assert.ok(!h.options().allowed.includes('EDGE_FREESTYLE'));assert.equal(await h.acceptSimilarMenu('EDGE_FREESTYLE',h.options().request),false);assert.equal(h.previews.length,0)
 }
})

test('Shift+G keeps Freestyle face disabled if only edge supported or face flag false/missing',async t=>{
 const h=runtime(t);h.mode.value='f';h.sel.value=[0]
 for(const state of [{revision:1,nativeFreestyleEdgeAvailable:true},{revision:1,nativeFreestyleEdgeAvailable:true,nativeFreestyleFaceAvailable:false}]){
   h.state.value=state;assert.ok(pressSimilar(h));assert.ok(!h.options().allowed.includes('FACE_FREESTYLE'));assert.equal(await h.acceptSimilarMenu('FACE_FREESTYLE',h.options().request),false);assert.equal(h.previews.length,0)
 }
})
