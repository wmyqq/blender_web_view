import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-vertex-menu/vertex-menu.mjs'
import {visibleViewport,fitPopup} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-vertex-menu/VertexPointerMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'vertex-menu'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'VertexPointerMenu.vue',id:'vertex-menu',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'VertexPointerMenu.vue',id:'vertex-menu',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=600,height=500}={}){
 const events=[],listeners=new Map(),resizeObservers=[],measurements=[],doc={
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
   get offsetHeight(){measurements.push({style:{...this.props.style}});return 350},scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-vertex-pointer-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-vertex-pointer-kind']===match?.[1])[0]}}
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-vertex-pointer-kind'])
 const mask=()=>walk(body,n=>n.props.class==='vertex-pointer-mask')[0]
 function open(request={key:'doc2'},allowed=logic.vertexRows.map(r=>r.kind),point={x:685,y:565},mode='v'){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,mode})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers,measurements}
}

const kind=r=>r.props['data-vertex-pointer-kind']
const order=['EXTRUDE','DUPLI_EXTRUDE_CURSOR','BEVEL','NEW_EDGE_FACE','CONNECT_PATH','CONNECT_PAIRS','RIP','RIP_FILL','RIP_EXTEND','SLIDE','SMOOTH','SMOOTH_LAPLACIAN','CREASE','BLEND_SHAPE','PROPAGATE_SHAPES','VERTEX_GROUPS','HOOKS','VERTEX_PARENT']
test('compiled Vue exact native Vertex menu order, unsupported injection disabled and one focus-safe supported dispatch',async t=>{
 const h=mount(t),req={key:'doc'},allowed=['BEVEL','SLIDE','SMOOTH']
 assert.ok(h.open(req,[...allowed,'RIP','VERTEX_GROUPS']));await h.flush()
 assert.deepEqual(h.rows().map(kind),order)
 for(const row of h.rows())assert.equal(row.props.disabled,!allowed.includes(kind(row)))
 assert.equal(h.a.choose('EXTRUDE'),false);assert.equal(h.a.choose('VERTEX_GROUPS'),false)
 assert.deepEqual(logic.vertexRows.filter(r=>r.separator).map(r=>r.kind),['NEW_EDGE_FACE','RIP','SLIDE','CREASE','BLEND_SHAPE','VERTEX_GROUPS','VERTEX_PARENT'])
 assert.equal(h.doc.activeElement.props['data-vertex-pointer-kind'],'BEVEL')
 h.press('ArrowDown');assert.equal(h.doc.activeElement.props['data-vertex-pointer-kind'],'SLIDE')
 h.press('End');assert.equal(h.doc.activeElement.props['data-vertex-pointer-kind'],'SMOOTH')
 h.press('Enter',{repeat:true});h.press('Enter',{isComposing:true});assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','SMOOTH',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
 for(const id of logic.vertexRows.filter(r=>r.route).map(r=>r.kind)){
  const one={id};assert.ok(h.open(one,[id]));await h.flush()
  h.rows().find(r=>kind(r)===id).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',id,one])
 }
})
test('compiled Vue refuses nonvertex domain, clamps narrow viewport, cancels on Escape/blur/outside without choosing',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'doc'}
 assert.equal(h.open(req,['SLIDE'],{x:250,y:220},'e'),false);assert.equal(h.open(req,['SLIDE'],{x:250,y:220},'f'),false)
 assert.ok(h.open(req,[],{x:250,y:220},'v'));await h.flush()
 assert.ok(h.rows().every(r=>r.props.disabled));assert.equal(h.doc.activeElement.props.role,'menu')
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 h.press('Enter');assert.equal(h.events.length,0);h.press('Escape');await h.flush()
 assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,['SLIDE']));await h.flush();h.listeners.get('win:blur')();await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]])
 assert.ok(h.open(req,['SLIDE']));await h.flush();h.listeners.get('doc:pointerdown')({target:h.other});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req],['cancel',req]])
})

