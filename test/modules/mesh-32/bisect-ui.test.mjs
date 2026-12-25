import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-32/bisect-ui.mjs'
const native=JSON.parse(await readFile(new URL('native-fixture.json',import.meta.url),'utf8'))
const mesh=native.source,ids=[5,4,3,2,1,0],live={enabled:true,object:mesh.name,mode:'f',ids,mesh,revision:6,epoch:3,workspace:'layout'}
const scope=logic.bisectEligibility(live),draft={axis:'X',offset:'.25',keep:'NEGATIVE',fill:true}
test('Only full closed-source face selection and strict interior axis gap can write',()=>{
 assert.ok(scope);assert.deepEqual(logic.bisectDefaults(scope),{axis:'X',offset:'0',keep:'BOTH',fill:false})
 assert.deepEqual(logic.bisectCommand(scope,live,draft),{op:'bisect_mesh',object:mesh.name,data:native.data})
 for(const p of [{enabled:false},{mode:'e'},{ids:[0]},{ids:[0,1,2,3,4,4]},{revision:7},{epoch:4},{workspace:'model'},{mesh:{...mesh,bisectBlock:undefined}}])
   assert.equal(logic.bisectCommand(scope,{...live,...p},draft),null)
 for(const p of [{offset:''},{offset:'Infinity'},{offset:'1'},{offset:'-1'},{offset:'1.1'},{offset:'0.999999'},{axis:'A'},{keep:'BOTH'},{fill:1}])
   assert.equal(logic.bisectParameters(scope,{...draft,...p}),null)
})
test('Actual Blender receipt, true edge selection, original retained and native cut vertices; tampered receipts fail',()=>{
 assert.ok(logic.validBisectReceipt(native.reply,scope,native.data))
 for(const corrupt of [r=>r.revision++,r=>r.bisect.offset=0,r=>r.bisect.keep='BOTH',r=>r.selected.reverse(),
  r=>r.bisect.edges[0]=0,r=>r.bisect.vertices[0]=0,r=>r.mesh.vertices[r.bisect.vertices[0]][0]=.6,r=>r.mesh.vertices[0][1]+=1,
  r=>r.bisect.capFaces=[],r=>r.mesh.faces[r.bisect.capFaces[0]][1]=r.mesh.faces[r.bisect.capFaces[0]][0]]){
   const r=structuredClone(native.reply);corrupt(r);assert.equal(logic.validBisectReceipt(r,scope,native.data),false)
 }
})
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue'),{parse,babelParse,compileTemplate}=require('@vue/compiler-sfc')
const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),script=parse(app).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
function harness(t){
 const names=['desc','edit','bisectOpen','bisectGeneration','bisectLiveState','bisectEligible','openBisect','closeBisect','applyBisect']
 const picked=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
   n.type==='ExpressionStatement'&&n.expression?.callee?.name==='watch'&&/bisectEligible|bisectGeneration\+\+/.test(script.slice(n.start,n.end)))
 const {ref,shallowRef,computed,watch,effectScope}=Vue,mode=ref('f'),state=shallowRef({revision:6,mesh}),calls=[],accepts=[],flags={}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef,computed,watch,state,mode,mesh:computed(()=>state.value.mesh),name:ref(mesh.name),sel:ref(ids),workspace:ref('layout'),
  vertexGroupDocumentEpoch:ref(3),canTopologyPreview:ref(true),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),tool:ref('select'),pendingFrame:ref(null),meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),
  knifeModalPresent:()=>!!flags.modal,vp:{isCircleSelecting:()=>!!flags.circle,isLassoSelecting:()=>!!flags.lasso},numericTransform:ref(null),
  previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),
  status:ref(''),err:ref(''),meshPickHistory:ref([]),auth:'test',
  api(url,opt){return new Promise(resolve=>calls.push({url,wire:JSON.parse(opt.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 const owner=effectScope();t.after(()=>owner.stop())
 const instance=owner.run(()=>new Function(...Object.keys(args),picked.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {bisectOpen,bisectSession,bisectDraft,bisectEligible,openBisect,closeBisect,applyBisect}')(...Object.values(args)))
 return {...args,...instance,calls,accepts,flags}
}
test('Actual App guards modal/context, cancel/no write, sticky stale scope; valid confirmation sends one exact edit',async t=>{
 const h=harness(t)
 for(const key of ['gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','knifeScope','proportionalSession','regionPending','insetActive','extrudeActive']){
  h[key].value=true;assert.equal(h.openBisect(),false);h[key].value=false
  assert.ok(h.openBisect());h[key].value=true;assert.equal(h.bisectOpen.value,false);h[key].value=false
 }
 for(const key of ['modal','circle','lasso']){h.flags[key]=true;assert.equal(h.openBisect(),false);h.flags[key]=false}
 assert.ok(h.openBisect());const stale=h.bisectSession.value;h.closeBisect()
 assert.ok(h.openBisect());h.bisectDraft.value=draft;await h.applyBisect({scope:stale,draft});assert.equal(h.calls.length,0)
 h.workspace.value='model';h.workspace.value='layout';assert.equal(h.bisectOpen.value,false)
 assert.ok(h.openBisect());h.bisectDraft.value=draft
 const captured={scope:h.bisectSession.value,draft},pending=h.applyBisect(captured)
 await h.applyBisect(captured);assert.equal(h.calls.length,1)
 assert.equal(h.calls[0].url,'/api/edit')
 assert.deepEqual(h.calls[0].wire,{op:'bisect_mesh',object:mesh.name,revision:6,data:native.data})
 h.calls[0].resolve(native.reply);await pending
 assert.deepEqual(h.accepts,[{mode:'e',ids:native.reply.selected}])
})
test('Actual App does not trust stale ABA or altered native receipt; modal is explicitly confirm-only',async t=>{
 for(const corrupt of [h=>{h.sel.value=[0];h.sel.value=ids},h=>{h.workspace.value='model';h.workspace.value='layout'},h=>{h.checkerOpen.value=true;h.checkerOpen.value=false},h=>{h.shrinkFattenOpen.value=true;h.shrinkFattenOpen.value=false},h=>{h.sphereOpen.value=true;h.sphereOpen.value=false},(h,r)=>r.bisect.edges[0]=0]){
  const h=harness(t);assert.ok(h.openBisect());h.bisectDraft.value=draft
  const pending=h.applyBisect({scope:h.bisectSession.value,draft}),reply=structuredClone(native.reply)
  corrupt(h,reply);h.calls[0].resolve(reply);await pending
  assert.equal(h.mode.value,'f');assert.equal(h.accepts.length,0);assert.match(h.err.value,/不要重复提交/)
 }
 const comp=await readFile(new URL('../../../src/modules/mesh-32/BisectDialog.vue',import.meta.url),'utf8')
 assert.match(app,/add\('bisect'.*openBisect/)
 assert.match(app,/if\(bisectOpen.value\|\|stackPairOpen/)
 assert.match(comp,/type="submit" :disabled="!valid"/)
 assert.doesNotMatch(comp,/\bfetch\(|\bapi\(/)
 assert.deepEqual(compileTemplate({source:parse(comp).descriptor.template.content,filename:'BisectDialog.vue',id:'bisect'}).errors,[])
})
