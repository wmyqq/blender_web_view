import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes'])
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pivotPieRequest mergeMenuRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
const quad={editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
function runtime(){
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
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  openMergeMenu:()=>false,getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  leaveSceneCamera:()=>calls.push(['leave-camera']),edit:(...v)=>calls.push(['edit',...v]),
  setCam:v=>calls.push(['camera',v]),
  toggleSceneCamera:()=>calls.push(['scene-camera']),toggleProjection:()=>calls.push(['projection']),
  frameSelectedMeshes:()=>calls.push(['frame']),toggleLocalView:()=>{calls.push(['local']);return true},
  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  startObjectGrab:(kind='move')=>{calls.push(['object-grab',kind]);return true},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   stepOrbit:code=>calls.push(['orbit',code]),
   stepPan:code=>{calls.push(['pan',code]);return true},stepRoll:code=>{calls.push(['roll',code]);return true},
   stepOpposite:()=>{calls.push(['opposite']);return true},alignActiveView:id=>{calls.push(['align',id]);return true},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const api=runAppExtraction(extraction,args,['keyboard'])
 const keyFor={KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyF',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,flags,calls,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc}
}
const scoped=['KeyF','KeyG','Digit1','Digit2','Digit3','Tab']
test('Actual App keyboard leaves sidebar, Outliner, non-main canvas, body, text, control, contenteditable, popup, UV and unfocused main canvas alone',()=>{
 const a=runtime(),before=a.snapshot()
 for(const target of [a.sidebar,a.outliner,a.otherCanvas,a.doc.body,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
  for(const key of scoped){assert.equal(a.press(key,{target}),false,key+' '+target.localName);a.unchanged(before)}
 }
 for(const key of scoped){assert.equal(a.press(key,{activeElement:a.sidebar}),false,key+' unfocused');a.unchanged(before)}
})
test('Actual App ignores every unsupported modifier/IME/repeat stroke without changing mode/tool or requesting F',()=>{
 const a=runtime(),before=a.snapshot()
 for(const modifier of ['shiftKey','ctrlKey','altKey','metaKey','isComposing','repeat','defaultPrevented']){
  for(const key of scoped){
   if(key==='Tab'&&modifier==='ctrlKey')continue // separately tested mode pie
   if(key==='KeyG'&&modifier==='shiftKey')continue // separately tested contextual Select Similar menu
   a.press(key,{[modifier]:true});a.unchanged(before)
   if(modifier!=='defaultPrevented')assert.equal(a.press(key,{[modifier]:true}),false,key+' '+modifier)
  }
 }
 for(const key of scoped){assert.equal(a.press(key,{keyCode:229}),false);a.unchanged(before)}
})
test('Actual App ordinary focused F/G, single-domain 1/2/3 and Tab retain existing routing',()=>{
 const a=runtime()
 assert.equal(a.press('KeyF'),true);assert.deepEqual(a.calls,[['edit','make',{mode:'v',ids:[0,1]}]])
 a.calls.length=0
 assert.equal(a.press('KeyG'),true);assert.deepEqual(a.calls,[['start-proportional'],['grab']])
 a.calls.length=0;a.flags.proportional=true
 assert.equal(a.press('KeyG'),true);assert.deepEqual(a.calls,[['start-proportional']])
 a.calls.length=0
 a.sel.value=[0,1,2,3]
 assert.equal(a.press('Digit2'),true);assert.equal(a.mode.value,'e');assert.deepEqual(a.sel.value,[0,1,2,3])
 assert.equal(a.press('Digit3'),true);assert.equal(a.mode.value,'f');assert.deepEqual(a.sel.value,[0])
 assert.equal(a.press('Digit1'),true);assert.equal(a.mode.value,'v');assert.deepEqual(a.sel.value,[0,1,2,3])
 assert.deepEqual(a.calls,[])
 assert.equal(a.press('Tab'),true);assert.equal(a.display.value,'object')
 assert.equal(a.press('Tab'),true);assert.equal(a.display.value,'edit')
 assert.deepEqual(a.calls,[['leave-camera'],['leave-camera']])
})
test('Actual App object mode G routes to object grab, never edit F/G; busy, read-only and hidden edit states cannot start model writes',()=>{
 const a=runtime()
 a.display.value='object';a.sel.value=[0,1];let before=a.snapshot()
 for(const key of scoped.slice(0,5).filter(key=>key!=='KeyG')){a.press(key);a.unchanged(before)}
 assert.equal(a.press('KeyG'),true);assert.deepEqual(a.calls,[['object-grab','move']]);a.calls.length=0;a.unchanged(before)
 a.display.value='edit'
 for(const flag of ['busy','previewing','inCamera','modelLocked']){
  a[flag].value=true;before=a.snapshot()
  for(const key of ['KeyF','KeyG']){a.press(key);a.unchanged(before)}
  a[flag].value=false
 }
 a.mesh.value.objectHidden=true;before=a.snapshot()
 for(const key of ['KeyF','KeyG']){a.press(key);a.unchanged(before)}
 a.mesh.value.objectHidden=false;a.mesh.value.editable=false;before=a.snapshot()
 for(const key of ['KeyF','KeyG']){a.press(key);a.unchanged(before)}
})
test('Actual App dialog/menu, modal owners and unrelated keys preserve precedence',()=>{
 const a=runtime(),before=a.snapshot()
 for(const flag of ['viewPieRequest','objectDeleteOpen','pivotPieRequest','vertexBevelOpen','splitNonplanarOpen','opSearchOpen','meshContextOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){
  a[flag].value=true;for(const key of scoped){a.press(key);a.unchanged(before)}a[flag].value=false
 }
 a.flags.openPopup=true;for(const key of scoped){a.press(key);a.unchanged(before)}a.flags.openPopup=false
 a.flags.pointerAdd=true;for(const key of scoped){a.press(key);a.unchanged(before)}a.flags.pointerAdd=false
 a.numericTransform.value=true;assert.equal(a.press('Digit1'),true);assert.deepEqual(a.calls,[['numeric','Digit1']])
 a.numericTransform.value=false;a.calls.length=0;a.flags.grab=true
 assert.equal(a.press('Digit1'),true);assert.deepEqual(a.calls,[['grab-key','Digit1']])
 a.calls.length=0;assert.equal(a.press('Digit1',{target:a.sidebar}),false);assert.deepEqual(a.calls,[])
 a.flags.grab=false;a.tool.value='loop';assert.equal(a.press('Digit1'),true);assert.deepEqual(a.calls,[['loop-number','1']])
 a.calls.length=0;a.tool.value='box';const locked=a.snapshot()
 for(const key of scoped){a.press(key);a.unchanged(locked)}
 a.tool.value='select';assert.equal(a.press('KeyE'),false);a.mode.value='e';assert.equal(a.press('KeyE'),true);assert.deepEqual(a.calls,[['extrude']])
})

test('Actual App viewport keypad view stays separate, placement-tool F and edge-domain G remain supported',()=>{
 const a=runtime()
 assert.equal(a.press('Numpad1'),true);assert.deepEqual(a.calls,[['camera','front']])
 assert.equal(a.mode.value,'v');a.calls.length=0
 a.tool.value='place'
 assert.equal(a.press('KeyF'),true);assert.deepEqual(a.calls,[['edit','make',{mode:'v',ids:[0,1]}]])
 a.calls.length=0;a.tool.value='move';a.mode.value='e';a.sel.value=[0]
 assert.equal(a.press('KeyG'),true);assert.deepEqual(a.calls,[['start-proportional'],['grab']])
 a.calls.length=0;a.display.value='object';a.objectPicked.value=false
 const before=a.snapshot();assert.equal(a.press('Tab'),false);a.unchanged(before)
})

const viewKeys=[
 ['Numpad0','0',{},['scene-camera']],
 ['Numpad1','1',{},['camera','front']],['Numpad1','1',{ctrlKey:true},['camera','back']],
 ['Numpad3','3',{},['camera','side']],['Numpad3','3',{ctrlKey:true},['camera','left']],
 ['Numpad7','7',{},['camera','top']],['Numpad7','7',{ctrlKey:true},['camera','bottom']],
 ['Numpad5','5',{},['projection']],['NumpadDecimal','.',{},['frame']],
 ['NumpadDivide','/',{},['local']],['Numpad9','9',{},['opposite']],
 ...['2','4','6','8'].flatMap(n=>[
  ['Numpad'+n,n,{},['orbit','Numpad'+n]],['Numpad'+n,n,{ctrlKey:true},['pan','Numpad'+n]],
  ['Numpad'+n,n,{ctrlKey:true,repeat:true},['pan','Numpad'+n]]]),
 ...['4','6'].flatMap(n=>[
  ['Numpad'+n,n,{shiftKey:true},['roll','Numpad'+n]],['Numpad'+n,n,{shiftKey:true,repeat:true},['roll','Numpad'+n]]]),
 ['Numpad1','1',{shiftKey:true},['align','front']],['Numpad3','3',{shiftKey:true},['align','side']],
 ['Numpad7','7',{shiftKey:true},['align','top']],['Numpad1','1',{ctrlKey:true,shiftKey:true},['align','back']]
]
test('Actual App all genuine focused keypad view, orbit, pan, roll, opposite, Local View and selected-frame routes dispatch unchanged',()=>{
 const a=runtime();a.display.value='object'
 const prior=a.snapshot().slice(0,4)
 for(const [code,key,mods,expected] of viewKeys){
  a.calls.length=0
  assert.equal(a.press(code,{key,...mods}),true,code+' '+JSON.stringify(mods))
  assert.deepEqual(a.calls,[expected]);assert.deepEqual(a.snapshot().slice(0,4),prior)
 }
})
test('Actual App keypad view keys do not leak into sidebar, outliner, external canvas, body, unfocused main canvas, text or active menu; modal ownership preserved',()=>{
 const a=runtime();a.display.value='object';let before=a.snapshot()
 for(const [code,key,mods] of viewKeys){
  for(const target of [a.sidebar,a.outliner,a.doc.body,a.otherCanvas,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
   assert.equal(a.press(code,{key,target,...mods}),false,code+' '+target.localName);a.unchanged(before)
  }
  assert.equal(a.press(code,{key,activeElement:a.sidebar,...mods}),false,code+' inactive');a.unchanged(before)
 }
 for(const flag of ['mergeMenuRequest','pivotPieRequest','viewPieRequest','vertexBevelOpen','splitNonplanarOpen','outsetOpen','spinWireOpen','solidifyFacesOpen','degenerateDissolveOpen','deleteLooseOpen']){
  a[flag].value=true
  for(const [code,key,mods] of viewKeys){assert.equal(a.press(code,{key,...mods}),false,flag+' '+code);a.unchanged(before)}
  a[flag].value=false
 }
 for(const guard of ['openPopup','pointerAdd']){
  a.flags[guard]=true;for(const [code,key,mods] of viewKeys){assert.equal(a.press(code,{key,...mods}),false,guard+' '+code);a.unchanged(before)}a.flags[guard]=false
 }
 a.display.value='edit';a.numericTransform.value=true
 assert.equal(a.press('Numpad1',{key:'1'}),true);assert.deepEqual(a.calls,[['numeric','Numpad1']])
 a.calls.length=0;assert.equal(a.press('Numpad1',{key:'1',target:a.otherCanvas}),false);assert.deepEqual(a.calls,[])
 a.numericTransform.value=false;a.flags.grab=true
 assert.equal(a.press('Numpad1',{key:'1'}),true);assert.deepEqual(a.calls,[['grab-key','Numpad1']])
 a.calls.length=0;assert.equal(a.press('Numpad1',{key:'1',target:a.sidebar}),false);assert.deepEqual(a.calls,[])
 a.flags.grab=false;a.tool.value='loop'
 assert.equal(a.press('Numpad1',{key:'1'}),true);assert.deepEqual(a.calls,[['loop-number','1']])
})
