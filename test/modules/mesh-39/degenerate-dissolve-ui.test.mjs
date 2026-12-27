import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-39/degenerate-dissolve-ui.mjs'
import {parseVueApp,runAppExtraction} from '../core-12/app-extraction.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue')
const {parse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),parsed=parseVueApp(source,'App.vue'),script=parsed.source,ast=parsed.body
const m={name:'Edge',count:[8,8,2],vertices:[[-3,-1,0],[-2.92,-1,0],[-1,1,0],[-3,1,0],[1,-1,0],[3,-1,0],[3,1,0],[1,1,0]],
 edges:[[0,3],[0,1],[1,2],[2,3],[4,7],[4,5],[5,6],[6,7]],faces:[[0,1,2,3],[4,5,6,7]],modifierInfo:[],hidden:{v:[],e:[],f:[]},
 degenerateDissolveBlock:null,degenerateDissolveThreshold:{min:1e-6,max:50,default:.0001}}
const vnew=[[-2.96,-1,0],[-1,1,0],[-3,1,0],[1,-1,0],[3,-1,0],[3,1,0],[1,1,0]]
const ids=mode=>mode==='e'?[1]:[1,0]
const live=mode=>({enabled:true,mesh:m,mode,ids:ids(mode),object:m.name,workspace:'layout',revision:6,epoch:2})
const draft={threshold:'.09'}
const reply=mode=>({revision:7,mesh:{...m,count:[7,7,2],vertices:vnew,edges:[[0,2],[1,2],[3,6],[3,4],[4,5],[5,6],[0,1]],faces:[[0,1,2],[3,4,5,6]]},
 selected:mode==='v'?[0]:[],degenerateDissolve:{mode,sourceIds:[...ids(mode)].sort((a,b)=>a-b),threshold:.09,
 before:[8,8,2],after:[7,7,2],selected:mode==='v'?[0]:[],protected:{
 vertices:[[2,1],[3,2],[4,3],[5,4],[6,5],[7,6]],edges:[[3,1],[4,2],[5,3],[6,4],[7,5]],faces:[[1,1]]}}})
