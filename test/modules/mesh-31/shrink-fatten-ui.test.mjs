import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-31/shrink-fatten-ui.mjs'

const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8')
const script=parse(source).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
const byMode={v:0,e:1,f:2}
const mesh={
 name:'Box',vertices:[[-1,-1,-1],[-1,-1,1],[-1,1,-1],[-1,1,1],[1,-1,-1],[1,-1,1],[1,1,-1],[1,1,1]],
 edges:[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],
 faces:[[0,1,3,2],[0,4,5,1],[0,2,6,4],[1,5,7,3],[2,3,7,6],[4,6,7,5]],
 modifierInfo:[],hidden:{v:[],e:[],f:[]},count:[8,12,6],shrinkFattenBlock:null,
 shrinkFattenRange:{minExclusive:0.000064,maxInclusive:.5}
}
const ids=mode=>Array.from({length:mesh.count[byMode[mode]]},(_,i)=>mesh.count[byMode[mode]]-1-i)
const live=mode=>({enabled:true,mode,ids:ids(mode),mesh,object:'Box',workspace:'layout',epoch:2,revision:6})
const makeReply=(mode,distance)=>({
 revision:7,selected:ids(mode).reverse(),shrinkFatten:{mode,ids:ids(mode).reverse(),distance,movedCount:8},
 mesh:{...mesh,vertices:mesh.vertices.map(p=>p.map(x=>x*(1+distance/Math.sqrt(3))))}
})
const draft={distance:'-.35'}

test('All three domains require precisely the entire original closed shell and positive finite bounds',()=>{
 for(const mode of ['v','e','f']){
  const current=live(mode),{scope}=logic.shrinkFattenEligibility(current)
  assert.ok(scope)
  assert.deepEqual(logic.shrinkFattenDefaults(scope),{distance:'0.25'})
  assert.deepEqual(logic.shrinkFattenCommand(scope,current,draft),{
   op:'shrink_fatten',object:'Box',revision:6,data:{mode,ids:ids(mode),distance:-.35}
  })
  for(const other of [
   {enabled:false},{epoch:3},{workspace:'modeling'},{revision:7},{object:'Elsewhere'},
   {ids:ids(mode).slice(1)},{ids:ids(mode).map(()=>0)},{ids:[...ids(mode)].reverse()},
   {mesh:{...mesh,shrinkFattenBlock:'闭壳'}},{mesh:{...mesh,shrinkFattenBlock:undefined}},
   {mesh:{...mesh,hidden:{v:[0],e:[],f:[]}}},{mesh:{...mesh,modifierInfo:[{}]}}
  ])assert.equal(logic.shrinkFattenCommand(scope,{...current,...other},draft),null)
  for(const value of ['0','-0','0.000064','-.50000001','NaN','Infinity','','1e309','0x.2','1.2.3'])
   assert.equal(logic.shrinkFattenCommand(scope,current,{distance:value}),null)
  for(const value of ['.5','-.5','0.35','3.5e-1','+0.00007'])
   assert.ok(logic.shrinkFattenCommand(scope,current,{distance:value}))
 }
 const narrowed={...live('v'),mesh:{...mesh,shrinkFattenRange:{minExclusive:.25,maxInclusive:.26}}}
 const {scope:narrow}=logic.shrinkFattenEligibility(narrowed)
 assert.equal(logic.shrinkFattenDefaults(narrow).distance,'0.255')
})

