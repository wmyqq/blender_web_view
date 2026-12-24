import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-05/add-menu.mjs'
import {stepMenuSelection} from '../../../src/menu-search.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-05/ObjectAddMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'edit-add'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'ObjectAddMenu.vue',id:'edit-add',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'ObjectAddMenu.vue',id:'edit-add',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=500,height=500}={}){
 const events=[],listeners=new Map(),doc={
  activeElement:null,
  addEventListener:(kind,fn)=>listeners.set('doc:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('doc:'+kind)===fn)listeners.delete('doc:'+kind)}
 }
 const prev=globalThis.document;globalThis.document=doc;t.after(()=>{globalThis.document=prev})
 const win={innerWidth:900,innerHeight:700,addEventListener:(kind,fn)=>listeners.set('win:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('win:'+kind)===fn)listeners.delete('win:'+kind)}}
 function walk(n,p){return [...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]}
 function node(tag,text=''){
  return {tag,text,children:[],parent:null,props:{},isConnected:true,value:'',offsetHeight:275,offsetTop:26,scrollTop:0,
   focus(){doc.activeElement=this},scrollIntoView(){this.scrolled=true},contains(n){return this===n||this.children.some(c=>c.contains(n))},
   querySelector(sel){
    const m=sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/)
    return m?walk(this,n=>Object.hasOwn(n.props,m[1])&&n.props[m[1]]!==undefined&&(m[2]===undefined||String(n.props[m[1]])===m[2]))[0]??null:null
   },addEventListener(){},removeEventListener(){}
  }
 }
 function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root'),canvas=node('canvas'),other=node('button')
 doc.body=body;doc.activeElement=canvas
 canvas.getBoundingClientRect=()=>({left:90,top:70,right:90+width,bottom:70+height})
 const props=Vue.reactive({enabled:true})
 let api
 const C=Vue.defineComponent({components:{Icon:()=>Vue.h('i')},props:['enabled'],emits:['add','cancel'],render,setup(p,ctx){
  const args={...logic,stepMenuSelection,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,
   ref:Vue.ref,shallowRef:Vue.shallowRef,watch:Vue.watch,defineProps:()=>p,defineEmits:()=>ctx.emit,defineExpose:()=>{},
   window:win,document:doc}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {openAt,close,isOpen,open,stage,active,entries,query,results,add,onKey,mainPosition,subPosition,main,search,shell,outside,editOnly,pixelStyle,backdropStyle,MESH_PRIMITIVES,narrow,rootActive,categories,highlightSearch,openSearch,openMesh,enter,reflow,sub,meshButton}')(...Object.values(args))
  return api
 }})
 const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:s=>s==='body'?body:null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
 })
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{enabled:props.enabled,onAdd:(...args)=>events.push(['add',...args]),onCancel:(...args)=>events.push(['cancel',...args])})})
 app.mount(root);t.after(()=>app.unmount())
 async function flush(){for(let i=0;i<8;i++)await Vue.nextTick()}
 const press=(key,extra={})=>{const e={key,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true},...extra};api.onKey(e);return e}
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-kind'])
 return {a:api,props,events,doc,canvas,other,body,rows,press,flush,listeners}
}
test('Actual Vue edit Add direct native list and cursor clamped popup; keyboard focus/Arrow/Enter dispatch exactly once',async t=>{
 const h=mount(t),a=h.a,request={mode:'edit',key:'doc2'}
 assert.equal(a.openAt({viewport:h.canvas,clientX:588,clientY:568,mode:'edit',request}),true)
 await h.flush()
 assert.equal(a.stage.value,'edit')
 assert.deepEqual(h.rows().map(x=>x.props['data-kind']),logic.EDIT_MESH_PRIMITIVES.map(x=>x.kind))
 assert.equal(h.doc.activeElement.props['data-kind'],'plane')
 const p=a.mainPosition.value
 assert.ok(p.x>=94&&p.x+p.width<=586&&p.y>=74&&p.y+275<=566);assert.equal(a.subPosition.value,null)
 assert.ok(h.press('ArrowDown').prevented);await h.flush();assert.equal(h.doc.activeElement.props['data-kind'],'cube')
 assert.ok(h.press('Enter').prevented);await h.flush()
 assert.deepEqual(h.events,[['add','cube',request]]);assert.equal(h.doc.activeElement,h.canvas);assert.equal(a.isOpen(),false)
 h.press('Enter',{repeat:true});assert.equal(h.events.length,1)
})
test('Actual Vue cancel Escape, external focus, mouse click and unsupported empty mesh; narrow edit panel is independent',async t=>{
 const h=mount(t,{width:260,height:280}),a=h.a,req={mode:'edit',key:'doc2'}
 assert.ok(a.openAt({viewport:h.canvas,clientX:200,clientY:220,mode:'edit',request:req}));await h.flush()
 assert.equal(a.add('empty'),undefined);assert.equal(a.isOpen(),true);assert.equal(h.events.length,0)
 assert.equal(h.press('Escape').prevented,true);await h.flush()
 assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.ok(a.openAt({viewport:h.canvas,mode:'edit',request:req}));await h.flush()
 h.doc.activeElement=h.other;a.outside({target:h.other});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]]);assert.equal(h.doc.activeElement,h.other)
 assert.ok(a.openAt({viewport:h.canvas,mode:'edit',request:req}));await h.flush()
 h.rows().find(x=>x.props['data-kind']==='monkey').props.onClick()
 await h.flush();assert.deepEqual(h.events.at(-1),['add','monkey',req]);assert.equal(a.isOpen(),false)
 assert.ok(a.openAt({viewport:h.canvas,mode:'edit',request:req}));await h.flush()
 h.props.enabled=false;await h.flush()
 assert.deepEqual(h.events.at(-1),['cancel',req]);assert.equal(a.isOpen(),false)
})
test('Actual Vue edit search cannot select Empty Mesh; original object root and nested Mesh list remain available',async t=>{
 const h=mount(t),a=h.a,req={mode:'edit',key:'doc2'}
 assert.ok(a.openAt({viewport:h.canvas,mode:'edit',request:req}));await h.flush()
 h.press('F3');await h.flush();assert.equal(a.stage.value,'search');assert.equal(h.doc.activeElement,a.search.value)
 a.query.value='Empty Mesh';await h.flush();assert.deepEqual(a.results.value,[]);assert.equal(h.rows().length,0)
 h.press('Enter');assert.equal(h.events.length,0)
 a.query.value='cube';await h.flush();assert.equal(h.rows()[0].props['data-kind'],'cube')
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['add','cube',req]])
 const obj={mode:'object',key:'doc3'}
 assert.ok(a.openAt({viewport:h.canvas,mode:'object',request:obj}));await h.flush()
 assert.equal(a.stage.value,'root');assert.equal(h.rows().length,0)
 h.press('ArrowRight');await h.flush();assert.equal(a.stage.value,'mesh')
 assert.deepEqual(h.rows().map(x=>x.props['data-kind']),logic.MESH_PRIMITIVES.map(x=>x.kind))
 h.rows().find(x=>x.props['data-kind']==='empty').props.onClick();await h.flush()
 assert.deepEqual(h.events.at(-1),['add','empty',obj])
})