test('Selection is any valid raw edge selection or induced edge set, using native RNA threshold',()=>{
 for(const mode of ['v','e']){
  const l=live(mode),s=logic.degenerateDissolveEligibility(l).scope
  assert.ok(s);assert.deepEqual(logic.degenerateDissolveDefaults(s),{threshold:'0.0001'})
  assert.deepEqual(logic.degenerateDissolveCommand(s,l,draft).data,{mode,ids:ids(mode),threshold:.09})
  for(const v of ['','0','51','Infinity','NaN','0x99','1.2.3'])assert.equal(logic.degenerateDissolveCommand(s,l,{threshold:v}),null)
  assert.ok(logic.degenerateDissolveCommand(s,l,{threshold:'1e-6'}))
  assert.ok(logic.degenerateDissolveCommand(s,l,{threshold:'50'}))
  for(const mod of [{ids:[]},{mode:'f'},{workspace:'other'},{revision:7},{enabled:false},{mesh:{...m,degenerateDissolveBlock:'隐藏'}},
   {mesh:{...m,edges:[null,...m.edges.slice(1)]}}])assert.equal(logic.degenerateDissolveCommand(s,{...l,...mod},draft),null)
 }
 assert.ok(logic.degenerateDissolveEligibility({...live('e'),ids:[1,2,4]}).scope)
 assert.equal(logic.degenerateDissolveEligibility({...live('v'),ids:[0]}).scope,null)
})
test('Receipts verify protected original-source maps and true native selection without imposing a midpoint',()=>{
 for(const mode of ['v','e']){
  const l=live(mode),s=logic.degenerateDissolveEligibility(l).scope,data=logic.degenerateDissolveCommand(s,l,draft).data
  const valid=r=>logic.validDegenerateDissolveReceipt(r,s,data)
  assert.equal(valid(reply(mode)),true)
  const legalAffected=structuredClone(reply(mode));legalAffected.mesh.vertices[0][0]+=.01
  assert.equal(valid(legalAffected),true)
  for(const alter of [r=>r.revision++,r=>r.mesh.vertices[1][0]+=1,r=>r.mesh.faces[1].reverse(),
   r=>r.mesh.edges[1]=[3,4],r=>r.degenerateDissolve.threshold=.1,r=>r.degenerateDissolve.protected.faces=[],
   r=>r.degenerateDissolve.protected.vertices[0][0]=0,r=>r.selected=mode==='v'?[]:[0],
   r=>delete r.degenerateDissolve,r=>r.mesh.vertices.pop(),r=>r.mesh.edges[0]=null]){
   const fake=structuredClone(reply(mode));alter(fake);assert.equal(valid(fake),false)
  }
 }
})
test('Native long-edge collinear face dissolves into adjacent pentagon, not a predicted short-edge midpoint',()=>{
 const source={...m,count:[5,6,2],vertices:[[0,0,0],[1,.00001,0],[2,0,0],[0,-1,0],[2,-1,0]],
   edges:[[0,2],[0,1],[1,2],[2,4],[0,3],[3,4]],faces:[[0,1,2],[2,0,3,4]]}
 const l={...live('v'),mesh:source,ids:[0,1,2]},s=logic.degenerateDissolveEligibility(l).scope
 const data=logic.degenerateDissolveCommand(s,l,{threshold:'.05'}).data
 const result={revision:7,mesh:{...source,count:[5,5,1],vertices:[[0,0,0],[1,.000005,0],[2,0,0],[0,-1,0],[2,-1,0]],
   edges:[[0,1],[1,2],[2,4],[0,3],[3,4]],faces:[[2,1,0,3,4]]},selected:[0,1,2],
   degenerateDissolve:{mode:'v',sourceIds:[0,1,2],threshold:.05,before:[5,6,2],after:[5,5,1],selected:[0,1,2],
     protected:{vertices:[[3,3],[4,4]],edges:[[5,4]],faces:[]}}}
 assert.equal(logic.validDegenerateDissolveReceipt(result,s,data),true)
 const bad=structuredClone(result);bad.mesh.vertices[4][1]=0
 assert.equal(logic.validDegenerateDissolveReceipt(bad,s,data),false)
})
function app(t,mode){
 const names=['desc','edit','degenerateDissolveOpen','degenerateDissolveReceiptGeneration','degenerateDissolveLiveState','degenerateDissolveEligible',
  'openDegenerateDissolve','closeDegenerateDissolve','applyDegenerateDissolve']
 const selected=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='degenerateDissolveEligible'||script.slice(n.start,n.end).includes('degenerateDissolveReceiptGeneration++')))
 const ref=Vue.ref,state=ref({revision:6,mesh:m}),calls=[],accepts=[],flags={}
 const args={vertexCreaseOpen:ref(false),objectDeleteOpen:ref(false),...logic,ref,computed:Vue.computed,shallowRef:Vue.shallowRef,watch:Vue.watch,state,mesh:Vue.computed(()=>state.value.mesh),
  mode:ref(mode),sel:ref(ids(mode)),name:ref(m.name),vertexGroupDocumentEpoch:ref(2),workspace:ref('layout'),
  canTopologyPreview:ref(true),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),
  duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),
  bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),
  pendingFrame:ref(null),tool:ref('select'),objectSelection:ref({selected:[m.name]}),knifeModalPresent:()=>!!flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(false),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,selected){accepts.push(selected);state.value=r}}
 args.vp={isCircleSelecting:()=>!!flags.circle,isLassoSelecting:()=>!!flags.lasso,hasGrab:()=>!!flags.grab}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const extraction={app:parsed,nodes:selected,code:selected.map(n=>script.slice(n.start,n.end)).join('\n')}
 const expose=['openDegenerateDissolve','closeDegenerateDissolve','applyDegenerateDissolve','degenerateDissolveOpen','degenerateDissolveSession','degenerateDissolveDraft']
 const api=effect.run(()=>runAppExtraction(extraction,args,expose,{
  auditNames:['degenerateDissolveLiveState','degenerateDissolveEligible','openDegenerateDissolve','closeDegenerateDissolve','applyDegenerateDissolve']}))
 return {...args,...api,calls,accepts,flags,capture:()=>({scope:api.degenerateDissolveSession.value,draft:api.degenerateDissolveDraft.value})}
}
test('actual App dialog cancel/competing modal gates and true current write',async t=>{
 const a=app(t,'e')
 for(const n of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame','previewing','inCamera']){
  const old=a[n].value;a[n].value=true;assert.equal(a.openDegenerateDissolve(),false);a[n].value=old
  assert.ok(a.openDegenerateDissolve());a[n].value=true;assert.equal(a.degenerateDissolveOpen.value,false);a[n].value=old
 }
 for(const flag of ['circle','lasso','modal','grab']){a.flags[flag]=true;assert.equal(a.openDegenerateDissolve(),false);a.flags[flag]=false}
 assert.ok(a.openDegenerateDissolve());const old=a.capture();a.closeDegenerateDissolve();assert.ok(a.openDegenerateDissolve())
 await a.applyDegenerateDissolve(old);assert.equal(a.calls.length,0)
 a.degenerateDissolveDraft.value={threshold:'0'};await a.applyDegenerateDissolve(a.capture());assert.equal(a.calls.length,0)
 a.degenerateDissolveDraft.value=draft
 const captured=a.capture(),pending=a.applyDegenerateDissolve(captured)
 await a.applyDegenerateDissolve(captured);assert.equal(a.calls.length,1)
 assert.deepEqual(a.calls[0].wire,{op:'dissolve_degenerate',object:'Edge',revision:6,data:{mode:'e',ids:[1],threshold:.09}})
 a.calls[0].resolve(reply('e'));assert.equal(await pending,true);assert.deepEqual(a.accepts,[[]])
 assert.match(source,/add\('degenerate-dissolve'.*openDegenerateDissolve/)
 assert.match(source,/if\(degenerateDissolveOpen.value\|\|globalThis.document.*degenerate-dissolve-dialog/)
})
test('actual App stale in-flight ABA and malformed response never replace selection; vertex success selects native merged ID',async t=>{
 for(const kind of ['selection','workspace','receipt','object','inset','checker','shrink','bisect','sphere','normals','nonplanar','loose','solidify','outset','valid']){
  const a=app(t,'v');assert.ok(a.openDegenerateDissolve());a.degenerateDissolveDraft.value=draft
  const pending=a.applyDegenerateDissolve(a.capture()),r=reply('v')
  if(kind==='selection'){a.sel.value=[];a.sel.value=[1,0]}
  if(kind==='workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  if(kind==='object'){a.objectPicked.value=false;a.objectPicked.value=true}
  const competitor={inset:'individualInsetOpen',checker:'checkerOpen',shrink:'shrinkFattenOpen',bisect:'bisectOpen',sphere:'sphereOpen',
   normals:'extrudeNormalsOpen',nonplanar:'splitNonplanarOpen',loose:'deleteLooseOpen',solidify:'solidifyFacesOpen',outset:'outsetOpen'}[kind]
  if(competitor){a[competitor].value=true;a[competitor].value=false}
  if(kind==='receipt')r.degenerateDissolve.threshold=0
  a.calls[0].resolve(r);assert.equal(await pending,kind==='valid')
  if(kind==='valid')assert.deepEqual(a.accepts,[[0]])
  else{assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
test('dialog actual SFC, exact threshold numeric bounds and confirmed native request',async()=>{
 const s=await readFile(new URL('src/modules/mesh-39/DegenerateDissolveDialog.vue',root),'utf8')
 const {descriptor,errors}=parse(s);assert.deepEqual(errors,[])
 assert.match(descriptor.template.content,/session.min.*session.max/)
 assert.match(descriptor.template.content,/退化溶解阈值/)
 assert.match(descriptor.template.content,/:disabled="!open\|\|!!reason"/)
 const compiled=compileScript(descriptor,{id:'degenerate-dissolve'})
 assert.deepEqual(compileTemplate({id:'degenerate-dissolve',source:descriptor.template.content,
  filename:'DegenerateDissolveDialog.vue',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
})
