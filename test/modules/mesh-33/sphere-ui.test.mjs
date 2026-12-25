import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-33/to-sphere.mjs'
import {preserveUvPickHistory} from '../../../src/modules/uv-03/uv-create.mjs'
const mesh={name:'Diamond',vertices:[[2,0,0],[0,1,0],[-2,0,0],[0,-1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],
 faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]},matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],modifiers:[]}
const live={enabled:true,mesh,object:mesh.name,revision:4,epoch:3,workspace:'layout',mode:'v',ids:[3,1,0,2],pivot:'MEDIAN_POINT',cursor:null}
const scope=logic.sphereScope(live),draft={factor:'.5'},command=logic.sphereCommand(scope,live,draft)
const vertices=[[1.75,0,0],[0,1.25,0],[-1.75,0,0],[0,-1.25,0]]
const reply={revision:5,mesh:{...mesh,vertices},selected:live.ids,toSphere:{ids:live.ids,factor:.5,pivot:'MEDIAN_POINT',center:[0,0,0],vertices}}
test('strict convex full mesh and factor; explicit median or scene cursor world projection',()=>{
 assert.ok(scope);assert.deepEqual(command,{op:'to_sphere',object:mesh.name,data:{mode:'v',ids:live.ids,factor:.5,pivot:'MEDIAN_POINT',cursor:null}})
 assert.deepEqual(logic.sphereScope({...live,pivot:'CURSOR',cursor:[.25,0,0]}).center,[.25,0,0])
 for(const invalid of ['0','-1','2','NaN','Infinity','1e0','',0])assert.equal(logic.sphereCommand(scope,live,{factor:invalid}),null)
 for(const invalid of [{mode:'f'},{enabled:false},{ids:[0,1,2]},{ids:[0,1,2,2]},{pivot:'CURSOR',cursor:[3,0,0]},
  {mesh:{...mesh,vertices:[[2,0,0],[0,1,0],[.2,.2,0],[0,-1,0]]}},{mesh:{...mesh,hidden:{v:[0]}}},
  {mesh:{...mesh,modifiers:['MIRROR']}},{mesh:{...mesh,matrix:[-1,0,0,0,...mesh.matrix.slice(4)]}}])
   assert.equal(logic.sphereScope({...live,...invalid}),null)
 for(const stale of [{revision:5},{epoch:4},{workspace:'model'},{ids:[0,1,2,3]}])assert.equal(logic.sphereCommand(scope,{...live,...stale},draft),null)
})
test('only native coordinate proof that retains topology and valid source identity accepted',()=>{
 assert.equal(logic.validSphereReceipt(reply,scope,command.data),true)
 for(const corrupt of [
  x=>x.revision--,x=>x.selected=[0,1],x=>x.toSphere.factor=1,x=>x.toSphere.center=[1,0,0],x=>x.toSphere.pivot='CURSOR',
  x=>x.mesh.edges.reverse(),x=>x.mesh.faces[0].reverse(),x=>x.mesh.hidden.v=[1],x=>x.toSphere.vertices[0][0]=9,x=>x.mesh.name='Wrong'
 ]){const r=structuredClone(reply);corrupt(r);assert.equal(logic.validSphereReceipt(r,scope,command.data),false)}
})
const require=createRequire(new URL('../../../package.json',import.meta.url)),Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const txt=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),script=parse(txt).descriptor.scriptSetup.content
function app(t,real=false){
 const names=['sphereOpen','sphereReceiptEpoch','sphereLive','sphereEligible','openSphere','closeSphere','applySphere']
 if(real)names.push('desc','edit')
 const picked=babelParse(script,{sourceType:'module'}).program.body.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&/sphereEligible|sphereReceiptEpoch\+\+/.test(script.slice(n.start,n.end)))
 const {ref,shallowRef,computed,watch}=Vue,flag={grab:false,modal:false},calls=[],accepts=[]
 const state=ref({revision:4,mesh})
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef,computed,watch,mesh:computed(()=>state.value.mesh),state,name:ref(mesh.name),mode:ref('v'),
  sel:ref([...live.ids]),workspace:ref('layout'),vertexGroupDocumentEpoch:ref(3),pivotMode:ref('MEDIAN_POINT'),cursorWorld:ref(null),
  canTopologyPreview:ref(true),localTarget:ref(null),proportionalOn:ref(false),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  knifeScope:ref(null),proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),
  pendingFrame:ref(null),meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),tool:ref('select'),display:ref('edit'),
  previewing:ref(false),inCamera:ref(false),objectSelection:ref({selected:[mesh.name]}),objectPicked:ref(true),modelLocked:ref(false),
  vp:{hasGrab:()=>flag.grab},knifeModalPresent:()=>flag.modal,edit(...params){calls.push(params)}}
 if(real){
  delete args.edit
  Object.assign(args,{...{preserveUvPickHistory},numericTransform:ref(null),online:ref(true),busy:ref(false),readOnlyObject:ref(null),
    err:ref(''),status:ref(''),meshPickHistory:ref([3,1,0,2]),auth:'fixture',
    api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
    accept(r,fit,ids){accepts.push({mode:args.mode.value,ids});state.value=r}})
 }
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const fn=new Function(...Object.keys(args),picked.map(n=>script.slice(n.start,n.end)).join('\n')+
  '\nreturn {sphereOpen,sphereSession,sphereDraft,openSphere,applySphere,closeSphere,sphereEligible}')
 return {...args,...effect.run(()=>fn(...Object.values(args))),calls,flag,accepts}
}
test('actual App dialog scope/stale cancellation and one native edit',t=>{
 const a=app(t)
 assert.match(txt,/add\('to-sphere','球形化',\['To Sphere'/)
 assert.match(txt,/e.code==='KeyS'&&e.shiftKey&&e.altKey/)
 for(const modal of ['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','gridFillOpen','vertexBevelOpen','individualExtrudeOpen']){
  a[modal].value=true;assert.equal(a.openSphere(),false);a[modal].value=false
  assert.ok(a.openSphere());a[modal].value=true;assert.equal(a.sphereOpen.value,false);a[modal].value=false
 }
 a.flag.grab=true;assert.equal(a.openSphere(),false);a.flag.grab=false
 assert.ok(a.openSphere());a.workspace.value='model';a.workspace.value='layout';assert.equal(a.sphereOpen.value,false)
 assert.ok(a.openSphere());a.pivotMode.value='CURSOR';a.pivotMode.value='MEDIAN_POINT';assert.equal(a.sphereOpen.value,false)
 assert.ok(a.openSphere());a.sphereDraft.value={factor:'0'}
 a.applySphere({scope:a.sphereSession.value,draft:a.sphereDraft.value})
 assert.equal(a.calls.length,0)
 a.sphereDraft.value=draft
 const captured={scope:a.sphereSession.value,draft:a.sphereDraft.value}
 a.applySphere(captured);a.applySphere(captured)
 assert.equal(a.calls.length,1)
 assert.deepEqual(a.calls[0].slice(0,3),['to_sphere',command.data,mesh.name])
})
test('actual native dialog Vue SFC and factor validation compile',async()=>{
 const file='ToSphereDialog.vue',src=await readFile(new URL('../../../src/modules/mesh-33/'+file,import.meta.url),'utf8')
 const {descriptor,errors}=parse(src);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'to-sphere'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'to-sphere',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 assert.match(src,/0 无变化，不写存档/);assert.match(src,/:disabled="!valid"/)
})

test('Actual App native to-sphere POST preserves pick order and rejects modal, selection, pivot and workspace ABA and tampered receipts',async t=>{
 for(const stale of [null,'selection','workspace','pivot','sphere-competitor','other-competitor','object','receipt']){
  const a=app(t,true);assert.ok(a.openSphere());a.sphereDraft.value=draft
  const captured={scope:a.sphereSession.value,draft},pending=a.applySphere(captured)
  await a.applySphere(captured);assert.equal(a.calls.length,1)
  assert.equal(a.calls[0].url,'/api/edit');assert.deepEqual(a.calls[0].wire,{op:'to_sphere',revision:4,object:mesh.name,data:command.data})
  const response=structuredClone(reply)
  if(stale==='selection'){a.sel.value=[0];a.sel.value=[...live.ids]}
  if(stale==='workspace'){a.workspace.value='model';a.workspace.value='layout'}
  if(stale==='pivot'){a.pivotMode.value='CURSOR';a.pivotMode.value='MEDIAN_POINT'}
  if(stale==='sphere-competitor'){a.bisectOpen.value=true;a.bisectOpen.value=false}
  if(stale==='other-competitor'){a.checkerOpen.value=true;a.checkerOpen.value=false}
  if(stale==='object'){a.objectPicked.value=false;a.objectPicked.value=true}
  if(stale==='receipt')response.toSphere.factor=1
  a.calls[0].resolve(response);const accepted=await pending
  if(stale){assert.equal(accepted,false);assert.deepEqual(a.accepts,[]);assert.match(a.err.value,/不要重复提交/)}
  else{assert.equal(accepted,true);assert.deepEqual(a.accepts,[{mode:'v',ids:live.ids}]);assert.deepEqual(a.meshPickHistory.value,[3,1,0,2])}
 }
})

test('Actual keyboard dispatch: Shift+Alt+S owns native sphere; Alt+S retains shrink, focus/modal/repeat own input first',()=>{
 const begin=script.indexOf('function keyboard(e){')
 const after=script.indexOf("  if(e.ctrlKey||e.metaKey||e.altKey)return",begin)
 assert.ok(begin>=0&&after>begin&&script.slice(begin,after).includes("e.code==='KeyS'&&e.shiftKey&&e.altKey"))
 const code=script.slice(begin,after)+'\n}\nreturn keyboard'
 const flags={focus:'viewport'},calls=[],ref=Vue.ref
 const canvas={matches:x=>x==='canvas',closest:()=>null}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,ref(false)]))
 args.beautifyEntry=null // no active Beautify handoff in legacy keyboard fixture
 Object.assign(args,{tool:ref('select'),display:ref('edit'),mode:ref('v'),mesh:ref({...mesh,shrinkFattenBlock:null}),host:ref({querySelector:()=>canvas}),
  pointerAddMenu:ref(null),getKeyboardContext:()=>({region:'viewport',focus:flags.focus}),blendOpenKey:()=>false,blendSaveKey:()=>null,
  globalThis:{document:{querySelector:()=>null}},openSphere:()=>{calls.push('sphere');return true},
  openShrinkFatten:()=>{calls.push('shrink');return true},vp:{isLassoSelecting:()=>false,isCircleSelecting:()=>false,grabKey:()=>false}})
 const keyboard=new Function(...Object.keys(args),code)(...Object.values(args))
 const press=(extra={})=>{const e={code:'KeyS',key:'S',ctrlKey:false,shiftKey:true,altKey:true,metaKey:false,target:canvas,
  preventDefault(){this.defaultPrevented=true},...extra};keyboard(e);return e}
 assert.equal(press().defaultPrevented,true);assert.equal(press({shiftKey:false}).defaultPrevented,true)
 assert.deepEqual(calls,['sphere','shrink'])
 for(const key of ['metaKey','ctrlKey','isComposing','repeat'])press({[key]:true})
 flags.focus='text';press();flags.focus='viewport'
 for(const modal of ['sphereOpen','bisectOpen','checkerOpen','individualInsetOpen','shrinkFattenOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){args[modal].value=true;press();args[modal].value=false}
 args.display.value='object';press();args.display.value='edit'
 assert.deepEqual(calls,['sphere','shrink'])
})
