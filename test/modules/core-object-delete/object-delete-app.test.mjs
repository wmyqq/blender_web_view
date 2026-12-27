import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs'
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs'
import {canOpenDeleteMenu} from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import * as logic from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
import {emptySelection} from '../../../src/object-selection.js'
const {ref,shallowRef,computed,watch,effectScope,nextTick}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const names=['keyboard','edit','desc','objectDeleteOpen','openDeleteMenu','pointerAddModalPresent','pointerMenuConflict','modePieModalPresent','deleteMenuModalPresent']
const selection=appDeclarations(app,names).nodes
const block=appRange(app,app.source.indexOf('// CORE13 explicit object-delete confirmation'),app.source.indexOf('// Lasso is a one-shot browser-only selection.'))
const nodes=app.body.filter(n=>selection.includes(n)||block.nodes.includes(n))
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')}
const closedRefs=`vertexCreaseOpen gltfExportOpen meshFormatExportOpen wirePreviewOwner deleteLoopBusy faceMenuRequest edgeMenuRequest collapseOpen allowPointerAdd applyTransformDialog bakeBooleanDialog bakeMirrorDialog bisectOpen boolPreviewDialog bridgeDialog bySidesDialog checkerOpen cursorDialog deleteDialog dimensionDialog dissolveDialog dissolveFacesDialog dissolveVerticesOpen duplicateDialog duplicateElementsDialog duplicatePlacement edgeCreaseOpen extrudeDialog extrudeGesture extrudeNormalsOpen fillDialog gridFillOpen individualExtrudeOpen individualInsetOpen insetDialog insetGesture itemCenterDialog joinDialog knifeScope limitedDissolveOpen materialAttachOpen materialBindOpen materialColorOpen materialCreateBindOpen materialCreateOpen materialLinkModeOpen materialRemoveOpen materialRenameOpen meshContextOpen mirrorAdjustment mirrorDialog modelingMenu namedBlendOpen normalsDialog numericTransform opSearchOpen originDialog proportionalSession renameDialog separateDialog shadeMenu sharpAdjustment sharpDialog shrinkFattenOpen singleUserDialog slideVertexGesture slideVertexOpen snapDialog solidColorOpen sphereOpen splitDialog splitNonplanarOpen stackPairOpen symmetrizeOpen triPairDialog triangulateDialog uvActivateOpen uvAverageOpen uvCreateOpen uvPackOpen uvRenameOpen uvResetOpen uvSmartOpen uvProjectionOpen uvLightmapOpen uvFollowOpen uvViewProjectOpen uvPointerRequest uvUnwrapOpen uvPinOpen vertexBevelOpen viewSaveOpen weldDialog deleteLooseOpen degenerateDissolveOpen solidifyFacesOpen spinWireOpen outsetOpen viewPieRequest pointerAddRequest regionPending insetActive extrudeActive slideVertexActive duplicateElementsActive pivotPieRequest mergeMenuRequest addDialog primitiveHeightDraft cubePlacementIntent deleteMenuRequest similarMenuRequest areaDialog edgeLengthDialog edgeDirectionDialog edgeFaceCountDialog vertexMenuRequest objectContextRequest`.split(' ')
const object='Target',row={name:object,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,renderHidden:false,selectableInView:true,count:[4,4,1],editable:true}
const survivor={...row,name:'Survivor'}
const camera={...row,name:'Camera',kind:'CAMERA',count:null,editable:false}
const originalMesh={name:object,editable:true,objectHidden:false,count:[4,4,1],vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[0,3]],faces:[[0,1,2,3]]}
function runtime(t,{enabled=true,last=false,preserve=false,materialBearing=preserve,unsupported=false}={}){
 const requests=[],accepted=[],viewportSync=[],flags={grab:false,lasso:false,circle:false,popup:false}
 const doc={activeElement:null,querySelector:sel=>flags.popup&&sel.includes('[role="dialog"]')?{}:null}
 function element(tag,attrs={},parentNode=null){return {nodeType:1,localName:tag,ownerDocument:doc,parentNode,getAttribute:k=>attrs[k]??null,
  matches:sel=>sel===tag,closest:()=>null,isContentEditable:attrs.contenteditable==='true',focus(){doc.activeElement=this}}}
 doc.body=element('body');doc.documentElement=element('html')
 const region=element('div',{'data-ui-region':'viewport'},doc.body),canvas=element('canvas',{},region)
 const sidebar=element('div',{'data-ui-region':'sidebar'},doc.body),foreign=element('canvas',{},sidebar),input=element('input',{},sidebar)
 const args=Object.fromEntries(closedRefs.map(n=>[n,ref(false)]))
 args.refImageDialog=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''}))
 args.shapeCageOwner=null
 const materialMesh=materialBearing?{...originalMesh,materialSlotInfo:{activeIndex:0,
  slots:[{index:0,link:'DATA',dataMaterialName:'Exact Material',material:{name:'Exact Material',origin:unsupported?'LINKED':'LOCAL'}}]}}:originalMesh
 const state=shallowRef({objectDeleteEnabled:enabled,materialPreserveEnabled:preserve,revision:7,scene:'Scene',frame:1,mesh:materialMesh,
  objects:last?[row,camera]:[row,camera,survivor],objectSelection:last?{active:object,selected:['Camera',object]}:{active:'Survivor',selected:['Camera','Survivor']}})
 Object.assign(args,{openFaceMenu:()=>false,openEdgeMenu:()=>false,selectHoveredLinked:()=>false,...logic,ref,shallowRef,computed,watch,nextTick,onUnmounted(){},state,mesh:computed(()=>state.value.mesh),
  name:ref(object),display:ref('object'),mode:ref('v'),sel:ref([]),tool:ref('select'),workspace:ref('layout'),
  objectSelection:ref({active:object,selected:[object]}),objectPicked:ref(true),writable:ref(true),shrinkFattenEligible:ref({}),vertexBevelEligible:ref({}),modelLocked:ref(false),readOnlyObject:ref(null),
  online:ref(true),busy:ref(false),previewing:ref(false),inCamera:ref(false),localTarget:ref(null),pendingFrame:ref(null),
  camera:ref('iso'),projection:ref('persp'),vertexGroupDocumentEpoch:ref(1),menubarValue:ref(''),
  pointerAddMenu:ref({isOpen:()=>false}),host:ref({querySelector:()=>canvas}),deleteScope:ref(null),deleteMenuAllowed:ref([]),deleteMenu:ref(null),
  globalThis:{document:doc},getKeyboardContext,routeShortcut,canOpenDeleteMenu,
  status:ref(''),err:ref(''),auth:'fixture',propTab:ref('object'),filePicker:ref(null),
  blendOpenKey:()=>false,blendSaveKey:()=>null,openOperatorSearch:()=>false,
  loopOwnedKeys:[],proportionalRadius:ref(1),proportionalConnected:ref(false),xray:ref(false),
  vp:{hasGrab:()=>flags.grab,isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,grabKey:()=>false},
  inLocalView:()=>true,refresh:async()=>{},emptySelection,
  outlinerAnchor:ref('Target'),quickBoolDisplay:ref({target:'Target'}),cutterRoute:ref({target:'Target'}),
  syncViewport(){viewportSync.push(true)},
  api(url,opts){return new Promise((resolve,reject)=>requests.push({url,body:JSON.parse(opts.body),resolve,reject}))},
  accept(reply,fit,ids){accepted.push({reply,fit,ids});state.value=reply;args.name.value=reply.mesh?.name??''}
 })
 const owner=effectScope();t.after(()=>owner.stop())
 const exposed=['keyboard','edit','objectDeleteOpen','objectDeleteScope','objectDeleteSession','objectDeleteProof','objectDeleteSequence','objectDeleteStage',
  'openObjectDelete','closeObjectDelete','confirmObjectDelete','canObjectDeleteFromSearch','objectDeleteInterrupt','launchObjectDeleteFromMenu']
 const api=owner.run(()=>runAppExtraction(extraction,args,exposed,{auditNames:[
  'keyboard','objectDeleteOpen','openDeleteMenu','pointerMenuConflict','modePieModalPresent','deleteMenuModalPresent','objectDeleteCompeting','objectDeleteLiveState',
  'objectDeleteScope','canObjectDeleteFromSearch','closeObjectDelete','cancelObjectDeletePreserveProof','returnObjectDeleteFocus','openObjectDelete','checkObjectDelete',
  'launchObjectDeleteFromMenu','confirmObjectDelete','objectDeleteInterrupt'
 ]}))
 function press(code='KeyX',extra={}){
  const target=extra.target??canvas;doc.activeElement=extra.activeElement??target
  const key=code==='KeyX'?'x':code==='Delete'?'Delete':code==='Backquote'?'\x60':'e'
  const e={target,code,key,ctrlKey:false,altKey:false,shiftKey:false,metaKey:false,repeat:false,preventDefault(){this.defaultPrevented=true},...extra}
  api.keyboard(e);return !!e.defaultPrevented
 }
 const flush=async()=>{for(let i=0;i<5;i++)await nextTick()}
 const proof=job=>({object,data:'RawTargetMesh',collection:'Collection',count:[4,4,1],remainingObjectCount:last?1:2,
  nativeSelection:last?{selected:['Camera'],active:null}:{selected:['Camera','Survivor'],active:'Survivor'},
  expectedMesh:last?null:'Survivor',revision:job.body.revision,sequence:job.body.sequence,
  ...(job.url==='/api/preflight-material-preserve-delete'?{proof:String(job.body.sequence).padStart(64,'0'),
    material:{name:'Exact Material',users:1,realUsers:1,fakeUser:false,disposition:logic.objectDeletePreservePolicy}}:{})})
 const reply=()=>({objectDeleteEnabled:true,materialPreserveEnabled:preserve,revision:8,scene:'Scene',frame:1,mesh:last?null:{name:'Survivor',editable:true},
  objects:last?[camera]:[camera,survivor],context:[{name:'Camera',kind:'CAMERA'}],
  objectSelection:last?{selected:['Camera'],active:null}:{selected:['Camera','Survivor'],active:'Survivor'},
  selected:[],objectDeletion:{object,data:'RawTargetMesh',collection:'Collection',remainingObjectCount:last?1:2,
    ...(preserve?{material:{name:'Exact Material',disposition:logic.objectDeletePreservePolicy,retainedNow:true,fakeUser:true,realUsers:0,persistent:true}}:{})}})
 return {...args,...api,requests,accepted,viewportSync,doc,canvas,foreign,input,flags,press,flush,proof,reply}
}
test('actual App explicit kill-switch X/Delete has no preflight/write; enabled explicit current target opens read-only preflight and no confirm until proof',async t=>{
 const off=runtime(t,{enabled:false})
 assert.equal(off.press('KeyX'),true);assert.match(off.status.value,/已停用或当前后端不支持/);assert.equal(off.objectDeleteOpen.value,false);assert.equal(off.requests.length,0)
 const a=runtime(t)
 for(const target of [a.input,a.foreign])assert.equal(a.press('KeyX',{target}),false)
 for(const flag of ['shiftKey','ctrlKey','metaKey','altKey','isComposing','repeat'])assert.equal(a.press('KeyX',{[flag]:true}),false)
 assert.equal(a.requests.length,0)
 assert.equal(a.press('Delete'),true);assert.equal(a.objectDeleteOpen.value,true);assert.equal(a.requests.length,1)
 const q=a.requests[0];assert.equal(q.url,'/api/preflight-object-delete')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{mode:'OBJECT',selected:[object]}})
 const scope=a.objectDeleteSession.value
 assert.equal(await a.confirmObjectDelete({scope,proof:null,sequence:1}),false);assert.equal(a.requests.length,1)
 assert.equal(a.press('Backquote'),false)
 q.resolve(a.proof(q));await a.flush()
 assert.ok(a.objectDeleteProof.value);const proof=a.objectDeleteProof.value
 const sent=a.confirmObjectDelete({scope,proof,sequence:1})
 assert.equal(a.objectDeleteOpen.value,false);assert.equal(a.requests.length,2)
 assert.equal(a.requests[1].url,'/api/edit')
 assert.deepEqual(a.requests[1].body,{op:'delete_mesh_object',revision:7,object,data:{mode:'OBJECT',selected:[object],confirm:true}})
 assert.equal(await a.confirmObjectDelete({scope,proof,sequence:1}),false)
 a.requests[1].resolve(a.reply());assert.equal(await sent,true)
 assert.equal(a.accepted.length,1);assert.equal(a.accepted[0].fit,false)
 assert.deepEqual(a.objectSelection.value,emptySelection())
 assert.equal(a.outlinerAnchor.value,null);assert.deepEqual(a.sel.value,[]);assert.equal(a.name.value,'Survivor')
 assert.equal(a.cutterRoute.value,null);assert.equal(a.quickBoolDisplay.value,null)
 assert.ok(a.viewportSync.length)
})
test('actual App invalid preflight, cancellation and ABA discard stale scope and late proof; F3 availability without opening over search',async t=>{
 const a=runtime(t)
 a.opSearchOpen.value=true;assert.equal(a.canObjectDeleteFromSearch.value,true);assert.equal(a.openObjectDelete(),false);a.opSearchOpen.value=false
 for(const flag of ['objectContextRequest','wirePreviewOwner','vertexMenuRequest','deleteLoopBusy','edgeMenuRequest','faceMenuRequest','collapseOpen','outsetOpen','splitNonplanarOpen','similarMenuRequest','mergeMenuRequest','regionPending','busy','modelLocked','previewing','inCamera']){
  a[flag].value=true;assert.equal(a.openObjectDelete(),false,flag);a[flag].value=false
 }
 assert.ok(a.openObjectDelete());let job=a.requests.at(-1)
 job.resolve({...a.proof(job),data:'Wrong',nativeSelection:{active:object,selected:[object]}});await a.flush()
 assert.equal(a.objectDeleteProof.value,null);assert.match(a.objectDeleteStage.value,/不一致/)
 const old=a.objectDeleteSession.value;a.closeObjectDelete()
 assert.equal(await a.confirmObjectDelete({scope:old,proof:null,sequence:job.body.sequence}),false)
 for(const [key,value] of [['workspace','model'],['vertexGroupDocumentEpoch',2],['name','Other'],['state',{...a.state.value,revision:8}],
  ['display','edit'],['camera','front'],['projection','ortho'],['objectSelection',{selected:['Survivor'],active:'Survivor'}],['outsetOpen',true],['similarMenuRequest',{}],['collapseOpen',true],['edgeMenuRequest',{}],['faceMenuRequest',{}],['deleteLoopBusy',true],['wirePreviewOwner','subdivide-wire'],['wirePreviewOwner','extrude-vertex'],['objectContextRequest',{}],['vertexMenuRequest',{}]]){
  assert.ok(a.openObjectDelete());job=a.requests.at(-1);const s=a.objectDeleteSession.value,before=a[key].value
  a[key].value=value;a[key].value=before
  assert.equal(a.objectDeleteOpen.value,false,key)
  job.resolve(a.proof(job));await a.flush();assert.equal(a.objectDeleteProof.value,null,key)
  assert.equal(await a.confirmObjectDelete({scope:s,proof:a.proof(job),sequence:job.body.sequence}),false)
 }
 assert.ok(a.openObjectDelete());job=a.requests.at(-1);a.objectDeleteInterrupt();job.resolve(a.proof(job));await a.flush()
 assert.equal(a.objectDeleteSession.value,null);assert.equal(a.requests.filter(r=>r.url==='/api/edit').length,0)
})
test('actual App validates exact receipt and generation after native write, final mesh null leaves object mode with no selection',async t=>{
 const a=runtime(t,{last:true});assert.ok(a.openObjectDelete());const job=a.requests.at(-1),scope=a.objectDeleteSession.value
 job.resolve(a.proof(job));await a.flush()
 const sent=a.confirmObjectDelete({scope,proof:a.objectDeleteProof.value,sequence:job.body.sequence})
 a.requests.at(-1).resolve(a.reply())
 assert.equal(await sent,true);assert.equal(a.display.value,'object');assert.equal(a.name.value,'')
 assert.equal(a.state.value.mesh,null);assert.deepEqual(a.objectSelection.value,emptySelection())
 for(const change of ['tamper','ABA']){
  const x=runtime(t);assert.ok(x.openObjectDelete());const q=x.requests.at(-1),s=x.objectDeleteSession.value
  q.resolve(x.proof(q));await x.flush();const pending=x.confirmObjectDelete({scope:s,proof:x.objectDeleteProof.value,sequence:q.body.sequence})
  if(change==='ABA'){const before=x.workspace.value;x.workspace.value='model';x.workspace.value=before}
  const result=x.reply();if(change==='tamper')result.objectSelection={active:null,selected:['Camera','Survivor']}
  x.requests.at(-1).resolve(result)
  assert.equal(await pending,false);assert.match(x.status.value,/需核验/);assert.equal(x.accepted.length,0)
 }
})


