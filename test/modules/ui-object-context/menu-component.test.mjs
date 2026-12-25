import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as volumePortal from '../../../src/modules/core-25-origin-to-volume/volume-portal-guard.mjs'
import * as logic from '../../../src/modules/ui-object-context/object-context.mjs'
import {visibleViewport,fitPopup,fitMenuPair} from '../../../src/modules/ui-05/add-menu.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-object-context/ObjectContextMenu.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'object-context'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'ObjectContextMenu.vue',id:'object-context',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'ObjectContextMenu.vue',id:'object-context',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=720,height=500,onChoose=null}={}){
 const events=[],listeners=new Map(),resizeObservers=[],mutationObservers=[],measurements=[],doc={
  activeElement:null,
  addEventListener:(kind,fn)=>listeners.set('doc:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('doc:'+kind)===fn)listeners.delete('doc:'+kind)}
 }
 const win={innerWidth:1000,innerHeight:800,addEventListener:(kind,fn)=>listeners.set('win:'+kind,fn),
  removeEventListener:(kind,fn)=>{if(listeners.get('win:'+kind)===fn)listeners.delete('win:'+kind)}}
 function walk(n,p){return [...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]}
 function node(tag,text=''){
  return Vue.markRaw({tag,text,children:[],parent:null,props:{},isConnected:true,
   get disabled(){return !!this.props.disabled},matches(q){return ['menu','dialog','alertdialog'].includes(this.props.role)&&q.includes('[role="'+this.props.role+'"]')},querySelectorAll(q){return walk(this,n=>n!==this&&n.matches(q))},focus(){doc.activeElement=this},contains(n){return this===n||this.children.some(c=>c.contains(n))},
   get offsetHeight(){const width=Number.parseFloat(this.props.style?.width)||360,height=width<280?620:350;measurements.push({style:{...this.props.style},label:this.props['aria-label'],height});return height},getBoundingClientRect(){return {top:180}},scrollIntoView(){this.scrolled=true},querySelector(sel){const match=/data-object-context-kind="([^"]+)"/.exec(sel);return walk(this,n=>n.props['data-object-context-kind']===match?.[1])[0]}})
 }
 function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root'),canvas=node('canvas'),other=node('button')
 canvas.ownerDocument=doc;doc.activeElement=canvas
 class MutationObserver{constructor(fn){this.notify=fn;this.records=[];mutationObservers.push(this)}observe(){}takeRecords(){return this.records.splice(0)}disconnect(){this.disconnected=true}}
 doc.documentElement=body;doc.defaultView={MutationObserver};doc.querySelectorAll=q=>walk(body,n=>n.matches(q)&&(!q.includes('data-state')||n.props['data-state']==='open'))
 canvas.getBoundingClientRect=()=>({left:90,top:70,right:90+width,bottom:70+height})
 class ResizeObserver{constructor(fn){this.notify=fn;resizeObservers.push(this)}observe(){}disconnect(){this.disconnected=true}}
 let api
 const C=Vue.defineComponent({emits:['choose','cancel'],render,setup(_,ctx){
  const args={...logic,...volumePortal,visibleViewport,fitPopup,fitMenuPair,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref:Vue.ref,shallowRef:Vue.shallowRef,
   defineEmits:()=>ctx.emit,defineExpose:()=>{},window:win,document:doc,ResizeObserver}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,main,origin,layer,active,activeOrigin,position,originPosition,mainStyle,originStyle,subOpen,compact,maskStyle,openAt,close,choose,chooseOrigin,selectMain,keys,outside,enabled,rows,isOpen,objectContextOriginRows,originEnabled,closeOrigin,submenu,subRows,subTitle,subAllowed,childEnabled,childTitle,chooseChild,chooseSnap,snapEnabled,closeSubmenu,consumeVolumeChoice,volumeBlocked}')(...Object.values(args))
  return api
 }})
 const renderer=Vue.createRenderer({createElement:node,createText:t=>node('#text',t),createComment:t=>node('#comment',t),
  setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
  querySelector:s=>s==='body'?body:null,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
 })
 const app=renderer.createApp({setup:()=>()=>Vue.h(C,{onChoose:(...args)=>{events.push(['choose',...args]);onChoose?.(api,...args)},onCancel:(...args)=>events.push(['cancel',...args])})})
 app.mount(root);t.after(()=>app.unmount())
 async function flush(){for(let i=0;i<6;i++)await Vue.nextTick()}
 const press=(key,extra={})=>{const e={key,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true},...extra};api.keys(e);return e}
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-object-context-kind'])
 const mask=()=>walk(body,n=>n.props.class==='object-context-mask')[0]
 function open(request={key:'doc2'},allowed={DUPLICATE:true,DUPLICATE_LINKED:true,RENAME:true,ORIGIN_CURSOR:true,DELETE:true},point={x:140,y:100},extra={}){
  const scope=logic.captureObjectContext({enabled:true,display:'object',tool:'select',revision:1,epoch:2,workspace:'layout',camera:'iso',projection:'persp',
   localTarget:null,selection:{selected:['A'],active:'A'},objects:[{name:'A',kind:'MESH',editable:true},{name:'B',kind:'MESH',editable:true}],allowed,...extra})
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,scope})
 }
 return {a:api,events,doc,win,canvas,other,body,rows,press,flush,listeners,mask,open,resizeObservers,mutationObservers,measurements,node}
}
const kind=r=>r.props['data-object-context-kind']
const order=['SHADE_SMOOTH','SHADE_AUTO_SMOOTH','SHADE_FLAT','CONVERT','SET_ORIGIN','COPY_OBJECTS','PASTE_OBJECTS','DUPLICATE','DUPLICATE_LINKED','RENAME','MIRROR','SNAP','PARENT','MOVE_TO_COLLECTION','INSERT_KEYFRAME','INSERT_KEYFRAME_SET','DELETE']
const originOrder=['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME']
test('compiled Vue object menu: native rows, disabled inert, keyboard and pointer only existing routes; exact focus restored',async t=>{
 const h=mount(t),req={key:'doc'},flags={DUPLICATE:true,DUPLICATE_LINKED:true,RENAME:true,DELETE:true,CONVERT:true,SHAPE:true}
 assert.ok(h.open(req,flags));await h.flush()
 assert.deepEqual(h.rows().map(kind),order)
 for(const r of h.rows())assert.equal(r.props.disabled, !['DUPLICATE','DUPLICATE_LINKED','RENAME','DELETE'].includes(kind(r)))
 assert.equal(h.a.choose('CONVERT'),false);assert.equal(h.a.choose('SNAP'),false);assert.equal(h.a.chooseOrigin('ORIGIN_CURSOR'),false)
 assert.equal(h.doc.activeElement.props['data-object-context-kind'],'DUPLICATE')
 h.press('ArrowDown');assert.equal(h.doc.activeElement.props['data-object-context-kind'],'DUPLICATE_LINKED')
 h.press('End');assert.equal(h.doc.activeElement.props['data-object-context-kind'],'DELETE')
 h.press('Enter',{repeat:true});h.press('Enter',{isComposing:true});h.press('Enter',{keyCode:229});assert.equal(h.events.length,0)
 h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','DELETE',req]]);assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
 for(const id of ['DUPLICATE','DUPLICATE_LINKED','RENAME']){
  const one={id};assert.ok(h.open(one,{[id]:true}));await h.flush();h.rows().find(r=>kind(r)===id).props.onClick();await h.flush()
  assert.deepEqual(h.events.at(-1),['choose',id,one]);assert.equal(h.a.isOpen(),false)
 }
 const pair={key:'pair'};assert.ok(h.open(pair,{JOIN:true},{x:140,y:100},{selection:{selected:['A','B'],active:'A'}}));await h.flush()
 assert.deepEqual(h.rows().map(kind),[...order.slice(0,3),'JOIN',...order.slice(3)]);h.rows().find(r=>kind(r)==='JOIN').props.onClick();await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','JOIN',pair])
})
test('compiled Vue exact Set Origin submenu, adjacent when room, left right Escape focus behavior, only real Origin to Cursor dispatch',async t=>{
 const h=mount(t),req={key:'origin'};assert.ok(h.open(req,{ORIGIN_CURSOR:true,GEOMETRY_ORIGIN:true}));await h.flush()
 assert.equal(h.doc.activeElement.props['data-object-context-kind'],'SET_ORIGIN');assert.equal(h.a.chooseOrigin('ORIGIN_CURSOR'),false)
 h.press('ArrowRight');await h.flush()
 assert.equal(h.a.subOpen.value,true);assert.equal(h.a.compact.value,false);assert.deepEqual(h.rows().map(kind),[...order,...originOrder])
 const origin=h.rows().filter(r=>originOrder.includes(kind(r)))
 assert.deepEqual(origin.map(r=>r.props.disabled),[true,true,false,true,true]);assert.equal(h.a.chooseOrigin('GEOMETRY_ORIGIN'),false)
 assert.equal(h.doc.activeElement.props['data-object-context-kind'],'ORIGIN_CURSOR');assert.ok(h.a.originPosition.value.width<=300)
 assert.ok(h.a.originPosition.value.x>=h.a.position.value.x+h.a.position.value.width||h.a.originPosition.value.x+h.a.originPosition.value.width<=h.a.position.value.x)
 h.press('ArrowLeft');await h.flush();assert.equal(h.a.subOpen.value,false);assert.equal(h.doc.activeElement.props['data-object-context-kind'],'SET_ORIGIN')
 h.press('Enter');await h.flush();h.press('Escape');await h.flush();assert.equal(h.a.isOpen(),true);assert.equal(h.a.subOpen.value,false);assert.equal(h.events.length,0)
 h.rows().find(r=>kind(r)==='SET_ORIGIN').props.onClick();await h.flush();h.press('Enter');await h.flush()
 assert.deepEqual(h.events,[['choose','ORIGIN_CURSOR',req]]);assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.listeners.size,0)
})
test('narrow clipped viewport: drill-in origin, all-disabled no-active menu, outside and lifecycle close without action or focus theft',async t=>{
 const h=mount(t,{width:190,height:170}),req={key:'narrow'}
 assert.equal(h.open(req,{}, {x:285,y:230}),false)
 assert.equal(h.open(req,{}, {x:250,y:220},{display:'edit'}),false)
 assert.ok(h.open(req,{ORIGIN_CURSOR:true},{x:250,y:220}));await h.flush()
 assert.ok(h.a.position.value.width<=182&&h.a.position.value.maxHeight<=162)
 h.press('Enter');await h.flush();assert.equal(h.a.compact.value,true);assert.deepEqual(h.rows().map(kind),originOrder)
 assert.ok(h.a.originPosition.value.width<=182&&h.a.originPosition.value.maxHeight<=162)
 h.press('ArrowLeft');await h.flush();assert.deepEqual(h.rows().map(kind),order);h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 assert.ok(h.open(req,{DELETE:true},{x:250,y:220},{selection:{selected:[],active:null}}));await h.flush()
 assert.deepEqual(h.rows().map(kind),order.slice(5));assert.ok(h.rows().every(r=>r.props.disabled));assert.equal(h.doc.activeElement.props.role,'menu')
 h.press('Enter');assert.equal(h.events.length,1);h.listeners.get('win:blur')();await h.flush();assert.deepEqual(h.events.at(-1),['cancel',req])
 assert.ok(h.open(req,{DELETE:true},{x:250,y:220}));await h.flush();h.other.focus();h.listeners.get('doc:focusin')({target:h.other});await h.flush();assert.equal(h.doc.activeElement,h.other)
 assert.ok(h.open(req,{DELETE:true},{x:250,y:220}));await h.flush();h.listeners.get('doc:pointerdown')({target:h.other});await h.flush()
 assert.ok(h.open(req,{DELETE:true},{x:250,y:220}));await h.flush();h.canvas.isConnected=false;h.doc.activeElement=h.other;h.press('Escape');await h.flush();assert.equal(h.doc.activeElement,h.other)
 assert.ok(h.events.every(e=>e[0]==='cancel'));assert.equal(h.events.length,5);assert.equal(h.listeners.size,0)
})
test('replaced or moved viewport invalidates pending layout, and repeated origin key cannot dispatch',async t=>{
 const h=mount(t),req={key:'replace'};assert.ok(h.open(req,{ORIGIN_CURSOR:true}));h.canvas.isConnected=false;h.resizeObservers.at(-1).notify();await h.flush();assert.deepEqual(h.events,[['cancel',req]])
 h.canvas.isConnected=true;assert.ok(h.open(req,{ORIGIN_CURSOR:true}));await h.flush();h.press('ArrowRight',{repeat:true});assert.equal(h.a.subOpen.value,false)
 h.press('ArrowRight');await h.flush();h.canvas.getBoundingClientRect=()=>({left:91,top:70,right:810,bottom:570});h.resizeObservers.at(-1).notify();await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]]);assert.equal(h.a.isOpen(),false);assert.equal(h.listeners.size,0)
})
test('opening RMB release is swallowed without cancellation; a later explicit outside click cancels',async t=>{
 const h=mount(t),req={key:'rmb-release'};assert.ok(h.open(req,{RENAME:true}));await h.flush()
 const event={preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true}}
 h.mask().props.onAuxclick(event);await h.flush();assert.equal(event.prevented,true);assert.equal(event.stopped,true)
 assert.equal(h.a.isOpen(),true);assert.equal(h.events.length,0)
 h.mask().props.onClick(event);await h.flush();assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
})
test('actual compiled component measures constrained width before wrapping height in 180–420px and wide viewports; origin drill-in and adjacent remain navigable',async t=>{
 // Renderer deliberately simulates increased wrapped height when narrow;
 // this checks component styles and sequencing, not browser textbox pixels.
 const css=descriptor.styles[0].content
 assert.match(css,/\.object-context-popup\{[^}]*overflow-x:hidden;overflow-y:auto[^}]*scrollbar-gutter:stable;container-type:inline-size/)
 assert.match(css,/\.object-context-row\{[^}]*grid-template-columns:minmax\(0,1\.1fr\) minmax\(0,1fr\)[^}]*white-space:normal;overflow-wrap:anywhere/)
 assert.match(css,/\.object-context-title\{[^}]*flex-wrap:wrap[^}]*white-space:normal;overflow-wrap:anywhere/)
 assert.match(css,/\.origin-back\{[^}]*white-space:normal;overflow-wrap:anywhere/)
 assert.match(css,/@container \(max-width:280px\)\{\s*\.object-context-row\{grid-template-columns:minmax\(0,1fr\)/)
 const globalCss=await readFile(new URL('../../../src/styles.css',import.meta.url),'utf8')
 assert.match(globalCss,/button\{[^}]*white-space:nowrap/)
 for(const width of [180,190,260,300,360,420,720]){
  const h=mount(t,{width,height:170}),req={key:'responsive-'+width},point={x:90+width-2,y:238}
  assert.ok(h.open(req,{ORIGIN_CURSOR:true,DELETE:true},point));await h.flush()
  const mainWidth=Math.min(width-8,360),originWidth=Math.min(width-8,300)
  let measure=h.measurements.at(-1)
  assert.equal(measure.label,'物体 Object');assert.equal(measure.style.width,mainWidth+'px');assert.equal(measure.style.visibility,'hidden')
  const rect=h.canvas.getBoundingClientRect(),inside=(pos,w,height)=>{
   assert.equal(pos.width,w);assert.ok(pos.x>=rect.left+4&&pos.x+pos.width<=rect.right-4)
   assert.ok(pos.y>=rect.top+4&&pos.y+Math.min(height,pos.maxHeight)<=rect.bottom-4);assert.ok(pos.maxHeight<=162)
  }
  inside(h.a.position.value,mainWidth,measure.height)
  assert.equal(kind(h.doc.activeElement),'SET_ORIGIN');h.press('ArrowRight');await h.flush()
  measure=h.measurements.at(-1)
  assert.equal(measure.label,'设置原点 Set Origin');assert.equal(measure.style.width,originWidth+'px');assert.equal(measure.style.visibility,'hidden')
  inside(h.a.originPosition.value,originWidth,measure.height)
  assert.equal(h.a.compact.value,width<668)
  if(width>=668)assert.ok(h.a.originPosition.value.x>=h.a.position.value.x+h.a.position.value.width||h.a.originPosition.value.x+h.a.originPosition.value.width<=h.a.position.value.x)
  assert.equal(kind(h.doc.activeElement),'ORIGIN_CURSOR');assert.equal(h.doc.activeElement.scrolled,true)
  h.press('ArrowLeft');await h.flush();measure=h.measurements.at(-1)
  assert.equal(measure.label,'物体 Object');assert.equal(measure.style.width,mainWidth+'px');assert.equal(measure.style.visibility,'hidden')
  inside(h.a.position.value,mainWidth,measure.height);h.press('End');assert.equal(kind(h.doc.activeElement),'DELETE');assert.equal(h.doc.activeElement.scrolled,true)
  h.press('Enter');await h.flush();assert.deepEqual(h.events,[['choose','DELETE',req]]);assert.equal(h.doc.activeElement,h.canvas)
 }
})
test('Object-context-only gizmo isolation compiled globally, layer below modal help, live portal lifecycle limits isolation',async t=>{
 const compiled=compileStyle({source:descriptor.styles[0].content,filename:'ObjectContextMenu.vue',id:'object-context',scoped:true})
 assert.deepEqual(compiled.errors,[])
 assert.match(compiled.code,/body:has\(\.object-context-layer\) \.gizmo\s*\{isolation:isolate\}/)
 const globalCss=await readFile(new URL('../../../src/styles.css',import.meta.url),'utf8')
 const modalZ=Number(/\.veil\{[^}]*z-index:(\d+)/.exec(globalCss)?.[1]),helpZ=Number(/\.help\{[^}]*z-index:(\d+)/.exec(globalCss)?.[1])
 const layerZ=Number(/\.object-context-layer[^{}]*\{[^}]*z-index:(\d+)/.exec(compiled.code)?.[1])
 assert.equal(layerZ,16);assert.ok(layerZ<modalZ&&layerZ<helpZ)
 const h=mount(t),req={key:'gizmo'},hasLayer=()=>h.body.children.some(n=>n.props.class==='object-context-layer')
 assert.equal(hasLayer(),false);assert.ok(h.open(req,{ORIGIN_CURSOR:true}));await h.flush();assert.equal(hasLayer(),true)
 h.press('Enter');await h.flush();assert.equal(hasLayer(),true)
 h.press('Escape');await h.flush();assert.equal(hasLayer(),true)
 h.press('Escape');await h.flush();assert.equal(hasLayer(),false);assert.deepEqual(h.events,[['cancel',req]])
})

