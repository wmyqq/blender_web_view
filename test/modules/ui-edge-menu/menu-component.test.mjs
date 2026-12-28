import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-edge-menu/edge-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-edge-menu/EdgePointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'edge-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'EdgePointerMenu.vue',id:'edge-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'EdgePointerMenu.vue',id:'edge-menu',scoped:true}).errors,[])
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
   offsetHeight:350,scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-edge-pointer-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-edge-pointer-kind']===match?.[1])[0]}}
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-edge-pointer-kind'])
 const mask=()=>walk(body,n=>n.props.class==='edge-pointer-mask')[0]
 function open(request={key:'doc2'},allowed=logic.edgeRows.map(r=>r.kind),point={x:685,y:565},mode='e'){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,mode})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers}
}

const kind=r=>r.props['data-edge-pointer-kind']
const order=['EXTRUDE','BEVEL','BRIDGE','SCREW','SUBDIVIDE','SUBDIVIDE_RING','UNSUBDIVIDE','ROTATE_CW','ROTATE_CCW','EDGE_SLIDE','EDGE_COLLAPSE','EDGE_SPLIT','LOOP_CUT','OFFSET_LOOPS','FILL_HOLES','BEVEL_WEIGHT','CREASE','MARK_SEAM','CLEAR_SEAM','MARK_SHARP','CLEAR_SHARP','MARK_SHARP_VERTS','CLEAR_SHARP_VERTS','SHARPNESS_ANGLE','MARK_FREESTYLE','CLEAR_FREESTYLE']
test('compiled Vue native edge menu ordered rows, separators, injection-resistant enabled list and one focus-safe choice',async t=>{
 const h=mount(t),req={key:'doc'},allowed=['BEVEL','LOOP_CUT','MARK_SEAM']
 assert.ok(h.open(req,[...allowed,'EDGE_SLIDE']));await h.flush()
 assert.deepEqual(h.rows().map(kind),order)
 for(const row of h.rows())assert.equal(row.props.disabled,![...allowed].includes(kind(row)),kind(row))
 assert.equal(h.a.choose('SCREW'),false)
 assert.equal(h.doc.activeElement.props['data-edge-pointer-kind'],'BEVEL')
 h.press('ArrowDown');assert.equal(h.doc.activeElement.props['data-edge-pointer-kind'],'LOOP_CUT')
 h.press('End');assert.equal(h.doc.activeElement.props['data-edge-pointer-kind'],'MARK_SEAM')
 h.press('Enter',{repeat:true});h.press('Enter',{isComposing:true});assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','MARK_SEAM',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
})
test('compiled Vue rejects wrong domain, clamps narrow viewport and cancels on Escape/blur/outside without choosing',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'doc'}
 assert.equal(h.open(req,['BEVEL'],{x:250,y:220},'v'),false)
 assert.ok(h.open(req,[],{x:250,y:220},'e'));await h.flush()
 assert.ok(h.rows().every(r=>r.props.disabled));assert.equal(h.doc.activeElement.props.role,'menu')
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 h.press('Enter');assert.equal(h.events.length,0);h.press('Escape');await h.flush()
 assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,['BEVEL']));await h.flush();h.listeners.get('win:blur')();await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]])
 assert.ok(h.open(req,['BEVEL']));await h.flush();h.listeners.get('doc:pointerdown')({target:h.other});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req],['cancel',req]])
})

test('compiled native SUBDIVIDE row remains disabled without a matching scoped allow-list and dispatches a single explicit intent',async t=>{
 const h=mount(t),req={key:'wire'}
 assert.ok(h.open(req,['BEVEL']));await h.flush();assert.equal(h.a.choose('SUBDIVIDE'),false)
 h.press('Escape');await h.flush()
 assert.ok(h.open(req,['SUBDIVIDE']));await h.flush();assert.equal(h.a.choose('SUBDIVIDE'),true);await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','SUBDIVIDE',req])
 assert.equal(h.a.choose('SUBDIVIDE'),false)
})

test('MESH87/88 advanced edge rows stay disabled without capability and emit one intent when enabled',async t=>{
 const req={key:'advanced'}
 const disabled=mount(t);assert.ok(disabled.open(req,['CREASE']));await disabled.flush()
 for(const id of ['SHARPNESS_ANGLE','OFFSET_LOOPS'])assert.equal(disabled.rows().find(r=>kind(r)===id).props.disabled,true)
 disabled.press('Escape');await disabled.flush()
 for(const id of ['SHARPNESS_ANGLE','OFFSET_LOOPS']){
  const h=mount(t);assert.ok(h.open(req,[id]));await h.flush();const row=h.rows().find(r=>kind(r)===id)
  assert.equal(row.props.disabled,false);row.props.onClick();await h.flush();assert.deepEqual(h.events.at(-1),['choose',id,req])
 }
})
