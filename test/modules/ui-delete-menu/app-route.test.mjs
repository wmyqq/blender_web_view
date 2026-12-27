import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import * as logic from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import {deleteLoopEligibility,sameDeleteLoopScope} from '../../../src/modules/mesh-44/delete-loop-ui.mjs'
import {createDeleteLoopController} from '../../../src/modules/mesh-44/delete-loop-controller.mjs'
import * as subdivideLogic from '../../../src/modules/mesh-47/subdivide-ui.mjs'
import {createSubdivideController} from '../../../src/modules/mesh-47/subdivide-controller.mjs'
import * as bridgeLogic from '../../../src/modules/mesh-49/bridge-edge-loops-ui.mjs'
import {createBridgeEdgeLoopsController} from '../../../src/modules/mesh-49/bridge-edge-loops-controller.mjs'
import * as wireLogic from '../../../src/modules/mesh-45-46/wire-proof-ui.mjs'
import {createWireProofController} from '../../../src/modules/mesh-45-46/wire-proof-controller.mjs'
import {createSubdivideWirePreviewProof} from '../../../server/modules/mesh-45/preview-proof.mjs'
import {createExtrudeVertexPreviewProof} from '../../../server/modules/mesh-46/preview-proof.mjs'
import {createDeleteLoopPreviewProof} from '../../../server/modules/mesh-44/preview-proof.mjs'
import {latestQueue} from '../../../src/frame-queue.js'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {ref,shallowRef,computed,watch,effectScope,nextTick}=Vue
const {compile}=require('@vue/compiler-dom')
const appText=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),app=parseVueApp(appText,'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview','modePieModalPresent','canBevel','collapsePost','openOperatorSearch','launchOperator','executingSearch','subdivideWireState','subdivideMeshState','bridgeEdgeLoopsState','extrudeVertexDraft','wirePreviewOwner','wireScopeWatch','watchWireScope','watchWirePeer']
const selected=appDeclarations(app,names).nodes
const ranges=[
 appRange(app,app.source.indexOf('const dissolveVerticesOpen='),app.source.indexOf('const symmetrizeOpen=')),
 appRange(app,app.source.indexOf('const limitedDissolveOpen='),app.source.indexOf('const snapDialog=')),
 appRange(app,app.source.indexOf('const deleteLoopGeneration='),app.source.indexOf('// REF01: original image data')),
 appRange(app,app.source.indexOf('const deleteMenu='),app.source.indexOf('const similarMenu='))
]
const loopWatch=app.body.filter(n=>n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&
 (app.source.slice(n.start,n.end).includes('deleteLoopBlocked()],interruptDeleteLoop')||app.source.slice(n.start,n.end).startsWith('watch(busy,()=>deleteLoopController.observe()')))