test('Receipt must match revision, identities, numeric magnitude, exact indices and unmodified topology',()=>{
 for(const mode of ['v','e','f'])for(const dist of [.35,-.35]){
  const {scope}=logic.shrinkFattenEligibility(live(mode)),data={mode,ids:ids(mode),distance:dist}
  const reply=makeReply(mode,dist),validate=(r,d=data)=>logic.validShrinkFattenReceipt(r,scope,d)
  assert.equal(validate(reply),true)
  for(const change of [
   x=>x.revision++,x=>x.selected.reverse(),x=>x.shrinkFatten.ids.pop(),x=>x.shrinkFatten.mode='o',
   x=>x.shrinkFatten.movedCount=7,x=>x.shrinkFatten.distance*= -1,x=>x.mesh.name='Other',
   x=>x.mesh.edges.reverse(),x=>x.mesh.faces[0].reverse(),x=>x.mesh.vertices[0].pop(),
   x=>x.mesh.vertices[1][0]+=1,x=>x.mesh.hidden.v=[0],x=>delete x.shrinkFatten
  ]){
   const fake=structuredClone(reply);change(fake);assert.equal(validate(fake),false)
  }
  assert.equal(validate(reply,{...data,ids:data.ids.slice(1)}),false)
 }
})

function runtime(t){
 const names=['desc','edit','shrinkFattenOpen','shrinkFattenReceiptGeneration','shrinkFattenLiveState','shrinkFattenEligible',
  'openShrinkFatten','closeShrinkFatten','applyShrinkFatten']
 const chosen=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='shrinkFattenEligible'||script.slice(n.start,n.end).includes('shrinkFattenReceiptGeneration++')))
 const ref=Vue.ref,state=ref({revision:6,mesh}),calls=[],accepts=[],flags={}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
  mesh:Vue.computed(()=>state.value.mesh),mode:ref('e'),sel:ref(ids('e')),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
  workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),knifeModalPresent:()=>!!flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(false),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
  meshPickHistory:ref([2,4]),preserveUvPickHistory:before=>before.history,auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,selected){accepts.push(selected);state.value=r}}
 args.vp={isCircleSelecting:()=>!!flags.circle,isLassoSelecting:()=>!!flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=['edit','openShrinkFatten','closeShrinkFatten','applyShrinkFatten','shrinkFattenOpen','shrinkFattenDraft','shrinkFattenSession']
 const api=effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))
 return {...args,...api,calls,accepts,flags, capture:()=>({scope:api.shrinkFattenSession.value,draft:api.shrinkFattenDraft.value})}
}

