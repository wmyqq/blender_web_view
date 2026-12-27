import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {linkedSelection,linkedPickSelection} from '../../../src/linked-select.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope,nextTick,toRaw}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview',
 'modePieModalPresent','edgeSelectReady','canSelectLinked','selectLinkedMesh','selectHoveredLinked','labels','meshPickHistory']
const selected=appDeclarations(app,names).nodes
const historyWatch=app.body.filter(n=>n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&app.source.slice(n.start,n.end).startsWith('watch([sel,mode,display],'))
assert.equal(historyWatch.length,1)
const nodes=app.body.filter(n=>selected.includes(n)||historyWatch.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen wirePreviewOwner deleteLoopBusy faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest deleteDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen limitedDissolveOpen collapseOpen similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog vertexMenuRequest objectContextRequest`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[2,0,0],[5,0,0],[6,0,0],[10,0,0]],
 edges:[[0,1],[1,2],[3,4]],faces:[],hidden:{v:[],e:[],f:[]},modifierInfo:[]}

function runtime(t){
 const calls=[],previews=[],picks=[],flags={seed:null,openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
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
 Object.assign(args,{openFaceMenu:()=>false,openEdgeMenu:()=>false,
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,toRaw,linkedSelection,linkedPickSelection,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shading:ref('SOLID'),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>calls.push(['edit',...v]),

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrudeVertex:()=>false,openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{hoveredLinkedElement:(source,raw,mode)=>{picks.push({source,raw,mode});return flags.seed},weldPreview:()=>{},insetPreview:()=>{},isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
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
   ['keyboard','selectHoveredLinked','selectLinkedMesh','meshPickHistory']))
 const keyFor={KeyL:'l',KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyL',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code]??code,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,picks,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc}
}
test('actual App L/Shift+L selection uses hovered source cage, not selected seeds or fake click; preserves manual survivor history and no archive edit',t=>{
 const h=runtime(t);h.sel.value=[4];h.meshPickHistory.value=[4]
 h.flags.seed=0;assert.ok(h.press())
 assert.deepEqual(h.sel.value,[4,0,1,2]);assert.deepEqual(h.meshPickHistory.value,[4])
 assert.equal(h.picks.length,1);assert.equal(h.picks[0].source,h.mesh.value);assert.equal(h.picks[0].raw,toRaw(h.mesh.value))
 h.flags.seed=1;assert.ok(h.press('KeyL',{shiftKey:true}))
 assert.deepEqual(h.sel.value,[4]);assert.deepEqual(h.meshPickHistory.value,[4])
 assert.match(h.status.value,/未写入存档/)
 const count=h.picks.length
 assert.ok(h.press('KeyL',{ctrlKey:true}));assert.deepEqual(h.sel.value,[4,3])
 assert.equal(h.picks.length,count);assert.deepEqual(h.meshPickHistory.value,[])
 h.mode.value='e';h.sel.value=[2];h.meshPickHistory.value=[2];h.flags.seed=1
 assert.ok(h.press());assert.deepEqual(h.sel.value,[2,1,0]);assert.deepEqual(h.meshPickHistory.value,[2])
 assert.equal(h.picks.at(-1).mode,'e');h.flags.seed=0
 assert.ok(h.press('KeyL',{shiftKey:true}));assert.deepEqual(h.sel.value,[2]);assert.deepEqual(h.meshPickHistory.value,[2])
 assert.deepEqual(h.calls,[]);assert.deepEqual(h.previews,[])
})
test('actual App missing face seam metadata/Xray/modified/camera scopes explicitly refuse without querying an ambiguous or stale seed',t=>{
 const h=runtime(t);h.sel.value=[4];h.meshPickHistory.value=[4];h.flags.seed=0
 for(const [key,val] of [['mode','f'],['xray',true],['shading','WIREFRAME'],['mesh',{...quad,modifierInfo:[{kind:'MIRROR'}]}],
  ['mesh',{...quad,evaluated:{}}]]){
  const before=h[key].value;h[key].value=val;const snapshot=h.snapshot()
  assert.ok(h.press(),key);assert.match(h.status.value,/未接入/);h.unchanged(snapshot)
  assert.equal(h.picks.length,0);h[key].value=before
 }
 for(const [key,val] of [['tool','move'],['display','object'],['inCamera',true],['previewing',true],['busy',true],['online',false],
  ['modelLocked',true],['localTarget','Cube'],['mesh',{...quad,objectHidden:true}]]){
  const before=h[key].value;h[key].value=val;const snapshot=h.snapshot()
  assert.equal(h.press(),false,key);h.unchanged(snapshot);assert.equal(h.picks.length,0);h[key].value=before
 }
 h.flags.seed=null;assert.ok(h.press());assert.deepEqual(h.sel.value,[4]);assert.match(h.status.value,/明确可见/)
 h.flags.seed=5;assert.ok(h.press());assert.deepEqual(h.sel.value,[4]);assert.match(h.status.value,/没有可遍历/)
 assert.deepEqual(h.calls,[]);assert.deepEqual(h.previews,[])
})
test('actual App fresh active-main-canvas focus, exact L modifiers, modal/gesture priority including CORE13 and M43, no foreign dispatch',t=>{
 const h=runtime(t);h.sel.value=[4];h.flags.seed=0
 const before=h.snapshot()
 for(const target of [h.otherCanvas,h.sidebar,h.outliner,h.input,h.button,h.contenteditable,h.popupChild,h.uv])assert.equal(h.press('KeyL',{target}),false)
 assert.equal(h.press('KeyL',{activeElement:h.sidebar}),false)
 for(const flag of ['altKey','metaKey','repeat','isComposing'])assert.equal(h.press('KeyL',{[flag]:true}),false)
 assert.equal(h.press('KeyL',{keyCode:229}),false)
 for(const flag of ['vertexMenuRequest','deleteLoopBusy','faceMenuRequest','edgeMenuRequest','objectDeleteOpen','collapseOpen','viewPieRequest','pivotPieRequest','mergeMenuRequest','deleteMenuRequest','similarMenuRequest','pointerAddRequest','edgeLengthDialog','vertexBevelOpen','outsetOpen','opSearchOpen']){
  h[flag].value=true;assert.equal(h.press(),false,flag);h[flag].value=false
 }
 h.flags.openPopup=true;assert.equal(h.press(),false);h.flags.openPopup=false
 assert.equal(h.picks.length,0);h.unchanged(before)
 // Existing gesture owners can consume keys; neither may invoke hover picker.
 h.flags.grab=true;h.press();h.flags.grab=false
 h.flags.circle=true;h.press();h.flags.circle=false
 assert.equal(h.picks.length,0);assert.deepEqual(h.sel.value,[4]);assert.equal(h.calls.filter(c=>c[0]==='edit').length,0)
})


test('actual App face L/Shift+L uses default seam component and retains unrelated manual face history',t=>{
 const h=runtime(t)
 h.mesh.value={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[2,1,0]],
  edges:[[0,1],[1,4],[4,3],[3,0],[1,2],[2,5],[5,4]],faces:[[0,1,4,3],[1,2,5,4]],
  seamEdges:[1],hidden:{v:[],e:[],f:[]},modifierInfo:[]}
 h.mode.value='f';h.sel.value=[1];h.meshPickHistory.value=[1];h.flags.seed=0
 assert.ok(h.press());assert.deepEqual(h.sel.value,[1,0]);assert.deepEqual(h.meshPickHistory.value,[1])
 assert.match(h.status.value,/默认缝合线分隔/)
 assert.ok(h.press('KeyL',{shiftKey:true}));assert.deepEqual(h.sel.value,[1]);assert.deepEqual(h.meshPickHistory.value,[1])
 assert.deepEqual(h.calls,[]);assert.deepEqual(h.previews,[])
})
