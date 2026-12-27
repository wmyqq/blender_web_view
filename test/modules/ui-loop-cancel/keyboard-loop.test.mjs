import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const core=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes'])
const loop=appRange(app,app.source.indexOf('const loopSession='),app.source.indexOf('function configureLastAdd()'))
const nodes=[...core.nodes,...loop.nodes].sort((a,b)=>a.start-b.start)
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pivotPieRequest mergeMenuRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
const quad={editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
function runtime(t){
 const calls=[],flags={openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
 const doc={activeElement:null,querySelector:selector=>flags.openPopup&&selector.includes('[role="dialog"]')?{}:null}
 function element(tag,attrs={},parentNode=null){
  return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,getAttribute:k=>attrs[k]??null,
   matches:sel=>sel===tag,closest:()=>null,focus(){doc.activeElement=this},isContentEditable:attrs.contenteditable==='true'}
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
  ref,shallowRef,watch,computed,workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),localTarget:ref(null),
  meshPickHistory:ref([1,0]),slip:ref(null),slipDigits:ref(''),slipInvalid:ref(false),loopCount:ref(1),
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  openMergeMenu:()=>false,getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[{owner:'modal',modal:'loop',key:'r',ctrlKey:true,repeat:true,action:'hold-loop'}],
  leaveSceneCamera:()=>calls.push(['leave-camera']),edit:(...v)=>calls.push(['edit',...v]),
  setCam:v=>calls.push(['camera',v]),
  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','loopSession']))
 const keyFor={KeyR:'r',Escape:'Escape',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyF',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc}
}

test('actual App Ctrl+R exact focused edit viewport, Escape restores selections/tool; no object mode entry or browser-global consumption',t=>{
 const a=runtime(t);a.tool.value='move';const before=a.snapshot()
 assert.equal(a.press('KeyR',{ctrlKey:true}),true)
 assert.equal(a.tool.value,'loop');assert.deepEqual(a.sel.value,[0,1]);assert.equal(a.mode.value,'v');assert.deepEqual(a.meshPickHistory.value,[1,0])
 assert.equal(a.press('KeyR',{ctrlKey:true}),true);assert.equal(a.tool.value,'loop')
 assert.equal(a.press('Escape'),true);a.unchanged(before);assert.equal(a.loopSession.value,null)
 assert.equal(a.press('KeyR',{ctrlKey:true,target:a.otherCanvas}),false);a.unchanged(before)
 assert.equal(a.press('KeyR',{ctrlKey:true,activeElement:a.sidebar}),false);a.unchanged(before)
 // Ctrl+Shift+R and the other unsupported modified strokes are untouched.
 for(const modifier of ['shiftKey','altKey','metaKey']){assert.equal(a.press('KeyR',{ctrlKey:true,[modifier]:true}),false);a.unchanged(before)}
 for(const flag of ['viewPieRequest','objectDeleteOpen','pivotPieRequest', 'deleteLooseOpen', 'degenerateDissolveOpen', 'solidifyFacesOpen', 'spinWireOpen', 'outsetOpen']){a[flag].value=true;assert.equal(a.press('KeyR',{ctrlKey:true}),false,flag);a.unchanged(before);a[flag].value=false}
 a.display.value='object';const object=a.snapshot()
 assert.equal(a.press('KeyR',{ctrlKey:true}),true);a.unchanged(object);assert.equal(a.loopSession.value,null)
})
