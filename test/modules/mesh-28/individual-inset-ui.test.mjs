import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appOrRefGuard} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/mesh-28/individual-inset-ui.mjs'

const fixture=JSON.parse(await readFile(new URL('individual-inset-ui-fixture.json',import.meta.url),'utf8'))
const mesh=fixture.even.source
const makeState=mesh=>({enabled:true,mode:'f',ids:[1,0],mesh,object:mesh.name,epoch:2,revision:6,workspace:'layout'})
const state=makeState(mesh),scope=logic.individualInsetEligibility(state).scope,draft={thickness:'.25',even:true,interpolate:true}

test('Independent quad envelope, exact active selection and local positive bounds, no ambiguous overlap',()=>{
 assert.ok(scope);assert.deepEqual(scope.ids,[1,0]);assert.deepEqual(scope.sourceFaces,[0,1]);assert.equal(scope.maxDistance,.5)
 assert.deepEqual(logic.individualInsetDefaults(scope),{thickness:'0.25',even:true,interpolate:true})
 assert.deepEqual(logic.individualInsetCommand(scope,state,draft),{op:'inset_individual_faces',object:mesh.name,
  revision:6,data:{mode:'f',ids:[0,1],thickness:.25,even:true,interpolate:true}})
 assert.deepEqual(logic.individualInsetDelta(scope),[8,16,8])
 assert.equal(logic.individualInsetParameters(scope,{...draft,thickness:'.5'}).thickness,.5)
 for(const thickness of ['0','-0','1e-7',String(scope.minDistance),'-.25','.50001','NaN','Infinity','1x',' ',' 0.25'])
  assert.equal(logic.individualInsetParameters(scope,{...draft,thickness}),null)
 for(const options of [{even:'true'},{even:1},{interpolate:0},{interpolate:undefined}])
  assert.equal(logic.individualInsetParameters(scope,{...draft,...options}),null)
 for(const patch of [{enabled:false},{mode:'v'},{ids:[0]},{ids:[1,1]},{ids:[0,1]},{revision:7},{epoch:3},{workspace:'modeling'},
  {mesh:{...mesh,individualInsetBlock:undefined}},{mesh:{...mesh,hidden:{v:[0],e:[],f:[]}}}])
  assert.equal(logic.individualInsetCommand(scope,{...state,...patch},draft),null)
 const connected=structuredClone(mesh)
 connected.edges.push([0,8]);connected.count[1]++
 assert.match(logic.individualInsetEligibility(makeState(connected)).reason,/不得连接/)
 const loose=structuredClone(mesh)
 loose.vertices.push([-3.5,0,0]);loose.count[0]++
 assert.match(logic.individualInsetEligibility(makeState(loose)).reason,/包围盒/)
 const fieldBlocked={...mesh,individualInsetBlock:'后端不支持测试对象'}
 assert.equal(logic.individualInsetEligibility(makeState(fieldBlocked)).reason,fieldBlocked.individualInsetBlock)
})