assert.equal(loopWatch.length,2)
const wireWatch=app.body.filter(n=>n.type==='ExpressionStatement'&&
 /^(?:watchWireScope\(|watchWirePeer\(|watch\(\[extrudeVertexAxis|watch\(busy,\(\)=>\{bridgeEdgeLoopsController)/.test(app.source.slice(n.start,n.end)))
assert.equal(wireWatch.length,10)
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n))||loopWatch.includes(n)||wireWatch.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen vertexMenuRequest objectContextRequest faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen uvViewProjectOpen uvFollowOpen`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],hidden:{v:[],e:[],f:[]}}
// Mount the ACTUAL App wire DialogRoot fragments under Vue's component
// scheduler, not an isolated effectScope with no renderer. Portal/content
// wrappers model only the DOM contract for a headless custom renderer; the
// controlled open refs, generated click handlers, watchers, and controller
// functions are the real App source. Real Reka/Chrome is a separate gate.
const wireDialogTemplate=appText.slice(appText.indexOf('<DialogRoot :open="subdivideWireOpen"'),appText.indexOf('<DialogRoot v-model:open="weldDialog"'))
const wireDialogRender=new Function('Vue',compile('<div>'+wireDialogTemplate+'</div>',{mode:'function',prefixIdentifiers:true}).code)(Vue)
function mountWireOwner(t,setup,rawGrab){
 const oldDocument=globalThis.document
 globalThis.document={activeElement:null}
 t.after(()=>{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument})
 const node=(tag,text='')=>({tag,tagName:tag.toUpperCase(),text,children:[],parent:null,props:{},multiple:false,selected:false,selectedIndex:-1,
  addEventListener(){},removeEventListener(){},
  get options(){return this.children.filter(c=>c.tag==='option')},
  get type(){return this.props.type},
  get value(){return this.storedValue??(tag==='option'?this.text:'')},set value(v){this.storedValue=v}
 })
 const root=node('root'),body=node('body')
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:s=>s==='body'?body:null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
 })
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const Plain=tag=>Vue.defineComponent({inheritAttrs:false,setup(_,c){return()=>Vue.h(tag,c.attrs,c.slots.default?.())}})
 const DialogRoot=Vue.defineComponent({props:{open:Boolean},emits:['update:open'],setup(props,ctx){
  // Deliberately model a viewport owner presenting an equally falsy grab
  // return while the controlled dialog's open prop is mounted. The real
  // source guard has a falsy union; this must not force a scope generation.
  watch(()=>props.open,open=>{rawGrab.value=open?undefined:false},{flush:'sync'})
  return()=>props.open?ctx.slots.default?.():null
 }})
 const DialogPortal=Vue.defineComponent({setup(_,ctx){return()=>Vue.h(Vue.Teleport,{to:'body'},ctx.slots.default?.())}})
 const DialogContent=Vue.defineComponent({inheritAttrs:false,setup(_,ctx){return()=>Vue.h('div',{...ctx.attrs,role:'dialog','data-state':'open'},ctx.slots.default?.())}})
 let api
 const Host=Vue.defineComponent({components:{DialogRoot,DialogPortal,DialogContent,DialogOverlay:Plain('div'),DialogTitle:Plain('h2'),DialogDescription:Plain('p'),DialogClose:Plain('div')},
  setup(){api=setup();return {...api,contextReturnFocus:()=>{}}},render:wireDialogRender})
 const mounted=renderer.createApp(Host);mounted.mount(root);t.after(()=>mounted.unmount())
 const dialogs=()=>walk(body,n=>n.props.role==='dialog')
 const button=label=>walk(body,n=>n.tag==='button'&&n.text===label)[0]
 return {api,dialogs,button}
}
function runtime(t,{mounted=false}={}){
 const rawGrab=ref(false);let mountedOwner=null
 const calls=[],previews=[],flags={openPopup:false,lasso:false,circle:false,grab:false,proportional:false,pointerAdd:false}
 const doc={activeElement:null,querySelector:selector=>{
  if(!selector.includes('[role="dialog"]'))return null
  if(flags.openPopup||flags.subdividePortal&&!selector.includes(':not(.subdivide-wire-dialog)')||flags.extrudePortal&&!selector.includes(':not(.extrude-vertex-dialog)'))return {}
  return mountedOwner?.dialogs().find(n=>!String(n.props.class).split(/\s+/).some(c=>selector.includes(':not(.'+c+')')))??null
 }}
 function element(tag,attrs={},parentNode=null){
  return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,getAttribute:k=>attrs[k]??null,
   matches:sel=>sel===tag,closest:()=>null,isContentEditable:attrs.contenteditable==='true'}
 }
 doc.body=element('body');doc.documentElement=element('html')
 const viewport=element('div',{'data-ui-region':'viewport'},doc.body)
 const canvas=element('canvas',{},viewport),sidebar=element('div',{'data-ui-region':'sidebar'},doc.body)
 canvas.focus=()=>{doc.activeElement=canvas}
 const otherCanvas=element('canvas',{},sidebar),outliner=element('div',{'data-ui-region':'outliner'},doc.body)
 const input=element('input',{},sidebar),button=element('button',{},sidebar),contenteditable=element('div',{contenteditable:'true'},sidebar)
 const popup=element('div',{role:'menu'},doc.body),popupChild=element('div',{},popup)
 const uv=element('canvas',{'data-ui-region':'uv-plane'},doc.body)
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 args.refImageDialog=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''}))
 args.shapeCageOwner=null
 Object.assign(args,{openUvPointerMenu:()=>false,openFaceMenu:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,
  collapseState:ref({phase:'idle'}),...wireLogic,...subdivideLogic,createSubdivideController,...bridgeLogic,createBridgeEdgeLoopsController,createWireProofController,deleteLoopEligibility,sameDeleteLoopScope,createDeleteLoopController,err:ref(''),
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,...logic,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:shallowRef({active:'Cube',selected:['Cube']}),numericTransform:shallowRef(null),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
  camera:ref('iso'),projection:ref('persp'),snapPointer:{x:431,y:317},
  proportionalConnected:ref(false),proportionalRadius:ref(1),xray:ref(false),shrinkFattenEligible:ref(null),vertexBevelEligible:ref({}),
  getKeyboardContext,routeShortcut,switchMeshSelection,globalThis:{document:doc},
  blendOpenKey:()=>false,blendSaveKey:()=>null,opSearchQuery:ref(''),opSearchIndex:ref(0),opCatalog:shallowRef([]),loopOwnedKeys:[],
  api(url,options){return new Promise(resolve=>previews.push({url,wire:JSON.parse(options.body),resolve}))},
  edit:(...v)=>{calls.push(['edit',...v]);return true},

  startProportionalGrab:()=>{calls.push(['start-proportional']);return flags.proportional},
  cancelLassoTool:()=>calls.push(['lasso-cancel']),stopKnife:()=>calls.push(['knife-cancel']),
  numericTransformKey:e=>{calls.push(['numeric',e.code]);return true},openExtrude:()=>{calls.push(['extrude']);return true},
  vp:{weldPreview:r=>{flags.overlay=r},insetPreview:()=>{},isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,
   circleSelectKey:e=>calls.push(['circle',e.code]),grabKey:e=>{if(!flags.grab)return false;calls.push(['grab-key',e.code]);return true},
   view:(id,fit)=>calls.push(['view',id,fit]),
   showSceneCamera:c=>{calls.push(['camera',c?.name??null]);return true},
   frameSelected:opts=>{calls.push(['frame',opts]);return {center:[0,0,0],count:2,elements:true}},
   hasGrab:()=>flags.grab||rawGrab.value,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const setup=()=>runAppExtraction(extraction,args,['keyboard','deleteMenu','deleteMenuRequest','cancelDeleteMenu','acceptDeleteMenu','deleteScope','deleteDialog','deleteDraft','deleteKind','deleteResult','openDelete','applyDelete','dissolveVerticesOpen','applyDissolveVertices','dissolveDialog','applyDissolve','dissolveFacesDialog','applyDissolveFaces','openDissolveFaces','openDeleteDissolveFaces','openLimitedDissolve','limitedDissolveOpen','limitedDissolveAngle','applyLimitedDissolve','deleteLoopState','deleteLoopBusy','deleteLoopOpen','deleteLoopCanApply','openDeleteLoop','closeDeleteLoop','applyDeleteLoop','interruptDeleteLoop','setDeleteLoopDialog','deleteLoopMenuAvailable','openOperatorSearch','launchOperator','wirePreviewOwner','subdivideWireState','extrudeVertexState','extrudeVertexDraft','subdivideWireMenuAvailable','extrudeVertexMenuAvailable','subdivideWireOpen','extrudeVertexOpen','subdivideWireCanApply','extrudeVertexCanPreview','extrudeVertexCanApply','extrudeVertexAxis','extrudeVertexDistance','openSubdivideWire','closeSubdivideWire','applySubdivideWire','openExtrudeVertex','closeExtrudeVertex','previewExtrudeVertex','applyExtrudeVertex','interruptWirePreviews','setSubdivideWireDialog','setExtrudeVertexDialog'])
 if(mounted)mountedOwner=mountWireOwner(t,setup,rawGrab)
 const api=mounted?mountedOwner.api:scope.run(setup)
 let popupOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelDeleteMenu(popupOptions.request)}}
 api.deleteMenu.value=menu
 // Evaluate only the three actual registered native proof F3 rows; unrelated
 // catalog rows belong to other modules. Actual launchOperator still rechecks.
 const catalogRows=[['delete-edge-loop','deleteLoopMenuAvailable','openDeleteLoop'],['subdivide-wire','subdivideWireMenuAvailable','openSubdivideWire'],['extrude-vertex-wire','extrudeVertexMenuAvailable','openExtrudeVertex']]
 const refreshCatalog=()=>{const rows=[]
  for(const [id,cap,run]of catalogRows){
   const rowSource=app.source.split('\n').find(line=>line.includes("add('"+id+"',"));assert.ok(rowSource)
   new Function('add',cap,run,rowSource)((id,label,aliases,path,enabled,run)=>rows.push({id,label,aliases,path,enabled,run}),api[cap],api[run])
  }
  args.opCatalog.value=rows
 }
 scope.run(()=>watch(catalogRows.map(row=>api[row[1]]),refreshCatalog,{immediate:true,flush:'sync'}))
 const keyFor={F3:'F3',KeyX:'x',Delete:'Delete',KeyM:'m',Backquote:'`',KeyF:'f',KeyG:'g',Digit1:'1',Digit2:'2',Digit3:'3',Tab:'Tab',Numpad1:'1',KeyE:'e'}
 function press(code='KeyX',options={}){
  const target=options.target??canvas
  doc.activeElement=options.activeElement??target
  const e={target,code,key:keyFor[code],ctrlKey:false,altKey:false,metaKey:false,shiftKey:false,repeat:false,
   preventDefault(){this.defaultPrevented=true},...options}
  api.keyboard(e);return !!e.defaultPrevented
 }
 function unchanged(before){assert.deepEqual([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls],before)}
 const snapshot=()=>JSON.parse(JSON.stringify([args.mode.value,args.display.value,args.tool.value,args.sel.value,calls]))
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,rawGrab,mountedOwner,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,options:()=>popupOptions}
}


async function settle(job,result){job.resolve({...result,revision:job.wire.revision,sequence:job.wire.sequence});for(let i=0;i<5;i++)await nextTick()}
test('actual App edit X/Delete menu has exact scoped native real modes; object mode never enters mesh deletion',async t=>{
 const h=runtime(t),before=h.snapshot()
 for(const [mode,ids,allowed] of [['v',[0,1],['vertices','dissolve-vertices']],['e',[0],['edges','only_edges_faces','dissolve-edges']],['e',[0,1],['edges','only_edges_faces','dissolve-edges']],['f',[0,1],['faces','only_faces','dissolve-faces','limited-dissolve']]]){
  h.mode.value=mode;h.sel.value=ids;const old=h.snapshot()
  assert.equal(h.press('KeyX'),true);assert.equal(h.options().viewport,h.canvas)
  assert.deepEqual([h.options().clientX,h.options().clientY],[431,317]);assert.deepEqual(h.options().allowed,allowed)
  assert.equal(h.previews.length,0);h.unchanged(old)
  assert.equal(await h.acceptDeleteMenu('collapse',h.options().request),false);h.unchanged(old)
  assert.equal(h.press('Delete'),true);h.menu.close();h.unchanged(old)
 }
 h.display.value='object';const object=h.snapshot()
 assert.equal(h.press('KeyX'),true);assert.match(h.status.value,/物体删除已停用或当前后端不支持/)
 assert.equal(h.deleteMenuRequest.value,null);assert.equal(h.deleteDialog.value,false);h.unchanged(object)
 assert.equal(h.calls.length,0);assert.equal(h.previews.length,0)
})
test('actual App delete pointer selects existing preview, confirms only valid native preview; direct F3/toolbar still unselected',async t=>{
 const h=runtime(t);h.mode.value='f';h.sel.value=[0]
 const before=h.snapshot();assert.ok(h.press())
 const req=h.options().request
 assert.equal(await h.acceptDeleteMenu('only_faces',req),true)
 assert.equal(h.deleteDialog.value,true);assert.equal(h.deleteKind.value,'only_faces')
 assert.equal(h.previews.length,1);const job=h.previews[0]
 assert.equal(job.url,'/api/preview-delete');assert.deepEqual(job.wire.delete,{mode:'f',ids:[0],kind:'only_faces'})
 h.unchanged(before);assert.equal(h.applyDelete(),undefined);assert.equal(h.calls.length,0)
 await settle(job,{object:'Cube',kind:'only_faces',before:[6,7,2],after:[6,7,1]})
 h.applyDelete();assert.deepEqual(h.calls,[['edit','delete',{mode:'f',ids:[0],kind:'only_faces'},'Cube']])
 assert.equal(h.deleteDialog.value,false);assert.equal(h.applyDelete(),undefined);assert.equal(h.calls.length,1)
 assert.equal(h.openDelete(),true);assert.equal(h.deleteKind.value,'');assert.equal(h.previews.length,1)
 h.deleteDialog.value=false
})
test('actual App supported dissolve choices go through their existing confirm/read-only previews, unsupported never dispatch',async t=>{
 const v=runtime(t);v.mode.value='v';v.sel.value=[0]
 assert.ok(v.press());assert.equal(await v.acceptDeleteMenu('dissolve-vertices',v.options().request),true)
 assert.equal(v.dissolveVerticesOpen.value,true);assert.equal(v.calls.length,0);assert.equal(v.previews.length,0)
 v.applyDissolveVertices();assert.deepEqual(v.calls,[['edit','dissolve_vertices',{mode:'v',ids:[0]},'Cube']])
 const e=runtime(t);e.mode.value='e';e.sel.value=[1]
 assert.ok(e.press());assert.equal(await e.acceptDeleteMenu('dissolve-edges',e.options().request),true)
 assert.equal(e.dissolveDialog.value,true);assert.equal(e.calls.length,0);assert.equal(e.previews[0].url,'/api/preview-dissolve')
 e.applyDissolve();assert.equal(e.calls.length,0)
 await settle(e.previews[0],{object:'Cube',removed:[],boundary:[]});e.applyDissolve()
 assert.deepEqual(e.calls,[['edit','dissolve_edge',{mode:'e',ids:[1]},'Cube']])
 const f=runtime(t);f.mode.value='f';f.sel.value=[0,1]
 assert.ok(f.press());assert.equal(await f.acceptDeleteMenu('limited-dissolve',f.options().request),true)
 assert.equal(f.limitedDissolveOpen.value,true);assert.equal(f.calls.length,0);assert.equal(f.previews[0].url,'/api/preview-limited-dissolve')
 f.applyLimitedDissolve();assert.equal(f.calls.length,0)
 await settle(f.previews[0],{object:'Cube',angle:f.limitedDissolveAngle.value,removed:[]});f.applyLimitedDissolve()
 assert.deepEqual(f.calls,[['edit','limited_dissolve',{mode:'f',ids:[0,1],angle:5},'Cube']])
})
test('multi-edge and face dissolve menu preserves ordered selection, previews before one write, and cancels stale result',async t=>{
 const e=runtime(t);e.mode.value='e';e.sel.value=[1,0]
 assert.ok(e.press());assert.equal(await e.acceptDeleteMenu('dissolve-edges',e.options().request),true)
 assert.deepEqual(e.previews[0].wire.dissolve,{mode:'e',ids:[1,0]})
 await settle(e.previews[0],{object:'Cube',removed:[],boundary:[]});e.applyDissolve();e.applyDissolve()
 assert.deepEqual(e.calls,[['edit','dissolve_edge',{mode:'e',ids:[1,0]},'Cube']])
 const f=runtime(t);f.mode.value='f';f.sel.value=[1,0]
 assert.ok(f.press());assert.equal(await f.acceptDeleteMenu('dissolve-faces',f.options().request),true)
 assert.equal(f.dissolveFacesDialog.value,true);assert.equal(f.previews[0].url,'/api/preview-dissolve-faces')
 assert.deepEqual(f.previews[0].wire.dissolve,{mode:'f',ids:[1,0]})
 f.applyDissolveFaces();assert.equal(f.calls.length,0)
 await settle(f.previews[0],{object:'Cube',removed:[],boundary:[],before:[6,7,2],after:[6,6,1]})
 f.applyDissolveFaces();f.applyDissolveFaces()
 assert.deepEqual(f.calls,[['edit','dissolve_faces',{mode:'f',ids:[1,0]},'Cube']])
 const stale=runtime(t);stale.mode.value='f';stale.sel.value=[0,1]
 assert.ok(stale.press());assert.equal(await stale.acceptDeleteMenu('dissolve-faces',stale.options().request),true)
 stale.sel.value=[1,0];assert.equal(stale.dissolveFacesDialog.value,false)
 await settle(stale.previews[0],{object:'Cube',removed:[],boundary:[]});stale.applyDissolveFaces()
 assert.equal(stale.calls.length,0)
})
test('face dissolve owns the viewport while its preview is pending and ready, then releases it on cancel',async t=>{
 const h=runtime(t);h.mode.value='f';h.sel.value=[0,1]
 assert.ok(h.press());assert.ok(await h.acceptDeleteMenu('dissolve-faces',h.options().request))
 function rejectsPeers(){
  assert.equal(h.openOperatorSearch(),false);assert.equal(h.opSearchOpen.value,false)
  assert.equal(h.openDelete(),false);assert.equal(h.openLimitedDissolve(),false);assert.equal(h.press('KeyX'),false)
  assert.equal(h.press('KeyG'),false);assert.equal(h.deleteMenuRequest.value,null)
  assert.equal(h.deleteDialog.value,false);assert.equal(h.calls.length,0);assert.equal(h.previews.length,1)
 }
 rejectsPeers()
 await settle(h.previews[0],{object:'Cube',removed:[],boundary:[],before:[6,7,2],after:[6,6,1]})
 rejectsPeers()
 h.dissolveFacesDialog.value=false;h.applyDissolveFaces();assert.equal(h.calls.length,0)
 assert.ok(h.openOperatorSearch());assert.equal(h.opSearchOpen.value,true)
})
test('direct face dissolve rejects live peers but accepts intentional delete-dialog handoff',async t=>{
 const h=runtime(t);h.mode.value='f';h.sel.value=[0,1]
 assert.ok(h.openOperatorSearch());assert.equal(h.openDissolveFaces(),false);h.opSearchOpen.value=false
 assert.ok(h.openLimitedDissolve());assert.equal(h.openDissolveFaces(),false);h.limitedDissolveOpen.value=false
 assert.ok(h.openDelete());assert.equal(h.openDissolveFaces(),false)
 h.openDeleteDissolveFaces();assert.equal(h.deleteDialog.value,false);assert.equal(h.dissolveFacesDialog.value,true)
 assert.deepEqual(h.previews.map(p=>p.url),['/api/preview-limited-dissolve','/api/preview-dissolve-faces'])
 assert.equal(h.calls.length,0)
})
test('actual App Delete exact focus, modal/pointer conflicts before DOM, cancel/ABA, stale preview and stale choice block writes',async t=>{
 const h=runtime(t),before=h.snapshot()
 for(const target of [h.otherCanvas,h.sidebar,h.outliner,h.input,h.button,h.contenteditable,h.popupChild,h.uv]){
  assert.equal(h.press('KeyX',{target}),false);h.unchanged(before)
 }
 assert.equal(h.press('Delete',{activeElement:h.sidebar}),false)
 for(const flag of ['shiftKey','ctrlKey','altKey','metaKey','repeat','isComposing'])assert.equal(h.press('KeyX',{[flag]:true}),false)
 assert.equal(h.press('Delete',{keyCode:229}),false)
 for(const flag of ['mergeMenuRequest','pivotPieRequest','viewPieRequest','pointerAddRequest','vertexBevelOpen','outsetOpen','opSearchOpen']){
  h[flag].value=true;assert.equal(h.press(),false,flag);h[flag].value=false
 }
 h.flags.openPopup=true;assert.equal(h.press(),false);h.flags.openPopup=false
 for(const [key,change] of [['workspace','layout'],['vertexGroupDocumentEpoch',4],['name','Other'],['mode','f'],['sel',[1]],['mesh',{...quad}]]){
  assert.ok(h.press());const request=h.options().request,old=h[key].value
  h[key].value=change;h[key].value=old
  assert.equal(h.deleteMenuRequest.value,null,key);assert.equal(await h.acceptDeleteMenu('vertices',request),false)
 }
 assert.ok(h.press());const req=h.options().request
 assert.equal(h.press('KeyF'),false);assert.equal(h.calls.length,0)
 h.mergeMenuRequest.value=true;assert.equal(await h.acceptDeleteMenu('vertices',req),false);h.mergeMenuRequest.value=false
 assert.ok(h.press());const stale=h.options().request;h.menu.close()
 assert.ok(h.press());const current=h.options().request
 assert.equal(await h.acceptDeleteMenu('vertices',stale),false);assert.equal(h.deleteMenuRequest.value,current)
 assert.equal(await h.acceptDeleteMenu('vertices',current),true)
 const preview=h.previews[0];h.vertexGroupDocumentEpoch.value++
 assert.equal(h.deleteDialog.value,false);await settle(preview,{object:'Cube',kind:'vertices',before:[6,7,2],after:[4,4,1]})
 h.applyDelete();assert.equal(h.calls.length,0)
})

// Synthetic native receipt data is a UI test fixture only; actual independent
// Blender operator/archive oracle is exercised by mesh-44/delete-loop-http.
const xy=[[-1,-.75],[1,-.75],[1,.75],[-1,.75]]
const vertex=[-1,.25,2].flatMap(z=>xy.map(([x,y])=>[x,y,z]))
const edge=[0,4,8].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4])).concat([0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+4+i])))
const face=[[0,3,2,1],[8,9,10,11],...[0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4,k+4+(i+1)%4,k+4+i]))]
const ids=[4,5,6,7],ring={name:'Cube',editable:true,count:[12,20,10],vertices:vertex,edges:edge,faces:face,
 hidden:{v:[],e:[],f:[]},deleteEdgeLoopBlock:null,deleteEdgeLoopCandidates:ids}
