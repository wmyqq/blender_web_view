import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-38/delete-loose-ui.mjs'
const witness=JSON.parse(await readFile(new URL('./delete-loose-native-fixture.json',import.meta.url),'utf8'))
const mesh=witness.source,all=Array.from({length:mesh.count[0]},(_,i)=>i).reverse()
const state={enabled:true,mode:'v',ids:all,mesh,object:mesh.name,epoch:2,revision:6,workspace:'layout'}
const scope=logic.deleteLooseEligibility(state).scope,draft=logic.deleteLooseDefaults(scope)
test('exact explicit scope, all three native flags, default preserves isolated faces and partial wires',()=>{
 assert.ok(scope);assert.deepEqual(draft,{vertices:true,edges:true,faces:false})
 assert.deepEqual(logic.deleteLoosePlan(scope,draft).removed.vertices,[9,10,11])
 assert.deepEqual(logic.deleteLoosePlan(scope,{...draft,faces:true}).removed.vertices,[6,7,8,9,10,11])
 assert.equal(logic.deleteLooseEligibility({...state,ids:[9]}).scope,null)
 const onlyPoint=logic.deleteLooseEligibility({...state,ids:[11]}).scope
 assert.deepEqual(logic.deleteLoosePlan(onlyPoint,draft).removed,{vertices:[11],edges:[],faces:[]})
 assert.match(logic.deleteLoosePlan(onlyPoint,{vertices:false,edges:true,faces:false}).reason,/没有/)
 const edge=mesh.edges.findIndex(e=>e.includes(9)&&e.includes(10)),edgeScope=logic.deleteLooseEligibility({...state,mode:'e',ids:[edge]}).scope
 assert.deepEqual(logic.deleteLoosePlan(edgeScope,draft).removed.vertices,[9,10])
 const faceScope=logic.deleteLooseEligibility({...state,mode:'f',ids:[2]}).scope
 assert.ok(faceScope);assert.match(logic.deleteLoosePlan(faceScope,draft).reason,/没有/)
 assert.deepEqual(logic.deleteLoosePlan(faceScope,{vertices:false,edges:false,faces:true}).removed.vertices,[6,7,8])
 for(const bad of [{enabled:false},{epoch:3},{revision:7},{ids:[1,1]},{ids:[99]},{workspace:'other'},{mesh:{...mesh,deleteLooseBlock:undefined}},{mesh:{...mesh,hidden:{v:[0],e:[],f:[]}}}]){
  assert.equal(logic.deleteLooseCommand(scope,{...state,...bad},draft),null)
 }
 assert.equal(logic.deleteLoosePlan(scope,{...draft,faces:'true'}).removed,null)
 assert.equal(logic.deleteLoosePlan(scope,{vertices:false,edges:false,faces:false}).removed,null)
})
test('actual native default and opt-in receipt survive indices reordering and reject phantom deletions',()=>{
 for(const name of ['default','faces']){
  const r=witness[name],d={...draft,faces:name==='faces'},data=logic.deleteLooseCommand(scope,state,d).data
  assert.equal(logic.validDeleteLooseReceipt(r,scope,data),true)
  for(const corrupt of [
   x=>x.revision--,x=>x.selected=[0],x=>x.deleteLoose.sourceIds.pop(),x=>x.deleteLoose.removed.vertices[0]=0,
   x=>x.deleteLoose.before[0]++,x=>x.deleteLoose.after[2]++,x=>x.mesh.vertices[0][0]+=2,
   x=>x.mesh.faces[0].reverse(),x=>x.mesh.hidden.v=[0],x=>x.mesh.count[2]++,
   x=>delete x.deleteLoose.survivors,x=>x.deleteLoose.survivors.vertices[0]=x.deleteLoose.removed.vertices[0]
  ]){const bad=structuredClone(r);corrupt(bad);assert.equal(logic.validDeleteLooseReceipt(bad,scope,data),false)}
 }
})

const emptySource={...mesh,name:'All loose',vertices:[[0,0,0],[0,0,0],[1,0,0]],edges:[[1,2]],faces:[],count:[3,1,0]}
const emptyState={...state,mesh:emptySource,object:emptySource.name,ids:[0,1,2]}
const emptyReply={revision:7,mesh:{...emptySource,vertices:[],edges:[],faces:[],count:[0,0,0]},
 selected:[],deleteLoose:{mode:'v',sourceIds:[0,1,2],before:[3,1,0],after:[0,0,0],
 removed:{vertices:[0,1,2],edges:[0],faces:[]},survivors:{vertices:[],edges:[],faces:[]}}}