const snapOrder=['SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID','SNAP_CURSOR_ACTIVE']
const snapFlags={SNAP_CURSOR_SELECTED:true,SNAP_CURSOR_ACTIVE:true}
const snapScope={nativePivotMode:'MEDIAN_POINT',selection:{selected:['A','B'],active:'A'},objects:['A','B'].map(name=>({name,kind:'MESH',editable:true,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))}
test('compiled Vue UI22 Snap native order+separator, no immediate write, explicit children only, keyboard and mouse dispatch exactly once',async t=>{
 const h=mount(t),req={key:'snap-wide'},top=[...order.slice(0,3),'JOIN',...order.slice(3)]
 assert.ok(h.open(req,{...snapFlags,SNAP_SELECTION_CURSOR_OFFSET:true,SNAP_CURSOR_ORIGIN:true},{x:140,y:100},snapScope));await h.flush()
 assert.deepEqual(h.rows().map(kind),top);assert.equal(kind(h.doc.activeElement),'SNAP')
 assert.equal(h.a.chooseSnap('SNAP_CURSOR_ACTIVE'),false)
 h.press('ArrowRight',{repeat:true});assert.equal(h.a.subOpen.value,false)
 h.press('ArrowRight');await h.flush()
 assert.equal(h.a.submenu.value,'SNAP');assert.equal(h.a.compact.value,false)
 const children=h.rows().filter(r=>snapOrder.includes(kind(r)))
 assert.deepEqual(children.map(kind),snapOrder)
 assert.deepEqual(children.map(r=>r.props.disabled),[true,true,true,true,false,true,true,false])
 assert.equal(children[4].parent.children[children[4].parent.children.indexOf(children[4])-1].props.role,'separator')
 assert.equal(children[4].parent.props['aria-label'],'吸附 Snap')
 assert.match(children[5].props.title,/原生游标状态/);assert.match(children[2].props.title,/枢轴与原生变换设置/)
 assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_SELECTED')
 assert.equal(h.rows().find(r=>kind(r)==='SNAP').props['aria-expanded'],true)
 for(const disabled of snapOrder.filter(x=>!['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'].includes(x)))assert.equal(h.a.chooseSnap(disabled),false)
 assert.equal(h.a.chooseOrigin('ORIGIN_CURSOR'),false)
 assert.deepEqual(h.events,[])
 h.press('End');assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_ACTIVE')
 h.press('ArrowDown');assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_SELECTED')
 h.press('Enter',{repeat:true});h.press('Enter',{isComposing:true});h.press('Enter',{keyCode:229});assert.deepEqual(h.events,[])
 h.press('ArrowLeft');await h.flush();assert.equal(kind(h.doc.activeElement),'SNAP');assert.equal(h.a.subOpen.value,false)
 h.rows().find(r=>kind(r)==='SNAP').props.onClick();await h.flush();h.rows().find(r=>kind(r)==='SNAP_CURSOR_ACTIVE').props.onClick();await h.flush()
 assert.deepEqual(h.events,[['choose','SNAP_CURSOR_ACTIVE',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.a.chooseSnap('SNAP_CURSOR_ACTIVE'),false);assert.equal(h.listeners.size,0)
 const next={key:'snap-selected'};assert.ok(h.open(next,snapFlags,{x:140,y:100},snapScope));await h.flush()
 h.press('Enter');await h.flush();h.press('Enter');await h.flush()
 assert.deepEqual(h.events,[['choose','SNAP_CURSOR_ACTIVE',req],['choose','SNAP_CURSOR_SELECTED',next]])
})
test('UI22 Snap uses existing responsive submenu geometry and correct back focus, cancellation and absent pivot remain fail closed',async t=>{
 for(const width of [180,190,260,300,360,420,720]){
  const h=mount(t,{width,height:170}),req={key:'snap-width-'+width},point={x:90+width-2,y:238}
  assert.ok(h.open(req,snapFlags,point,{...snapScope,nativePivotMode:undefined}));await h.flush()
  assert.equal(kind(h.doc.activeElement),'SNAP');h.press('Enter');await h.flush()
  const measure=h.measurements.at(-1)
  assert.equal(measure.label,'吸附 Snap');assert.equal(measure.style.width,Math.min(width-8,300)+'px')
  assert.equal(measure.style.visibility,'hidden')
  assert.equal(h.a.compact.value,width<668)
  const pos=h.a.originPosition.value,rect=h.canvas.getBoundingClientRect()
  assert.ok(pos.x>=rect.left+4&&pos.x+pos.width<=rect.right-4&&pos.y>=rect.top+4&&pos.y+Math.min(measure.height,pos.maxHeight)<=rect.bottom-4)
  assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_ACTIVE')
  assert.equal(h.rows().find(r=>kind(r)==='SNAP_CURSOR_SELECTED').props.disabled,true)
  assert.match(h.rows().find(r=>kind(r)==='SNAP_CURSOR_SELECTED').props.title,/原生中值点枢轴/)
  assert.equal(h.a.chooseSnap('SNAP_CURSOR_SELECTED'),false)
  h.press('Escape');await h.flush();assert.equal(h.a.subOpen.value,false);assert.equal(kind(h.doc.activeElement),'SNAP')
  h.press('Enter');await h.flush();h.press('Tab');await h.flush()
  assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
  assert.equal(h.a.chooseSnap('SNAP_CURSOR_ACTIVE'),false);assert.equal(h.listeners.size,0)
 }
})
test('UI22 wide origin and Snap child switching, resize and outside cancellation invalidate pending focus/dispatch',async t=>{
 const h=mount(t),req={key:'snap-origin'},scope={...snapScope,selection:{selected:['A'],active:'A'}}
 assert.ok(h.open(req,{...snapFlags,ORIGIN_CURSOR:true},{x:140,y:100},scope));await h.flush()
 h.press('ArrowRight');await h.flush();assert.equal(h.a.submenu.value,'SET_ORIGIN')
 assert.equal(h.a.chooseSnap('SNAP_CURSOR_ACTIVE'),false)
 h.a.selectMain('SNAP');h.rows().find(r=>kind(r)==='SNAP').props.onClick();await h.flush()
 assert.equal(h.a.submenu.value,'SNAP');assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_SELECTED')
 h.press('ArrowLeft');await h.flush();assert.equal(kind(h.doc.activeElement),'SNAP');h.press('Enter')
 h.listeners.get('win:resize')();await h.flush();assert.equal(h.a.isOpen(),false);assert.equal(h.a.chooseSnap('SNAP_CURSOR_ACTIVE'),false)
 assert.deepEqual(h.events,[['cancel',req]])
 const second={key:'snap-external'};assert.ok(h.open(second,snapFlags,{x:140,y:100},snapScope));await h.flush();h.press('Enter');await h.flush()
 h.other.focus();h.listeners.get('doc:focusin')({target:h.other});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',second]])
 assert.equal(h.doc.activeElement,h.other);assert.equal(h.a.chooseSnap('SNAP_CURSOR_SELECTED'),false)
})

test('compiled CORE15 world-origin child only available with full native pose, exact route and no auto dispatch',async t=>{
 const h=mount(t),req={key:'core15-origin'},metadata={rotationMode:'QUATERNION',location:[0,0,0],activeRotation:[.5,.5,.5,.5],
  matrix:[0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1],needed:true}
 assert.ok(h.open(req,{SNAP_CURSOR_ORIGIN:true},{x:140,y:100},{...snapScope,cursorOriginReset:metadata,cursorWorld:[0,0,0]}))
 await h.flush();assert.equal(kind(h.doc.activeElement),'SNAP')
 h.press('ArrowRight');await h.flush();assert.equal(kind(h.doc.activeElement),'SNAP_CURSOR_ORIGIN')
 const r=h.rows().find(r=>kind(r)==='SNAP_CURSOR_ORIGIN')
 assert.equal(r.props.disabled,false);assert.match(r.props.title,/位置与旋转/);assert.equal(h.events.length,0)
 h.press('Escape');await h.flush();assert.equal(kind(h.doc.activeElement),'SNAP')
 h.press('Enter');await h.flush();h.rows().find(r=>kind(r)==='SNAP_CURSOR_ORIGIN').props.onClick();await h.flush()
 assert.deepEqual(h.events,[['choose','SNAP_CURSOR_ORIGIN',req]])
 assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.a.chooseSnap('SNAP_CURSOR_ORIGIN'),false)
})

test('compiled CORE20 Geometry to Origin first native row independently available, explicit child dispatch distinct from Origin to Cursor',async t=>{
 const h=mount(t),req={key:'core20'},flags={GEOMETRY_ORIGIN:true,ORIGIN_CURSOR:true}
 assert.ok(h.open(req,flags,undefined,{geometryOriginKey:'raw-native-proof-scope'}));await h.flush()
 assert.equal(h.a.choose('SET_ORIGIN'),true);await h.flush()
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))).map(kind),originOrder)
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))&&!r.props.disabled).map(kind),['GEOMETRY_ORIGIN','ORIGIN_CURSOR'])
 assert.equal(h.events.length,0)
 assert.equal(h.a.chooseOrigin('GEOMETRY_ORIGIN'),true);await h.flush()
 assert.deepEqual(h.events,[['choose','GEOMETRY_ORIGIN',req]])
})

