import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import * as logic from '../../../src/modules/ui-merge-menu/merge-menu.mjs'
import {latestQueue} from '../../../src/frame-queue.js'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope,nextTick}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview',
 'weldDialog','weldResult','weldKind','weldLabel','weldScope','canWeld','orderMerge','weldMatching','weldValid','weldActive','weldQueue',
 'weldPayload','chooseWeldKind','openWeld','applyWeld','mergeMenu','mergePopupBlocked','cancelMergeMenu','openMergeMenu','acceptMergeMenu']
const selected=appDeclarations(app,names).nodes
const watches=app.body.filter(n=>n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&
 (/^watch\(\[weldActive,/.test(app.source.slice(n.start,n.end))||/^watch\(\[weldScope,/.test(app.source.slice(n.start,n.end))))
assert.equal(watches.length,2)
const nodes=app.body.filter(n=>selected.includes(n)||watches.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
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
 Object.assign(args,{
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,...logic,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,loopOwnedKeys:[],
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>calls.push(['edit',...v]),

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{weldPreview:()=>{},isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','mergeMenu','mergeMenuRequest','cancelMergeMenu','acceptMergeMenu','weldDialog','weldResult','weldKind','weldMatching','weldSettings','weldDistance','openWeld','applyWeld','chooseWeldKind']))
 let popupOptions=null
 const menu={openAt:o=>{if(flags.refuseOpen)return false;popupOptions=o;return true},close:()=>{if(popupOptions)api.cancelMergeMenu(popupOptions.request)}}
 api.mergeMenu.value=menu

 const keyFor={KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyM',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,options:()=>popupOptions}
}

async function settle(h,job){
 job.resolve({object:'Cube',revision:job.wire.revision,sequence:job.wire.sequence,moves:[[[0,0,0],[1,0,0]]],before:[4,4,1],after:[3,3,1]})
 for(let i=0;i<4;i++)await nextTick()
}
test('actual App M opens pointer menu only with ordered visible vertices and real focused main canvas',async t=>{
 const h=runtime(t);assert.equal(h.press(),true)
 assert.deepEqual([h.options().clientX,h.options().clientY],[431,317]);assert.equal(h.options().viewport,h.canvas)
 assert.deepEqual(h.options().allowed,['FIRST','LAST','CENTER','CURSOR','DISTANCE'])
 assert.equal(h.previews.length,0);assert.deepEqual(h.calls,[])
 const req=h.options().request
 assert.equal(h.press(),false);assert.equal(await h.acceptMergeMenu('COLLAPSE',req),false);assert.equal(h.previews.length,0)
 for(const options of [{target:h.otherCanvas},{target:h.sidebar},{target:h.input},{target:h.button},{target:h.contenteditable},{target:h.popupChild},
  {target:h.uv},{activeElement:h.button},{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{repeat:true},{isComposing:true},{keyCode:229}]){
  assert.equal(h.press('KeyM',options),false);assert.equal(h.mergeMenuRequest.value,null)
 }
 h.vertexPickOrder.value=null;h.snapPointer.x=117;h.snapPointer.y=202
 assert.ok(h.press());assert.deepEqual([h.options().clientX,h.options().clientY],[117,202]);assert.deepEqual(h.options().allowed,['CENTER','CURSOR','DISTANCE'])
 assert.equal(await h.acceptMergeMenu('FIRST',h.options().request),false);assert.equal(h.previews.length,0)
 for(const state of [{mode:'e'},{display:'object'},{tool:'move'},{sel:[0]},{sel:[0,0]},{sel:[0,99]}]){
  const k=Object.keys(state)[0],old=h[k].value;h[k].value=state[k]
  assert.equal(h.press(),false);h[k].value=old
 }
 h.mesh.value.hidden.e=[0];assert.equal(h.press(),false)
 h.mesh.value.hidden.e=[];h.mesh.value.hidden.f=[0];assert.equal(h.press(),false)
 h.mesh.value.hidden.f=[];assert.ok(h.press());h.cancelMergeMenu(h.options().request)
 assert.equal(h.previews.length,0);assert.equal(h.calls.length,0)
})
test('all five pointer choices route through matching native preview and single explicit apply; F3/direct distance preserved',async t=>{
 const h=runtime(t)
 for(const kind of ['FIRST','LAST','CENTER','CURSOR','DISTANCE']){
  assert.ok(h.press());const intent=h.options().request
  assert.deepEqual(await Promise.all([h.acceptMergeMenu(kind,intent),h.acceptMergeMenu(kind,intent)]),[true,false]);assert.equal(h.weldKind.value,kind)
  const job=h.previews.at(-1),data={mode:'v',ids:[0,1],kind,...(kind==='DISTANCE'?{distance:.001}:{}),...(['FIRST','LAST'].includes(kind)?{order:[0,1]}:{})}
  assert.equal(job.url,'/api/preview-weld');assert.deepEqual(job.wire.weld,data)
  const before=h.calls.length;h.applyWeld();assert.equal(h.calls.length,before)
  assert.equal(await h.acceptMergeMenu(kind,intent),false)
  await settle(h,job);assert.ok(h.weldResult.value)
  h.applyWeld();h.applyWeld()
  assert.equal(h.calls.length,before+1);assert.deepEqual(h.calls.at(-1),['edit',kind==='DISTANCE'?'weld_distance':'merge_target',data,'Cube'])
 }
 assert.ok(h.openWeld(true));assert.equal(h.weldKind.value,'DISTANCE')
 await settle(h,h.previews.at(-1));h.applyWeld()
 assert.deepEqual(h.calls.at(-1),['edit','weld_distance',{mode:'v',ids:[0,1],kind:'DISTANCE',distance:.001},'Cube'])
})
test('actual App sticky scope and modal ABA reject stale menu or late preview; cancellation writes nothing',async t=>{
 const h=runtime(t)
 assert.ok(h.press());const competing=h.options().request;h.pivotPieRequest.value=true
 assert.equal(await h.acceptMergeMenu('CENTER',competing),false);h.pivotPieRequest.value=false;assert.equal(h.previews.length,0)
 for(const [key,changed] of [['sel',[1,2]],['workspace','layout'],['vertexGroupDocumentEpoch',4],['objectSelection',{active:'other',selected:['other']}],
  ['vertexPickOrder',[1,0]],['state',{revision:2}],['mesh',structuredClone(quad)],['pendingFrame',3],['outsetOpen',true],['regionPending',true],['tool','move']]){
  assert.ok(h.press());const intent=h.options().request,old=h[key].value
  h[key].value=changed;h[key].value=old
  assert.equal(h.mergeMenuRequest.value,null,key)
  assert.equal(await h.acceptMergeMenu('CENTER',intent),false,key)
 }
 for(const flag of ['openPopup','grab','circle','lasso','pointerAdd']){
  h.flags[flag]=true;h.press();assert.equal(h.mergeMenuRequest.value,null,flag);h.flags[flag]=false
 }
 assert.ok(h.press());const intent=h.options().request
 assert.ok(await h.acceptMergeMenu('CENTER',intent))
 const job=h.previews.at(-1);h.sel.value=[1,2];h.sel.value=[0,1]
 assert.equal(h.weldDialog.value,false);await settle(h,job);h.applyWeld()
 assert.equal(h.calls.filter(c=>c[0]==='edit').length,0)
 assert.ok(h.press());assert.ok(await h.acceptMergeMenu('CENTER',h.options().request));const job2=h.previews.at(-1)
 h.weldDialog.value=false;await settle(h,job2);h.applyWeld()
 assert.equal(h.calls.filter(c=>c[0]==='edit').length,0)
})
