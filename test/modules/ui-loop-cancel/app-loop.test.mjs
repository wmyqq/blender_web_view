import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appRange,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
const {ref,shallowRef,computed,watch,effectScope}=createRequire(import.meta.url)('vue')
const text=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const app=parseVueApp(text,'App.vue'),code=app.source
const loop=appRange(app,code.indexOf('const loopSession='),code.indexOf('function configureLastAdd()'))
const picks=appRange(app,code.indexOf('const meshPickHistory='),code.indexOf('function choose(id,extend)'))
const nativeEdit=appDeclarations(app,['edit','desc'])
const nodes=[...loop.nodes,...picks.nodes,...nativeEdit.nodes].sort((a,b)=>a.start-b.start)
const extraction={app,nodes,code:nodes.map(n=>code.slice(n.start,n.end)).join('\n')}
const original={name:'Cube',editable:true,vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]}}
function runtime(t){
 const calls=[],accepted=[],flags={grab:false,popup:false}
 const state=shallowRef({revision:7,mesh:original}),canvas={focus(){calls.push(['focus'])}}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:shallowRef(null),objectIndividualSnapOwner:shallowRef(null),objectActiveSnapOwner:shallowRef(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),ref,shallowRef,computed,watch,state,mesh:computed(()=>state.value?.mesh),name:ref('Cube'),mode:ref('v'),display:ref('edit'),
  sel:ref([1,0]),tool:ref('select'),workspace:ref('model'),vertexGroupDocumentEpoch:ref(3),pendingFrame:ref(null),localTarget:ref(null),
  modelLocked:ref(false),numericTransform:ref(null),busy:ref(false),online:ref(true),previewing:ref(false),inCamera:ref(false),
  objectPicked:ref(true),readOnlyObject:ref(false),host:ref({querySelector:()=>canvas}),err:ref(''),status:ref(''),
  slip:ref(null),slipDigits:ref(''),slipInvalid:ref(false),loopCount:ref(1),
  vp:{hasGrab:()=>flags.grab},globalThis:{document:{querySelector:()=>flags.popup?{}:null}},auth:'fixture',
  inLocalView:()=>true,refresh:async()=>{calls.push(['refresh'])},
  api:(url,init)=>new Promise((resolve,reject)=>calls.push({url,request:JSON.parse(init.body),resolve,reject})),
  accept(reply,fit,selected){accepted.push({mode:args.mode.value,tool:args.tool.value,selected:[...selected],fit});state.value=reply;args.sel.value=selected}
 }
 args.writable=computed(()=>args.online.value&&!args.busy.value&&!args.previewing.value&&!args.inCamera.value&&args.objectPicked.value&&args.mesh.value.editable)
 const scope=effectScope();t.after(()=>scope.stop())
 const api=scope.run(()=>runAppExtraction(extraction,args,
  ['quickCut','cutAt','cancelCut','loopBlur','loopSession','slideCut','meshPickHistory'],{
  // edit() contains unrelated operations; only loopcut, generic edit success
  // and error branches execute here. All selected loop functions/watch audited.
  auditNames:['loopContext','clearLoopFeedback','releaseCut','quickCut','cutAt','cancelCut','loopBlur','slideCut','activeMeshElement','vertexPickOrder']
 }))
 api.meshPickHistory.value=[0,1]
 const snap=()=>[args.mode.value,[...args.sel.value],[...api.meshPickHistory.value],args.tool.value]
 const writes=()=>calls.filter(x=>x.url==='/api/edit')
 return {...args,...api,flags,calls,writes,accepted,snap}
}
test('actual App vertex/edge/face selections and direct pick order survive preview, explicit cancel, toggle and window blur',t=>{
 for(const [mode,ids,prior] of [['v',[1,0],'place'],['e',[2,0],'move'],['f',[0],'select']]){
  const a=runtime(t);a.mode.value=mode;a.sel.value=ids;a.meshPickHistory.value=[...ids].reverse();a.tool.value=prior
  const before=a.snap()
  for(const cancel of [()=>a.cancelCut(),()=>a.quickCut(),()=>a.loopBlur()]){
   assert.equal(a.quickCut(),true)
   assert.deepEqual(a.snap(),[...before.slice(0,3),'loop'])
   a.loopCount.value=3;a.slideCut(.6,'60',false)
   cancel()
   assert.deepEqual(a.snap(),before);assert.equal(a.loopSession.value,null);assert.equal(a.slip.value,null)
   assert.equal(a.slipDigits.value,'');assert.equal(a.slipInvalid.value,false);assert.equal(a.loopCount.value,1)
   assert.equal(a.writes().length,0);assert.equal(a.cutAt({i:0,factor:.5,anchor:0}),false)
  }
 }
})
test('actual App rejects invalid scope and concurrent gesture; stale ABA, mesh replacement and explicit tool change cannot submit',t=>{
 const a=runtime(t)
 a.display.value='object';assert.equal(a.quickCut(),false);assert.equal(a.display.value,'object');a.display.value='edit'
 for(const flag of ['busy','modelLocked','previewing','inCamera','numericTransform','pendingFrame']){
  const before=a[flag].value;a[flag].value=true;assert.equal(a.quickCut(),false,flag);a[flag].value=before
 }
 a.flags.grab=true;assert.equal(a.quickCut(),false);a.flags.grab=false
 a.flags.popup=true;assert.equal(a.quickCut(),false);a.flags.popup=false
 for(const [key,changed] of [['name','Other'],['workspace','layout'],['vertexGroupDocumentEpoch',4],['mode','e'],['sel',[0]],['state',{revision:7,mesh:{...original}}]]){
  a.tool.value='move';assert.ok(a.quickCut());const before=a[key].value
  a[key].value=changed;a[key].value=before
  assert.equal(a.loopSession.value,null,key);assert.equal(a.tool.value,'select');assert.equal(a.cutAt({i:0,factor:.5,anchor:0}),false)
 }
 assert.ok(a.quickCut());a.tool.value='place'
 assert.equal(a.tool.value,'place');assert.equal(a.loopSession.value,null);assert.equal(a.writes().length,0)
})
test('actual App failed native request restores original tool, selection and history, successful request alone accepts edge selection',async t=>{
 const a=runtime(t);a.tool.value='place';const before=a.snap()
 assert.ok(a.quickCut());const failed=a.cutAt({i:0,factor:.5,anchor:0})
 assert.deepEqual(a.snap(),before);assert.equal(a.cutAt({i:0,factor:.5,anchor:0}),false)
 assert.equal(a.writes().length,1)
 assert.deepEqual(a.writes()[0].request,{op:'loopcut',object:'Cube',revision:7,data:{mode:'e',ids:[0],factor:.5,anchor:0,cuts:1}})
 a.writes()[0].reject(Object.assign(new Error('native rejected'),{code:422}))
 assert.equal(await failed,undefined);assert.deepEqual(a.snap(),before);assert.equal(a.state.value.revision,7);assert.equal(a.accepted.length,0)
 assert.ok(a.quickCut());const successful=a.cutAt({i:0,factor:.5,anchor:0,cuts:2})
 assert.deepEqual(a.snap(),before)
 a.writes()[1].resolve({revision:8,mesh:{...original,edges:[...original.edges,[0,2],[1,3]]},selected:[4,5]})
 assert.equal(await successful,true);assert.deepEqual(a.accepted,[{mode:'e',tool:'select',selected:[4,5],fit:false}])
 assert.deepEqual(a.snap(),['e',[4,5],[],'select'])
})
const awaitableViewport=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8')
test('window blur and actual viewport right click/pointercancel use existing cancel path rather than a native write',()=>{
 assert.match(text,/window\.addEventListener\('blur',loopBlur\)/)
 assert.match(text,/window\.removeEventListener\('blur',loopBlur\)/)
 const vp=awaitableViewport
 assert.match(vp,/if\(e\.button===2&&tool==='loop'\)[\s\S]{0,200}finishLoop\(true\)/)
 assert.match(vp,/if\(tool==='loop'\)\{resetLoop\(\);handlers\.cancelCut\?\.\(\)\}/)
})
