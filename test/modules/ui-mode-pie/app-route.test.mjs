import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {canOpenViewPie,viewPieActions} from '../../../src/modules/ui-view-pie/view-pie.mjs'
import {canOpenModePie,modePieActions} from '../../../src/modules/ui-mode-pie/mode-pie.mjs'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const source=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),app=parseVueApp(source,'App.vue')
const core=appDeclarations(app,['keyboard','setMode','setDisplay','selectedOp','setTool','modes','setCam','leaveSceneCamera','toggleSceneCamera','canFrameViewport','frameSelectedMeshes','viewPieMenu','viewPieContext','viewPieAllowed','openViewPie','acceptViewPie','cancelViewPie','pointerAddModalPresent','pointerMenuConflict'],{watchTargets:['viewPieContext']})
const modeScope=appRange(app,app.source.indexOf('const modePieContext='),app.source.indexOf('// Blender 4.3.2 toggles SpaceView3D'))
const nodes=[...core.nodes,...modeScope.nodes].sort((a,b)=>a.start-b.start)
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen cubePlacementIntent primitiveHeightDraft wirePreviewOwner faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen pointerAddRequest pivotPieRequest mergeMenuRequest addDialog regionPending extrudeActive slideVertexActive duplicateElementsActive deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen deleteLoopBusy vertexMenuRequest objectContextRequest`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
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
 canvas.getBoundingClientRect=()=>({left:100,right:800,top:100,bottom:600})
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
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1,objects:[{name:'Cube',kind:'MESH'}]}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,canOpenViewPie,viewPieActions,canOpenModePie,modePieActions,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),pendingFrame:ref(null),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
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
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.objectPicked=computed(()=>args.objectSelection.value.selected.length===1&&args.objectSelection.value.active===args.name.value&&args.objectSelection.value.selected[0]===args.name.value)
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','viewPieMenu','viewPieRequest','cancelViewPie','acceptViewPie','openModePieFromButton']))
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


test('actual App Ctrl+Tab opens ordinary mesh mode pie at pointer, same-mode no-op, existing explicit mode switching only',t=>{
 const a=runtime(t),before=a.snapshot()
 assert.equal(a.press('Tab',{ctrlKey:true}),true)
 let o=a.options();assert.equal(o.viewport,a.canvas);assert.deepEqual([o.clientX,o.clientY,o.variant,o.current],[431,317,'mode','edit'])
 assert.deepEqual(o.allowed,['object','edit']);assert.equal(a.acceptViewPie('edit',o.request),true)
 a.unchanged(before)
 assert.equal(a.press('Tab',{ctrlKey:true}),true);o=a.options()
 assert.equal(a.acceptViewPie('object',o.request),true);assert.equal(a.display.value,'object');assert.deepEqual(a.sel.value,[])
 assert.equal(a.press('Tab',{ctrlKey:true}),true);o=a.options();assert.equal(o.current,'object')
 assert.equal(a.acceptViewPie('edit',o.request),true);assert.equal(a.display.value,'edit')
 assert.equal(a.acceptViewPie('edit',o.request),false)
 // Plain Tab continues to toggle through the pre-existing setter.
 assert.equal(a.press('Tab'),true);assert.equal(a.display.value,'object')
 assert.equal(a.calls.length,0);assert.equal(a.state.value.revision,1)
})
test('actual App native special armature/no-active/unsupported/multiselection and unavailable edit cases never create mode pie',t=>{
 const a=runtime(t)
 for(const kind of ['ARMATURE','CURVE','LIGHT','CAMERA','GREASEPENCIL']){
  a.state.value={revision:1,objects:[{name:'Cube',kind}]}
  assert.equal(a.press('Tab',{ctrlKey:true}),false,kind);assert.equal(a.viewPieRequest.value,null)
 }
 a.state.value={revision:1,objects:[{name:'Cube',kind:'MESH'}]}
 for(const selected of [[],['Other'],['Cube','Other']]){
  a.objectSelection.value={active:'Cube',selected}
  assert.equal(a.press('Tab',{ctrlKey:true}),false);assert.equal(a.viewPieRequest.value,null)
 }
 a.objectSelection.value={active:'Cube',selected:['Cube']}
 for(const flag of ['busy','previewing','inCamera','modelLocked','opSearchOpen','shadeMenu','snapDialog','outsetOpen','degenerateDissolveOpen']){
  a[flag].value=true;assert.equal(a.press('Tab',{ctrlKey:true}),false,flag);a[flag].value=false
 }
 a.mesh.value.editable=false;assert.equal(a.press('Tab',{ctrlKey:true}),false);a.mesh.value.editable=true
 a.mesh.value.objectHidden=true;assert.equal(a.press('Tab',{ctrlKey:true}),false);a.mesh.value.objectHidden=false
 a.mesh.value.name='Other';assert.equal(a.press('Tab',{ctrlKey:true}),false);a.mesh.value.name='Cube'
 a.flags.openPopup=true;assert.equal(a.press('Tab',{ctrlKey:true}),false);a.flags.openPopup=false
 assert.equal(a.viewPieRequest.value,null);assert.equal(a.calls.length,0)
})
test('actual App scoped modes reject stale/disabled/foreign input, preserve view pie and prevent key fallthrough',t=>{
 const a=runtime(t),before=a.snapshot()
 for(const target of [a.otherCanvas,a.sidebar,a.outliner,a.input,a.button,a.contenteditable,a.popupChild,a.uv]){
  assert.equal(a.press('Tab',{ctrlKey:true,target}),false);a.unchanged(before)
 }
 assert.equal(a.press('Tab',{ctrlKey:true,activeElement:a.sidebar}),false)
 for(const flag of ['shiftKey','altKey','metaKey','repeat','isComposing'])assert.equal(a.press('Tab',{ctrlKey:true,[flag]:true}),false)
 assert.equal(a.press('Tab',{ctrlKey:true,keyCode:229}),false)
 for(const key of ['sculpt','vertex-paint','weight-paint','texture-paint','particle-edit','pose','iso','camera']){
  assert.ok(a.press('Tab',{ctrlKey:true}));assert.equal(a.acceptViewPie(key,a.options().request),false);a.unchanged(before)
 }
 for(const [key,newVal] of [['workspace','layout'],['vertexGroupDocumentEpoch',4],['state',{revision:2,objects:[{name:'Cube',kind:'MESH'}]}],['mesh',{...quad}],['sel',[1]]]){
  assert.ok(a.press('Tab',{ctrlKey:true}));const request=a.options().request,old=a[key].value
  a[key].value=newVal;a[key].value=old
  assert.equal(a.viewPieRequest.value,null,key);assert.equal(a.acceptViewPie('object',request),false)
 }
 assert.ok(a.press('Tab',{ctrlKey:true}));const old=a.options().request
 a.press('KeyF');a.unchanged(before)
 a.menu.close();assert.equal(a.acceptViewPie('object',old),false)
 assert.ok(a.press('Backquote'));assert.notEqual(a.options().variant,'mode')
 assert.equal(a.press('Tab',{ctrlKey:true}),false);assert.equal(a.acceptViewPie('object',old),false)
 assert.equal(a.acceptViewPie('front',a.options().request),true);assert.equal(a.camera.value,'front')
 assert.deepEqual(a.calls,[['view','front',false]])
 assert.ok(a.press('Tab',{ctrlKey:true}));assert.equal(a.acceptViewPie('object',a.options().request),true)
 assert.equal(a.display.value,'object');assert.equal(a.calls.length,1)
})

test('actual App visible separate mode button fallback clamps to canvas, works without Ctrl+Tab delivery and leaves dropdown unchanged',t=>{
 const a=runtime(t),trigger={getBoundingClientRect:()=>({left:160,right:210,top:65,bottom:90})}
 const e={currentTarget:trigger,detail:1,clientX:180,clientY:80}
 for(const flag of ['pivotPieRequest','objectDeleteOpen','mergeMenuRequest','pointerAddRequest','outsetOpen','gridFillOpen','insetActive','knifeScope']){
  a[flag].value=true;assert.equal(a.openModePieFromButton(e),false,flag);assert.equal(a.viewPieRequest.value,null);a[flag].value=false
 }
 assert.equal(a.openModePieFromButton(e),true);let stale=a.options().request
 a.outsetOpen.value=true;assert.equal(a.acceptViewPie('object',stale),false);assert.equal(a.display.value,'edit');a.outsetOpen.value=false

 a.doc.activeElement=trigger
 assert.equal(a.openModePieFromButton({currentTarget:trigger,detail:1,clientX:180,clientY:80}),true)
 assert.deepEqual([a.options().clientX,a.options().clientY,a.options().variant],[180,100,'mode'])
 assert.equal(a.acceptViewPie('object',a.options().request),true);assert.equal(a.display.value,'object')
 assert.equal(a.openModePieFromButton({currentTarget:trigger,detail:0,clientX:0,clientY:0}),true)
 assert.deepEqual([a.options().clientX,a.options().clientY],[185,100])
 a.menu.close()
 a.modelLocked.value=true
 assert.equal(a.openModePieFromButton({currentTarget:trigger,detail:1,clientX:180,clientY:80}),false)
 assert.equal(a.calls.length,0)
 const body=source
 assert.match(body,/<select[^>]* aria-label="编辑器模式"[^>]*@change="setDisplay\(\$event.target.value\)"/)
 // Validate the actual SFC template button, not a brittle character-count regex.
 const require=createRequire(import.meta.url)
 const {parse}=require('@vue/compiler-sfc'),{parse:parseTemplate}=require('@vue/compiler-dom')
 const template=parse(body).descriptor.template.content
 const tree=parseTemplate(template)
 const buttons=[]
 function walk(node){
  if(node.type===1&&node.tag==='button'&&node.props.some(p=>p.type===6&&p.name==='aria-label'&&p.value?.content==='打开模式切换菜单'))buttons.push(node)
  for(const child of node.children??[])if(typeof child==='object')walk(child)
 }
 walk(tree);assert.equal(buttons.length,1)
 assert.ok(buttons[0].props.some(p=>p.type===7&&p.name==='on'&&p.arg?.content==='click'&&p.exp?.content==='openModePieFromButton($event)'))
 assert.ok(buttons[0].props.some(p=>p.type===7&&p.name==='bind'&&p.arg?.content==='disabled'&&p.exp?.content.includes('pivotPieRequest')&&p.exp?.content.includes('mergeMenuRequest')&&p.exp?.content.includes('pointerAddRequest')))

})