test('compiled CORE21 native Shade Auto Smooth middle row remains independent and only opens its chosen scoped route',async t=>{
 const h=mount(t),req={key:'core21'},flags={SHADE_AUTO_SMOOTH:true}
 assert.ok(h.open(req,flags,undefined,{autoSmoothKey:'native-stock-scope'}));await h.flush()
 assert.deepEqual(h.rows().map(kind).slice(0,3),['SHADE_SMOOTH','SHADE_AUTO_SMOOTH','SHADE_FLAT'])
 assert.deepEqual(h.rows().filter(r=>!r.props.disabled).map(kind),['SHADE_AUTO_SMOOTH'])
 assert.equal(h.events.length,0);assert.equal(h.a.choose('SHADE_SMOOTH'),false)
 assert.equal(h.a.choose('SHADE_AUTO_SMOOTH'),true);await h.flush()
 assert.deepEqual(h.events,[['choose','SHADE_AUTO_SMOOTH',req]])
})

test('compiled CORE23 second Set Origin child routes only own certified origin move',async t=>{
 const h=mount(t),req={key:'core23'},flags={GEOMETRY_ORIGIN:true,ORIGIN_GEOMETRY:true,ORIGIN_CURSOR:true}
 assert.ok(h.open(req,flags,undefined,{originToGeometryKey:'raw-native-origin-move'}));await h.flush()
 assert.equal(h.a.choose('SET_ORIGIN'),true);await h.flush()
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))).map(kind),originOrder)
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))&&!r.props.disabled).map(kind),['ORIGIN_GEOMETRY','ORIGIN_CURSOR'])
 assert.equal(h.events.length,0);assert.equal(h.a.chooseOrigin('GEOMETRY_ORIGIN'),false)
 assert.equal(h.a.chooseOrigin('ORIGIN_GEOMETRY'),true);await h.flush()
 assert.deepEqual(h.events,[['choose','ORIGIN_GEOMETRY',req]])
})


