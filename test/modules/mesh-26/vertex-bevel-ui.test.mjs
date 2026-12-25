import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-26/vertex-bevel-ui.mjs'
const fixture=JSON.parse(await readFile(new URL('vertex-bevel-native-fixture.json',import.meta.url),'utf8'))
const mesh=fixture.source,state={enabled:true,mode:'v',ids:[0],mesh,object:mesh.name,epoch:2,revision:6,workspace:'layout'}
const scope=logic.vertexBevelEligibility(state).scope,draft={offset:'.25',segments:2}
const data=logic.vertexBevelParameters(scope,draft)
test('Exact single original vertex scope, local offsets, allowed segments, native capability and bounded parameters',()=>{
 assert.equal(scope.maxOffset,.5);assert.ok(scope.minOffset>1e-4&&scope.minOffset<.001)
 assert.deepEqual(logic.vertexBevelDefaults(scope),{offset:'0.1',segments:1})
 assert.deepEqual(logic.vertexBevelCommand(scope,state,draft),{op:'vertex_bevel',object:mesh.name,revision:6,data})
 assert.deepEqual(logic.vertexBevelDelta(1),[2,3,1]);assert.deepEqual(logic.vertexBevelDelta(2),[6,9,3])
 for(const patch of [{offset:'0'},{offset:'-1'},{offset:'1e-6'},{offset:String(scope.minOffset)},{offset:'0.500001'},{offset:'NaN'},{offset:'Infinity'},{offset:' '},{offset:'.2junk'},{segments:0},{segments:3},{segments:'2'}])
   assert.equal(logic.vertexBevelParameters(scope,{...draft,...patch}),null)
 for(const patch of [{enabled:false},{revision:7},{epoch:3},{workspace:'modeling'},{mode:'e'},{ids:[1]},{ids:[0,1]},
   {mesh:{...mesh,vertexBevelBlock:undefined}},{mesh:{...mesh,hidden:{v:[0],e:[],f:[]}}},
   {mesh:{...mesh,edges:mesh.edges.map(e=>e.includes(0)?[4,5]:e)}}])
   assert.equal(logic.vertexBevelCommand(scope,{...state,...patch},draft),null)
})
test('Blender 4.3.2 actual archived segment1/2 cap coordinates, renumbered old indices and selected IDs pass; malformed receipts fail',()=>{
 for(const segments of [1,2]){
  const p=logic.vertexBevelParameters(scope,{...draft,segments}),r=fixture['segment'+segments]
  assert.notDeepEqual(r.mesh.vertices.slice(0,mesh.vertices.length),mesh.vertices)
  assert.equal(logic.validVertexBevelReceipt(r,scope,p),true)
  const select=r.vertexBevel.vertices
  for(const corrupt of [x=>x.revision--,x=>x.selected.reverse(),x=>x.vertexBevel.offset=.2,x=>x.vertexBevel.vertex=1,
    x=>x.vertexBevel.vertices[0]=0,x=>x.vertexBevel.edges[0]=0,x=>x.vertexBevel.faces[0]=0,
    x=>x.mesh.vertices[select[0]]=mesh.vertices[0],x=>x.mesh.vertices[0]=[99,99,99],
    x=>x.mesh.faces[x.vertexBevel.faces[0]]=[0,1,2],x=>x.mesh.hidden.v=[select[0]]]){
    const bad=structuredClone(r);corrupt(bad);assert.equal(logic.validVertexBevelReceipt(bad,scope,p),false)
  }
 }
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),appScript=parse(source).descriptor.scriptSetup.content
const body=babelParse(appScript,{sourceType:'module'}).program.body
function app(t){
 const names=['desc','edit','vertexBevelOpen','vertexBevelReceiptGeneration','vertexBevelLiveState','vertexBevelEligible','openVertexBevel','closeVertexBevel','applyVertexBevel']
 const chosen=body.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='vertexBevelEligible'||appScript.slice(n.start,n.end).includes('vertexBevelReceiptGeneration++')))
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision:6,mesh}),mode=ref('v'),flags={circle:false,lasso:false,modal:false}
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
   mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref([0]),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
   workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
   slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
   meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
   gridFillOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),knifeModalPresent:()=>flags.modal,
   numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
   readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
   meshPickHistory:ref([]),auth:'fixture',
   api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
   accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=[...names.filter(n=>n!=='vertexBevelReceiptGeneration'),'vertexBevelSession','vertexBevelDraft']
 return {...args,...effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>appScript.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args))),calls,accepts,flags}
}
test('Actual App modal can cancel without API, cannot start during Grid/Knife/O/C/Lasso, sticky scope changes invalidate old confirm',async(t)=>{
 const a=app(t)
 for(const name of ['knifeScope','proportionalSession','gridFillOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','regionPending','extrudeActive','insetActive','pendingFrame']){
  const prev=a[name].value;a[name].value=true;assert.equal(a.openVertexBevel(),false);a[name].value=prev
  assert.ok(a.openVertexBevel());a[name].value=true;assert.equal(a.vertexBevelOpen.value,false);a[name].value=prev
 }
 for(const flag of ['circle','lasso','modal']){
  a.flags[flag]=true;assert.equal(a.openVertexBevel(),false);a.flags[flag]=false
 }
 for(const tool of ['knife','circle','lasso','loop','box']){a.tool.value=tool;assert.equal(a.openVertexBevel(),false)}
 a.tool.value='select';assert.ok(a.openVertexBevel());a.closeVertexBevel();assert.equal(a.calls.length,0)
 assert.ok(a.openVertexBevel());const stale=a.vertexBevelSession.value
 a.workspace.value='modeling';a.workspace.value='layout';assert.equal(a.vertexBevelOpen.value,false)
 assert.ok(a.openVertexBevel());a.vertexBevelDraft.value=draft
 await a.applyVertexBevel({scope:stale,draft});assert.equal(a.calls.length,0)
 a.vertexBevelDraft.value={...draft,offset:'0'}
 await a.applyVertexBevel({scope:a.vertexBevelSession.value,draft:a.vertexBevelDraft.value});assert.equal(a.calls.length,0)
 assert.match(source,/add\('vertex-bevel'.*openVertexBevel,'Ctrl\+Shift\+B'/)
 assert.match(source,/\['vertex','顶点',\[[^\]]*'vertex-bevel'/)
 assert.match(source,/v:\[[^\]]*'vertex-bevel'/)
})
test('Actual App POST exactly once; v mode retained only genuine cap selected; stale ABA or receipt mismatch never accepted',async(t)=>{
 for(const [kind,segments] of [['valid',1],['valid',2],['invalid',2],['ABA-workspace',2],['ABA-selection',2]]){
  const a=app(t);assert.ok(a.openVertexBevel());a.vertexBevelDraft.value={...draft,segments}
  const captured={scope:a.vertexBevelSession.value,draft:a.vertexBevelDraft.value}
  const writing=a.applyVertexBevel(captured);await a.applyVertexBevel(captured)
  assert.equal(a.calls.length,1);assert.equal(a.calls[0].url,'/api/edit')
  assert.deepEqual(a.calls[0].wire,{op:'vertex_bevel',revision:6,object:mesh.name,data:{...data,segments}})
  const r=structuredClone(fixture['segment'+segments])
  if(kind==='invalid')r.selected=[0]
  if(kind==='ABA-workspace'){a.workspace.value='modeling';a.workspace.value='layout'}
  if(kind==='ABA-selection'){a.sel.value=[1];a.sel.value=[0]}
  a.calls[0].resolve(r);await writing
  assert.equal(a.mode.value,'v')
  if(kind==='valid')assert.deepEqual(a.accepts,[{mode:'v',ids:r.selected}])
  else {assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
 }
})
test('Actual App keyboard dispatch up to adjacent edge route: Ctrl+Shift+B is vertex only, Ctrl+B stays edge, focus and modals win',()=>{
 const start=appScript.indexOf('function keyboard(e){'),ending=appScript.indexOf("  if(['KeyX','Delete'].includes(e.code)",start)
 assert.ok(start>=0&&ending>start)
 const code=appScript.slice(start,ending)+'\n}\nreturn keyboard'
 const flags={focus:'viewport',lasso:false,circle:false},events=[],ref=Vue.ref
 const canvas={matches:x=>x==='canvas',closest:()=>null}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,ref(false)]))
 args.beautifyEntry=null // no active Beautify handoff in legacy keyboard fixture
 Object.assign(args,{tool:ref('select'),display:ref('edit'),mode:ref('v'),host:ref({querySelector:()=>canvas}),pointerAddMenu:ref(null),
  vertexBevelEligible:ref({scope}),getKeyboardContext:()=>({region:'viewport',focus:flags.focus}),blendOpenKey:()=>false,blendSaveKey:()=>null,numericTransformKey:()=>false,
  openVertexBevel:()=>{events.push('vertex');return true},openInset:(_,p,op)=>{events.push(op);return true},
  vp:{isLassoSelecting:()=>flags.lasso,isCircleSelecting:()=>flags.circle,circleSelectKey(){},grabKey:()=>false,checkProportionalViewGuard:()=>false}})
 const keyboard=new Function(...Object.keys(args),code)(...Object.values(args))
 const press=(shift=true,extra={})=>{const e={code:'KeyB',key:shift?'B':'b',ctrlKey:true,shiftKey:shift,altKey:false,metaKey:false,
  target:canvas,preventDefault(){this.defaultPrevented=true},...extra};keyboard(e);return e}
 assert.ok(press().defaultPrevented);assert.deepEqual(events,['vertex'])
 args.mode.value='e';press();assert.deepEqual(events,['vertex'])
 press(false);assert.deepEqual(events,['vertex','bevel_edge']);args.mode.value='v'
 for(const flag of ['gridFillOpen','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','knifeScope','proportionalSession','numericTransform']){
  args[flag].value=true
  press();args[flag].value=false
 }
 flags.lasso=true;press();flags.lasso=false;flags.circle=true;press();flags.circle=false
 for(const focus of ['text','control','popup']){flags.focus=focus;press()}
 flags.focus='viewport';press(true,{repeat:true});press(true,{isComposing:true})
 assert.deepEqual(events,['vertex','bevel_edge'])
})
const dialog=await readFile(new URL('src/modules/mesh-26/VertexBevelDialog.vue',root),'utf8')
test('Actual Vue SFC rendered explicit local offset and two segment choices, invalid control blocks native confirm',async()=>{
 const {descriptor,errors}=parse(dialog);assert.deepEqual(errors,[])
 const compiled=compileScript(descriptor,{id:'vertex-bevel'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'VertexBevelDialog.vue',id:'vertex-bevel',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
 const {compile}=require('@vue/compiler-dom')
 const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
 const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 const received=[],props=Vue.reactive({open:true,session:scope,draft})
 const C=Vue.defineComponent({props:['open','session','draft'],emits:['confirm','update:draft','update:open','return-focus'],render,setup(p,ctx){
  const args={...logic,computed:Vue.computed,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {params,delta,valid,set,confirm,emit}')(...Object.values(args))}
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
 assert.match(text(root),/当前没有预览/)
 assert.match(text(root),/非百分比／世界距离/)
 assert.equal(walk(root,n=>n.tag==='option').length,2)
 const select=walk(root,n=>n.tag==='select')[0];select.props.onChange({target:{value:'1'}})
 await Vue.nextTick();assert.equal(props.draft.segments,1)
 const form=walk(root,n=>n.tag==='form')[0];form.props.onSubmit({preventDefault(){}});assert.equal(received[0].draft.segments,1)
 const input=walk(root,n=>n.tag==='input')[0];input.props.onInput({target:{value:'1'}})
 await Vue.nextTick()
 assert.equal(walk(root,n=>n.tag==='button'&&text(n)==='倒角并写入')[0].props.disabled,true)
 form.props.onSubmit({preventDefault(){}});assert.equal(received.length,1)
 app.unmount()
})
