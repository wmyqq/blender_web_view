import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-41/spin-wire-ui.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const script=parse(app).descriptor.scriptSetup.content,ast=babelParse(script,{sourceType:'module'}).program.body
test('actual App Spin modal: full-selection and competing tools, cancel/stale no write, exactly once revision POST',async t=>{
 const names=['desc','edit','spinWireOpen','spinWireReceiptGeneration','spinWireLiveState','spinWireEligible','openSpinWire','closeSpinWire','applySpinWire']
 const body=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
 n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='spinWireEligible'||script.slice(n.start,n.end).includes('spinWireReceiptGeneration++')))
 const mesh={name:'Wire',count:[3,2,0],spinWireBlock:null,vertices:[[2,0,-1],[2,0,0],[3,0,1]],edges:[[0,1],[1,2]],faces:[]}
 const {ref,computed,watch,shallowRef}=Vue,state=ref({revision:6,mesh}),calls=[],accepts=[],verified=[]
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,validSpinWireReceipt:(...args)=>{verified.push(args);return logic.validSpinWireReceipt(...args)},ref,computed,watch,shallowRef,state,mesh:computed(()=>state.value.mesh),mode:ref('e'),sel:ref([1,0]),name:ref(mesh.name),
 vertexGroupDocumentEpoch:ref(2),workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),
 extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),
 proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),
 meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeModalPresent:()=>false,vp:{isCircleSelecting:()=>false,isLassoSelecting:()=>false},
 numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),readOnlyObject:ref(null),modelLocked:ref(false),
 objectPicked:ref(true),objectSelection:ref({active:mesh.name,selected:[mesh.name]}),display:ref('edit'),err:ref(''),status:ref(''),meshPickHistory:ref([]),auth:'fixture',
 api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},accept(...v){accepts.push(v)}}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=names.filter(n=>n!=='spinWireReceiptGeneration').concat(['spinWireSession','spinWireDraft'])
 const a={...args,...effect.run(()=>new Function(...Object.keys(args),body.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))}
 for(const flag of ['individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','outsetOpen','vertexBevelOpen','gridFillOpen','knifeScope','proportionalSession','regionPending','pendingFrame']){
  const prev=a[flag].value;a[flag].value=true;assert.equal(a.openSpinWire(),false);a[flag].value=prev
  assert.ok(a.openSpinWire());a[flag].value=true;assert.equal(a.spinWireOpen.value,false);a[flag].value=prev
 }
 assert.ok(a.openSpinWire());a.closeSpinWire();assert.equal(calls.length,0)
 assert.ok(a.openSpinWire());const stale=a.spinWireSession.value
 a.sel.value=[0];a.sel.value=[1,0];assert.equal(a.spinWireOpen.value,false)
 assert.ok(a.openSpinWire());a.spinWireDraft.value=logic.spinWireDefaults()
 await a.applySpinWire({scope:stale,draft:a.spinWireDraft.value});assert.equal(calls.length,0)
 const captured={scope:a.spinWireSession.value,draft:a.spinWireDraft.value}
 const pending=a.applySpinWire(captured);await a.applySpinWire(captured)
 assert.equal(calls.length,1);assert.deepEqual(calls[0].wire,{op:'spin_wire',revision:6,object:'Wire',data:{mode:'e',ids:[0,1],axis:'Z',center:[0,0,0],angle:90,steps:4,flipNormals:false}})
 calls[0].resolve({revision:7,mesh});await pending
 assert.equal(accepts.length,0);assert.match(a.err.value,/不要重复提交/);assert.equal(verified.length,1)
 for(const flag of ['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','outsetOpen','objectSelection']){
  assert.ok(a.openSpinWire());const pending=a.applySpinWire({scope:a.spinWireSession.value,draft:a.spinWireDraft.value})
  const old=a[flag].value;a[flag].value=flag==='objectSelection'?{active:mesh.name,selected:[mesh.name,'other']}:true;a[flag].value=old
  calls.at(-1).resolve({revision:7,mesh});await pending
  assert.equal(verified.length,1,'stale ABA must not reach receipt verifier '+flag);assert.equal(accepts.length,0)
 }
})
test('actual Vue dialog has typed knobs, explicit no UV/preview and native confirm guard; F3 and edge menu route',async()=>{
 assert.match(app,/add\('spin-wire'.*openSpinWire/)
 assert.match(app,/if\(op==='spin_wire'\)\{[\s\S]{0,1200}validSpinWireReceipt/)
 const dlg=await readFile(new URL('../../../src/modules/mesh-41/SpinWireDialog.vue',import.meta.url),'utf8')
 const {descriptor,errors}=parse(dlg);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'spin-wire'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'SpinWireDialog.vue',id:'spin-wire',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 assert.match(dlg,/新表面仍需另行展开 UV/);assert.match(dlg,/:disabled="!valid"/)
})
