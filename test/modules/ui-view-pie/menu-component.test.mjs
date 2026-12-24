import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-view-pie/view-pie.mjs'
import * as modeLogic from '../../../src/modules/ui-mode-pie/mode-pie.mjs'
const require=createRequire(import.meta.url),Vue=require('vue')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const source=await readFile(new URL('../../../src/modules/ui-view-pie/ViewNavigationPie.vue',import.meta.url),'utf8')
const {descriptor,errors}=parse(source);assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id:'view-pie'})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:'ViewNavigationPie.vue',id:'view-pie',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
assert.deepEqual(compileStyle({source:descriptor.styles[0].content,filename:'ViewNavigationPie.vue',id:'view-pie',scoped:true}).errors,[])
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
  const args={...logic,...modeLogic,computed:Vue.computed,nextTick:Vue.nextTick,onBeforeUnmount:Vue.onBeforeUnmount,ref:Vue.ref,shallowRef:Vue.shallowRef,
   defineEmits:()=>ctx.emit,defineExpose:()=>{},window:win,document:doc}
  api=new Function(...Object.keys(args),scriptCode+'\nreturn {session,panel,style,openAt,close,choose,keys,outsideFocus,enabled,viewSlots,rows,modeVariant}')(...Object.values(args))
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
 const rows=()=>walk(body,n=>n.tag==='button'&&n.props['data-view-id'])
 const mask=()=>walk(body,n=>n.props.class==='vp-pie-mask')[0]
 const modeRows=()=>walk(body,n=>n.tag==='button'&&n.props['data-mode-id'])
 function open(request={key:'doc2'},allowed=logic.viewPieActions,point={x:685,y:565},variant={}){
  return api.openAt({viewport:canvas,clientX:point.x,clientY:point.y,request,allowed,...variant})
 }
 return {a:api,events,doc,canvas,other,body,rows,modeRows,press,flush,listeners,mask,open}
}
test('native axis RNA order maps to eight snap directions; clipped pointer fit and narrow fallback are finite',()=>{
 assert.deepEqual(logic.viewSlots.map(x=>[x.id,x.direction]),[['left','w'],['side','e'],['bottom','s'],['top','n'],['front','nw'],['back','ne'],['camera','sw'],['frame','se']])
 for(const row of logic.viewSlots){
  assert.equal(logic.viewPieNumber('Digit'+row.shortcut,row.shortcut),row.id)
  assert.equal(logic.viewPieNumber('Numpad'+row.shortcut,row.shortcut),row.id)
 }
 assert.equal(logic.viewPieNumber('Digit5','5'),null)
 const r={left:90,top:70,right:690,bottom:570}
 const box=logic.viewPieLayout(r,{x:689,y:569},1000,800)
 assert.deepEqual(box,{pie:true,left:182,top:302,width:500,height:260})
 const narrow=logic.viewPieLayout({left:90,top:70,right:350,bottom:270},{x:-50,y:999},1000,800)
 assert.deepEqual(narrow,{pie:false,left:98,top:78,width:244,height:184})
 assert.equal(logic.viewPieLayout({left:0,top:0,right:100,bottom:90},null,1000,800),null)
})
test('actual compiled Vue radial menu: exact eight slots and labeled extra iso; ArrowLeft selects once, focus returns',async t=>{
 const h=mount(t),req={key:'doc2'}
 assert.equal(h.open(req),true);await h.flush()
 assert.equal(h.a.session.value.box.pie,true);assert.equal(h.doc.activeElement,h.a.panel.value)
 const rows=h.rows()
 assert.deepEqual(rows.map(r=>r.props['data-view-id']),['iso',...logic.viewSlots.map(x=>x.id)])
 for(const row of rows.slice(1)){
  const slot=logic.viewSlots.find(s=>s.id===row.props['data-view-id'])
  assert.match(row.props.class,new RegExp('vp-pie-'+slot.direction+'$'))
 }
 assert.match(rows[0].props.title,/非原生/)
 assert.equal(h.press('ArrowLeft',{repeat:true}).prevented,true);assert.deepEqual(h.events,[])
 assert.equal(h.press('ArrowLeft',{isComposing:true}).prevented,undefined)
 assert.equal(h.press('ArrowLeft').prevented,true);await h.flush()
 assert.deepEqual(h.events,[['choose','left',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.equal(h.a.choose('left'),false);assert.equal(h.events.length,1);assert.equal(h.listeners.size,0)
})
test('actual compiled narrow list and disabled camera/frame; keyboard tab, cancel, mask outside and external focus preserve zero commands',async t=>{
 const h=mount(t,{width:260,height:200}),req={key:'doc2'},allowed=logic.viewPieActions.filter(x=>!['camera','frame'].includes(x))
 assert.ok(h.open(req,allowed));await h.flush()
 assert.equal(h.a.session.value.box.pie,false)
 const frame=h.rows().find(r=>r.props['data-view-id']==='frame'),cam=h.rows().find(r=>r.props['data-view-id']==='camera')
 assert.equal(frame.props.disabled,true);assert.equal(cam.props.disabled,true)
 assert.equal(h.a.choose('camera'),false);assert.equal(h.a.choose('frame'),false)
 assert.equal(h.press('Tab').prevented,true);assert.equal(h.doc.activeElement.props['data-view-id'],'iso')
 h.press('Tab');assert.ok(Object.hasOwn(h.doc.activeElement.props,'data-view-cancel'))
 h.press('Tab',{shiftKey:true});assert.equal(h.doc.activeElement.props['data-view-id'],'iso')
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.ok(h.open(req,allowed));await h.flush()
 h.mask().props.onClick({preventDefault(){},stopPropagation(){}});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.ok(h.open(req,allowed));await h.flush()
 h.a.panel.value.props.onContextmenu({preventDefault(){},stopPropagation(){}});await h.flush()
 assert.equal(h.doc.activeElement,h.canvas);assert.deepEqual(h.events.at(-1),['cancel',req])
 assert.ok(h.open(req,allowed));await h.flush()
 h.doc.activeElement=h.other;h.listeners.get('doc:focusin')({target:h.other});await h.flush()
 assert.equal(h.doc.activeElement,h.other);assert.deepEqual(h.events.at(-1),['cancel',req])
 assert.ok(h.open(req,allowed));await h.flush()
 h.listeners.get('win:blur')();await h.flush();assert.equal(h.a.session.value,null)
 assert.equal(h.events.filter(x=>x[0]==='choose').length,0);assert.equal(h.listeners.size,0)
})
test('actual compiled Vue pointer selection invokes camera/frame/iso exactly once per menu, not the mask',async t=>{
 const h=mount(t)
 for(const id of ['camera','frame','iso']){
  const req={key:id}
  assert.ok(h.open(req));await h.flush()
  h.rows().find(r=>r.props['data-view-id']===id).props.onClick()
  await h.flush();assert.deepEqual(h.events.at(-1),['choose',id,req]);assert.equal(h.doc.activeElement,h.canvas)
 }
 assert.equal(h.events.length,3)
})

test('actual compiled native pie number shortcuts accept top row and keypad, block repeats and unsupported selectors',async t=>{
 const h=mount(t)
 for(const code of ['Digit7','Numpad7']){
  const req={key:code}
  assert.ok(h.open(req));await h.flush()
  assert.equal(h.press('7',{code,repeat:true}).prevented,true);assert.equal(h.a.session.value.request,req)
  assert.equal(h.press('5',{code:'Digit5'}).prevented,undefined)
  assert.equal(h.press('7',{code,ctrlKey:true}).prevented,undefined)
  h.press('7',{code});await h.flush()
  assert.deepEqual(h.events.at(-1),['choose','front',req])
 }
 assert.equal(h.events.length,2)
})

test('actual shared Vue mode variant shows native filtered mesh slots, disabled unsupported modes, current mode and only supported numeric dispatch',async t=>{
 assert.deepEqual(modeLogic.modeSlots.map(x=>[x.id,x.direction,x.shortcut]),[
  ['object','w','4'],['edit','e','6'],['sculpt','s','2'],['vertex-paint','n','8'],
  ['weight-paint','nw','7'],['texture-paint','ne','9'],['particle-edit','sw','1']])
 const h=mount(t),req={key:'modes'}
 // Malformed caller whitelist cannot enable an unsupported mode.
 assert.ok(h.open(req,[...modeLogic.modeSlots.map(x=>x.id),'iso','pose'],undefined,{variant:'mode',current:'edit'}))
 await h.flush()
 assert.equal(h.a.panel.value.props['aria-label'],'模式切换')
 assert.deepEqual(h.modeRows().map(x=>x.props['data-mode-id']),modeLogic.modeSlots.map(x=>x.id))
 assert.equal(h.rows().length,0)
 for(const row of h.modeRows()){
  const slot=modeLogic.modeSlots.find(x=>x.id===row.props['data-mode-id'])
  assert.equal(row.props.disabled,!slot.supported)
  assert.match(row.props.class,new RegExp('vp-pie-'+slot.direction+'$'))
 }
 assert.equal(h.modeRows().find(x=>x.props['data-mode-id']==='edit').props['aria-pressed'],true)
 assert.equal(h.modeRows().find(x=>x.props['data-mode-id']==='object').props['aria-pressed'],false)
 assert.match(h.modeRows().at(-1).props.title,/部分网格/)
 for(const id of ['sculpt','pose','iso','camera','particle-edit'])assert.equal(h.a.choose(id),false)
 for(const digit of ['1','2','7','8','9']){
  assert.ok(h.press(digit,{code:'Digit'+digit}).prevented);assert.equal(h.events.length,0)
 }
 assert.equal(h.press('3',{code:'Digit3'}).prevented,undefined)
 assert.ok(h.press('Tab',{code:'Tab',ctrlKey:true}).prevented);assert.equal(h.events.length,0)
 assert.ok(h.press('4',{code:'Numpad4',repeat:true}).prevented);assert.equal(h.events.length,0)
 assert.ok(h.press('4',{code:'Numpad4'}).prevented);await h.flush()
 assert.deepEqual(h.events,[['choose','object',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.equal(h.a.choose('object'),false)
})
test('actual shared Vue mode cancellation and variant isolation: disabled modes cannot dispatch via arrows/mouse; view pie remains intact',async t=>{
 const h=mount(t,{width:260,height:200}),allowed=modeLogic.modePieActions,mode={variant:'mode',current:'object'},req={key:'modes'}
 assert.ok(h.open(req,allowed,undefined,mode));await h.flush()
 assert.equal(h.a.session.value.box.pie,false)
 h.press('ArrowDown');assert.equal(h.events.length,0)
 h.press('Escape');await h.flush();assert.deepEqual(h.events,[['cancel',req]]);assert.equal(h.doc.activeElement,h.canvas)
 assert.ok(h.open(req,allowed,undefined,mode));await h.flush()
 h.mask().props.onClick({preventDefault(){},stopPropagation(){}});await h.flush()
 assert.deepEqual(h.events,[['cancel',req],['cancel',req]])
 assert.ok(h.open(req,allowed,undefined,mode));await h.flush()
 h.modeRows().find(x=>x.props['data-mode-id']==='edit').props.onClick();await h.flush()
 assert.deepEqual(h.events.at(-1),['choose','edit',req])
 assert.ok(h.open({key:'view'}));await h.flush()
 assert.equal(h.modeRows().length,0);assert.equal(h.rows().length,9)
 h.press('6',{code:'Digit6'});await h.flush();assert.deepEqual(h.events.at(-1),['choose','side',{key:'view'}])
})