const outer=[0,1,2,3,8,9,10,11],pts=outer.map(i=>vertex[i]),nextEdge=[0,4].flatMap(k=>xy.map((_,i)=>[k+i,k+(i+1)%4])).concat(xy.map((_,i)=>[i,i+4])).map(a=>[...a].sort((x,y)=>x-y))
const nextFace=[[0,3,2,1],[4,5,6,7],...xy.map((_,i)=>[i,(i+1)%4,4+(i+1)%4,4+i])]
const result={kind:'DELETE_EDGE_LOOP',object:'Cube',sourceIds:ids,removedVertices:ids,faceSplit:true,before:[12,20,10],after:[8,12,6],
 vertices:pts,edges:nextEdge,faces:nextFace,outerMap:outer.map((id,i)=>[id,i]),selected:[0,1,2,3],selectedDomains:{v:[0,1,2,3],e:[0,1,2,3],f:[0]},volume:9}
function ringRuntime(t){const h=runtime(t);h.mesh.value=structuredClone(ring);h.mode.value='e';h.sel.value=[7,5,4,6];h.state.value={revision:1,deleteEdgeLoopEnabled:true};return h}
const flushLoop=async()=>{for(let i=0;i<8;i++)await nextTick()}
function issueLoop(job,q){const ctx={entry:'r1.blend',revision:job.wire.revision};return {...result,revision:ctx.revision,sequence:job.wire.sequence,
 proof:q.issue(ctx,'Cube',job.wire.sequence,job.wire.edgeLoop,result)}}
