import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {canOpenViewPie,viewPieActions} from '../../../src/modules/ui-view-pie/view-pie.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes','setCam','leaveSceneCamera','toggleSceneCamera','canFrameViewport','frameSelectedMeshes','viewPieMenu','viewPieContext','viewPieAllowed','openViewPie','acceptViewPie','cancelViewPie','pointerAddModalPresent','pointerMenuConflict'],{watchTargets:['viewPieContext']})
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen pivotPieRequest mergeMenuRequest pointerAddRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
const quad={editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
function runtime(t){
 const calls=[],flags={openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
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
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,canOpenViewPie,viewPieActions,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  openMergeMenu:()=>false,getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  edit:(...v)=>calls.push(['edit',...v]),

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','viewPieMenu','viewPieRequest','cancelViewPie','acceptViewPie']))
 let popupOptions=null
 const menu={openAt:o=>{if(flags.refuseOpen)return false;popupOptions=o;return true},close:()=>{if(popupOptions)api.cancelViewPie(popupOptions.request)}}
 api.viewPieMenu.value=menu

 const keyFor={Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyF',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,options:()=>popupOptions}
}

test('actual App Backquote opens exactly at main canvas pointer, six native-aligned routes and existing user perspective, no write',t=>{
 const a=runtime(t)
 for(const direction of ['left','side','bottom','top','front','back','iso']){
  assert.equal(a.press('Backquote'),true)
  const req=a.options().request
  assert.equal(a.options().viewport,a.canvas)
  assert.deepEqual([a.options().clientX,a.options().clientY],[431,317])
  assert.ok(a.options().allowed.includes(direction))
  assert.equal(a.acceptViewPie(direction,req),true)
  assert.equal(a.camera.value,direction);assert.equal(a.projection.value,direction==='iso'?'persp':'ortho')
  assert.deepEqual(a.calls.at(-1),['view',direction,false])
  assert.equal(a.acceptViewPie(direction,req),false)
 }
 assert.equal(a.calls.filter(x=>x[0]==='edit').length,0)
})
test('actual App camera and frame route use existing functions, availability guarded, selection and mode untouched',t=>{
 const a=runtime(t),before=a.snapshot()
 assert.equal(a.press('Backquote'),true);assert.ok(a.options().allowed.includes('frame'))
 assert.equal(a.acceptViewPie('frame',a.options().request),true);assert.deepEqual(a.calls.at(-1),['frame',{allowObjectFallback:false}])
 assert.equal(a.press('Backquote'),true);assert.equal(a.acceptViewPie('camera',a.options().request),true)
 assert.equal(a.inCamera.value,true);assert.deepEqual(a.calls.at(-1),['camera','Camera'])
 assert.equal(a.press('Backquote'),true);assert.ok(!a.options().allowed.includes('frame'))
 assert.equal(a.acceptViewPie('camera',a.options().request),true);assert.equal(a.inCamera.value,false)
 assert.deepEqual(a.calls.at(-1),['camera',null])
 assert.deepEqual(a.snapshot().slice(0,4),before.slice(0,4))
 a.frameCamera.value=null;a.sel.value=[]
 assert.equal(a.press('Backquote'),true);assert.ok(!a.options().allowed.includes('camera')&&!a.options().allowed.includes('frame'))
 assert.equal(a.acceptViewPie('camera',a.options().request),false)
 a.display.value='object';a.objectSelection.value={active:'Cube',selected:['Cube']}
 assert.equal(a.press('Backquote'),true);assert.ok(a.options().allowed.includes('frame'));assert.equal(a.acceptViewPie('frame',a.options().request),true)
})
test('actual App modal focus/IME priority, old context and cancellation do not dispatch native or view actions',t=>{
 const a=runtime(t),old=a.snapshot()
 for(const target of [a.otherCanvas,a.sidebar,a.outliner,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
  assert.equal(a.press('Backquote',{target}),false);a.unchanged(old)
 }
 assert.equal(a.press('Backquote',{activeElement:a.sidebar}),false)
 for(const k of ['ctrlKey','altKey','metaKey','shiftKey','isComposing','repeat'])assert.equal(a.press('Backquote',{[k]:true}),false)
 assert.equal(a.press('Backquote',{keyCode:229}),false)
 for(const flag of ['previewing','busy','vertexBevelOpen','splitNonplanarOpen','opSearchOpen','shadeMenu','snapDialog','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){
  a[flag].value=true;assert.equal(a.press('Backquote'),false,flag);a[flag].value=false
 }
 a.flags.openPopup=true;assert.equal(a.press('Backquote'),false);a.flags.openPopup=false
 a.flags.pointerAdd=true;assert.equal(a.press('Backquote'),false);a.flags.pointerAdd=false
 a.flags.grab=true;a.press('Backquote');assert.equal(a.viewPieRequest.value,null);a.flags.grab=false;a.calls.length=0
 a.tool.value='box';assert.equal(a.press('Backquote'),false);a.tool.value='select'
 for(const [key,newVal] of [['workspace','layout'],['vertexGroupDocumentEpoch',4],['state',{revision:2}],['mode','e'],['sel',[1]],['display','object']]){
  assert.equal(a.press('Backquote'),true);const request=a.options().request,before=a[key].value
  a[key].value=newVal;a[key].value=before
  assert.equal(a.viewPieRequest.value,null,key);assert.equal(a.acceptViewPie('front',request),false)
 }
 assert.equal(a.press('Backquote'),true);const competing=a.options().request
 a.pivotPieRequest.value=true;assert.equal(a.acceptViewPie('front',competing),false);a.pivotPieRequest.value=false;assert.equal(a.calls.length,0)
 assert.equal(a.press('Backquote'),true);const blocked=a.options().request
 a.flags.openPopup=true;assert.equal(a.acceptViewPie('front',blocked),false);a.flags.openPopup=false;assert.equal(a.calls.length,0)
 assert.equal(a.press('Backquote'),true);const request=a.options().request
 assert.equal(a.press('KeyF'),false);assert.equal(a.calls.length,0)
 a.menu.close();assert.equal(a.acceptViewPie('iso',request),false);assert.equal(a.calls.length,0)
 assert.equal(a.press('Backquote'),true);assert.notEqual(a.options().request,request)
 assert.equal(a.acceptViewPie('front',request),false);assert.ok(a.viewPieRequest.value)
 a.menu.close();assert.equal(a.calls.length,0)
})
