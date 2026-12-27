import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-similar-menu/similar-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-similar-menu/SimilarPointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'similar-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'SimilarPointerMenu.vue',id:'similar-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'SimilarPointerMenu.vue',id:'similar-menu',scoped:true}).errors,[])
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
   offsetHeight:350,scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-similar-pointer-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-similar-pointer-kind']===match?.[1])[0]}}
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
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,layer,active,position,popupStyle,maskStyle,openAt,close,choose,keys,outside,enabled,rows}')(...Object.values(args))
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-similar-pointer-kind'])
 const mask=()=>walk(body,n=>n.props.class==='similar-pointer-mask')[0]
 function open(request={key:'doc2'},allowed=logic.similarRows.map(r=>r.kind),point={x:685,y:565},mode='e'){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,mode})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers}
}
const edge=['EDGE_LENGTH','EDGE_DIR','EDGE_FACES','EDGE_FACE_ANGLE','EDGE_CREASE','EDGE_BEVEL','EDGE_SEAM','EDGE_SHARP','EDGE_FREESTYLE']
const face=['FACE_MATERIAL','FACE_AREA','FACE_SIDES','FACE_PERIMETER','FACE_NORMAL','FACE_COPLANAR','FACE_SMOOTH','FACE_FREESTYLE']
const kind=r=>r.props['data-similar-pointer-kind']
test('compiled Vue exact contextual native enum order, disabled choices, one focus-safe dispatch',async t=>{
 const h=mount(t),req={key:'doc'}
 assert.ok(h.open(req,[...edge,'FACE_AREA','FACE_REGIONS']));await h.flush()
 const rows=h.rows()
 assert.deepEqual(rows.map(kind),['EDGE_LENGTH','EDGE_DIR','EDGE_FACES','EDGE_FACE_ANGLE','EDGE_CREASE','EDGE_BEVEL','EDGE_SEAM','EDGE_SHARP','EDGE_FREESTYLE','FACE_REGIONS'])
 for(const row of rows)assert.equal(row.props.disabled,!edge.includes(kind(row)))
 assert.equal(h.a.choose('FACE_REGIONS'),false)
 assert.equal(h.doc.activeElement.props['data-similar-pointer-kind'],'EDGE_LENGTH')
 assert.ok(h.doc.activeElement.scrolled)
 h.press('ArrowDown');assert.equal(h.doc.activeElement.props['data-similar-pointer-kind'],'EDGE_DIR')
 h.press('End');assert.equal(h.doc.activeElement.props['data-similar-pointer-kind'],'EDGE_FREESTYLE')
 h.press('Enter',{repeat:true});assert.equal(h.events.length,0)
 h.press('Enter');await h.flush()
 assert.deepEqual(h.events,[['choose','EDGE_FREESTYLE',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
})
test('vertex domain enables native normal and adjacency counts; other entries disabled',async t=>{
 const h=mount(t),req={key:'vertices'}
 assert.ok(h.open(req,['VERT_NORMAL','VERT_FACES','VERT_GROUPS','VERT_EDGES','VERT_CREASE'],{x:180,y:200},'v'));await h.flush()
 assert.deepEqual(h.rows().map(kind),['VERT_NORMAL','VERT_FACES','VERT_GROUPS','VERT_EDGES','VERT_CREASE','FACE_REGIONS'])
 assert.deepEqual(h.rows().filter(r=>!r.props.disabled).map(kind),['VERT_NORMAL','VERT_FACES','VERT_GROUPS','VERT_EDGES','VERT_CREASE']);assert.equal(kind(h.doc.activeElement),'VERT_NORMAL')
 assert.equal(h.a.choose('FACE_REGIONS'),false);assert.equal(h.events.length,0)
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 assert.equal(h.doc.activeElement,h.canvas)
})
test('compiled Vue face contextual order, narrow viewport, pointer/IME/focus cancellation and actual routes only',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'face'}
 assert.ok(h.open(req,[...face,'FACE_REGIONS'],{x:250,y:220},'f'));await h.flush()
 assert.deepEqual(h.rows().map(kind),['FACE_MATERIAL','FACE_AREA','FACE_SIDES','FACE_PERIMETER','FACE_NORMAL','FACE_COPLANAR','FACE_SMOOTH','FACE_FREESTYLE','FACE_REGIONS'])
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 assert.equal(h.doc.activeElement.props['data-similar-pointer-kind'],'FACE_MATERIAL')
 h.press('ArrowUp');assert.equal(h.doc.activeElement.props['data-similar-pointer-kind'],'FACE_FREESTYLE')
 h.press('Enter',{isComposing:true});assert.equal(h.events.length,0)
 h.mask().props.onClick({preventDefault(){},stopPropagation(){}});await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 for(const id of face){
  const one={id};assert.ok(h.open(one,[id],{x:250,y:220},'f'));await h.flush()
  h.rows().find(r=>kind(r)===id).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',id,one])
 }
 assert.ok(h.open(req,face,{x:250,y:220},'f'));await h.flush()
 h.doc.activeElement=h.other;h.listeners.get('doc:focusin')({target:h.other});await h.flush()
 assert.equal(h.doc.activeElement,h.other);assert.deepEqual(h.events.at(-1),['cancel',req])
 assert.ok(h.open(req,face,{x:250,y:220},'f'));await h.flush()
 h.listeners.get('win:blur')();await h.flush();assert.deepEqual(h.events.at(-1),['cancel',req])
 assert.equal(h.events.filter(x=>x[0]==='choose').length,8);assert.equal(h.listeners.size,0)
})