test('actual X Edge Loops gates exact domain and native capability, native preview overlay then one proof-bound confirmed write',async t=>{
 const h=ringRuntime(t),q=createDeleteLoopPreviewProof(),old=h.snapshot()
 assert.ok(h.press());assert.ok(h.options().allowed.includes('edge-loops'));assert.equal(h.previews.length,0)
 assert.equal(await h.acceptDeleteMenu('edge-loops',h.options().request),true)
 assert.equal(h.deleteLoopOpen.value,true);assert.equal(h.deleteLoopCanApply.value,false);assert.equal(h.previews.length,1);h.unchanged(old)
 assert.equal(h.previews[0].url,'/api/preview-edge-loop');assert.deepEqual(h.previews[0].wire.edgeLoop,{mode:'e',ids,faceSplit:true})
 const native=issueLoop(h.previews[0],q);h.previews[0].resolve(native);await flushLoop()
 assert.equal(h.deleteLoopCanApply.value,true);assert.deepEqual(h.flags.overlay.resultEdges,nextEdge.map(e=>e.map(i=>pts[i])))
 assert.equal(h.press('KeyX'),false);assert.equal(h.openDelete(),false);assert.equal(h.calls.length,0)
 const snap=h.deleteLoopState.value
 assert.deepEqual(await Promise.all([h.applyDeleteLoop(snap),h.applyDeleteLoop(snap)]),[true,false])
 assert.equal(h.calls.length,1);const [,op,data,object,captured]=h.calls[0]
 assert.equal(op,'delete_edge_loop');assert.equal(object,'Cube');assert.deepEqual(data,{mode:'e',ids,faceSplit:true,confirm:true,sequence:native.sequence,proof:native.proof})
 assert.equal(captured.preview,native);assert.ok(q.consume({revision:1,entry:'r1.blend'},object,data))
 assert.equal(h.deleteLoopBusy.value,false);assert.equal(h.flags.overlay,null)
})
test('actual M44 direct F3 target, pending cancellation, stale ABA, peer preview and capability kill switch cannot write',async t=>{
 const h=ringRuntime(t),q=createDeleteLoopPreviewProof()
 for(const [key,val] of [['mode','v'],['sel',[4,5,6]],['state',{revision:1,deleteEdgeLoopEnabled:false}],['mesh',{...ring,deleteEdgeLoopBlock:'refused'}],['collapseState',{phase:'retiring'}],['objectDeleteOpen',true],['edgeMenuRequest',{}],['faceMenuRequest',{}],['vertexMenuRequest',{}],['weldDialog',true]]){
  const before=h[key].value;h[key].value=val;assert.equal(h.openDeleteLoop(),false,key);h[key].value=before
 }
 assert.equal(h.previews.length,0)
 assert.ok(h.openDeleteLoop());const job=h.previews.at(-1),pv=issueLoop(job,q)
 h.setDeleteLoopDialog(false);assert.equal(h.deleteLoopState.value.phase,'retiring');assert.equal(h.openDeleteLoop(),false)
 job.resolve(pv);await flushLoop();const cancel=h.previews.at(-1)
 assert.equal(cancel.url,'/api/cancel-edge-loop');assert.equal(cancel.wire.proof,pv.proof);cancel.resolve({cancelled:true});await flushLoop()
 assert.equal(h.deleteLoopBusy.value,false);assert.equal(h.calls.length,0)
 for(const [key,val] of [['workspace','layout'],['sel',[4,5,6]],['state',{revision:2,deleteEdgeLoopEnabled:true}],['tool','move'],['objectDeleteOpen',true],['edgeMenuRequest',{}],['faceMenuRequest',{}],['vertexMenuRequest',{}],['weldDialog',true]]){
  assert.ok(h.openDeleteLoop());const j=h.previews.at(-1),p=issueLoop(j,q);j.resolve(p);await flushLoop()
  const ready=h.deleteLoopState.value,before=h[key].value;h[key].value=val;h[key].value=before
  assert.equal(h.deleteLoopCanApply.value,false,key);assert.equal(await h.applyDeleteLoop(ready),false,key)
  const c=h.previews.at(-1);assert.equal(c.url,'/api/cancel-edge-loop');assert.equal(c.wire.proof,p.proof);c.resolve({cancelled:true});await flushLoop()
 }
 assert.ok(h.openDeleteLoop());const j=h.previews.at(-1),p=issueLoop(j,q);p.vertices=[[99,99,99]];j.resolve(p);await flushLoop()
 const c=h.previews.at(-1);assert.equal(c.url,'/api/cancel-edge-loop');c.resolve({cancelled:true});await flushLoop()
 assert.equal(h.deleteLoopState.value.phase,'error');assert.equal(h.deleteLoopCanApply.value,false);assert.equal(h.flags.overlay,null)
 h.closeDeleteLoop();assert.equal(h.calls.length,0)
})

