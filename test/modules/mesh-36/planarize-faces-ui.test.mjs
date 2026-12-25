import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-36/planarize-faces-ui.mjs'
import {parseVueApp,runAppExtraction} from '../core-12/app-extraction.mjs'
import {preserveUvPickHistory} from '../../../src/modules/uv-03/uv-create.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue')
const root=new URL('../../../',import.meta.url)
const app=await readFile(new URL('src/App.vue',root),'utf8'),parsed=parseVueApp(app,'App.vue'),script=parsed.source,ast=parsed.body
const m={name:'Warped',count:[4,4,1],vertices:[[-1,-1,0],[1,-1,0],[1,1,.4],[-1,1,0]],
 edges:[[0,1],[1,2],[2,3],[0,3]],faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]},modifierInfo:[],planarizeFacesBlock:null}
const live={enabled:true,mesh:m,mode:'f',ids:[0],object:m.name,workspace:'layout',revision:6,epoch:2}
// Fixed output independently observed in Linux Blender 4.3.2.
const vertices=[[-.9901961,-.9901961,-.0980392],[.9901961,-1.0098039,.0980392],
 [1.0098039,1.0098039,.3019608],[-1.0098039,.9901961,.0980392]]
const reply={revision:7,mesh:{...m,vertices,planarizeFacesBlock:'面已平面化'},
 selected:[0],planarizeFaces:{ids:[0],movedCount:4,deviationBefore:.09901475574417216,deviationAfter:1.3249983332741522e-8}}
test('Only single original warped face with valid backend capability can create native request',()=>{
 const r=logic.planarizeFacesCommand(live)
 assert.ok(r.scope);assert.deepEqual(r.data,{mode:'f',ids:[0]});assert.equal(r.op,'planarize_faces')
 for(const mod of [{enabled:false},{mode:'e'},{ids:[]},{ids:[0,0]},{object:'Other'},{revision:null},{epoch:NaN},
  {mesh:{...m,planarizeFacesBlock:undefined}},{mesh:{...m,planarizeFacesBlock:'面已平面化'}},
  {mesh:{...m,vertices}},{mesh:{...m,faces:[null]}},{mesh:{...m,hidden:{v:[0],e:[],f:[]}}},
  {mesh:{...m,modifierInfo:[{}]}}])assert.equal(logic.planarizeFacesCommand({...live,...mod}),null)
})
test('Actual Blender planar archive receipt verified; tampered geometry, indices, deviation or revision rejected',()=>{
 const r=logic.planarizeFacesCommand(live),validate=reply=>logic.validPlanarizeFacesReceipt(reply,r.scope,r.data)
 assert.equal(validate(reply),true)
 for(const alter of [r=>r.revision++,r=>r.selected=[],r=>r.mesh.count[2]++,r=>r.mesh.faces[0].reverse(),
  r=>r.mesh.vertices[0][2]+=.05,r=>r.planarizeFaces.movedCount=3,r=>r.planarizeFaces.deviationBefore=.5,
  r=>r.planarizeFaces.deviationAfter=.003,r=>r.mesh.hidden.f=[0],r=>delete r.planarizeFaces]){
  const broken=structuredClone(reply);alter(broken);assert.equal(validate(broken),false)
 }
})
function runtime(t){
 const names=['desc','edit','planarizeFacesReceiptGeneration','planarizeFacesLiveState','planarizeFacesEligible','makeFacesPlanar']
 const nodes=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&script.slice(n.start,n.end).includes('planarizeFacesReceiptGeneration++'))
 const ref=Vue.ref,state=ref({revision:6,mesh:m}),calls=[],accepts=[],flags={}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,computed:Vue.computed,watch:Vue.watch,state,mesh:Vue.computed(()=>state.value.mesh),
  mode:ref('f'),sel:ref([0]),name:ref(m.name),vertexGroupDocumentEpoch:ref(2),workspace:ref('layout'),
  canTopologyPreview:ref(true),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),
  shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),tool:ref('select'),
  objectSelection:ref({selected:[m.name]}),
  knifeModalPresent:()=>!!flags.modal,numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(false),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
  meshPickHistory:ref([0]),preserveUvPickHistory,auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,selected){accepts.push(selected);state.value=r}}
 args.vp={isCircleSelecting:()=>!!flags.circle,isLassoSelecting:()=>!!flags.lasso,hasGrab:()=>!!flags.grab}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const extraction={app:parsed,nodes,code:nodes.map(n=>script.slice(n.start,n.end)).join('\n')}
 const api=effect.run(()=>runAppExtraction(extraction,args,['makeFacesPlanar','planarizeFacesEligible'],{
  auditNames:['planarizeFacesLiveState','planarizeFacesEligible','makeFacesPlanar']}))
 return {...args,...api,calls,accepts,flags}
}
test('Actual App F3/menu immediate single write; busy, input and no-op disabled',async t=>{
 const a=runtime(t)
 for(const name of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame','previewing','inCamera']){
  const old=a[name].value;a[name].value=true;assert.equal(a.makeFacesPlanar(),false);a[name].value=old
 }
 for(const flag of ['circle','lasso','modal','grab']){a.flags[flag]=true;assert.equal(a.makeFacesPlanar(),false);a.flags[flag]=false}
 a.sel.value=[];assert.equal(a.makeFacesPlanar(),false);a.sel.value=[0]
 assert.equal(a.calls.length,0)
 const writing=a.makeFacesPlanar()
 assert.equal(a.makeFacesPlanar(),false)
 assert.equal(a.calls.length,1)
 assert.deepEqual(a.calls[0].wire,{op:'planarize_faces',object:'Warped',revision:6,data:{mode:'f',ids:[0]}})
 a.calls[0].resolve(reply);assert.equal(await writing,true)
 assert.deepEqual(a.accepts,[[0]]);assert.equal(a.makeFacesPlanar(),false)
 assert.match(app,/add\('planarize-faces'.*makeFacesPlanar/)
 assert.match(app,/\['face','面',\[[^\]]*'planarize-faces'/)
})
test('Actual App rejects stale selection/workspace ABA and malformed native receipt',async t=>{
 for(const kind of ['selection','workspace','receipt','object','checker','inset','shrink','bisect','sphere','normals','split','loose','degenerate','solidify','spin','outset']){
  const a=runtime(t),writing=a.makeFacesPlanar(),bad=structuredClone(reply)
  if(kind==='selection'){a.sel.value=[];a.sel.value=[0]}
  if(kind==='workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  if(kind==='object'){a.objectPicked.value=false;a.objectPicked.value=true}
  const competitor={checker:'checkerOpen',inset:'individualInsetOpen',shrink:'shrinkFattenOpen',bisect:'bisectOpen',sphere:'sphereOpen',normals:'extrudeNormalsOpen',split:'splitNonplanarOpen',loose:'deleteLooseOpen',degenerate:'degenerateDissolveOpen',solidify:'solidifyFacesOpen',spin:'spinWireOpen',outset:'outsetOpen'}[kind]
  if(competitor){a[competitor].value=true;a[competitor].value=false}
  if(kind==='receipt')bad.planarizeFaces.deviationAfter=.5
  a.calls[0].resolve(bad);assert.equal(await writing,false);assert.equal(a.accepts.length,0)
  assert.match(a.err.value,/不要重复提交/)
 }
})
