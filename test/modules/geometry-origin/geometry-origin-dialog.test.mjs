import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fixture} from './synthetic-ui-fixture.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/geometry-origin/GeometryOriginDialog.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const compiled=compileScript(descriptor,{id:'core20-geometry-origin'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,id:'core20-geometry-origin',filename:'GeometryOriginDialog.vue',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const script=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
test('compiled CORE20 actual dialog displays native plan and movement warning, Cancel autofocus, explicit button only, closed/commit disabled',async t=>{
 const received=[],plan=fixture('BOUNDING_BOX_CENTER',[5,3,1]),props=Vue.shallowReactive({open:true,sequence:7,objectName:plan.object,plan:null,stage:'原生预检',committing:false})
 const C=Vue.defineComponent({props:['open','sequence','objectName','plan','stage','committing'],emits:['cancel','confirm'],render,setup(p,ctx){
  const args={computed:Vue.computed,shallowRef:Vue.shallowRef,nextTick:Vue.nextTick,defineProps:()=>p,defineEmits:()=>ctx.emit}
  return {...args,...new Function(...Object.keys(args),script+'\nreturn {valid,apply,focusCancel,cancelButton,emit}')(...Object.values(args))}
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
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...props,onConfirm:x=>received.push(['confirm',x]),onCancel:()=>received.push(['cancel'])})})
 for(const n of ['Root','Portal','Overlay','Content','Title','Description','Close'])
  app.component('Dialog'+n,Vue.defineComponent({setup(_,{slots}){return ()=>Vue.h('stub-'+n,slots.default?.())}}))
 app.mount(root);t.after(()=>app.unmount())
 const button=()=>walk(root,n=>n.tag==='button'&&text(n)==='移动几何体并写入存档')[0]
 const cancel=()=>walk(root,n=>n.tag==='button'&&text(n)==='取消')[0]
 const content=walk(root,n=>n.tag==='stub-Content')[0]
 assert.equal(content.props['data-geometry-owner'],7)
 let prevented=false;content.props.onOpenAutoFocus({preventDefault(){prevented=true}});await Vue.nextTick()
 assert.equal(prevented,true);assert.equal(focused,cancel())
 assert.match(text(root),/场景中的几何体会实际移动/);assert.match(text(root),/不是移动对象原点/)
 assert.equal(button().props.type,'button');assert.equal(button().props.disabled,true);assert.equal(walk(root,n=>n.tag==='form').length,0)
 button().props.onClick();assert.deepEqual(received,[])
 props.plan=plan;props.stage='原生预检通过';await Vue.nextTick()
 assert.match(text(root),/网格：Mesh A/);assert.match(text(root),/边界框中心 Bounds/);assert.match(text(root),/4，2，1/)
 assert.match(text(root),/固定对象原点（世界）：10，-5，2/);assert.equal(button().props.disabled,false)
 button().props.onClick();assert.deepEqual(received,[['confirm',{sequence:7,plan}]])
 props.committing=true;await Vue.nextTick();assert.equal(button().props.disabled,true);button().props.onClick();assert.equal(received.length,1)
 props.committing=false;props.objectName='Foreign';await Vue.nextTick();assert.equal(button().props.disabled,true)
 props.objectName=plan.object;props.open=false;await Vue.nextTick();assert.equal(button().props.disabled,true)
})