test('actual F3 catalog row and launchOperator recheck live selection, invoke native preview only',async t=>{
 const h=ringRuntime(t)
 assert.ok(h.openOperatorSearch());assert.equal(h.opSearchOpen.value,true)
 h.sel.value=[4,5,6];h.launchOperator('delete-edge-loop');await flushLoop()
 assert.equal(h.previews.length,0);assert.equal(h.calls.length,0)
 h.sel.value=[7,5,4,6];h.launchOperator('delete-edge-loop');await flushLoop()
 assert.equal(h.opSearchOpen.value,false);assert.equal(h.previews.length,1)
 assert.equal(h.previews[0].url,'/api/preview-edge-loop');assert.equal(h.calls.length,0)
 h.closeDeleteLoop();h.previews[0].resolve(null);await flushLoop()
 assert.equal(h.deleteLoopBusy.value,false)
})

// Native proof payload fixtures for browser-side contracts only. Dedicated
// Blender HTTP + independent archive oracle are separate tests.
const wireMesh={name:'Cube',editable:true,count:[4,2,0],vertices:[[0,0,0],[2,0,0],[5,0,0],[6,0,0]],edges:[[0,1],[2,3]],faces:[],
 hidden:{v:[],e:[],f:[]},subdivideWireBlock:null,subdivideWireCandidates:[0,1],extrudeVertexBlock:null,extrudeVertexCandidates:[0,1,2,3]}
