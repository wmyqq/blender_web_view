import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/core-object-delete/object-delete-ui.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/core-object-delete/ObjectDeleteDialog.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const compiled=compileScript(descriptor,{id:'core13-object-delete'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,id:'core13-object-delete',filename:'ObjectDeleteDialog.vue',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,id:'core13-object-delete',filename:'ObjectDeleteDialog.vue',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
const object='OnlyObject',mesh={name:object,editable:true,count:[8,12,6]},row={name:object,kind:'MESH',
 collections:['Collection'],parent:null,hidden:false,selectableInView:true,editable:true,count:mesh.count}
const state={revision:2,scene:'Scene',frame:1,objects:[row],mesh,objectSelection:{selected:[object],active:object}}
const live={enabled:true,state,object,display:'object',selection:{selected:[object],active:object},mesh,workspace:'layout',epoch:1,generation:2}
const scope=logic.captureObjectDeleteScope(live)
const proof={revision:2,sequence:7,object,data:'RawMesh',collection:'Collection',count:[8,12,6],
 remainingObjectCount:0,nativeSelection:{active:null,selected:[]},expectedMesh:null}
test('compiled actual Vue object confirmation: exact named target, native preflight only then destructive action; invalid/stale/closed remains disabled',async t=>{
 const received=[],props=Vue.reactive({open:true,session:scope,preflight:null,sequence:7,stage:'正在核验原生对象和依赖关系…'})
 const C=Vue.defineComponent({props:['open','session','preflight','sequence','stage'],emits:['update:open','confirm','return-focus'],render,setup(p,ctx){
  const args={...logic,computed:Vue.computed,shallowRef:Vue.shallowRef,nextTick:Vue.nextTick,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {valid,preserve,apply,applyPreserve,focusCancel,cancelButton,emit}')(...Object.values(args))}
 }})
 let focused=null
 const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null,focus(){focused=this}})
 const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
 const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
 const root=elem('root'),renderer=Vue.createRenderer({createElement:elem,createText:v=>elem('#text',v),createComment:v=>elem('#comment',v),
  setElementText(n,v){n.text=v;n.children=[]},setText(n,v){n.text=v},patchProp(n,k,_,v){n.props[k]=v},remove:detach,
  parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}})
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...props,onConfirm:x=>received.push(x),'onUpdate:open':v=>{props.open=v}})})
 for(const n of ['Root','Portal','Overlay','Content','Title','Description','Close'])
  app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root);t.after(()=>app.unmount())
 const button=()=>walk(root,n=>n.tag==='button'&&text(n)==='删除对象并写入存档')[0]
 const submit=()=>walk(root,n=>n.tag==='form')[0].props.onSubmit({preventDefault(){}})
 assert.match(text(root),/对象：OnlyObject/);assert.match(text(root),/无材质槽/);assert.match(text(root),/不是删除选中的顶点、边或面/)
 assert.equal(button().props.disabled,true);submit();assert.deepEqual(received,[])
 props.preflight=proof;props.stage='原生预检通过';await Vue.nextTick()
 assert.match(text(root),/原生网格：RawMesh/);assert.match(text(root),/8／12／6/)
 assert.equal(button().props.disabled,false)
 submit();assert.deepEqual(received,[{scope,proof,sequence:7}])
 props.sequence=8;await Vue.nextTick();assert.equal(button().props.disabled,true);submit();assert.equal(received.length,1)
 props.sequence=7;props.preflight={...proof,nativeSelection:{active:object,selected:[object]}};await Vue.nextTick()
 assert.equal(button().props.disabled,true)
 props.preflight=proof;props.open=false;await Vue.nextTick();assert.equal(button().props.disabled,true);submit();assert.equal(received.length,1)

 // Separate mode, native proof exact material name, generic submit never
 // emits a preserve action, and Cancel receives explicit initial focus.
 const materialMesh={...mesh,materialSlotInfo:{slots:[{index:0,link:'DATA',dataMaterialName:'Native Matte',material:{name:'Native Matte',origin:'LOCAL'}}]}}
 const preserveScope=logic.captureObjectDeleteScope({...live,materialPreserveEnabled:true,mesh:materialMesh,state:{...state,mesh:materialMesh}})
 const materialProof={...proof,material:{name:'Native Matte',users:1,realUsers:1,fakeUser:false,disposition:logic.objectDeletePreservePolicy},proof:'a'.repeat(64)}
 props.session=preserveScope;props.sequence=7;props.open=true;props.preflight=null;await Vue.nextTick()
 const preserveButton=()=>walk(root,n=>n.tag==='button'&&text(n)==='删除对象并保留材质（Fake User）')[0]
 const cancel=()=>walk(root,n=>n.tag==='button'&&text(n)==='取消')[0]
 assert.ok(preserveButton());assert.equal(preserveButton().props.type,'button');assert.equal(preserveButton().props.disabled,true)
 assert.equal(button(),undefined);assert.doesNotMatch(text(root),/原生独占材质：Native Matte/)
 const content=walk(root,n=>n.tag==='stub-Content')[0]
 let prevented=false;content.props.onOpenAutoFocus({preventDefault(){prevented=true}});await Vue.nextTick()
 assert.equal(prevented,true);assert.equal(focused,cancel())
 props.preflight=materialProof;await Vue.nextTick()
 assert.match(text(root),/原生独占材质：Native Matte/);assert.match(text(root),/1 个实际用户，未设 Fake User/)
 assert.equal(preserveButton().props.disabled,false)
 submit();assert.equal(received.length,1)
 preserveButton().props.onClick();assert.equal(received.length,2)
 assert.deepEqual(received[1],{scope:preserveScope,proof:materialProof,sequence:7,choice:logic.objectDeletePreservePolicy})
 props.preflight={...materialProof,material:{...materialProof.material,name:'Other'}};await Vue.nextTick()
 assert.equal(preserveButton().props.disabled,true);preserveButton().props.onClick();assert.equal(received.length,2)

})
