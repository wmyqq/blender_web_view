import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appOrRefGuard} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/mesh-30/checker-selection.mjs'

const mesh={name:'Checker Strip',vertices:Array.from({length:14},(_,i)=>[i%7,i>=7?1:0,0]),
 edges:[...Array.from({length:6},(_,i)=>[i,i+1]),...Array.from({length:6},(_,i)=>[i+7,i+8]),
  ...Array.from({length:7},(_,i)=>[i,i+7])],
 faces:Array.from({length:6},(_,i)=>[i,i+1,i+8,i+7]),hidden:{v:[],e:[],f:[]}}
const v=[1,2,3,4,5,6,0],six=[1,2,3,4,5,0]
const live={enabled:true,mode:'v',mesh,object:mesh.name,revision:0,epoch:1,workspace:'layout',active:0,ids:v}
const draft=logic.checkerDefaults(),scope=logic.checkerEligibility(live).scope
const request=logic.checkerRequest(scope,scope,draft)
const result={object:mesh.name,revision:0,mode:'v',ids:[1,3,5],seed:0,active:null,skip:1,nth:1,offset:0}
test('checker accepts each single-domain open chain with a real active click and strict independent spacing',()=>{
 assert.deepEqual(scope,{mode:'v',object:mesh.name,revision:0,epoch:1,workspace:'layout',active:0,ids:v})
 assert.ok(logic.checkerEligibility({...live,mode:'e',ids:six}).scope)
 assert.ok(logic.checkerEligibility({...live,mode:'f',ids:six}).scope)
 assert.ok(logic.checkerEligibility({...live,active:3}).scope)
 assert.deepEqual(request,{object:mesh.name,revision:0,selection:{mode:'v',ids:v,active:0,skip:1,nth:1,offset:0}})
 assert.deepEqual(logic.checkerParams({skip:'64',nth:'+64',offset:'-128'}),{skip:64,nth:64,offset:-128})
 for(const bad of [{skip:'0'},{skip:'65'},{skip:'1e1'},{nth:'2.5'},{nth:''},{offset:'129'},{offset:'-129'},{offset:5},{offset:'NaN'}])
  assert.equal(logic.checkerParams({...draft,...bad}),null)
 for(const bad of [{ids:[0,2,4]},{ids:[0,1,0]},{ids:[0]},{active:null},{active:9},{mode:'object'}, {enabled:false},
  {mesh:{...mesh,edges:[...mesh.edges,[0,6]]}},{mesh:{...mesh,edges:[...mesh.edges,[0,2]]}},
  {mesh:{...mesh,hidden:{e:[0]}}},{mesh:{...mesh,hidden:{v:[0]}}},
  {mesh:{...mesh,faces:[...mesh.faces,[1,8,2]]},mode:'f',ids:six}])
  assert.equal(logic.checkerEligibility({...live,...bad}).scope,null)
})
test('checker rejects stale/wrong/unselected/duplicate/non-increasing native receipts and accepts empty selection',()=>{
 assert.equal(logic.validCheckerReply(result,request),true)
 assert.equal(logic.validCheckerReply({...result,ids:[]},request),true)
 for(const bad of [{object:'wrong'},{revision:1},{mode:'e'},{ids:[0,2,4,7]},{ids:[1,1,3]},
  {ids:[1,5,3]},{ids:[1,'3',5]},{seed:1},{nth:2},{offset:1},{skip:2},{active:3},{ids:[0,2,4],active:null}])
   assert.equal(logic.validCheckerReply({...result,...bad},request),false)
 for(const bad of [{revision:1},{mode:'f'},{ids:[...v].reverse()},{epoch:2},{workspace:'model'},{active:1}])
   assert.equal(logic.checkerRequest(scope,{...scope,...bad},draft),null)
})