test('compiled CORE24 fourth original Surface child routes only explicit Surface, never Volume or Geometry',async t=>{
 const h=mount(t),req={key:'core24'},flags={GEOMETRY_ORIGIN:true,ORIGIN_GEOMETRY:true,ORIGIN_CURSOR:true,ORIGIN_CENTER_OF_MASS:true,ORIGIN_CENTER_OF_VOLUME:true}
 assert.ok(h.open(req,flags,undefined,{originToSurfaceKey:'native-surface-scope'}));await h.flush()
 assert.equal(h.a.choose('SET_ORIGIN'),true);await h.flush()
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))).map(kind),originOrder)
 assert.deepEqual(h.rows().filter(r=>originOrder.includes(kind(r))&&!r.props.disabled).map(kind),['ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS'])
 assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),false);assert.equal(h.a.chooseOrigin('ORIGIN_GEOMETRY'),false)
 assert.equal(h.events.length,0);assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_MASS'),true);await h.flush()
 assert.deepEqual(h.events,[['choose','ORIGIN_CENTER_OF_MASS',req]])
})

test('compiled Volume RMB admits only actual focused owned fifth item and consumes exact choice once; transient foreign portal terminal',async t=>{
 const req={key:'volume'},extra={originToVolumeKey:'certified-volume'},consumed=[]
 const h=mount(t,{onChoose:(a,kind,request,choice)=>{
  if(kind!=='ORIGIN_CENTER_OF_VOLUME')return
  // The App takes over synchronously; both observers must be active until
  // the component callback returns and its former choice can never revive.
  const previous=h.mutationObservers.at(-1);assert.equal(previous.disconnected,undefined)
  const bridge=volumePortal.createVolumeRmbBridge(h.doc,choice.portals,h.canvas,h.win);assert.ok(bridge)
  consumed.push(a.consumeVolumeChoice({...choice},request),a.consumeVolumeChoice(choice,request),a.consumeVolumeChoice(choice,request))
  assert.equal(previous.disconnected,undefined);bridge.disconnect()
 }})
 assert.ok(h.open(req,{ORIGIN_CENTER_OF_VOLUME:true},{x:140,y:100},extra));await h.flush()
 h.press('Enter');await h.flush()
 const button=h.rows().find(r=>kind(r)==='ORIGIN_CENTER_OF_VOLUME');assert.ok(button);assert.equal(button.props.disabled,false)
 h.other.focus();assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),false);button.focus()
 assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),true);const choice=h.events.at(-1)[3]
 assert.equal(choice.kind,'ORIGIN_CENTER_OF_VOLUME');assert.equal(choice.request,req)
 assert.deepEqual(consumed,[false,true,false]);assert.equal(h.a.consumeVolumeChoice(choice,req),false)
 await h.flush();assert.ok(h.open(req,{ORIGIN_CENTER_OF_VOLUME:true},{x:140,y:100},extra));await h.flush();h.press('Enter');await h.flush()
 const rogue=h.node('div');rogue.props.role='dialog';rogue.props['data-state']='open';h.mutationObservers.at(-1).records.push({type:'childList',addedNodes:[rogue],removedNodes:[rogue]})
 assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),false);assert.equal(h.a.volumeBlocked.value,true);assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),false);assert.equal(h.events.length,1)
})

