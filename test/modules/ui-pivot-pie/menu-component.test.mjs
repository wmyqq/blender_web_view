import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-pivot-pie/pivot-pie.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-pivot-pie/TransformPivotPie.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'pivot-pie'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'TransformPivotPie.vue',id:'pivot-pie',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'TransformPivotPie.vue',id:'pivot-pie',scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const scriptCode=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
function mount(t,{width=600,height=500}={}){
 const events=[],listeners=new Map(),doc={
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
   querySelectorAll(sel){assert.equal(sel,'button:not(:disabled)');return walk(this,n=>n.tag==='button'&&!n.props.disabled)}}
 }
 function detach(n){if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
 const body=node('body'),root=node('root'),canvas=node('canvas'),other=node('button')
 canvas.ownerDocument=doc;doc.activeElement=canvas
 canvas.getBoundingClientRect=()=>({left:90,top:70,right:90+width,bottom:70+height})
 let api
 const C=Vue.defineComponent({emits:['choose','cancel'],render,setup(_,ctx){
  const args={...logic,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref:Vue.ref,shallowRef:Vue.shallowRef,
   defineEmits:()=>ctx.emit,defineExpose:()=>{},window:win,document:doc}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,style,openAt,close,choose,keys,outsideFocus,enabled,pivotSlots}')(...Object.values(args))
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-pivot-id'])
 const mask=()=>walk(body,n=>n.props.class==='vp-pie-mask')[0]
 function open(request={key:'doc2'},allowed=logic.pivotActions,point={x:685,y:565},current="MEDIAN_POINT"){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,current})
 }
 return {a:api,events,doc,canvas,other,body,rows,press,flush,listeners,mask,open}
}
test('native mesh-edit pie five slots, numeric/menu arrows and ordinary Period only; no fake actions',()=>{
 assert.deepEqual(logic.pivotSlots.map(r=>[r.id,r.direction,r.shortcut]),[
  ['BOUNDING_BOX_CENTER','w','4'],['CURSOR','e','6'],['INDIVIDUAL_ORIGINS','s','2'],['MEDIAN_POINT','n','8'],['ACTIVE_ELEMENT','nw','7']])
 assert.deepEqual(logic.pivotActions,['CURSOR','MEDIAN_POINT'])
 for(const row of logic.pivotSlots){
  assert.equal(logic.pivotPieNumber('Digit'+row.shortcut,row.shortcut),row.id)
  assert.equal(logic.pivotPieNumber('Numpad'+row.shortcut,row.shortcut),row.id)
 }
 assert.equal(logic.pivotPieNumber('Digit9','9'),null)
 const canvas={ownerDocument:{}};canvas.ownerDocument.activeElement=canvas
 const e={target:canvas,code:'Period'}
 assert.ok(logic.canOpenPivotPie(e,canvas));assert.equal(logic.canOpenPivotPie({...e,code:'NumpadDecimal'},canvas),false)
 for(const flag of ['ctrlKey','altKey','shiftKey','metaKey','repeat','defaultPrevented','isComposing'])
  assert.equal(logic.canOpenPivotPie({...e,[flag]:true},canvas),false)
 assert.equal(logic.canOpenPivotPie({...e,keyCode:229},canvas),false)
})
test('actual Vue radial: unsupported slots visibly disabled even if tampered allowed list; selected mode truthful and R/S-only',async t=>{
 const h=mount(t),req={key:'doc2'}
 assert.ok(h.open(req,logic.pivotSlots.map(x=>x.id)));await h.flush()
 assert.equal(h.a.session.value.box.pie,true)
 assert.deepEqual(h.a.session.value.box,{pie:true,left:182,top:302,width:500,height:260})
 assert.equal(h.doc.activeElement,h.a.panel.value)
 const rows=h.rows()
 assert.deepEqual(rows.map(r=>r.props['data-pivot-id']),logic.pivotSlots.map(x=>x.id))
 for(const row of rows){
  const slot=logic.pivotSlots.find(s=>s.id===row.props['data-pivot-id'])
  assert.match(row.props.class,new RegExp('vp-pie-'+slot.direction+'$'))
  assert.equal(row.props.disabled,!slot.supported)
  assert.equal(row.props['aria-pressed'],slot.id==='MEDIAN_POINT')
  if(!slot.supported){assert.match(row.props.title,/尚未支持/);assert.equal(h.a.choose(slot.id),false)}
 }
 for(const key of ['ArrowLeft','ArrowDown','7']){assert.equal(h.press(key,{code:key==='7'?'Digit7':key}).prevented,true)}
 assert.deepEqual(h.events,[])
 assert.equal(h.press('ArrowRight',{repeat:true}).prevented,true);assert.deepEqual(h.events,[])
 assert.equal(h.press('ArrowRight',{isComposing:true}).prevented,undefined)
 assert.equal(h.press('ArrowRight').prevented,true);await h.flush()
 assert.deepEqual(h.events,[['choose','CURSOR',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.equal(h.a.choose('CURSOR'),false);assert.equal(h.listeners.size,0)
})
test('actual Vue narrow list, unavailable cursor, Tab/escape/mask/contextmenu/blur/resize cancel without action',async t=>{
 const h=mount(t,{width:260,height:200}),req={key:'doc2'}
 assert.ok(h.open(req,['MEDIAN_POINT']));await h.flush()
 assert.equal(h.a.session.value.box.pie,false)
 assert.equal(h.rows().filter(r=>!r.props.disabled).length,1)
 const cursor=h.rows().find(r=>r.props['data-pivot-id']==='CURSOR')
 assert.equal(cursor.props.disabled,true);assert.match(cursor.props.title,/无有效/)
 h.press('6',{code:'Numpad6'});assert.deepEqual(h.events,[])
 h.press('Tab');assert.ok(Object.hasOwn(h.doc.activeElement.props,'data-pivot-cancel'))
 h.press('Tab');assert.equal(h.doc.activeElement.props['data-pivot-id'],'MEDIAN_POINT')
 h.press('Tab',{shiftKey:true});assert.ok(Object.hasOwn(h.doc.activeElement.props,'data-pivot-cancel'))
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 for(const stop of ['mask','context','focus','blur','resize']){
  assert.ok(h.open(req));await h.flush()
  if(stop==='mask')h.mask().props.onClick({preventDefault(){},stopPropagation(){}})
  else if(stop==='context')h.a.panel.value.props.onContextmenu({preventDefault(){},stopPropagation(){}})
  else if(stop==='focus'){h.doc.activeElement=h.other;h.listeners.get('doc:focusin')({target:h.other})}
  else h.listeners.get('win:'+stop)()
  await h.flush();assert.equal(h.a.session.value,null);assert.deepEqual(h.events.at(-1),['cancel',req])
  assert.equal(h.listeners.size,0)
 }
 assert.equal(h.events.length,6)
})
test('actual Vue numeric and pointer selector routes each emit exactly one allowed action',async t=>{
 const h=mount(t)
 for(const code of ['Digit8','Numpad8','click']){
  const req={key:code}
  assert.ok(h.open(req,logic.pivotActions,{x:300,y:200},'CURSOR'));await h.flush()
  if(code==='click')h.rows().find(r=>r.props['data-pivot-id']==='MEDIAN_POINT').props.onClick()
  else {
   h.press('8',{code,ctrlKey:true});h.press('8',{code,repeat:true});assert.equal(h.a.session.value.request,req)
   h.press('8',{code})
  }
  await h.flush();assert.deepEqual(h.events.at(-1),['choose','MEDIAN_POINT',req])
  assert.equal(h.doc.activeElement,h.canvas)
 }
 assert.equal(h.events.length,3)
})
