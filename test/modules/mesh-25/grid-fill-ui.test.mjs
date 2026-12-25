import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/mesh-25/grid-fill-ui.mjs'
const ring=[[0,0,0],[1,0,0],[2,0,0],[2,1,0],[2,2,0],[1,2,0],[0,2,0],[0,1,0]]
const mesh={name:'开口',vertices:ring,edges:ring.map((_,i)=>[i,(i+1)%8]),faces:[],count:[8,8,0],hidden:{v:[],e:[],f:[]},gridFillBlock:null}
const state={enabled:true,mode:'e',ids:[4,3,7,5,0,6,2,1],mesh,object:mesh.name,epoch:2,revision:6,workspace:'layout'}
const base=logic.gridFillEligibility(state).scope
const draft={anchorVertex:4,span:'2',offset:'-1',simple:true},data=logic.gridFillParameters(base,draft)
const result={revision:7,mesh:{...mesh,vertices:[...ring,[1,1,0]],edges:[...mesh.edges,[1,8],[3,8],[5,8],[7,8]],
 faces:[[0,1,8,7],[1,2,3,8],[8,3,4,5],[7,8,5,6]],count:[9,12,4]},selected:[0,1,2,3],
 gridFill:{vertices:[8],edges:[8,9,10,11],faces:[0,1,2,3],anchorVertex:4,span:2,offset:7,simple:true}}
