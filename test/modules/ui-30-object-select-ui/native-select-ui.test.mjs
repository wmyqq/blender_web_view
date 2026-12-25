import test from 'node:test'
import assert from 'node:assert/strict'
import {UI30_FEATURE_DEFAULT,UI30_SCOPE,UI30_REQUEST,UI30_RESULT,nativeSelectRows,parseNativeSelectCapability,
 captureNativeSelectScope,sameNativeSelectScope,buildNativeSelectRequest,normalizeNativeSelectResult,createNativeObjectSelectionController}
 from '../../../src/modules/ui-30-object-select/native-select-ui.mjs'

const clone=x=>structuredClone(x), tick=()=>Promise.resolve()
const noFlags=['busy','preview','framePending','sceneCamera','local','readOnly','numericTransform','gesture','peerPending','modal','search','importing','closing']
const entry='01234567-89ab-cdef-0123-456789abcdef'
function queryMatch(node,s){
 if(s==='canvas')return node.tagName==='CANVAS'
 const m=/^\[([^\]=]+)(?:="([^"]*)")?\]$/.exec(s)
 return !!m&&(m[2]===undefined?node.getAttribute(m[1])!==null:node.getAttribute(m[1])===m[2])
}
class Events{
 constructor(){this.listeners=new Map()}
 addEventListener(k,f){if(!this.listeners.has(k))this.listeners.set(k,new Set());this.listeners.get(k).add(f)}
 removeEventListener(k,f){this.listeners.get(k)?.delete(f)}
 emit(k,e={}){for(const f of [...this.listeners.get(k)??[]])f(e)}
}
class Elem{
 constructor(doc,tag='DIV',attrs={}){this.nodeType=1;this.ownerDocument=doc;this.tagName=tag;this.attrs={...attrs};this.children=[];this.parent=null}
 get id(){return this.getAttribute('id')??''}
 get isConnected(){return this===this.ownerDocument.documentElement||!!this.parent?.isConnected}
 getAttribute(k){return Object.hasOwn(this.attrs,k)?this.attrs[k]:null}
 setAttribute(k,v){const oldValue=this.getAttribute(k);this.attrs[k]=v;this.ownerDocument.mutate({type:'attributes',target:this,attributeName:k,oldValue})}
 removeAttribute(k){const oldValue=this.getAttribute(k);delete this.attrs[k];this.ownerDocument.mutate({type:'attributes',target:this,attributeName:k,oldValue})}
 append(x){x.parent=this;this.children.push(x);this.ownerDocument.mutate({type:'childList',target:this,addedNodes:[x],removedNodes:[]});return x}
 remove(x){const i=this.children.indexOf(x);assert.ok(i>=0);this.children.splice(i,1);x.parent=null;this.ownerDocument.mutate({type:'childList',target:this,addedNodes:[],removedNodes:[x]})}
 contains(x){return this===x||this.children.some(c=>c.contains(x))}
 querySelectorAll(s){const a=s.split(',');return this.children.flatMap(c=>[...(a.some(q=>queryMatch(c,q))?[c]:[]),...c.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
}
class Doc extends Events{
 constructor(){super();this.observers=new Set();this.defaultView=new Events();const doc=this
 this.defaultView.MutationObserver=class{
  constructor(cb){this.cb=cb;this.records=[]}
  observe(){doc.observers.add(this)}
  disconnect(){doc.observers.delete(this);this.records=[]}
  takeRecords(){const v=this.records;this.records=[];return v}
 }
 this.documentElement=new Elem(this,'HTML');this.activeElement=null;this.focused=true}
 hasFocus(){return this.focused}
 querySelectorAll(s){return this.documentElement.querySelectorAll(s)}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
 getElementById(id){return this.querySelector('[id="'+id+'"]')}
 mutate(rec){for(const o of this.observers)o.records.push(rec)}
 focus(x){this.activeElement=x;this.emit('focusin',{target:x})}
 flush(){for(const o of [...this.observers]){const r=o.takeRecords();if(r.length)o.cb(r)}}
}
function row(name){return{name,kind:'MESH',hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,editable:true,parent:null,count:[4,6,4]}}
function cage(name,x=0){const vertices=[[x,0,0],[x+1,0,0],[x,1,0],[x,0,1]],edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
 return{name,kind:'MESH',surfaceSource:'ORIGINAL',vertices,edges,faces,tri:faces.map((v,i)=>[...v,i]),hidden:{v:[],e:[],f:[]},matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}}
function fixture(selection={selected:['A'],active:'A'}){
 const doc=new Doc(),host=doc.documentElement.append(new Elem(doc)),canvas=host.append(new Elem(doc,'CANVAS'))
 const header=doc.documentElement.append(new Elem(doc,'DIV',{role:'menubar','data-ui30-object-select-header':''}))
 doc.focus(canvas)
 const layout={name:'Layout',screen:'Layout',areas:[{kind:'VIEW_3D'},{kind:'OUTLINER'}],view:{localCamera:null,shading:'SOLID',projection:'PERSP'}}
 const state={revision:12,version:'5.3.1',buildHash:'6dba84d904e6',scene:'Scene',frame:7,timeline:{frame:7,subframe:.25},sceneCamera:null,
  layout:[layout],mesh:{...cage('A'),editable:true,objectHidden:false,evaluated:null,modifiers:[],modifierInfo:[]},context:[cage('B',3),cage('C',6)],
  objects:['A','B','C'].map(row),objectSelection:{active:'A',selected:['A']}}
 const capability={schema:UI30_SCOPE,enabled:true,runtime:[5,3,1],buildHash:'6dba84d904e6',revision:12,entry,mainGeneration:'a'.repeat(32),session:'b'.repeat(32),scene:'Scene',layer:'ViewLayer',workspace:'Layout',domain:['A','B','C']}
 const r={activated:true,display:'object',tool:'select',online:true,state,mesh:state.mesh,selection,layout,workspace:'layout',camera:'iso',projection:'persp',
  capability,host,canvas,header,renderedIds:['A','B','C'],selectableIds:['A','B','C'],documentEpoch:1,selectionEpoch:2,renderEpoch:3,focusEpoch:4,...Object.fromEntries(noFlags.map(k=>[k,false]))}
 return{doc,host,canvas,header,r,state}
}
const key=(canvas,code='KeyA',mods={})=>({code,target:canvas,ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false,defaultPrevented:false,
 preventDefault(){this.defaultPrevented=true},...mods})
const menuEvent=(over={})=>({type:'menu.itemSelect',cancelable:true,target:null,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...over})
function reply(req,{selected,active=req.active,nativeStatus,...over}={}){
 const domain=['A','B','C'],want=req.action==='SELECT'?domain:req.action==='DESELECT'?[]:domain.filter(x=>!req.selected.includes(x))
 return {schema:UI30_RESULT,...Object.fromEntries(['revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action'].map(k=>[k,req[k]])),
  selected:selected??want,active,nativeStatus:nativeStatus??(want.length===req.selected.length&&want.every(x=>req.selected.includes(x))?'CANCELLED':'FINISHED'),
  domain,readOnly:true,archiveWritten:false,nativeDispatch:1,...over}
}
function harness(selection,opts={}){
 const f=fixture(selection),{r,doc,canvas,header}=f
 const watchers=new Set(),calls=[],notes=[],pending=[]
 const changed=()=>{for(const w of [...watchers])w()}
 const selectionRef={get value(){return r.selection},set value(x){r.selection=x;r.selectionEpoch++;changed()}},anchorRef={value:'keep-anchor'},editSelectionRef={value:['old-edit']}
 let menu=null,trigger=null,rows=[]
 function openPortal(){
  trigger=header.append(new Elem(doc,'BUTTON',{id:'select-trigger',role:'menuitem','aria-haspopup':'menu','data-state':'open','data-ui30-object-select-trigger':'','aria-controls':'select-menu','aria-expanded':'true'}))
  menu=doc.documentElement.append(new Elem(doc,'DIV',{id:'select-menu',role:'menu','data-state':'open','data-reka-menubar-content':'','aria-labelledby':'select-trigger','data-ui30-object-select-menu':''}))
  rows=nativeSelectRows.map(v=>menu.append(new Elem(doc,'DIV',{role:'menuitem','data-ui30-object-select-action':v.action})));doc.focus(rows[0]);return{menu,trigger,rows}
 }
 const closeOwnedMenu=async o=>{assert.equal(o.menu,menu);assert.equal(o.trigger,trigger);assert.equal(o.canvas,canvas)
  opts.closeHook?.(h,o);menu.setAttribute('data-state','closed');trigger.removeAttribute('aria-controls');trigger.setAttribute('aria-expanded','false');doc.documentElement.remove(menu);doc.focus(canvas)
 }
 const controller=createNativeObjectSelectionController({read:()=>r,subscribe:f=>{watchers.add(f);return()=>watchers.delete(f)},
  transport:req=>{calls.push(req);return new Promise((resolve,reject)=>pending.push({resolve,reject,req}))},
  selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,cancelRequest:opts.cancelRequest,notify:x=>notes.push(x),initialSequence:opts.initialSequence??0})
 const h={...f,controller,calls,notes,pending,changed,watchers,anchorRef,editSelectionRef,selectionRef,openPortal,
  launch:(code='KeyA',mods={})=>{const e=key(canvas,code,mods);return{...controller.handleKey(e),event:e}},
  settle:(n=0,over={})=>pending[n].resolve(reply(pending[n].req,over))}
 return h
}

test('default off exact native menu order and canonical scope',()=>{
 assert.equal(UI30_FEATURE_DEFAULT,false);assert.deepEqual(nativeSelectRows.map(r=>[r.action,r.english,r.shortcut]),[['SELECT','All','A'],['DESELECT','None','Alt+A'],['INVERT','Invert','Ctrl+I']])
 const h=harness();h.r.activated=false;assert.deepEqual(h.controller.rows(),[]);assert.equal(h.launch().route,'legacy');assert.equal(h.calls.length,0)
 assert.equal(captureNativeSelectScope(h.r),null);h.r.activated=true;assert.ok(captureNativeSelectScope(h.r));assert.equal(h.controller.rows().every(x=>x.enabled),true)
})
test('known actual server capability exact only, immutable archive/local seed independent',()=>{
 const {r}=fixture({active:'A',selected:['C','B']});const s=captureNativeSelectScope(r);assert.ok(s)
 assert.deepEqual([...s.bytes.selection.selected],['C','B']);assert.deepEqual([...s.bytes.archived.selected],['A'])
 const req=buildNativeSelectRequest(s,'INVERT',18);assert.ok(req);assert.equal(req.schema,UI30_REQUEST);assert.equal(req.sequence,18);assert.deepEqual([...req.selected],['C','B']);assert.equal(req.active,'A')
 assert.equal(req.view.workspace,'layout');assert.equal(req.view.mode,'OBJECT')
 for(const mutation of [c=>delete c.enabled,c=>c.enabled=false,c=>c.runtime=[4,3,2],c=>c.buildHash='unknown',c=>c.domain=['C','B','A'],c=>c.session='bad',c=>c.extra='x']){
  const raw=clone(r.capability);mutation(raw);assert.equal(parseNativeSelectCapability(raw),null)
 }
})
test('blocked incomplete/unverified browser render domain; no approximation',()=>{
 const mutations=[
  r=>r.state.objects[1].kind='CURVE',r=>r.state.objects[1].selectableInView=false,r=>r.state.objects[1].hidden=true,
  r=>r.state.objects[1].viewportGloballyHidden=true,r=>r.state.context.pop(),r=>r.renderedIds=['A','B'],r=>r.selectableIds=['A','C'],
  r=>r.state.context[0].surfaceSource='EVALUATED',r=>r.state.mesh.evaluated={},r=>r.state.mesh.faces[0]=[0,0,1],
  r=>r.state.context[0].tri[0]=[0,1,2,0],r=>r.state.mesh.matrix[15]=0,r=>r.state.mesh.hidden.v=[0],
  r=>r.state.objects[2].parent='A',r=>r.layout.view.shading='MATERIAL',r=>r.layout.view.localCamera='Camera',r=>r.layout.areas.push({kind:'VIEW_3D'}),
  r=>r.selection={selected:['B'],active:'B'},r=>r.capability.revision=13,r=>r.gesture=true,r=>r.framePending=true
 ]
 for(let i=0;i<mutations.length;i++){const f=fixture();mutations[i](f.r);assert.equal(captureNativeSelectScope(f.r),null,'negative '+i)}
})
test('exact focused native keys, inactive and Edit retain legacy; unrelated input untouched',()=>{
 for(const [code,mods,expect]of [['KeyA',{},'SELECT'],['KeyA',{altKey:true},'DESELECT'],['KeyI',{ctrlKey:true},'INVERT']]){
  const h=harness();const k=h.launch(code,mods);assert.equal(k.route,'native');assert.equal(k.event.defaultPrevented,true);assert.equal(h.calls.length,1);assert.equal(h.calls[0].action,expect);h.controller.cancel();h.settle()
 }
 for(const [code,mods]of [['KeyA',{ctrlKey:true}],['KeyA',{shiftKey:true}],['KeyI',{ctrlKey:false}],['KeyI',{ctrlKey:true,altKey:true}],['KeyF',{ctrlKey:true}],['F3',{}]]){
  const h=harness();const k=h.launch(code,mods);assert.equal(k.route,'legacy');assert.equal(k.event.defaultPrevented,false);assert.equal(h.calls.length,0)
 }
 for(const mods of [{isComposing:true},{keyCode:229},{defaultPrevented:true},{target:{}},{metaKey:true}]){
  const h=harness();const x=h.launch('KeyA',mods);assert.equal(h.calls.length,0);assert.ok(['ignore','legacy'].includes(x.route))
 }
 const h=harness();h.r.display='edit';assert.equal(h.launch().route,'legacy');assert.equal(h.calls.length,0)
})
test('activated blocked/repeat/pending consumes without legacy or duplicate dispatch',async()=>{
 const h=harness();h.r.capability=null;let k=h.launch();assert.equal(k.route,'native');assert.ok(k.event.defaultPrevented);assert.equal(h.calls.length,0)
 const q=harness();k=q.launch('KeyA',{repeat:true});assert.equal(k.route,'native');assert.ok(k.event.defaultPrevented);assert.equal(q.calls.length,0)
 const first=q.launch(),again=q.launch('KeyI',{ctrlKey:true});assert.equal(again.route,'native');assert.ok(again.event.defaultPrevented);assert.equal(q.calls.length,1)
 q.settle();assert.equal(await first.done,true)
})
test('sequential actual results, local seed and null/unselected active, no other state/history write',async()=>{
 const h=harness({selected:['B'],active:'A'}),stateBefore=clone(h.state),r0=h.r.selection
 let k=h.launch();assert.equal(h.r.selection,r0);assert.deepEqual(h.anchorRef.value,'keep-anchor')
 h.settle();assert.equal(await k.done,true);assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'});assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[])
 k=h.launch('KeyA',{altKey:true});assert.deepEqual([...h.calls[1].selected],['A','B','C']);h.settle(1);assert.ok(await k.done);assert.deepEqual(h.r.selection,{selected:[],active:'A'})
 k=h.launch('KeyI',{ctrlKey:true});assert.deepEqual([...h.calls[2].selected],[]);h.settle(2);assert.ok(await k.done);assert.deepEqual(h.r.selection.selected,['A','B','C'])
 assert.deepEqual(h.state,stateBefore);assert.deepEqual(h.calls.map(r=>r.sequence),[1,2,3]);assert.equal(h.watchers.size,0)
 const n=harness({selected:['B'],active:null});k=n.launch();n.settle();assert.ok(await k.done);assert.equal(n.r.selection.active,null)
})
test('native CANCELLED no-op preserves exact selection ref, order, active, anchors',async()=>{
 const h=harness({selected:['C','A','B'],active:null}),s=h.r.selection,a=h.anchorRef.value,u=h.editSelectionRef.value
 const q=h.launch();h.settle();assert.ok(await q.done);assert.equal(h.r.selection,s);assert.equal(h.anchorRef.value,a);assert.equal(h.editSelectionRef.value,u);assert.equal(h.notes.at(-1).nativeStatus,'CANCELLED')
})
test('public reply strict schema, immutable local request, one use, raw actual order and semantic no-op',()=>{
 for(const change of [
  r=>r.archiveWritten=true,r=>r.readOnly=false,r=>r.nativeDispatch=2,r=>r.nativeDispatch=true,r=>r.nativeStatus='CANCELLED',r=>r.active=null,r=>r.selected=['A'],
  r=>r.selected=['A','A','C'],r=>r.domain=['A','C'],r=>r.domain=['B','A','C'],r=>r.selected=['B','A','C'],r=>r.action='INVERT',r=>r.sequence++,
  r=>r.mainGeneration='f'.repeat(32),r=>r.entry='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',r=>r.focusEpoch++,r=>r.session='c'.repeat(32),r=>r.extra=true]){
  const {r}=fixture(),s=captureNativeSelectScope(r),q=buildNativeSelectRequest(s,'SELECT',1),res=reply(q);change(res);assert.equal(normalizeNativeSelectResult(q,res,s),null);assert.equal(normalizeNativeSelectResult(q,reply(q),s),null)
 }
 const {r}=fixture(),s=captureNativeSelectScope(r),q=buildNativeSelectRequest(s,'SELECT',1)
 assert.equal(normalizeNativeSelectResult(q,reply(q),captureNativeSelectScope(r)),null)
 const p=buildNativeSelectRequest(s,'SELECT',2);assert.deepEqual([...normalizeNativeSelectResult(p,reply(p),s).selected],['A','B','C'])
})
test('synchronous ref/data/epoch ABA cancels and late reply cannot clear successor',async()=>{
 for(const mutate of [
  r=>r.selection.selected.push('B'),r=>r.state.objects[1].editable=false,r=>r.state.context[0].vertices[0][1]=-0,
  r=>r.capability.mainGeneration='d'.repeat(32),r=>r.renderEpoch++,r=>r.focusEpoch++,r=>r.camera='front',r=>r.projection='ortho',r=>r.online=false]){
  const h=harness(),first=h.launch(),before=clone(h.r.selection);mutate(h.r);h.changed();assert.equal(h.controller.pending,false);h.settle();assert.equal(await first.done,false)
  // The local selection mutation itself belongs to external host intent; no
  // receipt publication is allowed after the synchronous invalidation.
  if(h.r.selection.selected.length===before.selected.length)assert.deepEqual(h.r.selection,before)
 }
 const h=harness(),first=h.launch();h.r.camera='front';h.changed();h.r.camera='iso';h.changed();const second=h.launch('KeyI',{ctrlKey:true});assert.equal(h.calls.length,2)
 h.settle(0);assert.equal(await first.done,false);assert.equal(h.controller.pending,true);h.settle(1);assert.ok(await second.done);assert.deepEqual(h.r.selection.selected,['B','C'])
})
test('pointer/focus/blur/scroll/resize/Escape and transient foreign DOM retire',async()=>{
 const actions=[h=>h.doc.focus(h.header),h=>h.doc.emit('pointerdown',{target:h.canvas}),h=>h.doc.defaultView.emit('blur'),h=>h.doc.defaultView.emit('scroll'),
  h=>h.doc.defaultView.emit('resize'),h=>h.doc.emit('keydown',{code:'Escape'}),h=>{h.host.remove(h.canvas);h.host.append(h.canvas)},h=>{const x=h.host.append(new Elem(h.doc,'CANVAS'));h.host.remove(x)},h=>{const x=h.doc.documentElement.append(new Elem(h.doc,'DIV',{role:'dialog','data-state':'open'}));h.doc.documentElement.remove(x)}]
 for(const mutate of actions){
  const h=harness(),q=h.launch();mutate(h);h.settle();assert.equal(await q.done,false);assert.equal(h.controller.pending,false);assert.deepEqual(h.r.selection.selected,['A'])
 }
 const h=harness(),f=h.doc.documentElement.append(new Elem(h.doc,'DIV',{role:'dialog','data-state':'open'}));assert.equal(h.launch().route,'ignore');assert.equal(h.calls.length,0);h.doc.documentElement.remove(f)
})
test('strict exact marked native menu owner close/focus handoff and one dispatch',async()=>{
 const h=harness(),m=h.openPortal(),ticket=h.controller.openMenu(m.trigger,m.menu);assert.ok(ticket);assert.equal(h.calls.length,0);assert.ok(h.controller.rows(m.trigger,m.menu).every(x=>x.enabled))
 const q=h.controller.selectMenu(ticket,m.rows[0],menuEvent());await tick();assert.equal(h.calls.length,1);assert.equal(h.doc.activeElement,h.canvas);assert.equal(m.menu.isConnected,false)
 assert.equal(await h.controller.selectMenu(ticket,m.rows[0],menuEvent()),false);h.settle();assert.ok(await q);assert.deepEqual(h.r.selection.selected,['A','B','C'])
})
test('foreign/duplicate/disabled/row focus and foreign transient during menu handoff refuse',async()=>{
 for(const mutate of [
  (h,m)=>m.rows[0].setAttribute('aria-disabled','true'),
  (h,m)=>h.doc.focus(m.rows[1]),
  (h,m)=>{const x=h.doc.documentElement.append(new Elem(h.doc,'DIV',{role:'dialog','data-state':'open'}));h.doc.documentElement.remove(x)},
  (h,m)=>m.trigger.setAttribute('id','replacement')]){
  const h=harness(),m=h.openPortal(),t=h.controller.openMenu(m.trigger,m.menu);assert.ok(t);mutate(h,m);assert.equal(await h.controller.selectMenu(t,m.rows[0],menuEvent()),false);assert.equal(h.calls.length,0)
 }
 const h=harness(undefined,{closeHook:(h)=>{const x=h.doc.documentElement.append(new Elem(h.doc,'DIV',{role:'dialog','data-state':'open'}));h.doc.documentElement.remove(x)}})
 const m=h.openPortal(),t=h.controller.openMenu(m.trigger,m.menu);assert.ok(t);assert.equal(await h.controller.selectMenu(t,m.rows[0],menuEvent()),false);assert.equal(h.calls.length,0)
 const focusABA=harness(undefined,{closeHook:(h,o)=>{h.doc.focus(o.trigger);h.doc.focus(o.row)}})
 const u=focusABA.openPortal(),ut=focusABA.controller.openMenu(u.trigger,u.menu);assert.ok(ut);assert.equal(await focusABA.controller.selectMenu(ut,u.rows[0],menuEvent()),false);assert.equal(focusABA.calls.length,0)
 const b=harness(),p=b.openPortal();b.doc.documentElement.append(new Elem(b.doc,'DIV',{role:'menu','data-state':'open'}));assert.equal(b.controller.openMenu(p.trigger,p.menu),null)
})
test('network failure, cancelled ownership and dispose never retry or write',async()=>{
 const h=harness(),q=h.launch();h.pending[0].reject(new Error('network'));assert.equal(await q.done,false);assert.equal(h.calls.length,1);assert.deepEqual(h.r.selection.selected,['A'])
 const p=h.launch();h.controller.dispose();h.settle(1);assert.equal(await p.done,false);assert.equal(h.controller.pending,false)
})

test('historical measured native core10 input replay; synthetic frontend public envelope only',async()=>{
 const {readFileSync}=await import('node:fs')
 const replay=JSON.parse(readFileSync(new URL('./actual-native-input-replay.json',import.meta.url),'utf8'))
 assert.equal(replay.nativeCoreResultsSHA256,'72d6cb4359a76a26c765e7a8a6c7f8ec4aaa9bb31cb4403dfd048a8e815da2e8')
 let actual=0,refused=0,noops=0
 for(const c of replay.actualNativeCases){
  const h=harness(c.seed),r=h.r,state=clone(replay.projectedMockBrowserPublication)
  state.revision=r.capability.revision;r.state=state;r.mesh=state.mesh;r.layout=state.layout[0]
  const before=clone(state),sel=r.selection
  const k=h.launch(c.action==='INVERT'?'KeyI':'KeyA',c.action==='INVERT'?{ctrlKey:true}:c.action==='DESELECT'?{altKey:true}:{})
  if(c.block!==null){assert.equal(c.actualNativeDispatch,0);assert.equal(k.route,'native');assert.equal(h.calls.length,0);refused++;continue}
  assert.equal(c.actualNativeDispatch,1);assert.equal(h.calls.length,1);assert.deepEqual([...h.calls[0].selected],c.seed.selected)
  // The actual native output below is from historical isolated native
  // leaf; HTTP/public correlation DTO and browser fixture are synthetic.
  h.settle(0,{selected:c.actualResult.selected,active:c.actualResult.active,nativeStatus:c.actualNativeStatus})
  assert.ok(await k.done);assert.deepEqual(r.selection,c.actualResult.active===null?{selected:c.actualResult.selected,active:null}:{selected:c.actualResult.selected,active:c.actualResult.active})
  if(c.actualNativeStatus==='CANCELLED'){assert.equal(r.selection,sel);noops++}
  assert.deepEqual(state,before);actual++
 }
 assert.equal(actual,8);assert.equal(refused,2);assert.equal(noops,2)
})
test('all three measured historical native vs legacy domain mismatches remain disabled',async()=>{
 const {readFileSync}=await import('node:fs')
 const r=JSON.parse(readFileSync(new URL('./actual-native-input-replay.json',import.meta.url),'utf8'))
 assert.equal(r.historicalMismatchResultsSHA256,'30b636dc053f168d87a6766b9124de5c42fba6ddf700bac5465e6ec27a692ac9')
 assert.equal(Object.keys(r.historicalMismatchDomains).length,3)
 for(const d of Object.values(r.historicalMismatchDomains)){
  assert.equal(d.legacyMatchesNative,false)
  const h=harness();h.r.capability.domain=[...d.S].sort();h.r.selectableIds=[...d.W]
  assert.equal(captureNativeSelectScope(h.r),null);assert.equal(h.launch().route,'native');assert.equal(h.calls.length,0)
 }
})

test('malformed getter receipt and missing observer/subscribe fail closed; no optimistic write',async()=>{
 const h=harness(),scope=captureNativeSelectScope(h.r),q=buildNativeSelectRequest(scope,'SELECT',1),a=reply(q);let read=0
 Object.defineProperty(a,'selected',{enumerable:true,get(){read++;return ['A','B','C']}})
 assert.equal(normalizeNativeSelectResult(q,a,scope),null);assert.equal(read,0)
 h.doc.defaultView.MutationObserver=undefined;assert.equal(h.launch().route,'native');assert.equal(h.calls.length,0)
})

test('actual Reka undispatched select event shape; forged duplicate IDs or wrong event cannot launch',async()=>{
 const h=harness(),m=h.openPortal(),t=h.controller.openMenu(m.trigger,m.menu);assert.ok(t)
 const e=menuEvent();const q=h.controller.selectMenu(t,m.rows[0],e);assert.ok(e.defaultPrevented);await tick();assert.equal(h.calls.length,1);h.settle();assert.ok(await q)
 const h2=harness(),m2=h2.openPortal(),t2=h2.controller.openMenu(m2.trigger,m2.menu);assert.ok(t2)
 assert.equal(await h2.controller.selectMenu(t2,m2.rows[0],menuEvent({type:'click'})),false);assert.equal(h2.calls.length,0)
 const h3=harness(),m3=h3.openPortal();h3.doc.documentElement.append(new Elem(h3.doc,'DIV',{id:'select-menu'}));assert.equal(h3.controller.openMenu(m3.trigger,m3.menu),null)
})

test('App adapter cancel hook retires only the exact attempted owner once; success no cancel',async()=>{
 const retired=[],h=harness(undefined,{cancelRequest:(req,reason)=>retired.push({req,reason})})
 const first=h.launch();assert.equal(first.route,'native');assert.equal(h.calls.length,1)
 h.controller.cancel();h.controller.cancel();assert.equal(retired.length,1);assert.equal(retired[0].req,h.calls[0])
 const second=h.launch('KeyI',{ctrlKey:true});assert.equal(h.calls.length,2);h.settle(0);await first.done
 assert.equal(retired.length,1);assert.equal(h.controller.pending,true);h.settle(1);assert.equal(await second.done,true)
 assert.equal(retired.length,1)
 const third=h.launch('KeyA');h.controller.dispose();assert.equal(retired.length,2);assert.equal(retired[1].req,h.calls[2]);h.settle(2);await third.done
 assert.equal(retired.length,2)
})