test('Actual App modal cancellation, competing tool, stale captured draft and signed write',async t=>{
 const a=runtime(t)
 for(const n of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame','previewing','inCamera']){
  const old=a[n].value;a[n].value=true;assert.equal(a.openShrinkFatten(),false);a[n].value=old
  assert.ok(a.openShrinkFatten());a[n].value=true;assert.equal(a.shrinkFattenOpen.value,false);a[n].value=old
 }
 for(const flag of ['circle','lasso','modal']){
  a.flags[flag]=true;assert.equal(a.openShrinkFatten(),false);a.flags[flag]=false
 }
 assert.ok(a.openShrinkFatten());const stale=a.capture();a.closeShrinkFatten()
 assert.ok(a.openShrinkFatten());await a.applyShrinkFatten(stale);assert.equal(a.calls.length,0)
 a.shrinkFattenDraft.value={distance:'-0'}
 await a.applyShrinkFatten(a.capture());assert.equal(a.calls.length,0)
 a.shrinkFattenDraft.value=draft
 const captured=a.capture(),pending=a.applyShrinkFatten(captured)
 await a.applyShrinkFatten(captured);assert.equal(a.calls.length,1);assert.equal(a.calls[0].url,'/api/edit')
 assert.deepEqual(a.calls[0].wire,{op:'shrink_fatten',revision:6,object:'Box',data:{mode:'e',ids:ids('e'),distance:-.35}})
 a.calls[0].resolve(makeReply('e',-.35));assert.equal(await pending,true)
 assert.deepEqual(a.accepts,[ids('e')]);assert.deepEqual(a.meshPickHistory.value,[2,4])
 assert.match(source,/add\('shrink-fatten'.*openShrinkFatten,'Alt\+S'/)
 assert.match(source,/\['mesh','网格',\['shrink-fatten'/)
})

test('Actual App rejects stale in-flight selection/workspace ABA and tampered receipt',async t=>{
 for(const kind of ['selection','workspace','receipt','checker','inset','bisect','sphere']){
  const a=runtime(t)
  assert.ok(a.openShrinkFatten());a.shrinkFattenDraft.value=draft
  const pending=a.applyShrinkFatten(a.capture()),reply=makeReply('e',-.35)
  if(kind==='selection'){a.sel.value=[];a.sel.value=ids('e')}
  if(kind==='workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  if(kind==='receipt')reply.selected=[]
  if(kind==='bisect'){a.bisectOpen.value=true;a.bisectOpen.value=false}
  if(kind==='sphere'){a.sphereOpen.value=true;a.sphereOpen.value=false}
  if(kind==='checker'){a.checkerOpen.value=true;a.checkerOpen.value=false}
  if(kind==='inset'){a.individualInsetOpen.value=true;a.individualInsetOpen.value=false}
  a.calls[0].resolve(reply);assert.equal(await pending,false);assert.deepEqual(a.accepts,[])
  assert.match(a.err.value,/不要重复提交/)
 }
})

test('Actual keyboard: Alt+S owns only editing canvas, never text, composition, or a modal',()=>{
 const start=script.indexOf('function keyboard(e){')
 const ending=script.indexOf("  if(e.shiftKey&&k==='s'&&!e.ctrlKey&&!e.altKey",start)
 assert.ok(start>=0&&ending>start)
 const code=script.slice(start,ending)+'\n}\nreturn keyboard'
 const flags={focus:'viewport',modal:false},calls=[],ref=Vue.ref
 const canvas={matches:x=>x==='canvas',closest:()=>null}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,ref(false)]))
 args.beautifyEntry=null // no active Beautify handoff in legacy keyboard fixture
 Object.assign(args,{tool:ref('select'),display:ref('edit'),mode:ref('e'),mesh:ref(mesh),host:ref({querySelector:()=>canvas}),
  pointerAddMenu:ref(null),getKeyboardContext:()=>({region:'viewport',focus:flags.focus}),blendOpenKey:()=>false,blendSaveKey:()=>null,
  globalThis:{document:{querySelector:selector=>selector.startsWith('.shrink-fatten-dialog')&&flags.modal}},
  openShrinkFatten:()=>{calls.push('alt+s');return true},vp:{isLassoSelecting:()=>false,isCircleSelecting:()=>false,grabKey:()=>false}})
 const keyboard=new Function(...Object.keys(args),code)(...Object.values(args))
 const press=(extra={})=>{const e={code:'KeyS',key:'s',ctrlKey:false,shiftKey:false,altKey:true,metaKey:false,target:canvas,
  preventDefault(){this.defaultPrevented=true},...extra};keyboard(e);return e}
 assert.ok(press().defaultPrevented);assert.deepEqual(calls,['alt+s'])
 for(const key of ['shiftKey','metaKey','isComposing','repeat'])press({[key]:true})
 flags.focus='text';press();flags.focus='viewport';flags.modal=true;press();flags.modal=false
 args.display.value='object';press();args.display.value='edit';args.mesh.value={};press()
 assert.deepEqual(calls,['alt+s'])
})

test('Actual Vue dialog compiles: signed local distance, no preview, invalid form disabled',async()=>{
 const dialog=await readFile(new URL('src/modules/mesh-31/ShrinkFattenDialog.vue',root),'utf8')
 const {descriptor,errors}=parse(dialog);assert.deepEqual(errors,[])
 assert.match(descriptor.template.content,/正值膨胀、负值收缩.*对象局部距离.*不预览/)
 assert.match(descriptor.template.content,/:disabled="!open\|\|!!reason"/)
 const compiled=compileScript(descriptor,{id:'shrink-fatten'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'ShrinkFattenDialog.vue',id:'shrink-fatten',
  compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
})