function reindex(reply){
 const r=structuredClone(reply),m=r.mesh,rev=(i,n)=>n-1-i,reverseSorted=(arr,n)=>arr.map(i=>rev(i,n)).sort((a,b)=>a-b)
 m.vertices.reverse();m.edges=m.edges.reverse().map(e=>e.map(i=>rev(i,m.vertices.length)))
 m.faces=m.faces.reverse().map(f=>f.map(i=>rev(i,m.vertices.length)))
 const summary=r.individualInset
 for(const k of ['vertices','edges','faces','sideFaces'])summary[k]=reverseSorted(summary[k],m[k==='sideFaces'?'faces':k].length)
 r.selected=[...summary.faces]
 return r
}
test('Actual Blender native Even and bisector products validate, index-independent; substitution/tampering rejected',()=>{
 for(const {source,reply} of Object.values(fixture)){
  const scope=logic.individualInsetEligibility(makeState(source)).scope
  const {thickness,even,interpolate}=reply.individualInset
  const p=logic.individualInsetParameters(scope,{thickness:String(thickness),even,interpolate})
  assert.ok(scope);assert.ok(p);assert.notDeepEqual(reply.mesh.faces.slice(0,source.faces.length),source.faces)
  assert.deepEqual(reply.mesh.count,source.count.map((x,i)=>x+[8,16,8][i]))
  assert.equal(logic.validIndividualInsetReceipt(reply,scope,p),true)
  assert.equal(logic.validIndividualInsetReceipt(reindex(reply),scope,p),true)
  for(const corrupt of [
   x=>x.revision--,x=>x.selected.reverse(),x=>x.individualInset.thickness+=.1,x=>x.individualInset.even=!x.individualInset.even,
   x=>x.individualInset.interpolate=!x.individualInset.interpolate,x=>x.individualInset.sourceFaces=[0,2],
   x=>x.individualInset.edges[0]=x.individualInset.edges[1],x=>x.individualInset.vertices[0]=x.individualInset.vertices[1],x=>x.individualInset.faces[0]=x.individualInset.faces.at(-1),
   x=>x.individualInset.sideFaces[0]=x.individualInset.faces[0],
   x=>x.mesh.vertices[x.individualInset.vertices[0]][0]+=.1,x=>x.mesh.vertices[0]=[99,99,99],
   x=>x.mesh.faces[x.individualInset.sideFaces[0]].reverse(),x=>x.mesh.faces[x.individualInset.faces[0]].reverse(),
   x=>x.mesh.faces.find((f,i)=>!x.individualInset.faces.includes(i)&&!x.individualInset.sideFaces.includes(i)).reverse(),x=>x.mesh.hidden.f=[x.individualInset.faces[0]]
  ]){const bad=structuredClone(reply);corrupt(bad);assert.equal(logic.validIndividualInsetReceipt(bad,scope,p),false)}
 }
})
test('Adjacent strip accepted only as adjacent pair: old shared boundary, new rails and per-face identity verified',()=>{
 const {source,reply}=fixture.adjacent,adjacent=logic.individualInsetEligibility(makeState(source)).scope
 assert.ok(adjacent?.adjacent)
 const p=logic.individualInsetParameters(adjacent,draft)
 assert.ok(logic.validIndividualInsetReceipt(reply,adjacent,p))
 assert.deepEqual(reply.mesh.count,[16,26,11])
 for(const ids of [[0,2],[0,1,2]])assert.equal(logic.individualInsetEligibility({...makeState(source),ids}).scope,null)
 const bent=structuredClone(source);bent.vertices[7][2]=.1
 assert.equal(logic.individualInsetEligibility(makeState(bent)).scope,null)
 const loose=structuredClone(source);loose.vertices.push([8,4,0]);loose.count[0]++
 assert.equal(logic.individualInsetEligibility(makeState(loose)).scope,null)
 const malformed=structuredClone(reply);const m=malformed.mesh
 const rails=m.edges.filter(e=>e.includes(2)&&e.some(i=>malformed.individualInset.vertices.includes(i)))
 assert.equal(rails.length,2);rails[0][rails[0].indexOf(2)]=3
 assert.equal(logic.validIndividualInsetReceipt(malformed,adjacent,p),false)
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),script=parse(source).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
function app(t,mesh){
 const names=['desc','edit','individualInsetOpen','individualInsetReceiptGeneration','individualInsetLiveState','individualInsetEligible','openIndividualInset','closeIndividualInset','applyIndividualInset']
 const chosen=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='individualInsetEligible'||script.slice(n.start,n.end).includes('individualInsetReceiptGeneration++')))
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision:6,mesh}),mode=ref('f'),flags={circle:false,lasso:false,modal:false}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
  mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref([1,0]),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
  workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),
  objectSelection:ref({active:mesh.name,selected:[mesh.name]}),knifeModalPresent:()=>flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
  meshPickHistory:ref([]),auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=[...names.filter(n=>n!=='individualInsetReceiptGeneration'),'individualInsetSession','individualInsetDraft']
 const api=effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))
 return {...args,...api,calls,accepts,flags}
}
test('Actual App no preview/cancel write, competing operations block both ways, scope ABA and invalid thickness',async(t)=>{
 const a=app(t,mesh)
 for(const name of ['knifeScope','proportionalSession','gridFillOpen','vertexBevelOpen','individualExtrudeOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame']){
  const prev=a[name].value;a[name].value=true;assert.equal(a.openIndividualInset(),false);a[name].value=prev
  assert.ok(a.openIndividualInset());a[name].value=true;assert.equal(a.individualInsetOpen.value,false);a[name].value=prev
 }
 for(const flag of ['circle','lasso','modal']){
  a.flags[flag]=true;assert.equal(a.openIndividualInset(),false);a.flags[flag]=false
 }
 for(const tool of ['knife','circle','lasso','loop','box']){a.tool.value=tool;assert.equal(a.openIndividualInset(),false)}
 a.tool.value='select';assert.ok(a.openIndividualInset());a.closeIndividualInset();assert.equal(a.calls.length,0)
 assert.ok(a.openIndividualInset());const stale=a.individualInsetSession.value
 a.workspace.value='modeling';a.workspace.value='layout';assert.equal(a.individualInsetOpen.value,false)
 assert.ok(a.openIndividualInset());a.individualInsetDraft.value=draft
 await a.applyIndividualInset({scope:stale,draft});assert.equal(a.calls.length,0)
 a.individualInsetDraft.value={...draft,thickness:'0'}
 await a.applyIndividualInset({scope:a.individualInsetSession.value,draft:a.individualInsetDraft.value});assert.equal(a.calls.length,0)
 assert.match(source,/add\('individual-inset'.*openIndividualInset/)
 assert.match(source,/\['face','面',\[[^\]]*'individual-inset'/)
 assert.match(source,/f:\[[^\]]*'individual-inset'/)
 appOrRefGuard(parseVueApp(source),'openInset',['individualInsetOpen'],{returnFalse:true,first:true})
})
test('Actual App POST once with exact sorted IDs, f mode genuine caps only, stale in-flight ABA and invalid receipt rejected',async(t)=>{
 for(const [kind,fixtureName] of [['valid','even'],['valid','bisector'],['invalid','even'],
    ['ABA-selection','even'],['ABA-workspace','even'],['ABA-preview','even'],['valid','adjacent']]){
  const {source,reply}=fixture[fixtureName],a=app(t,source)
  const {thickness,even,interpolate}=reply.individualInset
  assert.ok(a.openIndividualInset());a.individualInsetDraft.value={thickness:String(thickness),even,interpolate}
  const captured={scope:a.individualInsetSession.value,draft:a.individualInsetDraft.value}
  const writing=a.applyIndividualInset(captured);await a.applyIndividualInset(captured)
  assert.equal(a.calls.length,1);assert.equal(a.calls[0].url,'/api/edit')
  assert.deepEqual(a.calls[0].wire,{op:'inset_individual_faces',revision:6,object:source.name,data:{mode:'f',ids:[0,1],thickness,even,interpolate}})
  const r=structuredClone(reply)
  if(kind==='invalid')r.selected=[...r.selected].reverse()
  if(kind==='ABA-selection'){a.sel.value=[0];a.sel.value=[1,0]}
  if(kind==='ABA-workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  if(kind==='ABA-preview'){a.previewing.value=true;a.previewing.value=false}
  a.calls[0].resolve(r);await writing
  assert.equal(a.mode.value,'f')
  if(kind==='valid')assert.deepEqual(a.accepts,[{mode:'f',ids:r.selected}])
  else{assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
test('Actual keyboard prefix: I still calls region inset; with individual modal, text, IME, Knife/O/C/Lasso/Grid all take precedence',()=>{
 const start=script.indexOf('function keyboard(e){'),ending=script.indexOf("  if(e.shiftKey&&k==='s'",start)
 assert.ok(start>=0&&ending>start)
 const code=script.slice(start,ending)+'\n}\nreturn keyboard',flags={focus:'viewport',lasso:false,circle:false},events=[],ref=Vue.ref
 const canvas={matches:x=>x==='canvas',closest:()=>null}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,ref(false)]))
 args.beautifyEntry=null // no active Beautify handoff in legacy keyboard fixture
 Object.assign(args,{tool:ref('select'),display:ref('edit'),mode:ref('f'),host:ref({querySelector:()=>canvas}),pointerAddMenu:ref(null),
  getKeyboardContext:()=>({region:'viewport',focus:flags.focus}),blendOpenKey:()=>false,blendSaveKey:()=>null,numericTransformKey:()=>false,
  openInset:(_target,p)=>{events.push(['ordinary',p]);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,circleSelectKey(){},grabKey:()=>false,checkProportionalViewGuard:()=>false}})
 const keyboard=new Function(...Object.keys(args),code)(...Object.values(args))
 const press=(extra={})=>{const e={code:'KeyI',key:'i',ctrlKey:false,shiftKey:false,altKey:false,metaKey:false,target:canvas,
  preventDefault(){this.defaultPrevented=true},...extra};keyboard(e);return e}
 assert.ok(press().defaultPrevented);assert.deepEqual(events,[['ordinary',true]])
 for(const flag of ['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','gridFillOpen','vertexBevelOpen','knifeScope','proportionalSession','numericTransform']){
  args[flag].value=true;press();args[flag].value=false
 }
 flags.lasso=true;press();flags.lasso=false;flags.circle=true;press();flags.circle=false
 for(const focus of ['text','control','popup']){flags.focus=focus;press()}
 flags.focus='viewport';press({repeat:true});press({isComposing:true})
 assert.deepEqual(events,[['ordinary',true]])
})
const dialog=await readFile(new URL('src/modules/mesh-28/IndividualInsetDialog.vue',root),'utf8')
test('Actual Vue SFC renders positive local thickness, depth zero/no preview, invalid form disabled and no fake geometry',async()=>{
 const {descriptor,errors}=parse(dialog);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'individual-inset'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'IndividualInsetDialog.vue',id:'individual-inset',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 const {compile}=require('@vue/compiler-dom')
 const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
 const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 const received=[],props=Vue.reactive({open:true,session:scope,draft})
 const C=Vue.defineComponent({props:['open','session','draft'],emits:['confirm','update:draft','update:open','return-focus'],render,setup(p,ctx){
  const args={...logic,computed:Vue.computed,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {reason,valid,set,confirm,emit}')(...Object.values(args))}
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
 assert.match(text(root),/深度为 0/);assert.match(text(root),/没有实时预览/);assert.match(text(root),/局部厚度不是世界距离/)
 assert.match(text(root),/8／16／8/)
 const [input,even,interpolate]=walk(root,n=>n.tag==='input')
 assert.equal(even.props.checked,true);assert.equal(interpolate.props.checked,true)
 even.props.onChange({target:{checked:false}});await Vue.nextTick()
 interpolate.props.onChange({target:{checked:false}});await Vue.nextTick()
 input.props.onInput({target:{value:'.35'}});await Vue.nextTick()
 const form=walk(root,n=>n.tag==='form')[0];form.props.onSubmit({preventDefault(){}})
 assert.deepEqual(received[0].draft,{thickness:'.35',even:false,interpolate:false})
 input.props.onInput({target:{value:'-.25'}});await Vue.nextTick()
 assert.equal(walk(root,n=>n.tag==='button'&&text(n)==='内插并写入')[0].props.disabled,true)
 form.props.onSubmit({preventDefault(){}});assert.equal(received.length,1)
 app.unmount()
})
