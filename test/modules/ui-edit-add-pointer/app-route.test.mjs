import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {canOpenMeshAdd} from '../../../src/modules/ui-05/add-menu.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes','primitives','shape','pointerAddMenu','allowPointerAdd','pointerAddContext','openPointerAdd','acceptPointerAdd','cancelPointerAdd','pointerAddModalPresent','pointerMenuConflict'],{watchTargets:['pointerAddContext']})
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pivotPieRequest mergeMenuRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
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
 Object.assign(args,{referenceImageAddAvailable:ref(false),openReferenceImage:(action,kind)=>{calls.push(['reference-image',action,kind]);return true},openFaceMenu:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,
  host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1,cursorWorld:[2,-3,1]}),status:ref(''),menubarValue:ref(''),
  workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),localTarget:ref(null),err:ref(''),
  snapPointer:{x:431,y:317},watch,shallowRef,computed,ref,canOpenMeshAdd,
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  openMergeMenu:()=>false,getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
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
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','pointerAddMenu','pointerAddRequest','allowPointerAdd','acceptPointerAdd','cancelPointerAdd']))
 let popupOptions=null
 const menu={
  isOpen:()=>flags.pointerAdd,
  openAt:opts=>{if(flags.pointerAdd||flags.refuseOpen)return false;flags.pointerAdd=true;popupOptions=opts;return true},
  close:()=>{if(!flags.pointerAdd)return false;flags.pointerAdd=false;api.cancelPointerAdd(popupOptions.request);return true}
 }
 api.pointerAddMenu.value=menu
 const pick=(kind,request=popupOptions?.request)=>{
  flags.pointerAdd=false
  return api.acceptPointerAdd(kind,request)
 }

 const keyFor={KeyA:'A',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyF',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,pick,options:()=>popupOptions}
}

