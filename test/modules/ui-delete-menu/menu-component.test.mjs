import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-delete-menu/delete-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-delete-menu/DeletePointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'delete-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'DeletePointerMenu.vue',id:'delete-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'DeletePointerMenu.vue',id:'delete-menu',scoped:true}).errors,[])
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
   offsetHeight:350,scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-delete-pointer-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-delete-pointer-kind']===match?.[1])[0]}}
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
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,layer,active,position,popupStyle,maskStyle,openAt,close,choose,keys,outside,enabled,deleteRows}')(...Object.values(args))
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-delete-pointer-kind'])
 const mask=()=>walk(body,n=>n.props.class==='delete-pointer-mask')[0]
 function open(request={key:'doc2'},allowed=logic.deleteRows.map(r=>r.kind),point={x:685,y:565}){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers}
}

test('native order, unsupported choices always disabled, visible keyboard row and one pointer intent',async t=>{
 const h=mount(t),req={key:'doc'},allowed=['edges','only_edges_faces','dissolve-edges']
 assert.ok(h.open(req,[...allowed,'collapse','dissolve-faces']));await h.flush()
 const rows=h.rows()
 assert.deepEqual(rows.map(r=>r.props['data-delete-pointer-kind']),['vertices','edges','faces','only_edges_faces','only_faces','dissolve-vertices','dissolve-edges','dissolve-faces','limited-dissolve','collapse','edge-loops'])
 for(const row of rows){const kind=row.props['data-delete-pointer-kind'];assert.equal(row.props.disabled,!allowed.includes(kind))}
 for(const id of ['collapse','dissolve-faces']){const row=rows.find(r=>r.props['data-delete-pointer-kind']===id);assert.match(row.props.title,/尚未接入/);assert.equal(h.a.choose(id),false)}
 const ring=rows.find(r=>r.props['data-delete-pointer-kind']==='edge-loops');assert.equal(ring.props.disabled,true);assert.equal(h.a.choose('edge-loops'),false);
 const p=h.a.position.value;assert.ok(p.x>=94&&p.x+p.width<=686&&p.y>=74)
 assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'edges');assert.equal(h.doc.activeElement.scrolled,true)
 assert.equal(h.press('ArrowDown').prevented,true);assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'only_edges_faces')
 h.press('End');assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'dissolve-edges')
 h.press('ArrowUp');assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'only_edges_faces')
 assert.equal(h.press('Enter',{repeat:true}).prevented,true);assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','only_edges_faces',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.a.choose('edges'),false);assert.equal(h.listeners.size,0)
})
test('compiled Vue narrow menu, disabled and IME keys skip choices; Escape/mask/blur/outside cancel without mutation intent',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'doc'},allowed=['faces','only_faces','limited-dissolve']
 assert.ok(h.open(req,allowed));await h.flush()
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'faces')
 h.press('ArrowUp');assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'limited-dissolve')
 h.press('Home');assert.equal(h.doc.activeElement.props['data-delete-pointer-kind'],'faces')
 h.press('Enter',{isComposing:true});assert.equal(h.events.length,0)
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,allowed));await h.flush()
 h.mask().props.onClick({preventDefault(){},stopPropagation(){}});await h.flush();assert.equal(h.events.length,2)
 assert.ok(h.open(req,allowed));await h.flush()
 h.doc.activeElement=h.other;h.listeners.get('doc:focusin')({target:h.other});await h.flush();assert.equal(h.doc.activeElement,h.other)
 assert.ok(h.open(req,allowed));await h.flush()
 h.listeners.get('win:blur')();await h.flush();assert.equal(h.events.filter(x=>x[0]==='choose').length,0);assert.equal(h.listeners.size,0)
})
test('all actual menu row types dispatch one bounded intent through click, disabled-only menu refuses open',async t=>{
 const h=mount(t)
 assert.equal(h.open({key:'no'},['collapse','dissolve-faces']),false)
 for(const kind of logic.actualDeleteActions){
  const req={kind};assert.ok(h.open(req,[kind]));await h.flush()
  h.rows().find(r=>r.props['data-delete-pointer-kind']===kind).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',kind,req]);assert.equal(h.doc.activeElement,h.canvas)
 }
 assert.equal(h.events.length,logic.actualDeleteActions.length)
})