test('Vertex popup measures the clamped bilingual width before anchoring, wraps narrow labels and retains vertical keyboard focus',async t=>{
 // This test checks actual compiled component styles/measurement sequencing,
 // not physical DOM layout; browser screenshots remain the layout oracle.
 const css=descriptor.styles[0].content
 assert.match(css,/\.vertex-pointer-popup\{[^}]*overflow-x:hidden;overflow-y:auto/)
 assert.match(css,/\.vertex-pointer-row\{[^}]*grid-template-columns:minmax\(0,1\.1fr\) minmax\(0,1fr\)[^}]*white-space:normal;overflow-wrap:anywhere/)
 assert.match(css,/@container \(max-width:280px\)\{\s*\.vertex-pointer-row\{grid-template-columns:minmax\(0,1fr\)/)
 const desktop=mount(t,{width:600,height:500}),narrow=mount(t,{width:190,height:170})
 for(const [h,expected] of [[desktop,420],[narrow,182]]){
  const req={key:'width'},allowed=['NEW_EDGE_FACE','SLIDE']
  assert.ok(h.open(req,allowed,{x:900,y:900}));await h.flush()
  assert.equal(h.measurements.at(-1).style.width,expected+'px')
  assert.equal(h.measurements.at(-1).style.visibility,'hidden')
  assert.equal(h.a.position.value.width,expected)
  assert.ok(h.a.position.value.x+h.a.position.value.width<=h.canvas.getBoundingClientRect().right-4)
  assert.ok(h.a.position.value.y+Math.min(350,h.a.position.value.maxHeight)<=h.canvas.getBoundingClientRect().bottom-4)
  h.press('End');assert.equal(kind(h.doc.activeElement),'SLIDE');assert.equal(h.doc.activeElement.scrolled,true)
  h.rows().find(r=>kind(r)==='NEW_EDGE_FACE').props.onClick();await h.flush()
  assert.deepEqual(h.events,[['choose','NEW_EDGE_FACE',req]])
  assert.equal(h.doc.activeElement,h.canvas)
 }
})

test('Vertex-only teleported layer isolates depth-sorted gizmo while open and stays below modal veil',async t=>{
 const compiled=compileStyle({source:descriptor.styles[0].content,filename:'VertexPointerMenu.vue',id:'vertex-menu',scoped:true})
 assert.deepEqual(compiled.errors,[])
 // Compiler must preserve the real global selector (gizmo belongs to App,
 // not this SFC). A conditional body:has() limits isolation to live UI20.
 assert.match(compiled.code,/body:has\(\.vertex-pointer-layer\) \.gizmo\s*\{isolation:isolate\}/)
 const globalCss=await readFile(new URL('../../../src/styles.css',import.meta.url),'utf8')
 const modalZ=Number(/\.veil\{[^}]*z-index:(\d+)/.exec(globalCss)?.[1])
 const helpZ=Number(/\.help\{[^}]*z-index:(\d+)/.exec(globalCss)?.[1])
 const layerZ=Number(/\.vertex-pointer-layer[^{}]*\{[^}]*z-index:(\d+)/.exec(compiled.code)?.[1])
 assert.equal(layerZ,16);assert.ok(layerZ<modalZ&&layerZ<helpZ)
 const h=mount(t);const req={key:'layer'}
 const hasLayer=()=>h.body.children.some(n=>n.props.class==='vertex-pointer-layer')
 assert.equal(hasLayer(),false);assert.ok(h.open(req,['NEW_EDGE_FACE']));await h.flush();assert.equal(hasLayer(),true)
 h.press('Escape');await h.flush();assert.equal(hasLayer(),false)
 assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 // Browser overlap/hit-testing is deliberately left to the physical pass.
})

test('compiled native EXTRUDE row remains disabled without a matching scoped allow-list and dispatches a single explicit intent',async t=>{
 const h=mount(t),req={key:'wire'}
 assert.ok(h.open(req,['BEVEL']));await h.flush();assert.equal(h.a.choose('EXTRUDE'),false)
 h.press('Escape');await h.flush()
 assert.ok(h.open(req,['EXTRUDE']));await h.flush();assert.equal(h.a.choose('EXTRUDE'),true);await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','EXTRUDE',req])
 assert.equal(h.a.choose('EXTRUDE'),false)
})

test('Vertex Crease row remains disabled without scoped capability and dispatches exactly one explicit intent',async t=>{
 const h=mount(t),req={key:'crease'}
 assert.ok(h.open(req,['SMOOTH']));await h.flush()
 assert.equal(h.rows().find(r=>kind(r)==='CREASE').props.disabled,true)
 h.press('Escape');await h.flush()
 assert.ok(h.open(req,['CREASE']));await h.flush()
 const row=h.rows().find(r=>kind(r)==='CREASE');assert.equal(row.props.disabled,false)
 row.props.onClick();await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','CREASE',req]);assert.equal(h.events.filter(x=>x[0]==='choose').length,1)
})

test('Connect Vertex Pairs is strictly disabled without preflight capability and sends one bounded intent when enabled',async t=>{
 const h=mount(t),req={key:'pairs'}
 assert.ok(h.open(req,['SMOOTH']));await h.flush()
 assert.equal(h.rows().find(r=>kind(r)==='CONNECT_PAIRS').props.disabled,true)
 h.press('Escape');await h.flush()
 assert.ok(h.open(req,['CONNECT_PAIRS']));await h.flush()
 const row=h.rows().find(r=>kind(r)==='CONNECT_PAIRS')
 assert.equal(row.props.disabled,false);row.props.onClick();await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','CONNECT_PAIRS',req])
 assert.equal(h.events.filter(x=>x[0]==='choose').length,1)
})
