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
import {createDeleteLoopPreviewProof} from '../../../server/modules/mesh-44/preview-proof.mjs'
import {latestQueue} from '../../../src/frame-queue.js'
import {switchMeshSelection} from '../../../src/mesh-selection-domains.mjs'
const {ref,shallowRef,computed,watch,effectScope,nextTick}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','setMode','setDisplay','selectedOp','setTool','modes','pointerAddModalPresent','pointerMenuConflict','canTopologyPreview','modePieModalPresent','canBevel','collapsePost','openOperatorSearch','launchOperator','executingSearch']
const selected=appDeclarations(app,names).nodes
const ranges=[
 appRange(app,app.source.indexOf('const dissolveVerticesOpen='),app.source.indexOf('const symmetrizeOpen=')),
 appRange(app,app.source.indexOf('const limitedDissolveOpen='),app.source.indexOf('const snapDialog=')),
 appRange(app,app.source.indexOf('const deleteLoopGeneration='),app.source.indexOf('const opCatalog=')),
 appRange(app,app.source.indexOf('const deleteMenu='),app.source.indexOf('const similarMenu='))
]
const loopWatch=app.body.filter(n=>n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&
 (app.source.slice(n.start,n.end).includes('deleteLoopBlocked()],interruptDeleteLoop')||app.source.slice(n.start,n.end).startsWith('watch(busy,()=>deleteLoopController.observe()')))
assert.equal(loopWatch.length,2)
const nodes=app.body.filter(n=>selected.includes(n)||ranges.some(r=>r.nodes.includes(n))||loopWatch.includes(n)),extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
// Deliberately explicit App dependency list. CORE12 rejects newly referenced
// missing state instead of automatically inventing false refs from source.
const closedRefs=`vertexMenuRequest faceMenuRequest edgeMenuRequest objectDeleteOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog dimensionDialog duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest weldDialog weldActive mergeMenuRequest addDialog similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog collapseOpen`.split(' ')
const quad={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],edges:[[0,1],[1,2],[2,3],[3,0],[1,4],[4,5],[5,2]],faces:[[0,1,2,3],[1,4,5,2]],hidden:{v:[],e:[],f:[]}}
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
 canvas.focus=()=>{doc.activeElement=canvas}
 const otherCanvas=element('canvas',{},sidebar),outliner=element('div',{'data-ui-region':'outliner'},doc.body)
 const input=element('input',{},sidebar),button=element('button',{},sidebar),contenteditable=element('div',{contenteditable:'true'},sidebar)
 const popup=element('div',{role:'menu'},doc.body),popupChild=element('div',{},popup)
 const uv=element('canvas',{'data-ui-region':'uv-plane'},doc.body)
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 Object.assign(args,{openFaceMenu:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,
  collapseState:ref({phase:'idle'}),deleteLoopEligibility,sameDeleteLoopScope,createDeleteLoopController,err:ref(''),
  pointerAddMenu:ref({isOpen:()=>flags.pointerAdd}),host:ref({querySelector:()=>canvas}),
  mode:ref('v'),display:ref('edit'),sel:ref([0,1]),mesh:ref(structuredClone(quad)),tool:ref('select'),propTab:ref('tool'),
  busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),objectPicked:ref(true),modelLocked:ref(false),
  filePicker:ref(null),name:ref('Cube'),state:ref({revision:1}),status:ref(''),menubarValue:ref(''),
  ref,shallowRef,computed,watch,nextTick,...logic,latestQueue,localTarget:ref(null),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),vertexPickOrder:ref([0,1]),auth:'fixture',
  objectSelection:ref({active:'Cube',selected:['Cube']}),insetActive:ref(false),frameCamera:ref({name:'Camera',projection:'PERSP'}),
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
   hasGrab:()=>flags.grab,beginGrab:()=>{calls.push(['grab']);return true},confirmLoop:()=>{calls.push(['loop-confirm']);return true},
   loopSlideNumberKey:e=>{calls.push(['loop-number',e.key]);return true}}
 })
 args.writable=computed(()=>args.mesh.value.editable&&args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,['keyboard','deleteMenu','deleteMenuRequest','cancelDeleteMenu','acceptDeleteMenu','deleteScope','deleteDialog','deleteDraft','deleteKind','deleteResult','openDelete','applyDelete','dissolveVerticesOpen','applyDissolveVertices','dissolveDialog','applyDissolve','limitedDissolveOpen','limitedDissolveAngle','applyLimitedDissolve','deleteLoopState','deleteLoopBusy','deleteLoopOpen','deleteLoopCanApply','openDeleteLoop','closeDeleteLoop','applyDeleteLoop','interruptDeleteLoop','setDeleteLoopDialog','deleteLoopMenuAvailable','openOperatorSearch','launchOperator']))
 let popupOptions=null
 const menu={openAt(o){popupOptions=o;return !flags.refuseOpen},close(){if(popupOptions)api.cancelDeleteMenu(popupOptions.request)}}
 api.deleteMenu.value=menu
 // Evaluate the actual registered F3 row only; other catalog rows belong to other modules.
 const rowSource=app.source.split('\n').find(line=>line.includes("add('delete-edge-loop',"));assert.ok(rowSource)
 const buildRow=new Function('add','deleteLoopMenuAvailable','openDeleteLoop',rowSource)
 const refreshCatalog=()=>{const rows=[];buildRow((id,label,aliases,path,enabled,run)=>rows.push({id,label,aliases,path,enabled,run}),api.deleteLoopMenuAvailable,api.openDeleteLoop);args.opCatalog.value=rows}
 scope.run(()=>watch(api.deleteLoopMenuAvailable,refreshCatalog,{immediate:true,flush:'sync'}))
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
 return {...args,...api,flags,calls,previews,press,snapshot,unchanged,canvas,otherCanvas,sidebar,outliner,input,button,contenteditable,popupChild,uv,doc,menu,options:()=>popupOptions}
}


async function settle(job,result){job.resolve({...result,revision:job.wire.revision,sequence:job.wire.sequence});for(let i=0;i<5;i++)await nextTick()}
test('actual App edit X/Delete menu has exact scoped native real modes; object mode never enters mesh deletion',async t=>{
 const h=runtime(t),before=h.snapshot()
 for(const [mode,ids,allowed] of [['v',[0,1],['vertices','dissolve-vertices']],['e',[0],['edges','only_edges_faces','dissolve-edges']],['e',[0,1],['edges','only_edges_faces']],['f',[0,1],['faces','only_faces','limited-dissolve']]]){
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