test('Grid Fill deterministic anchor and span, explicit exact ring, bounds and typed integer controls',()=>{
 assert.ok(base);assert.deepEqual(base.rim,[0,1,2,3,4,5,6,7])
 assert.deepEqual(logic.gridFillDefaults(base),{anchorVertex:0,span:'2',offset:'0',simple:false})
 assert.deepEqual(logic.gridFillCommand(base,state,draft),{op:'grid_fill',object:'开口',revision:6,data})
 assert.deepEqual(logic.gridFillDelta(base,data),[1,4,4])
 for(const patch of [{span:'0'},{span:'4'},{span:'1.5'},{span:'1e0'},{anchorVertex:8},{offset:'-1001'},{offset:'1.5'},{simple:'false'}])
 assert.equal(logic.gridFillParameters(base,{...draft,...patch}),null)
})
test('Grid Fill rejects invalid/missing/odd/disconnected/hidden/concave source and stale selection before sending',()=>{
 for(const patch of [{epoch:3},{revision:7},{workspace:'model'},{enabled:false},{mode:'f'},{ids:[0,1,2]},
    {ids:[0,1,2,4]},{mesh:{...mesh,gridFillBlock:undefined}},{mesh:{...mesh,hidden:{v:[2],e:[],f:[]}}},
    {mesh:{...mesh,vertices:ring.map((v,i)=>i===3?[.2,.7,0]:v)}}])
 assert.equal(logic.gridFillCommand(base,{...state,...patch},draft),null)
})
test('Native receipt must contain canonical offset, exact appended domains and ordered selected true quads',()=>{
 assert.equal(logic.validGridFillReceipt(result,base,data),true)
 for(const patch of [{selected:[1,0,2,3]},{revision:6},{gridFill:{...result.gridFill,offset:-1}},
    {gridFill:{...result.gridFill,edges:[8,10,9,11]}},{mesh:{...result.mesh,faces:[[0,1,2],...result.mesh.faces.slice(1)]}},
    {mesh:{...result.mesh,vertices:[[2,0,0],...result.mesh.vertices.slice(1)]}}])
 assert.equal(logic.validGridFillReceipt({...result,...patch},base,data),false)
})
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),appParsed=parseVueApp(source)
function app(){
 const names=['desc','edit','gridFillOpen','gridFillLiveState','gridFillEligible','openGridFill','closeGridFill','applyGridFill']
 const selected=appDeclarations(appParsed,names,{watchTargets:['gridFillEligible']})
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision:6,mesh}),mode=ref('e')
 const args={beautifyOwner:ref(null),beautifyEntry:null,objectDeleteOpen:ref(false),objectKeepOffsetOwner:ref(null),objectIndividualSnapOwner:ref(null),objectActiveSnapOwner:ref(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
   mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref([...base.ids]),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
   workspace:ref('layout'),canTopologyPreview:ref(true),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
   slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
   meshContextOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),extrudeNormalsOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),circleActive:ref(false),globalThis:{document:{querySelector(){return null}}},
   numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
   readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
   meshPickHistory:ref([]),auth:'fixture',
   api(url,init){return new Promise(resolve=>calls.push({wire:JSON.parse(init.body),resolve}))},
   accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>args.circleActive.value}
 const expose=[...names,'gridFillSession','gridFillDraft']
 return {...args,...runAppExtraction(selected,args,expose,{auditNames:names.filter(name=>name!=='edit')}),calls,accepts}
}
test('actual App no preview or cancel write, sticky scope ABA, validated response switches face mode only after response',async()=>{
 const a=app()
 for(const flag of ['knifeScope','proportionalSession','circleActive','vertexBevelOpen','individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','extrudeNormalsOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen']){
  a[flag].value=true;assert.equal(a.openGridFill(),false);a[flag].value=false
  assert.ok(a.openGridFill());a[flag].value=true;assert.equal(a.gridFillOpen.value,false);a[flag].value=false
 }
 assert.ok(a.openGridFill());assert.equal(a.calls.length,0)
 const stale=a.gridFillSession.value
 a.workspace.value='other';a.workspace.value='layout';assert.equal(a.gridFillOpen.value,false)
 a.openGridFill();a.gridFillDraft.value=draft
 await a.applyGridFill({scope:stale,draft});assert.equal(a.calls.length,0)
 const writing=a.applyGridFill({scope:a.gridFillSession.value,draft})
 assert.equal(a.mode.value,'e');assert.equal(a.calls[0].wire.op,'grid_fill');assert.deepEqual(a.calls[0].wire.data,data)
 a.calls[0].resolve(result);await writing
 assert.deepEqual(a.accepts,[{mode:'f',ids:[0,1,2,3]}])
 const b=app();b.openGridFill();b.gridFillDraft.value=draft
 const bad=b.applyGridFill({scope:b.gridFillSession.value,draft});b.vertexGroupDocumentEpoch.value=3
 b.calls[0].resolve(result);await bad;assert.equal(b.mode.value,'e');assert.equal(b.accepts.length,0)
})
const dialog=await readFile(new URL('src/modules/mesh-25/GridFillDialog.vue',root),'utf8')
test('actual Vue SFC confirms explicit anchor/parameters and disables invalid or closed draft (no preview API)',()=>{
 const {descriptor,errors}=parse(dialog);assert.deepEqual(errors,[])
 const script=compileScript(descriptor,{id:'grid-fill'})
 assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'GridFillDialog.vue',id:'grid-fill',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
 const props=Vue.reactive({open:true,session:base,draft}),events=[]
 const args={...logic,computed:Vue.computed,defineProps:()=>props,defineEmits:()=>((...x)=>events.push(x))}
 const setup=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 const api=new Function(...Object.keys(args),setup+'\nreturn {params,delta,valid,set,confirm}')(...Object.values(args))
 assert.equal(api.valid.value,true);api.confirm();assert.equal(events[0][0],'confirm')
 api.set('anchorVertex',6);assert.equal(events[1][1].anchorVertex,6)
 props.draft={...draft,offset:'1001'};assert.equal(api.valid.value,false);api.confirm();assert.equal(events.length,2)
 props.draft=draft;props.open=false;api.confirm();assert.equal(events.length,2)
 assert.match(dialog,/没有预览/u);assert.doesNotMatch(dialog,/api\//u)
})
test('actual Vue renderer exposes each original anchor with local coordinates and explicit confirm form',async()=>{
 const {descriptor}=parse(dialog),{compile}=require('@vue/compiler-dom')
 const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
 const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
 const received=[],props=Vue.reactive({open:true,session:base,draft})
 const C=Vue.defineComponent({props:['open','session','draft'],emits:['confirm','update:draft','update:open','return-focus'],render,setup(p,ctx){
  const args={...logic,computed:Vue.computed,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {params,delta,valid,anchorLabel,set,confirm,emit}')(...Object.values(args))}
 }})
 const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null})
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
 const root=elem('root'),renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},remove:detach,
  parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
 })
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...props,onConfirm:x=>received.push(x),'onUpdate:draft':x=>{props.draft=x}})})
 for(const n of ['Root','Portal','Overlay','Content','Title','Description','Close'])
  app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root)
 const options=walk(root,n=>n.tag==='option')
 assert.equal(options.length,8);assert.match(text(options[4]),/#4 \(2, 2, 0\)/u)
 const select=walk(root,n=>n.tag==='select')[0];select.props.onChange({target:{value:'2'}})
 await Vue.nextTick();assert.equal(props.draft.anchorVertex,2)
 const form=walk(root,n=>n.tag==='form')[0]
 form.props.onSubmit({preventDefault(){}});assert.equal(received[0].draft.anchorVertex,2)
 props.draft={...props.draft,span:'0'};await Vue.nextTick()
 assert.equal(walk(root,n=>n.tag==='button'&&text(n)==='填充并写入')[0].props.disabled,true)
 form.props.onSubmit({preventDefault(){}});assert.equal(received.length,1)
 app.unmount()
})
