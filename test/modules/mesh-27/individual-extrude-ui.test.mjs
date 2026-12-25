import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appOrRefGuard} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/mesh-27/individual-extrude-ui.mjs'
const fixture=JSON.parse(await readFile(new URL('individual-extrude-native-fixture.json',import.meta.url),'utf8'))
const mesh=fixture['separate-positive'].source
const makeState=mesh=>({enabled:true,mode:'f',ids:[1,0],mesh,object:mesh.name,epoch:2,revision:6,workspace:'layout'})
const state=makeState(mesh),scope=logic.individualExtrudeEligibility(state).scope,draft={distance:'.4'}
const data=logic.individualExtrudeParameters(scope,draft)
test('Exact independent open quad scope, sorted native IDs but ordered browser scope, signed local distance and conservative sweep separation',()=>{
 assert.ok(scope);assert.deepEqual(scope.ids,[1,0]);assert.deepEqual(scope.sourceFaces,[0,1]);assert.equal(scope.maxDistance,2)
 assert.deepEqual(logic.individualExtrudeDefaults(scope),{distance:'0.25'})
 assert.deepEqual(logic.individualExtrudeCommand(scope,state,draft),{op:'extrude_individual_faces',object:mesh.name,revision:6,data:{mode:'f',ids:[0,1],distance:.4}})
 assert.deepEqual(logic.individualExtrudeDelta(scope),[8,16,8])
 assert.equal(logic.individualExtrudeParameters(scope,{distance:'-.4'}).distance,-.4)
 for(const distance of ['0','-0','1e-7',String(scope.minDistance),'2.0001','NaN','Infinity','1x',' '])
   assert.equal(logic.individualExtrudeParameters(scope,{distance}),null)
 for(const patch of [{enabled:false},{mode:'v'},{ids:[0]},{ids:[1,1]},{ids:[0,1]},{revision:7},{epoch:3},
  {mesh:{...mesh,individualExtrudeBlock:undefined}},{mesh:{...mesh,hidden:{v:[0],e:[],f:[]}}},
  {mesh:{...mesh,faces:[[0,1,2,3],[0,5,6,7],mesh.faces[2]]}}])
  assert.equal(logic.individualExtrudeCommand(scope,{...state,...patch},draft),null)
 const near=structuredClone(mesh);for(let i=4;i<8;i++)near.vertices[i][0]=1.3
 const nearScope=logic.individualExtrudeEligibility(makeState(near)).scope;assert.ok(nearScope)
 assert.ok(logic.individualExtrudeParameters(nearScope,{distance:'.4'}))
 assert.match(logic.individualExtrudeReason(nearScope,{distance:'-.4'}),/扫掠盒/)
 const loose=structuredClone(mesh);loose.vertices.push([0,0,.2]);loose.count[0]++
 const looseScope=logic.individualExtrudeEligibility(makeState(loose)).scope;assert.ok(looseScope)
 assert.match(logic.individualExtrudeReason(looseScope,{distance:'.4'}),/扫掠盒/)
 assert.ok(logic.individualExtrudeParameters(looseScope,{distance:'-.4'}))
})
function reindex(reply){
 const r=structuredClone(reply),m=r.mesh,rev=(i,n)=>n-1-i,reverseSorted=(arr,n)=>arr.map(i=>rev(i,n)).sort((a,b)=>a-b)
 m.vertices.reverse();m.edges=m.edges.reverse().map(e=>e.map(i=>rev(i,m.vertices.length)))
 m.faces=m.faces.reverse().map(f=>f.map(i=>rev(i,m.vertices.length)))
 const summary=r.individualExtrude
 for(const k of ['vertices','edges','faces','sideFaces'])summary[k]=reverseSorted(summary[k],m[k==='sideFaces'?'faces':k].length)
 r.selected=[...summary.faces]
 return r
}
test('Actual Blender 4.3.2 positive and negative archives, genuine cap/side topology and renumbered domains pass; malformed receipts fail',()=>{
 for(const {source,reply} of Object.values(fixture)){
  const scope=logic.individualExtrudeEligibility(makeState(source)).scope,p=logic.individualExtrudeParameters(scope,{distance:String(reply.individualExtrude.distance)})
  assert.ok(scope);assert.ok(p);assert.notDeepEqual(reply.mesh.faces.slice(0,source.faces.length),source.faces)
  assert.equal(logic.validIndividualExtrudeReceipt(reply,scope,p),true)
  assert.equal(logic.validIndividualExtrudeReceipt(reindex(reply),scope,p),true)
  for(const corrupt of [
   x=>x.revision--,x=>x.selected.reverse(),x=>x.individualExtrude.distance*= -1,x=>x.individualExtrude.sourceFaces=[0,2],
   x=>x.individualExtrude.edges[0]=0,x=>x.individualExtrude.vertices[0]=0,x=>x.individualExtrude.faces[0]=0,x=>x.individualExtrude.sideFaces[0]=0,
   x=>x.mesh.vertices[x.individualExtrude.vertices[0]][0]+=1,x=>x.mesh.vertices[0]=[99,99,99],
   x=>x.mesh.faces[x.individualExtrude.sideFaces[0]].reverse(),x=>x.mesh.faces[x.individualExtrude.faces[0]].reverse(),
   x=>x.mesh.faces[0].reverse(),x=>x.mesh.hidden.f=[x.individualExtrude.faces[0]]
  ]){const bad=structuredClone(reply);corrupt(bad);assert.equal(logic.validIndividualExtrudeReceipt(bad,scope,p),false)}
 }
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),script=parse(source).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
function app(t,mesh){
 const names=['desc','edit','individualExtrudeOpen','individualExtrudeReceiptGeneration','individualExtrudeLiveState','individualExtrudeEligible','openIndividualExtrude','closeIndividualExtrude','applyIndividualExtrude']
 const chosen=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='individualExtrudeEligible'||script.slice(n.start,n.end).includes('individualExtrudeReceiptGeneration++')))
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision:6,mesh}),mode=ref('f'),flags={circle:false,lasso:false,modal:false}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
  mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref([1,0]),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
  workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),knifeModalPresent:()=>flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
  meshPickHistory:ref([]),auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=[...names.filter(n=>n!=='individualExtrudeReceiptGeneration'),'individualExtrudeSession','individualExtrudeDraft']
 const api=effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))
 return {...args,...api,calls,accepts,flags}
}
test('Actual App no preview/cancel write, competing operations block both ways, stale dialog ABA and invalid distance',async(t)=>{
 const a=app(t,mesh)
 for(const name of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame']){
  const prev=a[name].value;a[name].value=true;assert.equal(a.openIndividualExtrude(),false);a[name].value=prev
  assert.ok(a.openIndividualExtrude());a[name].value=true;assert.equal(a.individualExtrudeOpen.value,false);a[name].value=prev
 }
 for(const flag of ['circle','lasso','modal']){
  a.flags[flag]=true;assert.equal(a.openIndividualExtrude(),false);a.flags[flag]=false
 }
 for(const tool of ['knife','circle','lasso','loop','box']){a.tool.value=tool;assert.equal(a.openIndividualExtrude(),false)}
 a.tool.value='select';assert.ok(a.openIndividualExtrude());a.closeIndividualExtrude();assert.equal(a.calls.length,0)
 assert.ok(a.openIndividualExtrude());const stale=a.individualExtrudeSession.value
 a.workspace.value='modeling';a.workspace.value='layout';assert.equal(a.individualExtrudeOpen.value,false)
 assert.ok(a.openIndividualExtrude());a.individualExtrudeDraft.value=draft
 await a.applyIndividualExtrude({scope:stale,draft});assert.equal(a.calls.length,0)
 a.individualExtrudeDraft.value={distance:'0'}
 await a.applyIndividualExtrude({scope:a.individualExtrudeSession.value,draft:a.individualExtrudeDraft.value});assert.equal(a.calls.length,0)
 assert.match(source,/add\('individual-extrude'.*openIndividualExtrude/)
 assert.match(source,/\['face','面',\[[^\]]*'individual-extrude'/)
 assert.match(source,/f:\[[^\]]*'individual-extrude'/)
 appOrRefGuard(parseVueApp(source),'openExtrude',['individualExtrudeOpen'],{returnFalse:true,first:true})
})
test('Actual App POST once with exact sorted IDs, f mode genuine caps only, stale in-flight ABA and invalid receipt rejected',async(t)=>{
 for(const [kind,fixtureName] of [['valid','separate-positive'],['valid','separate-negative'],['invalid','separate-positive'],
    ['ABA-selection','separate-positive'],['ABA-workspace','separate-positive']]){
  const {source,reply}=fixture[fixtureName],a=app(t,source)
  assert.ok(a.openIndividualExtrude());a.individualExtrudeDraft.value={distance:String(reply.individualExtrude.distance)}
  const captured={scope:a.individualExtrudeSession.value,draft:a.individualExtrudeDraft.value}
  const writing=a.applyIndividualExtrude(captured);await a.applyIndividualExtrude(captured)
  assert.equal(a.calls.length,1);assert.equal(a.calls[0].url,'/api/edit')
  assert.deepEqual(a.calls[0].wire,{op:'extrude_individual_faces',revision:6,object:source.name,data:{mode:'f',ids:[0,1],distance:reply.individualExtrude.distance}})
  const r=structuredClone(reply)
  if(kind==='invalid')r.selected=[0,1]
  if(kind==='ABA-selection'){a.sel.value=[0];a.sel.value=[1,0]}
  if(kind==='ABA-workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  a.calls[0].resolve(r);await writing
  assert.equal(a.mode.value,'f')
  if(kind==='valid')assert.deepEqual(a.accepts,[{mode:'f',ids:r.selected}])
  else{assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
test('Actual keyboard prefix: E still calls ordinary extrusion; with individual modal, text, IME, Knife/O/C/Lasso/Grid all take precedence',()=>{
 const start=script.indexOf('function keyboard(e){'),ending=script.indexOf("  if(k==='j'&&!e.shiftKey&&!e.repeat",start)
 assert.ok(start>=0&&ending>start)
 const code=script.slice(start,ending)+'\n}\nreturn keyboard',flags={focus:'viewport',lasso:false,circle:false},events=[],ref=Vue.ref
 const canvas={matches:x=>x==='canvas',closest:()=>null}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,ref(false)]))
 args.beautifyEntry=null // no active Beautify handoff in legacy keyboard fixture
 Object.assign(args,{tool:ref('select'),display:ref('edit'),mode:ref('f'),host:ref({querySelector:()=>canvas}),pointerAddMenu:ref(null),
  getKeyboardContext:()=>({region:'viewport',focus:flags.focus}),blendOpenKey:()=>false,blendSaveKey:()=>null,numericTransformKey:()=>false,
  openExtrude:p=>{events.push(['ordinary',p]);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,circleSelectKey(){},grabKey:()=>false,checkProportionalViewGuard:()=>false}})
 const keyboard=new Function(...Object.keys(args),code)(...Object.values(args))
 const press=(extra={})=>{const e={code:'KeyE',key:'e',ctrlKey:false,shiftKey:false,altKey:false,metaKey:false,target:canvas,
  preventDefault(){this.defaultPrevented=true},...extra};keyboard(e);return e}
 assert.ok(press().defaultPrevented);assert.deepEqual(events,[['ordinary',true]])
 for(const flag of ['individualExtrudeOpen','gridFillOpen','vertexBevelOpen','knifeScope','proportionalSession','numericTransform']){
  args[flag].value=true;press();args[flag].value=false
 }
 flags.lasso=true;press();flags.lasso=false;flags.circle=true;press();flags.circle=false
 for(const focus of ['text','control','popup']){flags.focus=focus;press()}
 flags.focus='viewport';press({repeat:true});press({isComposing:true})
 assert.deepEqual(events,[['ordinary',true]])
})
const dialog=await readFile(new URL('src/modules/mesh-27/IndividualExtrudeDialog.vue',root),'utf8')
test('Actual Vue SFC renders signed local distance, explicitly open bottom/no preview, invalid form disabled and no fake geometry',async()=>{
 const {descriptor,errors}=parse(dialog);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'individual-extrude'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'IndividualExtrudeDialog.vue',id:'individual-extrude',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 const {compile}=require('@vue/compiler-dom')
 const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
 const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 const received=[],props=Vue.reactive({open:true,session:scope,draft})
 const C=Vue.defineComponent({props:['open','session','draft'],emits:['confirm','update:draft','update:open','return-focus'],render,setup(p,ctx){
  const args={...logic,computed:Vue.computed,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {params,reason,valid,setDistance,confirm,emit}')(...Object.values(args))}
 }})
 const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null})
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
 const root=elem('root'),renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},remove:detach,
  parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}})
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...props,onConfirm:x=>received.push(x),'onUpdate:draft':x=>{props.draft=x}})})
 for(const n of ['Root','Portal','Overlay','Content','Title','Description','Close'])
  app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root)
 assert.match(text(root),/底部保持开放/);assert.match(text(root),/没有预览/);assert.match(text(root),/局部距离不是世界距离/)
 assert.match(text(root),/8／16／8/)
 const input=walk(root,n=>n.tag==='input')[0];input.props.onInput({target:{value:'-.4'}});await Vue.nextTick()
 const form=walk(root,n=>n.tag==='form')[0];form.props.onSubmit({preventDefault(){}});assert.equal(received[0].draft.distance,'-.4')
 input.props.onInput({target:{value:'0'}});await Vue.nextTick()
 assert.equal(walk(root,n=>n.tag==='button'&&text(n)==='挤出并写入')[0].props.disabled,true)
 form.props.onSubmit({preventDefault(){}});assert.equal(received.length,1)
 app.unmount()
})