test('Actual App Edit Shift+A opens the current canvas at pointer; a valid row writes existing primitive payload, never screen coordinates',t=>{
 const a=runtime(t)
 assert.equal(a.press('KeyA',{shiftKey:true}),true)
 assert.equal(a.menubarValue.value,'');assert.equal(a.options().viewport,a.canvas)
 assert.deepEqual([a.options().clientX,a.options().clientY,a.options().mode],[431,317,'edit'])
 assert.equal(a.calls.length,0)
 const req=a.options().request
 assert.equal(a.pick('cube'),true);assert.deepEqual(a.calls,[['edit','primitive',{kind:'cube',geometryMode:'edit',selectMode:'v'}]])
 assert.equal(a.pick('cube',req),false);assert.equal(a.calls.length,1)
 // F/G/Tab safety remains inherited, not a new keyboard implementation.
 a.calls.length=0;assert.equal(a.press('KeyF',{target:a.sidebar}),false);assert.equal(a.calls.length,0)
})
test('Actual App valid object route, edit whitelist, cancellation and focus ownership',t=>{
 const a=runtime(t)
 assert.equal(a.press('KeyA',{shiftKey:true}),true);a.pivotPieRequest.value=true
 assert.equal(a.pick('cube'),false);a.pivotPieRequest.value=false;assert.equal(a.calls.length,0)
 assert.equal(a.press('KeyA',{shiftKey:true}),true);assert.equal(a.pick('empty'),false);assert.equal(a.calls.length,0)
 assert.equal(a.press('KeyA',{shiftKey:true}),true);assert.equal(a.pick('unexpected'),false);assert.equal(a.calls.length,0)
 assert.equal(a.press('KeyA',{shiftKey:true}),true);const old=a.options().request
 a.menu.close();assert.equal(a.pointerAddRequest.value,null)
 assert.equal(a.pick('cube',old),false);assert.equal(a.calls.length,0)
 assert.equal(a.press('KeyA',{shiftKey:true}),true);const current=a.options().request
 assert.notEqual(current,old);assert.equal(a.acceptPointerAdd('cube',old),false)
 assert.equal(a.pointerAddRequest.value,current);assert.equal(a.menu.isOpen(),true)
 a.menu.close()
 for(const target of [a.otherCanvas,a.sidebar,a.outliner,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
  assert.equal(a.press('KeyA',{shiftKey:true,target}),false);assert.equal(a.pointerAddRequest.value,null)
 }
 assert.equal(a.press('KeyA',{shiftKey:true,activeElement:a.sidebar}),false)
 for(const k of ['ctrlKey','altKey','metaKey','repeat','isComposing'])assert.equal(a.press('KeyA',{shiftKey:true,[k]:true}),false)
 assert.equal(a.press('KeyA',{shiftKey:true,keyCode:229}),false)
 a.flags.refuseOpen=true;assert.equal(a.press('KeyA',{shiftKey:true}),false);a.flags.refuseOpen=false
 a.display.value='object';a.objectPicked.value=false
 assert.equal(a.press('KeyA',{shiftKey:true}),true);assert.equal(a.options().mode,'object')
 assert.equal(a.pick('empty'),true);assert.deepEqual(a.calls,[['edit','empty']])
})
test('Actual App stale scope invalidates synchronous edit/object, revision/epoch/workspace/selection ABA; busy and read-only never open',t=>{
 const a=runtime(t)
 for(const [name,change] of [['display','object'],['name','Other'],['mode','e'],['vertexGroupDocumentEpoch',4],['workspace','layout'],['sel',[1]],['tool','move'],['pendingFrame',5],['state',{revision:2}]]){
  assert.equal(a.press('KeyA',{shiftKey:true}),true);const old=a.options().request,prev=a[name].value
  a[name].value=change;a[name].value=prev
  assert.equal(a.pointerAddRequest.value,null,name+' ABA')
  assert.equal(a.menu.isOpen(),false);assert.equal(a.pick('cube',old),false)
 }
 for(const flag of ['mergeMenuRequest','viewPieRequest','pivotPieRequest','busy','previewing','inCamera','modelLocked','opSearchOpen','vertexBevelOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){
  a[flag].value=true;assert.equal(a.press('KeyA',{shiftKey:true}),false,flag);a[flag].value=false
 }
 for(const tool of ['loop','box']){a.tool.value=tool;a.press('KeyA',{shiftKey:true});assert.equal(a.pointerAddRequest.value,null)}
 a.tool.value='select';a.mesh.value.editable=false
 assert.equal(a.press('KeyA',{shiftKey:true}),false);a.mesh.value.editable=true
 a.mesh.value.objectHidden=true;assert.equal(a.press('KeyA',{shiftKey:true}),false);a.mesh.value.objectHidden=false
 a.flags.openPopup=true;assert.equal(a.press('KeyA',{shiftKey:true}),false);a.flags.openPopup=false
 a.flags.grab=true;a.press('KeyA',{shiftKey:true});assert.equal(a.pointerAddRequest.value,null);a.flags.grab=false
 assert.equal(a.calls.filter(x=>x[0]==='edit').length,0)
})

test('native Reference/Background Image pointer choices require object mode and explicit capability',t=>{
 const h=runtime(t);assert.ok(h.press('KeyA',{shiftKey:true}));assert.equal(h.pick('reference-image'),false);assert.deepEqual(h.calls,[])
 h.display.value='object';assert.ok(h.press('KeyA',{shiftKey:true}));assert.equal(h.pick('background-image'),false);assert.deepEqual(h.calls,[])
 h.referenceImageAddAvailable.value=true;assert.ok(h.press('KeyA',{shiftKey:true}));assert.equal(h.pick('reference-image'),true);assert.deepEqual(h.calls,[['reference-image','add','REFERENCE']])
 assert.ok(h.press('KeyA',{shiftKey:true}));assert.equal(h.pick('background-image'),true);assert.deepEqual(h.calls.at(-1),['reference-image','add','BACKGROUND'])
})
