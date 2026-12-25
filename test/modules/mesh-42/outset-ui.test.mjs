import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-42/outset-ui.mjs'
import {parseVueApp,runAppExtraction} from '../core-12/app-extraction.mjs'
const native=JSON.parse(await readFile(new URL('native-fixture.json',import.meta.url),'utf8'))
const mesh=native.source,ids=[4],live={enabled:true,object:mesh.name,mode:'f',ids,mesh,revision:6,epoch:3,workspace:'layout'}
const scope=logic.outsetEligibility(live),draft={thickness:'.2',even:true,selectOuter:true}
test('Only center quad in native certified complete patch, bounded positive thickness',()=>{
 assert.ok(scope);assert.deepEqual(logic.outsetDefaults(scope),{thickness:'0.2',even:true,selectOuter:false})
 const scaled={...scope,maxThickness:2,eps:.025}
 assert.ok(logic.outsetParameters(scaled,logic.outsetDefaults(scaled)))
 assert.deepEqual(logic.outsetCommand(scope,live,draft),{op:'outset_faces',object:mesh.name,data:native.data})
 for(const p of [{enabled:false},{mode:'e'},{ids:[0]},{ids:[4,5]},{revision:7},{epoch:4},{workspace:'model'},{mesh:{...mesh,outsetBlock:undefined}}])
   assert.equal(logic.outsetCommand(scope,{...live,...p},draft),null)
 for(const p of [{thickness:''},{thickness:'Infinity'},{thickness:'1'},{thickness:'-1'},{thickness:'0'},{thickness:'0.00000001'},{even:'true'},{selectOuter:1}])
   assert.equal(logic.outsetParameters(scope,{...draft,...p}),null)
})
test('Actual Blender receipt, original points retained, true neighbor ring and selected faces; tampered receipts fail',()=>{
 assert.ok(logic.validOutsetReceipt(native.reply,scope,native.data))
 for(const corrupt of [r=>r.revision++,r=>r.outset.thickness=0,r=>r.outset.even=false,r=>r.selected.reverse(),
  r=>r.outset.edges[0]=0,r=>r.outset.vertices[0]=0,r=>r.mesh.vertices[r.outset.vertices[0]][0]=.6,r=>r.mesh.vertices[0][1]+=1,
  r=>delete r.outset.faces,r=>r.mesh.edges[r.outset.edges[0]].push(99),r=>r.outset.ringFaces=[],r=>r.mesh.faces[r.outset.ringFaces[0]][1]=r.mesh.faces[r.outset.ringFaces[0]][0]]){
   const r=structuredClone(native.reply);corrupt(r);assert.equal(logic.validOutsetReceipt(r,scope,native.data),false)
 }
})
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue'),{parse,compileTemplate}=require('@vue/compiler-sfc')
const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),parsed=parseVueApp(app,'App.vue'),script=parsed.source,ast=parsed.body
function harness(t){
 const names=['desc','edit','outsetOpen','outsetGeneration','outsetLiveState','outsetEligible','openOutset','closeOutset','applyOutset']
 const picked=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
   n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&/outsetEligible|outsetGeneration\+\+/.test(script.slice(n.start,n.end)))
 const {ref,shallowRef,computed,watch,effectScope}=Vue,mode=ref('f'),state=shallowRef({revision:6,mesh}),calls=[],accepts=[],flags={}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef,computed,watch,state,mode,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),sel:ref(ids),workspace:ref('layout'),
  vertexGroupDocumentEpoch:ref(3),canTopologyPreview:ref(true),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),
  bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),
  degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),tool:ref('select'),objectSelection:ref({selected:[mesh.name]}),
  pendingFrame:ref(null),meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),
  knifeModalPresent:()=>!!flags.modal,vp:{isCircleSelecting:()=>!!flags.circle,isLassoSelecting:()=>!!flags.lasso,hasGrab:()=>!!flags.grab},numericTransform:ref(null),
  previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),
  status:ref(''),err:ref(''),meshPickHistory:ref([]),auth:'test',
  api(url,opt){return new Promise(resolve=>calls.push({url,wire:JSON.parse(opt.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 const owner=effectScope();t.after(()=>owner.stop())
 const extraction={app:parsed,nodes:picked,code:picked.map(n=>script.slice(n.start,n.end)).join('\n')}
 const expose=['outsetOpen','outsetSession','outsetDraft','outsetEligible','openOutset','closeOutset','applyOutset']
 const instance=owner.run(()=>runAppExtraction(extraction,args,expose,{
  auditNames:['outsetLiveState','outsetEligible','openOutset','closeOutset','applyOutset']}))
 return {...args,...instance,calls,accepts,flags}
}
test('Actual App guards modal/context, cancel/no write, sticky stale scope; valid confirmation sends one exact edit',async t=>{
 const h=harness(t)
 for(const key of ['gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','knifeScope','proportionalSession','regionPending','insetActive','extrudeActive']){
  h[key].value=true;assert.equal(h.openOutset(),false);h[key].value=false
  assert.ok(h.openOutset());h[key].value=true;assert.equal(h.outsetOpen.value,false);h[key].value=false
 }
 for(const key of ['modal','circle','lasso','grab']){h.flags[key]=true;assert.equal(h.openOutset(),false);h.flags[key]=false}
 h.tool.value='move';assert.equal(h.openOutset(),false);h.tool.value='select'
 assert.ok(h.openOutset());const stale=h.outsetSession.value;h.closeOutset()
 assert.ok(h.openOutset());h.outsetDraft.value=draft;await h.applyOutset({scope:stale,draft});assert.equal(h.calls.length,0)
 h.workspace.value='model';h.workspace.value='layout';assert.equal(h.outsetOpen.value,false)
 assert.ok(h.openOutset());h.outsetDraft.value=draft
 const captured={scope:h.outsetSession.value,draft},pending=h.applyOutset(captured)
 await h.applyOutset(captured);assert.equal(h.calls.length,1)
 assert.equal(h.calls[0].url,'/api/edit')
 assert.deepEqual(h.calls[0].wire,{op:'outset_faces',object:mesh.name,revision:6,data:native.data})
 h.calls[0].resolve(native.reply);await pending
 assert.deepEqual(h.accepts,[{mode:'f',ids:native.reply.selected}])
})
test('Actual App does not trust stale ABA or altered native receipt; modal is explicitly confirm-only',async t=>{
 for(const corrupt of [h=>{h.sel.value=[0];h.sel.value=ids},h=>{h.workspace.value='model';h.workspace.value='layout'},h=>{h.objectPicked.value=false;h.objectPicked.value=true},
  ...['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen'].map(k=>h=>{h[k].value=true;h[k].value=false}), (h,r)=>r.outset.edges[0]=0]){
  const h=harness(t);assert.ok(h.openOutset());h.outsetDraft.value=draft
  const pending=h.applyOutset({scope:h.outsetSession.value,draft}),reply=structuredClone(native.reply)
  corrupt(h,reply);h.calls[0].resolve(reply);await pending
  assert.equal(h.mode.value,'f');assert.equal(h.accepts.length,0);assert.match(h.err.value,/不要重复提交/)
 }
 const comp=await readFile(new URL('../../../src/modules/mesh-42/OutsetDialog.vue',import.meta.url),'utf8')
 assert.match(app,/add\('outset'.*openOutset/)
 assert.match(app,/if\(outsetOpen.value\|\|globalThis.document.*outset-dialog/)
 assert.match(comp,/type="submit" :disabled="!valid"/)
 assert.doesNotMatch(comp,/\bfetch\(|\bapi\(/)
 assert.deepEqual(compileTemplate({source:parse(comp).descriptor.template.content,filename:'OutsetDialog.vue',id:'outset'}).errors,[])
})
