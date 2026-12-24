import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-merge-menu/merge-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-merge-menu/MergePointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'merge-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'MergePointerMenu.vue',id:'merge-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'MergePointerMenu.vue',id:'merge-menu',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=600,height=500}={}){
 const events=[],listeners=new Map(),resizeObservers=[],doc={
  activeElement:null,
  addEventListener:(kind,fn)=>listeners.set('doc:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('doc:'+kind)===fn)listeners.delete('doc:'+kind)}
 }
 const win={innerWidth:1000,innerHeight:800,addEventListener:(kind,fn)=>listeners.set('win:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('win:'+kind)===fn)listeners.delete('win:'+kind)}}
 function walk(n,p){return [...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]}
 function node(tag,text=''){
  return {tag,text,children:[],parent:null,props:{},isConnected:true,
   focus(){doc.activeElement=this},contains(n){return this===n||this.children.some(c=>c.contains(n))},
   offsetHeight:220,querySelector(sel){const match=/data-merge-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-merge-kind']===match?.[1])[0]}}
 }
 function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root'),canvas=node('canvas'),other=node('button')
 canvas.ownerDocument=doc;doc.activeElement=canvas
 canvas.getBoundingClientRect=()=>({left:90,top:70,right:90+width,bottom:70+height})
 class ResizeObserver{constructor(fn){this.notify=fn;resizeObservers.push(this)}observe(){}disconnect(){this.disconnected=true}}
 let api
 const C=Vue.defineComponent({emits:['choose','cancel'],render,setup(_,ctx){
  const args={...logic,visibleViewport,fitPopup,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref:Vue.ref,shallowRef:Vue.shallowRef,
   defineEmits:()=>ctx.emit,defineExpose:()=>{},window:win,document:doc,ResizeObserver}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,layer,active,position,popupStyle,maskStyle,openAt,close,choose,keys,outside,enabled,mergeRows}')(...Object.values(args))
  return api
 }})
 const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:s=>s==='body'?body:null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
 })
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{onChoose:(...args)=>events.push(['choose',...args]),onCancel:(...args)=>events.push(['cancel',...args])})})
 app.mount(root);t.after(()=>app.unmount())
 async function flush(){for(let i=0;i<6;i++)await Vue.nextTick()}
 const press=(key,extra={})=>{const e={key,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true},...extra};api.keys(e);return e}
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-merge-kind'])
 const mask=()=>walk(body,n=>n.props.class==='merge-mask')[0]
 function open(request={key:'doc2'},allowed=logic.mergeRows.map(r=>r.kind),point={x:685,y:565},collapseEnabled=false){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,collapseEnabled})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers}
}
test('native merge list order, Collapse disabled without explicit capability and exact viewport clipping',async t=>{
 const h=mount(t),req={key:'doc'}
 assert.ok(h.open(req,['FIRST','LAST','CENTER','CURSOR','DISTANCE','COLLAPSE']));await h.flush()
 const rows=h.rows()
 assert.deepEqual(rows.map(r=>r.props['data-merge-kind']),['FIRST','LAST','CENTER','CURSOR','COLLAPSE','DISTANCE'])
 assert.equal(rows.find(r=>r.props['data-merge-kind']==='COLLAPSE').props.disabled,true)
 assert.match(rows.find(r=>r.props['data-merge-kind']==='COLLAPSE').props.title,/不支持面塌陷/)
 assert.equal(h.a.choose('COLLAPSE'),false);assert.equal(h.events.length,0)
 const p=h.a.position.value;assert.ok(p.x>=94&&p.x+p.width<=686&&p.y>=74)
 assert.equal(h.doc.activeElement.props['data-merge-kind'],'FIRST')
 assert.equal(h.press('ArrowDown').prevented,true);assert.equal(h.doc.activeElement.props['data-merge-kind'],'LAST')
 h.press('End');assert.equal(h.doc.activeElement.props['data-merge-kind'],'DISTANCE')
 h.press('ArrowUp');assert.equal(h.doc.activeElement.props['data-merge-kind'],'CURSOR')
 assert.equal(h.press('Enter',{repeat:true}).prevented,true);assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','CURSOR',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.a.choose('DISTANCE'),false);assert.equal(h.listeners.size,0)
})
test('compiled Vue narrow viewport and unproven order skip disabled rows, cancel/outside/blur no selection',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'doc'},allowed=['CENTER','CURSOR','DISTANCE']
 assert.ok(h.open(req,allowed));await h.flush()
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 for(const kind of ['FIRST','LAST','COLLAPSE'])assert.equal(h.rows().find(r=>r.props['data-merge-kind']===kind).props.disabled,true)
 assert.equal(h.doc.activeElement.props['data-merge-kind'],'CENTER')
 h.press('ArrowUp');assert.equal(h.doc.activeElement.props['data-merge-kind'],'DISTANCE')
 h.press('Home');assert.equal(h.doc.activeElement.props['data-merge-kind'],'CENTER')
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,allowed));await h.flush()
 h.mask().props.onClick({preventDefault(){},stopPropagation(){}});await h.flush()
 assert.equal(h.events.length,2)
 assert.ok(h.open(req,allowed));await h.flush()
 h.doc.activeElement=h.other;h.listeners.get('doc:focusin')({target:h.other});await h.flush()
 assert.equal(h.doc.activeElement,h.other)
 assert.ok(h.open(req,allowed));await h.flush()
 h.listeners.get('win:blur')();await h.flush()
 assert.equal(h.events.filter(x=>x[0]==='choose').length,0);assert.equal(h.listeners.size,0)
})
test('pointer click emits precisely one supported merge intent; physical backing mask never selects',async t=>{
 const h=mount(t)
 for(const kind of ['FIRST','LAST','CENTER','CURSOR','DISTANCE']){
  const req={kind};assert.ok(h.open(req));await h.flush()
  h.rows().find(r=>r.props['data-merge-kind']===kind).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',kind,req]);assert.equal(h.doc.activeElement,h.canvas)
  assert.equal(h.a.choose(kind),false)
 }
 assert.equal(h.events.length,5)
})
test('reopening follows current pointer; unchanged ResizeObserver does not close, actual geometry change and outside pointer cancel',async t=>{
 const h=mount(t),req={key:'position'}
 assert.ok(h.open(req,undefined,{x:110,y:110}));await h.flush()
 const first=h.a.position.value;assert.deepEqual([first.x,first.y],[110,110])
 h.resizeObservers.at(-1).notify();assert.ok(h.a.session.value)
 h.press('Escape');await h.flush();assert.ok(h.resizeObservers.at(-1).disconnected)
 assert.ok(h.open(req,undefined,{x:190,y:180}));await h.flush()
 assert.deepEqual([h.a.position.value.x,h.a.position.value.y],[190,180])
 h.canvas.getBoundingClientRect=()=>({left:95,top:70,right:695,bottom:570});h.resizeObservers.at(-1).notify();await h.flush()
 assert.equal(h.a.session.value,null);assert.equal(h.events.filter(e=>e[0]==='choose').length,0)
 assert.ok(h.open(req));await h.flush();h.listeners.get('doc:pointerdown')({target:h.other});await h.flush()
 assert.equal(h.a.session.value,null);assert.equal(h.events.filter(e=>e[0]==='choose').length,0)
})
test('compiled Vue Collapse is enabled only with explicit capability plus allowed row; click emits one isolated intent',async t=>{
 const h=mount(t),req={key:'wire'}
 assert.ok(h.open(req,['CENTER','COLLAPSE','DISTANCE'],{x:400,y:300},true));await h.flush()
 const row=h.rows().find(r=>r.props['data-merge-kind']==='COLLAPSE')
 assert.equal(row.props.disabled,false);assert.match(row.props.title,/完整独立开放线链/)
 row.props.onClick();await h.flush()
 assert.deepEqual(h.events,[['choose','COLLAPSE',req]])
 assert.equal(h.a.choose('COLLAPSE'),false)
 assert.ok(h.open(req,['CENTER','DISTANCE'],{x:400,y:300},true));await h.flush()
 assert.equal(h.rows().find(r=>r.props['data-merge-kind']==='COLLAPSE').props.disabled,true)
 assert.equal(h.a.choose('COLLAPSE'),false)
})
