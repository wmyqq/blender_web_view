import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {canOpenPivotPie,pivotActions} from '../../../src/modules/ui-pivot-pie/pivot-pie.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes','setCam','leaveSceneCamera','toggleSceneCamera','canFrameViewport','frameSelectedMeshes','pivotPieMenu','pivotPieContext','pivotPieAllowed','openPivotPie','acceptPivotPie','cancelPivotPie','pointerAddModalPresent','pointerMenuConflict','pivotOverride','cursorWorld','nativePivot','pivotMode','setPivotMode','choosePivot','startNumericTransform','numericPayload'],{watchTargets:['pivotPieContext']})
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest addDialog regionPending extrudeActive slideVertexActive duplicateElementsActive proportionalOn mergeMenuRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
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
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1,transformPivot:{mode:"MEDIAN_POINT",cursorWorld:[2,3,4]}}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,canOpenPivotPie,pivotActions,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  pendingFrame:ref(null),camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  edit:(...v)=>calls.push(['edit',...v]),

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   linearPointerBasis:p=>{calls.push(['pivot-basis',p]);return null},viewAxis:()=>[0,0,1],frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','pivotPieMenu','pivotPieRequest','cancelPivotPie','acceptPivotPie','pivotMode','pivotOverride','setPivotMode','choosePivot','startNumericTransform','numericPayload']))
 let popupOptions=null
 const menu={openAt:o=>{if(flags.refuseOpen)return false;popupOptions=o;return true},close:()=>{if(popupOptions)api.cancelPivotPie(popupOptions.request)}}
 api.pivotPieMenu.value=menu

 const keyFor={Period:'.',NumpadDecimal:'.',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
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

test('actual App Period only changes existing local R/S pivot; numeric transform payload and world pivot reflect current mode',t=>{
 const a=runtime(t),initial=JSON.parse(JSON.stringify(a.state.value)),before=a.snapshot()
 for(const [id,pivot,kind] of [['CURSOR',[2,3,4],'rotate'],['MEDIAN_POINT',null,'scale']]){
  assert.equal(a.press('Period'),true)
  const options=a.options(),req=options.request
  assert.equal(options.viewport,a.canvas);assert.deepEqual([options.clientX,options.clientY],[431,317])
  assert.equal(options.current,a.pivotMode.value)
  assert.deepEqual(options.allowed,['CURSOR','MEDIAN_POINT'])
  assert.equal(a.acceptPivotPie(id,req),true);assert.equal(a.acceptPivotPie(id,req),false)
  assert.equal(a.pivotMode.value,id);assert.match(a.status.value,/未改存档/)
  assert.deepEqual(a.state.value,initial);a.unchanged(before)
  assert.equal(a.startNumericTransform(kind),true)
  const job=a.numericTransform.value
  assert.deepEqual(job.worldPivot,pivot);assert.deepEqual(a.calls.pop(),['pivot-basis',pivot])
  assert.equal(a.numericPayload({...job,text:'2'}).pivot,id)
  assert.equal(a.press('Period'),true) // owned by the staged R/S numeric route
  assert.equal(a.pivotPieRequest.value,null)
  assert.deepEqual(a.calls.pop(),['numeric','Period'])
  a.numericTransform.value=false
 }
 assert.equal(a.press('NumpadDecimal'),true)
 assert.deepEqual(a.calls.pop(),['frame',{allowObjectFallback:false}])
 a.unchanged(before)
})
test('actual App unsupported pivot entries are never accepted, cursor validation and dropdown share truthful fallback',t=>{
 const a=runtime(t)
 assert.equal(a.press('Period'),true);const competing=a.options().request
 a.mergeMenuRequest.value=true;assert.equal(a.acceptPivotPie('CURSOR',competing),false);a.mergeMenuRequest.value=false
 assert.equal(a.pivotOverride.value,null)
 for(const id of ['BOUNDING_BOX_CENTER','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','random']){
  assert.equal(a.press('Period'),true);assert.equal(a.acceptPivotPie(id,a.options().request),false)
  assert.equal(a.pivotOverride.value,null)
 }
 a.state.value={revision:2,transformPivot:{mode:'ACTIVE_ELEMENT',cursorWorld:null}}
 assert.equal(a.pivotMode.value,'MEDIAN_POINT')
 assert.equal(a.press('Period'),true);assert.deepEqual(a.options().allowed,['MEDIAN_POINT'])
 assert.equal(a.acceptPivotPie('CURSOR',a.options().request),false)
 assert.equal(a.setPivotMode('CURSOR'),false)
 const bad={target:{value:'ACTIVE_ELEMENT'}};a.choosePivot(bad)
 assert.equal(bad.target.value,'MEDIAN_POINT');assert.equal(a.pivotOverride.value,null)
 a.state.value={revision:3,transformPivot:{mode:'CURSOR',cursorWorld:[0,0,0]}}
 assert.equal(a.pivotMode.value,'CURSOR');assert.equal(a.press('Period'),true)
 assert.equal(a.options().current,'CURSOR');a.menu.close()
 assert.equal(a.pivotOverride.value,null)
 assert.deepEqual(a.calls,[])
})
test('actual App modal/gesture/IME focus priority, epoch, mode, cursor and competing modal ABA invalidate stale requests',t=>{
 const a=runtime(t),before=a.snapshot()
 for(const target of [a.otherCanvas,a.sidebar,a.outliner,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
  assert.equal(a.press('Period',{target}),false);a.unchanged(before)
 }
 assert.equal(a.press('Period',{activeElement:a.sidebar}),false)
 for(const k of ['ctrlKey','altKey','metaKey','shiftKey','isComposing','repeat','defaultPrevented']){
  if(k==='defaultPrevented')continue
  assert.equal(a.press('Period',{[k]:true}),false)
 }
 assert.equal(a.press('Period',{keyCode:229}),false)
 for(const key of ['previewing','busy','inCamera','modelLocked','addDialog','primitiveHeightDraft','regionPending','viewPieRequest','pointerAddRequest',
  'vertexBevelOpen','splitNonplanarOpen','opSearchOpen','shadeMenu','snapDialog','deleteLooseOpen','degenerateDissolveOpen',
  'solidifyFacesOpen','spinWireOpen','outsetOpen','individualInsetOpen','materialLinkModeOpen','materialCreateBindOpen']){
  a[key].value=true;assert.equal(a.press('Period'),false,key);a[key].value=false
 }
 a.flags.openPopup=true;assert.equal(a.press('Period'),false);a.flags.openPopup=false
 a.flags.pointerAdd=true;assert.equal(a.press('Period'),false);a.flags.pointerAdd=false
 a.flags.grab=true;a.press('Period');assert.equal(a.pivotPieRequest.value,null);a.flags.grab=false;a.calls.length=0
 for(const mode of ['object','readonly']){a.display.value=mode;assert.equal(a.press('Period'),false)}
 a.display.value='edit'
 for(const tool of ['box','move','place']){a.tool.value=tool;assert.equal(a.press('Period'),false)}
 a.tool.value='loop';a.press('Period');assert.equal(a.pivotPieRequest.value,null);a.calls.length=0
 a.tool.value='select'
 for(const [key,value] of [['workspace','layout'],['vertexGroupDocumentEpoch',4],['state',{revision:2}],
  ['mode','e'],['sel',[1]],['display','object'],['busy',true],['outsetOpen',true],['materialCreateBindOpen',true],
  ['spinWireOpen',true],['individualInsetOpen',true],['pointerAddRequest',{}],['viewPieRequest','objectDeleteOpen',{}],['localTarget','Cube'],['pendingFrame',5]]){
  assert.equal(a.press('Period'),true);const req=a.options().request,old=a[key].value
  a[key].value=value;a[key].value=old
  assert.equal(a.pivotPieRequest.value,null,key);assert.equal(a.acceptPivotPie('CURSOR',req),false)
 }
 assert.equal(a.press('Period'),true);const blocked=a.options().request
 a.flags.openPopup=true;assert.equal(a.acceptPivotPie('CURSOR',blocked),false);a.flags.openPopup=false
 assert.equal(a.press('Period'),true);const req=a.options().request
 for(const code of ['KeyF','KeyG','KeyE','Backquote','NumpadDecimal','Period'])assert.equal(a.press(code),false)
 a.menu.close();assert.equal(a.acceptPivotPie('CURSOR',req),false)
 assert.equal(a.press('Period'),true);assert.equal(a.acceptPivotPie('CURSOR',req),false);assert.ok(a.pivotPieRequest.value)
 a.menu.close();assert.equal(a.pivotOverride.value,null);assert.deepEqual(a.calls,[])
})

test('unconstrained typed Edit R maps native clockwise-screen sign only, keeping mathematical pointer and constrained R/S payloads',t=>{
 const a=runtime(t)
 assert.equal(a.startNumericTransform('rotate'),true)
 const base=a.numericTransform.value
 assert.deepEqual(base.view,[0,0,1])
 const typed={...base,typed:true,text:'30'}
 assert.equal(a.numericPayload(typed).value,-30)
 assert.deepEqual(a.numericPayload(typed).axis,[0,0,1])
 assert.equal(a.numericPayload({...typed,text:'-30'}).value,30)
 for(const space of ['GLOBAL','LOCAL'])for(const axis of ['X','Y','Z']){
   const job={...typed,space,axis}
   assert.equal(a.numericPayload(job).value,30)
   assert.equal(a.numericPayload(job).axis,axis)
 }
 assert.equal(a.numericPayload({...base,text:'',typed:false,mouse:30}).value,30)
 assert.equal(a.numericPayload({...typed,toolGesture:{kind:'rotate'}}).value,30)
 assert.equal(a.numericPayload({...typed,kind:'scale'}).value,30)
 assert.equal(a.numericPayload({...typed,text:'-'}),null)
 assert.equal(base.text,'')
})