test('CORE14 actual App opt-in opens a separate native proof and requires explicit Fake User choice, not ordinary confirm',async t=>{
 const a=runtime(t,{preserve:true})
 assert.equal(a.press('KeyX'),true);assert.equal(a.objectDeleteOpen.value,true)
 const q=a.requests[0],scope=a.objectDeleteSession.value
 assert.equal(scope.material,'Exact Material')
 assert.equal(q.url,'/api/preflight-material-preserve-delete')
 assert.deepEqual(q.body,{object,revision:7,sequence:1,selection:{mode:'OBJECT',selected:[object]}})
 assert.equal(await a.confirmObjectDelete({scope,proof:null,sequence:1,choice:logic.objectDeletePreservePolicy}),false)
 assert.equal(a.requests.length,1)
 q.resolve(a.proof(q));await a.flush()
 const proof=a.objectDeleteProof.value
 assert.ok(proof);assert.equal(proof.material.name,'Exact Material')
 assert.equal(Object.isFrozen(proof.material),true)
 for(const choice of [undefined,true,false,'ALLOW_NATIVE_ORPHAN'])assert.equal(await a.confirmObjectDelete({scope,proof,sequence:1,choice}),false)
 assert.equal(a.requests.length,1)
 assert.equal(await a.edit('delete_mesh_object_preserve_material',{},object),false)
 const sent=a.confirmObjectDelete({scope,proof,sequence:1,choice:logic.objectDeletePreservePolicy})
 assert.equal(a.requests.length,2);assert.equal(a.objectDeleteOpen.value,false)
 assert.deepEqual(a.requests[1].body,{op:'delete_mesh_object_preserve_material',revision:7,object,
  data:{mode:'OBJECT',selected:[object],confirm:true,material:'Exact Material',materialDisposition:'PRESERVE_FAKE_USER',sequence:1,proof:proof.proof}})
 assert.equal(await a.confirmObjectDelete({scope,proof,sequence:1,choice:logic.objectDeletePreservePolicy}),false)
 a.requests[1].resolve(a.reply());assert.equal(await sent,true)
 assert.deepEqual(a.objectSelection.value,emptySelection());assert.equal(a.name.value,'Survivor')
 assert.equal(a.accepted.length,1);assert.equal(a.accepted[0].fit,false)
})
test('CORE14 actual App disabled/unsupported capability and failed native origin preflight cannot fall back to ordinary deletion',async t=>{
 const off=runtime(t,{preserve:false,materialBearing:true})
 assert.equal(off.press('KeyX'),true);assert.equal(off.requests[0].url,'/api/preflight-object-delete')
 off.requests[0].reject(Error('首版拒绝带材质槽'));await off.flush()
 assert.equal(off.objectDeleteProof.value,null)
 assert.equal(await off.confirmObjectDelete({scope:off.objectDeleteSession.value,proof:null,sequence:1}),false)
 assert.equal(off.requests.length,1)
 const bad=runtime(t,{preserve:true,unsupported:true})
 assert.equal(bad.press('KeyX'),true);assert.equal(bad.objectDeleteOpen.value,false)
 assert.equal(bad.requests.length,0)
 const refused=runtime(t,{preserve:true})
 assert.ok(refused.openObjectDelete());const q=refused.requests[0]
 q.reject(Error('材质存在原生库来源弱引用，暂不允许删除'));await refused.flush()
 assert.match(refused.objectDeleteStage.value,/库来源弱引用/)
 assert.equal(refused.objectDeleteProof.value,null)
 assert.equal(await refused.confirmObjectDelete({scope:refused.objectDeleteSession.value,proof:null,sequence:1,choice:logic.objectDeletePreservePolicy}),false)
 assert.equal(refused.requests.length,1) // never issue ordinary preflight fallback or edit
})
test('CORE14 actual App cancellation retires exact one-shot token; late proof/new-modal ABA never triggers a write',async t=>{
 const a=runtime(t,{preserve:true})
 assert.ok(a.openObjectDelete());const old=a.requests[0],oldScope=a.objectDeleteSession.value
 a.closeObjectDelete();assert.equal(a.requests.length,1)
 assert.ok(a.openObjectDelete());const current=a.requests[1],scope=a.objectDeleteSession.value
 old.resolve(a.proof(old));await a.flush()
 assert.equal(a.requests[2].url,'/api/cancel-material-preserve-delete')
 assert.deepEqual(a.requests[2].body,{object,revision:7,sequence:old.body.sequence,proof:a.proof(old).proof})
 a.requests[2].resolve({cancelled:false})
 current.resolve(a.proof(current));await a.flush()
 const proof=a.objectDeleteProof.value;assert.ok(proof);assert.equal(a.objectDeleteSession.value,scope)
 assert.equal(await a.confirmObjectDelete({scope:oldScope,proof:a.proof(old),sequence:old.body.sequence,choice:logic.objectDeletePreservePolicy}),false)
 a.closeObjectDelete()
 assert.equal(a.requests[3].url,'/api/cancel-material-preserve-delete')
 assert.deepEqual(a.requests[3].body,{object,revision:7,sequence:current.body.sequence,proof:proof.proof})
 a.requests[3].resolve({cancelled:true})
 assert.equal(a.requests.filter(r=>r.url==='/api/edit').length,0)
 for(const flag of ['objectContextRequest','wirePreviewOwner','deleteLoopBusy','collapseOpen','similarMenuRequest','splitNonplanarOpen','workspace','objectSelection']){
  assert.ok(a.openObjectDelete());const q=a.requests.at(-1)
  q.resolve(a.proof(q));await a.flush();const before=a[flag].value
  a[flag].value=flag==='wirePreviewOwner'?'extrude-vertex':flag==='workspace'?'model':flag==='objectSelection'?{active:'Survivor',selected:['Survivor']}:true
  a[flag].value=before
  assert.equal(a.objectDeleteOpen.value,false,flag)
  const cancellation=a.requests.at(-1);assert.equal(cancellation.url,'/api/cancel-material-preserve-delete',flag)
  cancellation.resolve({cancelled:true})
 }
 assert.equal(a.requests.filter(r=>r.url==='/api/edit').length,0)
})
test('CORE14 actual App wrong native material/token/policy receipts and late write ABA fail closed',async t=>{
 for(const change of ['name','fake','owners','policy','token']){
  const a=runtime(t,{preserve:true});assert.ok(a.openObjectDelete());const q=a.requests[0],p=a.proof(q)
  if(change==='name')p.material.name='Other'
  if(change==='fake')p.material.fakeUser=true
  if(change==='owners')p.material.realUsers=2
  if(change==='policy')p.material.disposition='ALLOW_NATIVE_ORPHAN'
  if(change==='token')p.proof='wrong'
  q.resolve(p);await a.flush();assert.equal(a.objectDeleteProof.value,null);assert.match(a.objectDeleteStage.value,/不一致/)
 }
 for(const change of ['fake','name','extra','ABA']){
  const a=runtime(t,{preserve:true});assert.ok(a.openObjectDelete());const q=a.requests[0],scope=a.objectDeleteSession.value
  q.resolve(a.proof(q));await a.flush();const request=a.confirmObjectDelete({scope,proof:a.objectDeleteProof.value,sequence:1,choice:logic.objectDeletePreservePolicy})
  const reply=a.reply()
  if(change==='fake')reply.objectDeletion.material.fakeUser=false
  if(change==='name')reply.objectDeletion.material.name='Other'
  if(change==='extra')reply.objectDeletion.material.extra=true
  if(change==='ABA'){const before=a.workspace.value;a.workspace.value='model';a.workspace.value=before}
  a.requests.at(-1).resolve(reply);assert.equal(await request,false);assert.equal(a.accepted.length,0);assert.match(a.status.value,/需核验/)
 }
})
