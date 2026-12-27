import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc'
import {compile} from '@vue/compiler-dom'
import * as Vue from 'vue'
import {useVertexCrease,vertexCreaseScope} from '../../../src/modules/mesh-82/vertex-crease.mjs'

const file='VertexCreaseDialog.vue'
const source=await readFile(new URL('../../../src/modules/mesh-82/'+file,import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const compiled=compileScript(descriptor,{id:'m82'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'m82',compilerOptions:{bindingMetadata:compiled.bindings}}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)

function fixture(){
  return {enabled:true,mode:'v',display:'edit',object:'Cube',revision:7,epoch:1,workspace:'model',ids:[2,0],
    mesh:{name:'Cube',editable:true,meshUsers:1,objectHidden:false,vertices:[[0,0,0],[1,0,0],[0,1,0]],hidden:{v:[]},vertexCreases:[[0,0.25]]}}
}
test('strict original POINT/FLOAT snapshots only: no hidden, ambiguous, over-cap or non-exclusive cage',()=>{
  const base=fixture()
  assert.deepEqual(vertexCreaseScope(base).values,[0,0.25])
  for(const mutate of [
    v=>v.enabled=false,v=>v.mode='e',v=>v.display='object',v=>v.mesh.editable=false,
    v=>v.mesh.meshUsers=2,v=>v.mesh.objectHidden=true,v=>v.mesh.name='Other',
    v=>v.revision=undefined,v=>v.epoch=-1,v=>v.mesh.hidden.v.push(2),
    v=>v.ids=[],v=>v.ids=[0,0],v=>v.ids=[3],v=>v.ids=[0.1],v=>v.ids=Array.from({length:2001},(_,i)=>i),
    v=>v.mesh.vertexCreases=null,v=>v.mesh.vertexCreases=[[0,NaN]],v=>v.mesh.vertexCreases=[[0,1.1]],
    v=>v.mesh.vertexCreases=[[3,1]],v=>v.mesh.vertexCreases=[[1,0.4],[1,0.2]]
  ]){const v=fixture();mutate(v);assert.equal(vertexCreaseScope(v),null)}
})
function session(t){
  const live=Vue.reactive(fixture()),calls=[],scope=Vue.effectScope()
  const ctl=scope.run(()=>useVertexCrease(()=>live,(...args)=>{calls.push(args);return true}))
  t.after(()=>scope.stop());return {live,calls,ctl}
}
test('selection order, revision, epoch, object/cage, workspace, mode and permission changes retire a draft synchronously, ABA included',t=>{
  for(const mutate of [v=>v.ids.reverse(),v=>v.revision++,v=>v.epoch++,v=>v.object='Other',v=>v.mesh={...v.mesh},
    v=>v.workspace='other',v=>v.mode='e',v=>v.enabled=false,v=>v.mesh.hidden.v.push(2),v=>v.mesh.vertexCreases=[[0,0.5]]]){
    const {live,calls,ctl}=session(t);assert.equal(ctl.open(),true);ctl.setValue(0.5)
    mutate(live);assert.equal(ctl.isOpen,false);Object.assign(live,fixture())
    assert.equal(ctl.apply(),false);assert.deepEqual(calls,[])
  }
})
test('unset/mixed, invalid, unchanged Float32 values do not write; an exact non-bin value and zero can be confirmed',t=>{
  const {live,calls,ctl}=session(t);assert.ok(ctl.open());assert.equal(ctl.value,null)
  for(const n of [null,'1','',true,Infinity,NaN,-1,1.01]){ctl.setValue(n);assert.equal(ctl.apply(),false)}
  assert.deepEqual(calls,[]);ctl.setValue(0.372831);assert.ok(ctl.apply());assert.equal(ctl.apply(),false)
  assert.deepEqual(calls,[['vertex_crease',{mode:'v',ids:[2,0],value:0.372831},'Cube']])
  live.ids=[0];assert.ok(ctl.open());assert.equal(ctl.value,0.25);ctl.setValue(0.250000000001)
  assert.equal(ctl.apply(),false);ctl.setValue(0);assert.ok(ctl.apply());assert.equal(calls[1][1].value,0)
})

// Mount the compiled SFC template and its actual script against a Vue custom
// renderer; Reka shell doubles expose semantic escape/update events, not Chrome.
function mount(t,controller){
  const restored=[]
  const pass=name=>Vue.defineComponent({name,setup(_,ctx){return ()=>Vue.h(name,ctx.slots.default?.())}})
  const components=Object.fromEntries(['DialogPortal','DialogOverlay','DialogContent','DialogTitle','DialogDescription'].map(n=>[n,pass(n)]))
  components.DialogRoot=Vue.defineComponent({props:{open:Boolean},emits:['update:open'],setup:(p,ctx)=>()=>Vue.h('dialog-root',{onDismiss:()=>ctx.emit('update:open',false)},p.open?ctx.slots.default?.():[])})
  const C=Vue.defineComponent({components,props:{controller:{type:Object,required:true}},emits:['restore-focus'],render,
    setup(props,ctx){return new Function('defineProps','defineEmits',
      descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+'\nreturn {restore}')( ()=>props,()=>ctx.emit )}})
  const node=(tag,text='')=>({tag,text,props:{},children:[],parent:null})
  const remove=n=>{if(n.parent){const i=n.parent.children.indexOf(n);if(i>=0)n.parent.children.splice(i,1);n.parent=null}}
  const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
    insert(n,p,a){remove(n);n.parent=p;const i=p.children.indexOf(a);if(i<0)p.children.push(n);else p.children.splice(i,0,n)},
    remove,patchProp(n,k,_,v){n.props[k]=v},setText(n,t){n.text=t},setElementText(n,t){n.text=t;n.children=[]},
    parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null})
  const root=node('root'),app=renderer.createApp({setup:()=>()=>Vue.h(C,{controller,onRestoreFocus:()=>restored.push(true)})})
  app.mount(root);t.after(()=>app.unmount())
  const walk=n=>[n,...n.children.flatMap(walk)]
  const find=(tag,props={})=>walk(root).find(n=>n.tag===tag&&Object.keys(props).every(k=>n.props[k]===props[k]))
  return {find,restored}
}
test('Vue dialog: mixed value, valid input, submit once, Esc/cancel/dismiss and stale submit all stay read-only until confirmation',async t=>{
  const {live,calls,ctl}=session(t),{find}=mount(t,ctl)
  const launch=async()=>{assert.ok(ctl.open());await Vue.nextTick()}
  await launch()
  let input=find('input');assert.equal(input.props.step,'any');assert.equal(input.props.value,'')
  assert.equal(find('button',{type:'submit'}).props.disabled,true)
  input.props.onInput({target:{valueAsNumber:0.373777}})
  await Vue.nextTick();assert.equal(find('button',{type:'submit'}).props.disabled,false)
  const submit=find('form').props.onSubmit
  submit({preventDefault(){}});submit({preventDefault(){}})
  assert.deepEqual(calls,[['vertex_crease',{mode:'v',ids:[2,0],value:0.373777},'Cube']])
  await launch();find('DialogContent').props.onEscapeKeyDown();assert.equal(ctl.isOpen,false)
  await launch();find('button',{type:'button'}).props.onClick();assert.equal(ctl.isOpen,false)
  await launch();find('dialog-root').props.onDismiss();assert.equal(ctl.isOpen,false)
  await launch();ctl.setValue(0.5);live.revision++;submit({preventDefault(){}})
  assert.equal(calls.length,1)
})