const subProduct={object:'Cube',kind:'SUBDIVIDE_WIRE',sourceIds:[0],cuts:1,smoothness:0,before:[4,2,0],after:[5,3,0],
 vertices:[...wireMesh.vertices,[1,0,0]],edges:[[0,4],[2,3],[1,4]],outerMap:[[0,0],[1,1],[2,2],[3,3]],
 splits:[{source:0,vertex:4,co:[1,0,0],edges:[[0,4],[1,4]]}],selected:[0,2],selectedDomains:{v:[0,1,4],e:[0,2],f:[]}}
const extProduct={object:'Cube',kind:'EXTRUDE_VERTEX',sourceIds:[0],axis:'Z',distance:-1.25,before:[4,2,0],after:[5,3,0],
 vertices:[...wireMesh.vertices,[0,0,-1.25]],edges:[[0,1],[2,3],[0,4]],outerMap:[[0,0],[1,1],[2,2],[3,3]],
 newVertex:4,newCo:[0,0,-1.25],newEdge:[0,4],selected:[4],selectedDomains:{v:[4],e:[],f:[]}}
function wireRuntime(t,mode='e',options={}){
 const h=runtime(t,options);h.mesh.value=structuredClone(wireMesh);h.mode.value=mode;h.sel.value=[0]
 h.state.value={revision:1,subdivideWireEnabled:true,extrudeVertexEnabled:true};return h
}
function issueWire(job,kind,q,product){
 const ctx={entry:'r1.blend',revision:job.wire.revision},data=job.wire[kind==='subdivide'?'subdivide':'extrudeVertex']
 const proof=q.issue(ctx,'Cube',job.wire.sequence,data,product);assert.ok(proof)
 return {...product,revision:ctx.revision,sequence:job.wire.sequence,proof}
}
test('actual M45 F3 opens certified native preview; exact Apply only once and no other proof route during pending/ready',async t=>{
 const h=wireRuntime(t),q=createSubdivideWirePreviewProof()
 h.state.value={revision:1,subdivideWireEnabled:false,extrudeVertexEnabled:true}
 assert.equal(h.openSubdivideWire(),false);h.state.value={revision:1,subdivideWireEnabled:true,extrudeVertexEnabled:true}
 assert.ok(h.openOperatorSearch());h.launchOperator('subdivide-wire');await flushLoop()
 assert.equal(h.wirePreviewOwner.value,'subdivide-wire');h.flags.subdividePortal=true;assert.equal(h.subdivideWireCanApply.value,false)
 const job=h.previews.at(-1);assert.equal(job.url,'/api/preview-subdivide-wire')
 assert.deepEqual(job.wire.subdivide,{mode:'e',ids:[0],cuts:1,smoothness:0})
 assert.equal(h.calls.length,0);assert.equal(h.press('KeyX'),false);assert.equal(h.openDelete(),false)
 const p=issueWire(job,'subdivide',q,subProduct);job.resolve(p);await flushLoop()
 assert.ok(h.subdivideWireCanApply.value);assert.equal(h.flags.overlay.resultEdges.length,2)
 const captured=h.subdivideWireState.value
 assert.deepEqual(await Promise.all([h.applySubdivideWire(captured),h.applySubdivideWire(captured)]),[true,false])
 const [,op,data,obj,receipt]=h.calls[0];assert.equal(op,'subdivide_wire');assert.equal(obj,'Cube');assert.equal(receipt.preview,p)
 assert.deepEqual(data,{mode:'e',ids:[0],cuts:1,smoothness:0,confirm:true,sequence:p.sequence,proof:p.proof})
 assert.ok(q.consume({entry:'r1.blend',revision:1},obj,data));assert.equal(h.flags.overlay,null);assert.equal(h.wirePreviewOwner.value,null)
})
test('actual M46 E opens numeric draft only, explicit axis/local distance, focused context and one native confirmation',async t=>{
 const h=wireRuntime(t,'v'),q=createExtrudeVertexPreviewProof()
 h.state.value={revision:1,extrudeVertexEnabled:false};assert.equal(h.press('KeyE'),false)
 h.state.value={revision:1,extrudeVertexEnabled:true,subdivideWireEnabled:true}
 for(const opts of [{target:h.otherCanvas},{target:h.button},{activeElement:h.button},{repeat:true},{shiftKey:true},{isComposing:true}])assert.equal(h.press('KeyE',opts),false)
 assert.ok(h.press('KeyE'));h.flags.extrudePortal=true;assert.equal(h.extrudeVertexOpen.value,true);assert.equal(h.previews.length,0);assert.equal(h.calls.length,0)
 h.extrudeVertexAxis.value='Z';h.extrudeVertexDistance.value='0';assert.equal(h.extrudeVertexCanPreview.value,false);assert.equal(h.previewExtrudeVertex(),false)
 h.extrudeVertexDistance.value='-1.25';assert.ok(h.extrudeVertexCanPreview.value);assert.ok(h.previewExtrudeVertex())
 assert.equal(h.extrudeVertexCanApply.value,false);const job=h.previews.at(-1);assert.equal(job.url,'/api/preview-extrude-vertex')
 assert.deepEqual(job.wire.extrudeVertex,{mode:'v',ids:[0],axis:'Z',distance:-1.25})
 const p=issueWire(job,'extrude',q,extProduct);job.resolve(p);await flushLoop()
 assert.ok(h.extrudeVertexCanApply.value);assert.equal(h.flags.overlay.resultEdges.length,1)
 const captured=h.extrudeVertexState.value
 assert.deepEqual(await Promise.all([h.applyExtrudeVertex(captured),h.applyExtrudeVertex(captured)]),[true,false])
 const [,op,data,obj,receipt]=h.calls[0];assert.equal(op,'extrude_vertex_wire');assert.equal(obj,'Cube');assert.equal(receipt.preview,p)
 assert.deepEqual(data,{mode:'v',ids:[0],axis:'Z',distance:-1.25,confirm:true,sequence:p.sequence,proof:p.proof})
 assert.ok(q.consume({entry:'r1.blend',revision:1},obj,data));assert.equal(h.flags.overlay,null);assert.equal(h.wirePreviewOwner.value,null)
})
test('actual wire modal peer retirement serializes mode switches, stale numeric/context ABA cancels native proof',async t=>{
 const h=wireRuntime(t),q=createSubdivideWirePreviewProof(),e=createExtrudeVertexPreviewProof()
 assert.ok(h.openSubdivideWire());const job=h.previews.at(-1),p=issueWire(job,'subdivide',q,subProduct)
 h.mode.value='v';assert.equal(h.subdivideWireState.value.phase,'retiring');assert.equal(h.openExtrudeVertex(),false)
 job.resolve(p);await flushLoop();const can=h.previews.at(-1);assert.equal(can.url,'/api/cancel-subdivide-wire');assert.equal(can.wire.proof,p.proof)
 can.resolve({cancelled:true});await flushLoop();assert.equal(h.wirePreviewOwner.value,null)
 assert.ok(h.openExtrudeVertex());h.extrudeVertexAxis.value='Z';h.extrudeVertexDistance.value='-1.25';assert.ok(h.previewExtrudeVertex())
 const j=h.previews.at(-1),pv=issueWire(j,'extrude',e,extProduct);j.resolve(pv);await flushLoop();assert.ok(h.extrudeVertexCanApply.value)
 const old=h.extrudeVertexState.value;h.extrudeVertexDistance.value='-2';h.extrudeVertexDistance.value='-1.25'
 assert.equal(h.extrudeVertexCanApply.value,false);assert.equal(await h.applyExtrudeVertex(old),false)
 const cancel=h.previews.at(-1);assert.equal(cancel.url,'/api/cancel-extrude-vertex');cancel.resolve({cancelled:true});await flushLoop()
 assert.equal(h.wirePreviewOwner.value,null);assert.equal(h.calls.length,0)
 // Configuration draft (not a native proof) is still context-owned.
 assert.ok(h.openExtrudeVertex());h.camera.value='front';assert.equal(h.extrudeVertexOpen.value,false);assert.equal(h.wirePreviewOwner.value,null)
 h.collapseState.value={phase:'retiring'};assert.equal(h.openExtrudeVertex(),false);h.collapseState.value={phase:'idle'}
})