const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const appUrl=new URL('../../../src/App.vue',import.meta.url)
const appText=await readFile(appUrl,'utf8')
const appScript=parse(appText).descriptor.scriptSetup.content,ast=babelParse(appScript,{sourceType:'module'}).program.body
function app(t){
 const names=['checkerOpen','checkerEpoch','checkerLiveState','checkerEligible','openCheckerSelection','closeCheckerSelection','applyCheckerSelection']
 const code=ast.filter(node=>names.includes(node.id?.name)||node.declarations?.some(d=>names.includes(d.id?.name))||
   node.expression?.callee?.name==='watch'&&/checkerEligible|checkerEpoch\+\+/.test(appScript.slice(node.start,node.end)))
   .map(node=>appScript.slice(node.start,node.end)).join('\n')
 const {ref,shallowRef,watch,computed}=Vue,calls=[],state=ref({revision:0,mesh}),flags={grab:false,modal:false}
 const meshPickHistory=ref([...v]),sel=ref([...v])
 const params={...logic,ref,shallowRef,watch,computed,state,sel,mesh:computed(()=>state.value.mesh),
   name:ref(mesh.name),vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),mode:ref('v'),display:ref('edit'),tool:ref('select'),
   canTopologyPreview:ref(true),online:ref(true),busy:ref(false),previewing:ref(false),inCamera:ref(false),
   meshPickHistory,activeMeshElement:computed(()=>meshPickHistory.value.at(-1)??null),
   localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),
   duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
   gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),
   meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),auth:'token',err:ref(''),status:ref(''),
   labels:{v:'点',e:'边',f:'面'},knifeModalPresent:()=>flags.modal,vp:{hasGrab:()=>flags.grab},
   api(url,opts){return new Promise((resolve,reject)=>calls.push({url,opts,resolve,reject}))}}
 const effect=Vue.effectScope()
 t.after(()=>effect.stop())
 const actual=effect.run(()=>new Function(...Object.keys(params),code+'\nreturn {'+
   'openCheckerSelection,applyCheckerSelection,closeCheckerSelection,checkerEligible,checkerOpen,checkerDraft,checkerSession,checkerPending}'+
   '\n')(...Object.values(params)))
 return {...params,...actual,calls,flags}
}
const captured=a=>({scope:a.checkerSession.value,draft:a.checkerDraft.value})
test('actual App F3 action opens native modal, blocks unsupported edits, never invents activity, sends once',async t=>{
 const a=app(t)
 assert.match(appText,/add\('select-nth-mesh','间隔取消选择',\['Checker Deselect'/)
 assert.match(appText,/<CheckerSelectionDialog :open="checkerOpen"/)
 appOrRefGuard(parseVueApp(appText),'keyboard',['individualExtrudeOpen', 'individualInsetOpen', 'checkerOpen', 'shrinkFattenOpen', 'triangulateDialog'],{beforeCall:'openOperatorSearch'})
 a.flags.modal=true;assert.equal(a.openCheckerSelection(),false);a.flags.modal=false
 a.flags.grab=true;assert.equal(a.openCheckerSelection(),false);a.flags.grab=false
 assert.equal(a.openCheckerSelection(),true)
 a.checkerDraft.value={...draft,skip:'0'}
 await a.applyCheckerSelection(captured(a));assert.equal(a.calls.length,0)
 a.checkerDraft.value=draft
 const c=captured(a),pending=a.applyCheckerSelection(c)
 await a.applyCheckerSelection(c)
 assert.equal(a.calls.length,1)
 assert.equal(a.calls[0].url,'/api/select-checker')
 assert.equal(a.calls[0].opts.headers['X-Modeler-Token'],'token')
 assert.deepEqual(JSON.parse(a.calls[0].opts.body),request)
 assert.equal(a.regionPending.value,true)
 a.calls[0].resolve(result)
 await pending
 assert.deepEqual(a.sel.value,[1,3,5])
 assert.deepEqual(a.meshPickHistory.value,[])
 assert.match(a.status.value,/未写入存档/)
 assert.equal(a.regionPending.value,false)
 assert.equal(a.state.value.revision,0)
})
test('actual App cancels on camera/workspace/selection changes and rejects stale ABA, malformed receipts or failure',async t=>{
 for(const change of [
  a=>{a.workspace.value='model';a.workspace.value='layout'},
  a=>{a.sel.value=[0];a.sel.value=[...v]},
  a=>{a.state.value={...a.state.value,revision:1};a.state.value={...a.state.value,revision:0}},
  a=>{a.meshPickHistory.value=[3];a.meshPickHistory.value=[...v]},
  a=>{a.inCamera.value=true;a.inCamera.value=false},
  a=>{a.bisectOpen.value=true;a.bisectOpen.value=false},a=>{a.sphereOpen.value=true;a.sphereOpen.value=false},
  a=>{a.shrinkFattenOpen.value=true;a.shrinkFattenOpen.value=false},
  a=>{a.individualInsetOpen.value=true;a.individualInsetOpen.value=false},
  a=>{a.individualExtrudeOpen.value=true;a.individualExtrudeOpen.value=false},
  a=>{a.opSearchOpen.value=true;a.opSearchOpen.value=false}
 ]){
  const a=app(t)
  assert.ok(a.openCheckerSelection());change(a);assert.equal(a.checkerOpen.value,false)
  assert.ok(a.openCheckerSelection())
  const pending=a.applyCheckerSelection(captured(a))
  change(a);a.calls[0].resolve(result);await pending
  assert.deepEqual(a.sel.value,v);assert.equal(a.err.value,'');assert.equal(a.regionPending.value,false)
 }
 const invalid=app(t);assert.ok(invalid.openCheckerSelection())
 let p=invalid.applyCheckerSelection(captured(invalid))
 invalid.calls[0].resolve({...result,ids:[99]});await p
 assert.deepEqual(invalid.sel.value,v);assert.match(invalid.err.value,/无法验证/)
 const failure=app(t);assert.ok(failure.openCheckerSelection())
 p=failure.applyCheckerSelection(captured(failure));failure.calls[0].reject(new Error('版本已变'));await p
 assert.deepEqual(failure.sel.value,v);assert.match(failure.err.value,/版本已变/)
 const kept=app(t);assert.ok(kept.openCheckerSelection())
 kept.checkerDraft.value={...draft,offset:'1'}
 p=kept.applyCheckerSelection(captured(kept))
 kept.calls[0].resolve({...result,ids:[0,2,4,6],offset:1,active:0});await p
 assert.deepEqual(kept.sel.value,[0,2,4,6]);assert.equal(kept.activeMeshElement.value,0)
})
test('actual dialog Vue SFC compiles with native parameters and read-only scope text',async()=>{
 const file='CheckerSelectionDialog.vue',text=await readFile(new URL('../../../src/modules/mesh-30/'+file,import.meta.url),'utf8')
 const {descriptor,errors}=parse(text);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'checker-selection'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'checker-selection',
  compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 for(const label of ['取消数 Deselected','保留数 Selected','偏移 Offset','Checker Deselect','不改变几何或写入 .blend'])
   assert.ok(text.includes(label),label)
 assert.match(text,/:disabled="!valid"/)
})