test('Native boundary face using shared corners and external wires can be deleted, while coincident unselected IDs survive',()=>{
 const m={...mesh,vertices:[[0,0,0],[1,0,0],[0,1,0],[-1,0,0],[0,-1,0],[1,1,0],[0,1,0]],
  edges:[[0,1],[1,2],[2,0],[0,3],[3,4],[4,0],[1,5]],faces:[[0,1,2],[0,3,4]],count:[7,7,2]}
 const live={...state,mesh:m,ids:[0],mode:'f'},s=logic.deleteLooseEligibility(live).scope
 const flags={vertices:false,edges:false,faces:true}
 assert.deepEqual(logic.deleteLoosePlan(s,flags).removed,{vertices:[2],edges:[0,1,2],faces:[0]})
 const data=logic.deleteLooseCommand(s,live,flags).data
 const after={...m,vertices:[m.vertices[0],m.vertices[1],...m.vertices.slice(3)],
  edges:[[0,2],[2,3],[3,0],[1,4]],faces:[[0,2,3]],count:[6,4,1]}
 const r={revision:7,mesh:after,selected:[],deleteLoose:{mode:'f',sourceIds:[0],
  before:[7,7,2],after:[6,4,1],removed:logic.deleteLoosePlan(s,flags).removed,
  survivors:{vertices:[0,1,3,4,5,6],edges:[3,4,5,6],faces:[1]}}}
 assert.equal(logic.validDeleteLooseReceipt(r,s,data),true)
 const forged=structuredClone(r);forged.deleteLoose.survivors.vertices[5]=2
 assert.equal(logic.validDeleteLooseReceipt(forged,s,data),false,'same-coordinate deleted vertex is not a valid surviving ID')
})
test('Complete empty-mesh receipt is valid, not an object deletion',()=>{
 const s=logic.deleteLooseEligibility(emptyState).scope
 assert.deepEqual(logic.deleteLoosePlan(s,draft).removed,emptyReply.deleteLoose.removed)
 const data=logic.deleteLooseCommand(s,emptyState,draft).data
 assert.equal(logic.validDeleteLooseReceipt(emptyReply,s,data),true)
 const wrong=structuredClone(emptyReply);wrong.mesh.name='Other'
 assert.equal(logic.validDeleteLooseReceipt(wrong,s,data),false)
 assert.equal(logic.deleteLooseEligibility({...emptyState,mesh:emptyReply.mesh,ids:[]}).scope,null)
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),script=parse(source).descriptor.scriptSetup.content,ast=babelParse(script,{sourceType:'module'}).program.body
function app(t,sourceMesh=mesh,sourceIds=all){
 const names=['desc','edit','deleteLooseOpen','deleteLooseReceiptGeneration','deleteLooseLiveState','deleteLooseEligible','openDeleteLoose','closeDeleteLoose','applyDeleteLoose']
 const chosen=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='deleteLooseEligible'||script.slice(n.start,n.end).includes('deleteLooseReceiptGeneration++')))
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision:6,mesh:sourceMesh}),mode=ref('v'),flags={circle:false,lasso:false,modal:false}
 const args={vertexCreaseOpen:ref(false),objectDeleteOpen:ref(false),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
  mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref(sourceIds.slice()),name:ref(sourceMesh.name),vertexGroupDocumentEpoch:ref(2),
  workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),knifeModalPresent:()=>flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),objectSelection:ref({active:sourceMesh.name,selected:[sourceMesh.name]}),display:ref('edit'),err:ref(''),status:ref(''),meshPickHistory:ref([]),auth:'test',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=[...names.filter(n=>n!=='deleteLooseReceiptGeneration'),'deleteLooseSession','deleteLooseDraft']
 return {...args,...effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args))),calls,accepts,flags}
}
test('actual App blocks conflicting modes, stale selection and cancel; F3 opens explicit parameter dialog',async t=>{
 const a=app(t)
 for(const k of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame']){
  const p=a[k].value;a[k].value=true;assert.equal(a.openDeleteLoose(),false);a[k].value=p
  assert.ok(a.openDeleteLoose());a[k].value=true;assert.equal(a.deleteLooseOpen.value,false);a[k].value=p
 }
 assert.ok(a.openDeleteLoose());a.closeDeleteLoose();assert.equal(a.calls.length,0)
 assert.ok(a.openDeleteLoose());const old=a.deleteLooseSession.value;a.workspace.value='other';a.workspace.value='layout';assert.equal(a.deleteLooseOpen.value,false)
 assert.ok(a.openDeleteLoose());await a.applyDeleteLoose({scope:old,draft:a.deleteLooseDraft.value});assert.equal(a.calls.length,0)
 assert.match(source,/add\('delete-loose'.*openDeleteLoose/);assert.match(source,/<DeleteLooseDialog v-model:open="deleteLooseOpen"/)
})
test('actual App posts exactly once and accepts native receipt with clear selection, rejects stale/corrupt responses',async t=>{
 for(const kind of ['default','faces','corrupt','ABA','split-ABA','degenerate-ABA','solidify-ABA','outset-ABA','checker-ABA','object-ABA','tool-ABA']){
  const a=app(t);assert.ok(a.openDeleteLoose());a.deleteLooseDraft.value={...draft,faces:kind==='faces'}
  const cap={scope:a.deleteLooseSession.value,draft:a.deleteLooseDraft.value}
  const writing=a.applyDeleteLoose(cap);await a.applyDeleteLoose(cap)
  assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].wire,{op:'delete_loose',revision:6,object:mesh.name,data:{mode:'v',ids:[...all].sort((a,b)=>a-b),...cap.draft}})
  const r=structuredClone(witness[kind==='faces'?'faces':'default'])
  if(kind==='corrupt')r.selected=[0]
  if(kind==='ABA'){a.sel.value=[11];a.sel.value=all.slice()}
  if(kind==='object-ABA'){a.objectSelection.value={active:mesh.name,selected:[mesh.name,'other']};a.objectSelection.value={active:mesh.name,selected:[mesh.name]}}
  if(kind==='tool-ABA'){a.tool.value='move';a.tool.value='select'}
  if(kind==='split-ABA'){a.splitNonplanarOpen.value=true;a.splitNonplanarOpen.value=false}
  if(kind==='degenerate-ABA'){a.degenerateDissolveOpen.value=true;a.degenerateDissolveOpen.value=false}
  if(kind==='solidify-ABA'){a.solidifyFacesOpen.value=true;a.solidifyFacesOpen.value=false}
  if(kind==='outset-ABA'){a.outsetOpen.value=true;a.outsetOpen.value=false}
  if(kind==='checker-ABA'){a.checkerOpen.value=true;a.checkerOpen.value=false}
  a.calls[0].resolve(r);await writing
  if(kind==='default'||kind==='faces')assert.deepEqual(a.accepts,[{mode:'v',ids:[]}])
  else{assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
test('actual Vue form has opt-in face warning, checkbox defaults and disabled invalid confirm',async()=>{
 const text=await readFile(new URL('src/modules/mesh-38/DeleteLooseDialog.vue',root),'utf8')
 const d=parse(text).descriptor
 const compiled=compileScript(d,{id:'mesh38'}),template=compileTemplate({source:d.template.content,filename:'DeleteLooseDialog.vue',id:'mesh38',compilerOptions:{bindingMetadata:compiled.bindings}})
 assert.deepEqual(template.errors,[]);assert.match(d.template.content,/默认关闭/);assert.match(d.template.content,/role="alert"/);assert.match(d.template.content,/:disabled="!valid"/)
})

test('Actual App clears selection after an accepted empty mesh receipt',async t=>{
 const a=app(t,emptySource,[0,1,2])
 assert.ok(a.openDeleteLoose());a.closeDeleteLoose();assert.equal(a.calls.length,0)
 assert.ok(a.openDeleteLoose())
 const writing=a.applyDeleteLoose({scope:a.deleteLooseSession.value,draft:a.deleteLooseDraft.value})
 assert.equal(a.calls.length,1)
 a.calls[0].resolve(emptyReply);assert.equal(await writing,true)
 assert.deepEqual(a.accepts,[{mode:'v',ids:[]}]);assert.deepEqual(a.state.value.mesh.count,[0,0,0])
})