test('mounted actual App F3→M45 own pending/ready render survives shallow-ref and equivalent falsy viewport invalidations, genuine peer true retires',async t=>{
 const h=wireRuntime(t,'e',{mounted:true}),q=createSubdivideWirePreviewProof()
 assert.ok(h.openOperatorSearch());h.launchOperator('subdivide-wire');await flushLoop()
 assert.equal(h.wirePreviewOwner.value,'subdivide-wire');assert.equal(h.subdivideWireState.value.phase,'pending')
 assert.equal(h.mountedOwner.dialogs().length,1);assert.match(h.mountedOwner.dialogs()[0].props.class,/subdivide-wire-dialog/)
 assert.equal(h.rawGrab.value,undefined,'actual mounted DialogRoot changed equal falsey viewport value')
 const job=h.previews.at(-1),p=issueWire(job,'subdivide',q,subProduct),gen=h.subdivideWireState.value.scope.generation
 h.rawGrab.value=null;await flushLoop();assert.equal(h.subdivideWireState.value.scope.generation,gen);assert.equal(h.previews.length,1)
 job.resolve(p);await flushLoop();assert.ok(h.subdivideWireCanApply.value)
 assert.equal(h.subdivideWireState.value.scope.generation,gen)
 assert.equal(h.mountedOwner.button('应用细分').props.disabled,false)
 // A real competing viewport state still cancels exactly once; clearing it
 // doesn't revive the receipt or open a new proof slot during retirement.
 h.rawGrab.value=true;assert.equal(h.subdivideWireState.value.phase,'retiring');h.rawGrab.value=false
 assert.equal(h.subdivideWireCanApply.value,false);assert.equal(h.openSubdivideWire(),false)
 const cancel=h.previews.at(-1);assert.equal(cancel.url,'/api/cancel-subdivide-wire');assert.equal(cancel.wire.proof,p.proof)
 cancel.resolve({cancelled:true});await flushLoop();assert.equal(h.wirePreviewOwner.value,null);assert.equal(h.calls.length,0)
})
test('mounted actual App E→M46 numeric draft keeps its owner, native Preview/Apply click writes once, real context ABA still cancels',async t=>{
 const h=wireRuntime(t,'v',{mounted:true}),q=createExtrudeVertexPreviewProof()
 assert.ok(h.press('KeyE'));await flushLoop()
 assert.equal(h.wirePreviewOwner.value,'extrude-vertex');assert.equal(h.extrudeVertexOpen.value,true)
 assert.match(h.mountedOwner.dialogs()[0].props.class,/extrude-vertex-dialog/)
 assert.equal(h.rawGrab.value,undefined);assert.equal(h.previews.length,0)
 h.extrudeVertexAxis.value='Z';h.extrudeVertexDistance.value='-1.25';h.rawGrab.value=null;await flushLoop()
 assert.equal(h.extrudeVertexCanPreview.value,true);assert.equal(h.mountedOwner.button('计算预览').props.disabled,false)
 h.mountedOwner.button('计算预览').props.onClick();await flushLoop()
 assert.equal(h.extrudeVertexState.value.phase,'pending');const job=h.previews.at(-1)
 const p=issueWire(job,'extrude',q,extProduct);job.resolve(p);await flushLoop();assert.ok(h.extrudeVertexCanApply.value)
 assert.equal(h.mountedOwner.button('应用挤出').props.disabled,false)
 h.mountedOwner.button('应用挤出').props.onClick();await flushLoop()
 assert.equal(h.calls.length,1);assert.equal(h.calls[0][1],'extrude_vertex_wire');assert.equal(h.wirePreviewOwner.value,null)
 assert.ok(h.openExtrudeVertex());await flushLoop();const original=h.workspace.value
 h.workspace.value='layout';h.workspace.value=original;await flushLoop()
 assert.equal(h.extrudeVertexOpen.value,false);assert.equal(h.wirePreviewOwner.value,null);assert.equal(h.calls.length,1)
})
