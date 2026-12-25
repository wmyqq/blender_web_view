import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-face-menu/face-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-face-menu/FacePointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'face-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'FacePointerMenu.vue',id:'face-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'FacePointerMenu.vue',id:'face-menu',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=600,height=500,beforeBeautify=null}={}){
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
   offsetHeight:350,scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-face-pointer-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-face-pointer-kind']===match?.[1])[0]}}
 }
 function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root'),canvas=node('canvas'),other=node('button')
 canvas.ownerDocument=doc;doc.activeElement=canvas
 canvas.getBoundingClientRect=()=>({left:90,top:70,right:90+width,bottom:70+height})
 class ResizeObserver{constructor(fn){this.notify=fn;resizeObservers.push(this)}observe(){}disconnect(){this.disconnected=true}}
 let api
 const C=Vue.defineComponent({emits:['choose','cancel'],render,setup(_,ctx){
  const args={...logic,visibleViewport,fitPopup,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref:Vue.ref,shallowRef:Vue.shallowRef,
   defineEmits:()=>ctx.emit,defineProps:()=>({beforeBeautify}),defineExpose:()=>{},window:win,document:doc,ResizeObserver}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,layer,active,position,popupStyle,maskStyle,openAt,close,choose,keys,outside,enabled,route,rows}')(...Object.values(args))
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-face-pointer-kind'])
 const mask=()=>walk(body,n=>n.props.class==='face-pointer-mask')[0]
 function open(request={key:'doc2'},allowed=logic.faceRows.map(r=>r.kind),point={x:685,y:565},mode='f',beautify=false){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,mode,beautify})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers}
}

const kind=r=>r.props['data-face-pointer-kind']
const order=['EXTRUDE','EXTRUDE_NORMALS','EXTRUDE_INDIVIDUAL','INSET','POKE','TRIANGULATE','TRIS_TO_QUADS','SOLIDIFY','WIREFRAME','FILL','FILL_GRID','BEAUTIFY_FILL','INTERSECT','INTERSECT_BOOLEAN','FACE_SPLIT_BY_EDGES','SHADE_SMOOTH','SHADE_FLAT','FACE_DATA']
test('compiled Vue native face menu exact order and grouping, disables unsupported injection, keyboard and pointer choose one existing route',async t=>{
 const h=mount(t),req={key:'doc'},allowed=['EXTRUDE','TRIANGULATE','SHADE_FLAT']
 assert.ok(h.open(req,[...allowed,'WIREFRAME','FILL','FACE_DATA','FACE_SPLIT_BY_EDGES']));await h.flush()
 assert.deepEqual(h.rows().map(kind),order)
 for(const row of h.rows())assert.equal(row.props.disabled,!allowed.includes(kind(row)))
 assert.equal(h.a.choose('FACE_SPLIT_BY_EDGES'),false);assert.equal(h.a.choose('FACE_DATA'),false)
 assert.deepEqual(logic.faceRows.filter(r=>r.separator).map(r=>r.kind),['INSET','FILL','INTERSECT','FACE_SPLIT_BY_EDGES','SHADE_SMOOTH','FACE_DATA'])
 assert.equal(h.doc.activeElement.props['data-face-pointer-kind'],'EXTRUDE')
 h.press('ArrowDown');assert.equal(h.doc.activeElement.props['data-face-pointer-kind'],'TRIANGULATE')
 h.press('End');assert.equal(h.doc.activeElement.props['data-face-pointer-kind'],'SHADE_FLAT')
 h.press('Enter',{repeat:true});h.press('Enter',{isComposing:true});assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','SHADE_FLAT',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
 for(const id of logic.faceRows.filter(r=>r.route).map(r=>r.kind)){
  const one={id};assert.ok(h.open(one,[id]));await h.flush()
  h.rows().find(r=>kind(r)===id).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',id,one])
 }
})
test('compiled Vue face popup rejects non-face scope, clips narrow viewport, Escape/blur/outside cancellation never dispatches',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'doc'}
 assert.equal(h.open(req,['INSET'],{x:250,y:220},'v'),false);assert.equal(h.open(req,['INSET'],{x:250,y:220},'e'),false)
 assert.ok(h.open(req,[],{x:250,y:220},'f'));await h.flush()
 assert.ok(h.rows().every(r=>r.props.disabled));assert.equal(h.doc.activeElement.props.role,'menu')
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 h.press('Enter');assert.equal(h.events.length,0);h.press('Escape');await h.flush()
 assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,['INSET']));await h.flush();h.listeners.get('win:blur')();await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]])
 assert.ok(h.open(req,['INSET']));await h.flush();h.listeners.get('doc:pointerdown')({target:h.other});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req],['cancel',req]])
})

test('actual Face component dedicated Beautify entry hook sees connected own portal/focused row before close, default injected row still disabled',async t=>{
 const events=[];let h
 const beforeBeautify=(entry,req)=>{assert.equal(entry.kind,'face');assert.equal(entry.portal,h.a.panel.value);assert.equal(entry.row,h.doc.activeElement);assert.ok(h.a.session.value);assert.ok(entry.portal.contains(entry.row));events.push({event:entry.event,req});return req.allow===true}
 h=mount(t,{beforeBeautify});const a={allow:true}
 assert.ok(h.open(a,['BEAUTIFY_FILL']));await h.flush();assert.equal(h.rows().find(r=>kind(r)==='BEAUTIFY_FILL').props.disabled,true);assert.equal(h.a.choose('BEAUTIFY_FILL'),false);h.a.close()
 assert.ok(h.open(a,['BEAUTIFY_FILL'],undefined,'f',true));await h.flush();const row=h.rows().find(r=>kind(r)==='BEAUTIFY_FILL')
 assert.equal(row.props.disabled,false);const event={type:'click',target:row};row.props.onClick(event);await h.flush()
 assert.equal(events.length,1);assert.equal(events[0].event,event);assert.deepEqual(h.events.at(-1),['choose','BEAUTIFY_FILL',a]);assert.equal(h.doc.activeElement,h.canvas)
 const denied={allow:false};assert.ok(h.open(denied,['BEAUTIFY_FILL'],undefined,'f',true));await h.flush();h.press('Enter',{type:'keydown',target:h.doc.activeElement});assert.equal(h.events.at(-1)[1],'BEAUTIFY_FILL');assert.ok(h.a.session.value);h.a.close()
})