test('compiled Volume RMB close synchronous restored focus cannot hide foreign portal or focus ABA before emit',async t=>{
 for(const fault of ['portal','focus']){
  const h=mount(t),req={key:'bridge-'+fault},extra={originToVolumeKey:'certified-volume'}
  assert.ok(h.open(req,{ORIGIN_CENTER_OF_VOLUME:true},{x:140,y:100},extra));await h.flush();h.press('Enter');await h.flush()
  h.rows().find(r=>kind(r)==='ORIGIN_CENTER_OF_VOLUME').focus()
  const original=h.canvas.focus
  h.canvas.focus=function(){
   original.call(this)
   if(fault==='portal'){
    const rogue=h.node('div');rogue.props.role='dialog';rogue.props['data-state']='open'
    // Synchronous focus callback adds and removes before component emit.
    for(const obs of h.mutationObservers)if(!obs.disconnected)obs.records.push({type:'childList',addedNodes:[rogue],removedNodes:[rogue]})
   }else{
    h.other.focus();h.listeners.get('doc:focusin')?.({type:'focusin',target:h.other})
    original.call(this);h.listeners.get('doc:focusin')?.({type:'focusin',target:h.canvas})
   }
  }
  assert.equal(h.a.chooseOrigin('ORIGIN_CENTER_OF_VOLUME'),false,fault)
  assert.deepEqual(h.events,[['cancel',req]],fault);assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.a.isOpen(),false)
  assert.equal(h.a.consumeVolumeChoice(undefined,req),false);assert.equal(h.listeners.size,0)
  await h.flush();h.canvas.focus=original
  // No stale choice; reopen a fresh unaffected menu.
  assert.ok(h.open({key:'fresh'},{ORIGIN_CURSOR:true}));await h.flush();h.press('Enter');await h.flush();h.press('Enter');await h.flush()
  assert.deepEqual(h.events.at(-1),['choose','ORIGIN_CURSOR',{key:'fresh'}])
 }
})
