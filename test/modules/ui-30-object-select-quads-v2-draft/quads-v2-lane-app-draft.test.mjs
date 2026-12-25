import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {parse as sfcParse,compileScript,compileTemplate} from '@vue/compiler-sfc'
import {parse as jsParse} from '@babel/parser'
import * as V1 from '../../../src/modules/ui-30-object-select/native-select-ui.mjs'
import * as V2 from '../../../src/modules/ui-30-object-select/native-select-ui-quads-v2-draft.mjs'
import {captureNativeSelectionRender} from '../../../src/modules/ui-30-object-select/viewport-read.mjs'
import {captureNativeQuadRenderedWitness} from '../../../src/modules/ui-30-object-select/quad-render-witness-v2-draft.mjs'
import {createNativeSelectLaneDraft,UI30_QUADS_PRODUCT_DEFAULT,UI30_LANE_LEGACY,UI30_LANE_TETRA,UI30_LANE_QUADS}
 from '../../../src/modules/ui-30-object-select/native-select-lanes-v2-draft.mjs'
import {nativeCornerSurface} from '../../../src/native-corner-normals.mjs'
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
// DOM/menu and API are test doubles, not physical browser or HTTP. Real
// Three BufferGeometry uses the production source surfaceGeometry extraction;
// mixed coords/faces/tri rows are genuine historical INSPECT, local public
// DTO/normal data/actual render witness lifecycle are synthetic test inputs.
const real=JSON.parse(readFileSync(new URL('../ui-30-object-select-quad-draft/actual-fixture-readback.json',import.meta.url),'utf8'))
const vpCode=readFileSync(new URL('../../../src/viewport.js',import.meta.url),'utf8')
const surfaceCode=vpCode.slice(vpCode.indexOf('  function surfaceGeometry('),vpCode.indexOf('  function draw(){'))
assert.match(surfaceCode,/out\.setIndex\(native\?native.indices:triangles.flatMap/)
const floatAttr=arr=>new T.Float32BufferAttribute(arr,3),geo=arr=>new T.BufferGeometry().setAttribute('position',floatAttr(arr)),convert=p=>new T.Vector3(p[0],p[2],-p[1])
const surface=new Function('geo','convert','nativeCornerSurface','floatAttr',surfaceCode+';return surfaceGeometry')(geo,convert,nativeCornerSurface,floatAttr)
const cm=new T.Matrix4().makeRotationX(-Math.PI/2),um=cm.clone().invert()
function applySourceMatrix(o,g){o.matrixAutoUpdate=false;o.matrix.copy(cm).multiply(new T.Matrix4().set(...g.matrix)).multiply(um)}
assert.match(vpCode,/g\.matrix\.copy\(convertMatrix\)\.multiply\(new T\.Matrix4\(\)\.set\(\.\.\.mesh\.matrix\)\)\.multiply\(undoMatrix\)/)
assert.match(vpCode,/item\.matrix\.copy\(convertMatrix\)\.multiply\(new T\.Matrix4\(\)\.set\(\.\.\.d\.matrix\)\)\.multiply\(undoMatrix\)/)
const nativeNum=x=>{assert.equal(x[0],'f32');return Buffer.from(x[1],'hex').readFloatLE()}
function mixedCages(){
 const raw=real.mixed.before.raw
 return ['A','B','C'].map(name=>{
  const ob=raw.objects[name],m=raw.meshes[ob.data],w=real.mixed.actualWorkerBitsWorld[name]
  const out={name,kind:'MESH',surfaceSource:'ORIGINAL',vertices:m.verts.map(v=>v.map(nativeNum)),edges:clone(w.edges),faces:clone(w.faces),tri:clone(w.tri),hidden:clone(w.hidden),matrix:ob.matrix.flat().map(nativeNum)}
  // Synthetic display normal rows ONLY to exercise actual renderer's normal
  // splits; historical fixture has smooth B but its bits-world was not full
  // real current main local display snapshot/corner-normal evidence.
  if(name==='B')out.triNormals=out.tri.map((_,i)=>Array.from({length:3},()=>i===0?[0,0,1]:[1,0,0]))
  return out
 })
}
function tetraCage(name,x=0){
 const vertices=[[x,0,0],[x+1,0,0],[x,1,0],[x,0,1]],edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
 return{name,kind:'MESH',surfaceSource:'ORIGINAL',vertices,edges,faces,tri:faces.map((v,i)=>[...v,i]),hidden:{v:[],e:[],f:[]},matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
}
const tetraCages=()=>['A','B','C'].map((x,i)=>tetraCage(x,3*i))
const row=g=>({name:g.name,kind:'MESH',hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,editable:true,parent:null,count:[g.vertices.length,g.edges.length,g.faces.length]})
const cap=(l,over={})=>({schema:l===UI30_LANE_QUADS?V2.UI30_SCOPE:V1.UI30_SCOPE,enabled:true,runtime:[5,3,1],buildHash:'6dba84d904e6',revision:12,entry,mainGeneration:'a'.repeat(32),
 session:(l===UI30_LANE_QUADS?'d':'b').repeat(32),scene:'Scene',layer:'ViewLayer',workspace:'Layout',domain:['A','B','C'],
 ...(l===UI30_LANE_QUADS?{geometryProfile:'CONVEX_PLANAR_TRI_QUAD_V1',childProtocol:'UI30_COLD_SELECTION_V2_QUADS'}:{}),...over})
const key=(canvas,code='KeyA',mods={})=>({code,target:canvas,ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false,defaultPrevented:false,
 preventDefault(){this.defaultPrevented=true},...mods})
const menuEvent=(over={})=>({type:'menu.itemSelect',cancelable:true,target:null,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...over})
function reply(req,{selected,active=req.active,nativeStatus,...over}={}){
 const domain=['A','B','C'],want=req.action==='SELECT'?domain:req.action==='DESELECT'?[]:domain.filter(x=>!req.selected.includes(x))
 return {schema:req.schema===V2.UI30_REQUEST?V2.UI30_RESULT:V1.UI30_RESULT,...Object.fromEntries(['revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action'].map(k=>[k,req[k]])),
  selected:selected??want,active,nativeStatus:nativeStatus??(want.length===req.selected.length&&want.every(x=>req.selected.includes(x))?'CANCELLED':'FINISHED'),
  domain,readOnly:true,archiveWritten:false,nativeDispatch:1,...over}
}
function fixture(cages=mixedCages(),sel={selected:['A'],active:'A'}){
 const doc=new Doc(),host=doc.documentElement.append(new Elem(doc)),canvas=host.append(new Elem(doc,'CANVAS'))
 Object.defineProperty(canvas,'parentNode',{get:()=>canvas.parent});canvas.width=800;canvas.height=600
 canvas.getBoundingClientRect=()=>({left:10,top:20,width:800,height:600})
 const header=doc.documentElement.append(new Elem(doc,'DIV',{role:'menubar','data-ui30-object-select-header':''}))
 doc.focus(canvas)
 const layout={name:'Layout',screen:'Layout',areas:[{kind:'VIEW_3D'},{kind:'OUTLINER'}],view:{localCamera:null,shading:'SOLID',projection:'PERSP'}}
 const state={revision:12,version:'5.3.1',buildHash:'6dba84d904e6',scene:'Scene',frame:7,timeline:{frame:7,subframe:.25},sceneCamera:null,
  layout:[layout],mesh:{...cages[0],editable:true,objectHidden:false,evaluated:null,modifiers:[],modifierInfo:[]},context:cages.slice(1),objects:cages.map(row),objectSelection:{active:'A',selected:['A']}}
 const r={activated:true,display:'object',tool:'select',online:true,state,mesh:state.mesh,selection:sel,layout,workspace:'layout',camera:'iso',projection:'persp',
  capability:cap(UI30_LANE_QUADS),host,canvas,header,renderedIds:null,selectableIds:['A','B','C'],documentEpoch:1,selectionEpoch:2,renderEpoch:3,focusEpoch:4,...Object.fromEntries(noFlags.map(k=>[k,false]))}
 let draw=null
 function drawNow(){
  const scene=new T.Scene(),root=new T.Group(),meshGroup=new T.Group(),surroundings=new T.Group()
  scene.add(root,surroundings);root.add(meshGroup)
  const make=g=>{const o=new T.Mesh(surface(g),new T.MeshStandardMaterial());o.userData.name=g.name;return o}
  const solid=make(state.mesh);meshGroup.add(solid);applySourceMatrix(root,state.mesh)
  for(const g of state.context){const peer=make(g);peer.userData.operandSolid=true;applySourceMatrix(peer,g);surroundings.add(peer)
   for(const data of [{operandOutline:true,operandName:g.name},{selectionName:g.name}]){
    const x=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial());x.userData=data;surroundings.add(x)
   }
  }
  const camera=new T.PerspectiveCamera(50,1,.1,100);camera.position.set(2,3,4);camera.lookAt(0,0,0);camera.updateMatrixWorld();scene.updateMatrixWorld(true)
  draw={scene,root,meshGroup,surroundings,solid,camera,host,renderer:{domElement:canvas},mesh:state.mesh,meshBase:state.mesh,
   objectSelection:r.selection,forbidden:new Set(),meshRaycast:T.Mesh.prototype.raycast,orbitTarget:new T.Vector3(),hidden:{v:new Set(),e:new Set(),f:new Set()},
   display:'object',tool:'select',shading:'SOLID',materialType:'SINGLE',previewing:false,busy:false,moving:false,sceneView:null,localPose:null,grab:null,boxDrag:null,navGesture:null,operandWire:'',solved:null,evaluated:null}
  const stamp=captureNativeSelectionRender(draw);assert.ok(stamp);r.renderStamp=stamp;r.renderedIds=stamp.ids;r.renderEpoch++
  return stamp
 }
 drawNow()
 return{doc,host,canvas,header,r,state,drawNow,get actualDraw(){return draw}}
}
function harness(cages=mixedCages(),selection,opts={}){
 const f=fixture(cages,selection),{r,doc,canvas,header}=f,watchers=new Set(),calls=[],notes=[],pending=[]
 let auth='c'.repeat(64),menu=null,trigger=null,rows=[]
 const changed=()=>{for(const w of [...watchers])w()}
 const selectionRef={get value(){return r.selection},set value(v){r.selection=v;r.selectionEpoch++;changed();opts.publishHook?.(h)}},anchorRef={value:'keep-anchor'},editSelectionRef={value:['old-edit']}
 function openPortal(){
  trigger=header.append(new Elem(doc,'BUTTON',{id:'select-trigger',role:'menuitem','aria-haspopup':'menu','data-state':'open','data-ui30-object-select-trigger':'','aria-controls':'select-menu','aria-expanded':'true'}))
  menu=doc.documentElement.append(new Elem(doc,'DIV',{id:'select-menu',role:'menu','data-state':'open','data-reka-menubar-content':'','aria-labelledby':'select-trigger','data-ui30-object-select-menu':''}))
  rows=V2.nativeSelectRows.map(v=>menu.append(new Elem(doc,'DIV',{role:'menuitem','data-ui30-object-select-action':v.action})));doc.focus(rows[0]);return{menu,trigger,rows}
 }
 const closeOwnedMenu=async o=>{assert.equal(o.menu,menu);assert.equal(o.trigger,trigger);assert.equal(o.canvas,canvas)
  menu.setAttribute('data-state','closed');trigger.removeAttribute('aria-controls');trigger.setAttribute('aria-expanded','false');doc.documentElement.remove(menu)
  doc.focus(canvas);opts.closeHook?.(h,o)
 }
 const mockByLane=Object.fromEntries([UI30_LANE_TETRA,UI30_LANE_QUADS].map(l=>[l,{
  scope:(req,owner)=>{calls.push({l,kind:'scope',req,owner});return opts.scope?opts.scope(l,req,owner):Promise.resolve(cap(l))},
  select:(req,owner)=>{calls.push({l,kind:'select',req,owner});return new Promise((resolve,reject)=>pending.push({l,req,resolve,reject}))},
  cancel:(req,owner)=>{calls.push({l,kind:'cancel',req,owner});return Promise.resolve({schema:l===UI30_LANE_QUADS?'UI30_SELECT_CANCELLED_V2_QUADS':'UI30_SELECT_CANCELLED_V1',session:req.session,sequence:req.sequence,cancelled:true})}
 }]))
 const mux=createNativeSelectLaneDraft({testOnlyAuthorized:opts.testOnlyAuthorized??true,readHost:()=>r,subscribe:f=>{watchers.add(f);return()=>watchers.delete(f)},authNow:()=>auth,
  mockByLane,selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,notify:x=>notes.push(x)})
 const h={...f,mux,calls,notes,pending,watchers,changed,selectionRef,anchorRef,editSelectionRef,openPortal,auth:x=>{auth=x;changed()},
  launch:(code='KeyA',mods={})=>{const e=key(canvas,code,mods);return{...mux.keyboard(e),event:e}},
  settle:(i,over={})=>pending[i].resolve(reply(pending[i].req,over))}
 return h
}
test('default-OFF detached mux, production App and exact native menu/keyboard source unchanged',()=>{
 assert.equal(UI30_QUADS_PRODUCT_DEFAULT,false)
 const h=harness(mixedCages(),undefined,{testOnlyAuthorized:false});assert.equal(h.mux.setLane(UI30_LANE_QUADS),false)
 assert.equal(h.mux.lane,UI30_LANE_LEGACY);assert.deepEqual(h.mux.rows(),[]);assert.equal(h.launch().route,'legacy');assert.equal(h.calls.length,0)
 assert.deepEqual(V2.nativeSelectRows,V1.nativeSelectRows)
 const source=readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8')
 assert.match(source,/from '\.\/modules\/ui-30-object-select\/native-select-ui\.mjs'/);assert.doesNotMatch(source,/quads-v2-draft|native-select-lanes-v2-draft/)
 const desc=sfcParse(source,{filename:'App.vue'}).descriptor,script=desc.scriptSetup.content,ast=jsParse(script,{sourceType:'module'}).program.body
 const fn=n=>{const x=ast.find(y=>y.type==='FunctionDeclaration'&&y.id.name===n);return script.slice(x.start,x.end)}
 const nmode={value:true},display={value:'object'},seen=[]
 const actual=new Function('nativeSelectMode','display','nativeSelectController',fn('nativeSelectKeyboardRoute')+';return nativeSelectKeyboardRoute')(nmode,display,{handleKey:e=>{seen.push(e);return h.mux.keyboard(e)}})
 assert.equal(actual(key(h.canvas)),false);display.value='edit';assert.equal(actual(key(h.canvas)),false);assert.equal(seen.length,1)
 assert.match(fn('keyboard'),/if\(nativeSelectKeyboardRoute\(e\)\)return\s+if\(e.ctrlKey[^\n]+KeyI[^\n]+invertCurrentObjectSelection/)
 const compiled=compileScript(desc,{id:'ui30-v2-test-only'}),templ=compileTemplate({id:'ui30-v2-test-only',filename:'App.vue',source:desc.template.content,compilerOptions:{bindingMetadata:compiled.bindings}})
 assert.deepEqual(templ.errors,[]);assert.match(desc.template.content,/data-ui30-object-select-header/);assert.match(desc.template.content,/data-ui30-object-select-action="item.action"/)
})
test('distinct V2 capability schema/profile/native protocol, actual mixed renderer witness and V1 refusal',()=>{
 const f=fixture();assert.ok(V2.parseNativeSelectCapability(f.r.capability));assert.equal(V1.parseNativeSelectCapability(f.r.capability),null)
 assert.equal(V2.parseNativeSelectCapability(cap(UI30_LANE_TETRA)),null)
 for(const over of [{geometryProfile:'TETRA'},{childProtocol:'UI30_COLD_SELECTION_V1'},{enabled:false},{unknown:true},{runtime:[4,3,2]}])
  assert.equal(V2.parseNativeSelectCapability(cap(UI30_LANE_QUADS,over)),null)
 assert.ok(captureNativeQuadRenderedWitness(f.r));const s=V2.captureNativeSelectScope(f.r);assert.ok(s);assert.equal(s.renderStampRef,f.r.renderStamp)
 assert.equal(V1.captureNativeSelectScope({...f.r,capability:cap(UI30_LANE_TETRA)}),null)
 const peer=f.r.renderStamp.objects[1].geometry
 assert.ok(peer.userData.cornerVertexCopies instanceof Map);assert.ok(peer.userData.cornerVertexCopies.size>0)
 const req=V2.buildNativeSelectRequest(s,'SELECT',1);assert.equal(req.schema,V2.UI30_REQUEST)
 assert.equal(V2.normalizeNativeSelectResult(req,reply(req,{schema:V1.UI30_RESULT}),s),null)
})
test('real BufferGeometry exact ordered index/position/normal-copy mapping rejects alternate native-valid diagonal and silent buffer drift',()=>{
 const f=fixture(),r=f.r,solid=r.renderStamp.objects[0].geometry,peer=r.renderStamp.objects[1].geometry
 const original=[...solid.index.array]
 // Same face, valid alternate triangulation, same count/version/ref. This
 // cannot stand in for actual measured original ordered native triangles.
 solid.index.array.set([0,3,1,3,2,1],0)
 assert.equal(captureNativeQuadRenderedWitness(r),null);assert.equal(V2.captureNativeSelectScope(r),null)
 solid.index.array.set(original);assert.ok(captureNativeQuadRenderedWitness(r))
 const p=solid.attributes.position.array[0];solid.attributes.position.array[0]=p+1
 assert.equal(captureNativeQuadRenderedWitness(r),null);solid.attributes.position.array[0]=p
 const copies=peer.userData.cornerVertexCopies,[id,slots]=copies.entries().next().value
 copies.delete(id);assert.equal(captureNativeQuadRenderedWitness(r),null);copies.set(id,slots)
 const old=peer.drawRange.count;peer.drawRange.count=3;assert.equal(captureNativeQuadRenderedWitness(r),null);peer.drawRange.count=old
 assert.ok(captureNativeQuadRenderedWitness(r))
 const originalStamp=r.renderStamp;r.renderStamp=null;assert.equal(V2.captureNativeSelectScope(r),null);r.renderStamp=originalStamp
 assert.ok(V2.captureNativeSelectScope(r))
})
test('explicit V2 mock handshake, unavailable V1 reply remains native-disabled; no legacy, tetra or edit dispatch',async()=>{
 const h=harness(mixedCages(),undefined,{scope:async()=>cap(UI30_LANE_TETRA)})
 assert.equal(h.mux.setLane(UI30_LANE_QUADS),true);assert.equal(await h.mux.revalidate(),null)
 assert.deepEqual(h.calls.map(x=>[x.l,x.kind,x.req.schema]),[[UI30_LANE_QUADS,'scope','UI30_SELECT_SCOPE_REQUEST_V2_QUADS']])
 assert.ok(h.mux.rows().every(x=>!x.enabled));const k=h.launch();assert.equal(k.route,'native');assert.equal(k.event.defaultPrevented,true)
 assert.equal(h.pending.length,0);assert.deepEqual(h.r.selection,{selected:['A'],active:'A'})
 h.r.display='edit';assert.equal(h.launch().route,'legacy');assert.equal(h.calls.length,1)
 h.r.display='object';assert.equal(h.mux.setLane(UI30_LANE_LEGACY),true);assert.equal(h.launch().route,'legacy')
})
test('V2 native selection receipt controls local selection with active/no-op, actual App key semantics unchanged',async()=>{
 const h=harness();assert.ok(h.mux.setLane(UI30_LANE_QUADS));assert.ok(await h.mux.revalidate())
 for(const [code,mods,want,action]of [['KeyA',{},['A','B','C'],'SELECT'],['KeyA',{altKey:true},[],'DESELECT'],['KeyI',{ctrlKey:true},['A','B','C'],'INVERT']]){
  const oldCount=h.pending.length,k=h.launch(code,mods);assert.equal(k.route,'native');assert.equal(k.event.defaultPrevented,true)
  assert.equal(h.pending.length,oldCount+1);assert.equal(h.pending[oldCount].req.action,action)
  assert.equal(h.pending[oldCount].req.schema,V2.UI30_REQUEST);assert.equal(h.pending[oldCount].l,UI30_LANE_QUADS)
  h.settle(oldCount);assert.equal(await k.done,true);assert.deepEqual(h.r.selection,{selected:want,active:'A'});h.drawNow();h.changed()
 }
 const before=h.r.selection,i=h.pending.length,k=h.launch();h.settle(i);assert.equal(await k.done,true);assert.equal(h.r.selection,before)
 assert.equal(h.notes.at(-1).nativeStatus,'CANCELLED');assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[])
 assert.equal(h.launch('KeyB').route,'legacy')
})
test('cross-lane/historical public result never publishes; exact old session cancellation, stale reply and explicit revoke',async()=>{
 const h=harness();h.mux.setLane(UI30_LANE_QUADS);await h.mux.revalidate()
 const before=h.r.selection,k=h.launch();h.settle(0,{schema:V1.UI30_RESULT});assert.equal(await k.done,false);assert.equal(h.r.selection,before)
 const q=h.launch();assert.ok(h.mux.setLane(UI30_LANE_TETRA));assert.equal(h.mux.capability,null)
 const cancelled=h.calls.find(x=>x.kind==='cancel'&&x.req.sequence===2)
 assert.equal(cancelled.l,UI30_LANE_QUADS);assert.equal(cancelled.req.schema,'UI30_SELECT_CANCEL_V2_QUADS')
 assert.equal(cancelled.req.session,cap(UI30_LANE_QUADS).session);assert.equal(cancelled.owner.auth,'c'.repeat(64))
 h.settle(1);assert.equal(await q.done,false);assert.equal(h.r.selection,before)
 await h.mux.revalidate();assert.equal(h.calls.filter(x=>x.kind==='scope').at(-1).l,UI30_LANE_TETRA)
 assert.equal(h.launch().route,'native');assert.equal(h.pending.length,2,'V1 refuses mixed, no V2 fallback')
 assert.equal(h.mux.revoke(),true);assert.equal(h.mux.capability,null)
})
test('session collision and auth/document/same-ref triangle ABA retire scope handshake',async()=>{
 const collision=harness(tetraCages(),undefined,{scope:async l=>cap(l,{session:'b'.repeat(32)})})
 collision.mux.setLane(UI30_LANE_TETRA);assert.ok(await collision.mux.revalidate());collision.mux.setLane(UI30_LANE_QUADS);assert.equal(await collision.mux.revalidate(),null)
 for(const mutate of [
  h=>{h.auth('e'.repeat(64));h.auth('c'.repeat(64))},
  h=>{h.r.documentEpoch++;h.changed();h.r.documentEpoch--;h.changed()},
  h=>{const t=h.r.mesh.tri[0];h.r.mesh.tri[0]=[0,3,1,0];h.changed();h.r.mesh.tri[0]=t;h.changed()}
 ]){
  let release;const h=harness(mixedCages(),undefined,{scope:()=>new Promise(r=>release=r)})
  h.mux.setLane(UI30_LANE_QUADS);const p=h.mux.revalidate();mutate(h);release(cap(UI30_LANE_QUADS))
  assert.equal(await p,null);assert.equal(h.mux.capability,null);assert.equal(h.pending.length,0);assert.equal(h.watchers.size,0)
 }
})
test('same native select menubar mouse event/owned handoff, foreign portal ABA aborts without native or legacy dispatch',async()=>{
 const good=harness();good.mux.setLane(UI30_LANE_QUADS);await good.mux.revalidate()
 const own=good.openPortal(),ticket=good.mux.openMenu(own.trigger,own.menu);assert.ok(ticket)
 const e=menuEvent();const p=good.mux.selectMenu(ticket,own.rows[0],e);assert.equal(e.defaultPrevented,true)
 await tick();assert.equal(good.pending.length,1);good.settle(0);assert.equal(await p,true)
 assert.equal(await good.mux.selectMenu(ticket,own.rows[0],e),false)
 const bad=harness(mixedCages(),undefined,{closeHook:h=>{const foreign=h.doc.documentElement.append(new Elem(h.doc,'DIV',{role:'dialog','data-state':'open'}));h.doc.documentElement.remove(foreign)}})
 bad.mux.setLane(UI30_LANE_QUADS);await bad.mux.revalidate();const menu=bad.openPortal(),t=bad.mux.openMenu(menu.trigger,menu.menu);assert.ok(t)
 assert.equal(await bad.mux.selectMenu(t,menu.rows[0],menuEvent()),false);assert.equal(bad.pending.length,0)
 assert.deepEqual(bad.r.selection,{selected:['A'],active:'A'})
})
test('legacy explicit tetra V1 path remains usable with its own receipt; V2 lane auth revoke cancels exact old token',async()=>{
 const old=harness(tetraCages());assert.ok(old.mux.setLane(UI30_LANE_TETRA));assert.ok(await old.mux.revalidate())
 const p=old.launch();assert.equal(old.pending[0].req.schema,V1.UI30_REQUEST);assert.equal(old.pending[0].l,UI30_LANE_TETRA)
 old.settle(0);assert.equal(await p.done,true);assert.deepEqual(old.r.selection,{selected:['A','B','C'],active:'A'})
 assert.equal(old.mux.rows().map(r=>r.shortcut).join(','),'A,Alt+A,Ctrl+I')
 const q=harness();q.mux.setLane(UI30_LANE_QUADS);await q.mux.revalidate()
 const before=q.r.selection,k=q.launch();q.auth('e'.repeat(64));assert.equal(q.mux.capability,null)
 const cancel=q.calls.find(x=>x.kind==='cancel');assert.ok(cancel)
 assert.equal(cancel.owner.auth,'c'.repeat(64));assert.equal(cancel.owner.session,cap(UI30_LANE_QUADS).session)
 q.settle(0);assert.equal(await k.done,false);assert.equal(q.r.selection,before)
 await q.mux.revalidate();assert.equal(q.calls.filter(x=>x.kind==='scope').at(-1).req.session,null,'new auth never uses old session')
})
test('render buffer drift during pending, completed-render owner revoke, and nonmatching V2 result all retain selection',async()=>{
 for(const mutate of [
  h=>{h.r.renderStamp.objects[0].geometry.index.array.set([0,3,1,3,2,1],0);h.changed()},
  h=>{h.r.renderStamp=null;h.r.renderedIds=null;h.r.renderEpoch++;h.changed()},
  h=>{h.r.framePending=true;h.changed()}
 ]){
  const h=harness();h.mux.setLane(UI30_LANE_QUADS);await h.mux.revalidate()
  const before=h.r.selection,k=h.launch();assert.equal(h.pending.length,1)
  mutate(h);h.settle(0);assert.equal(await k.done,false);assert.equal(h.r.selection,before)
  assert.ok(h.calls.some(x=>x.kind==='cancel'&&x.l===UI30_LANE_QUADS))
 }
 const h=harness();h.mux.setLane(UI30_LANE_QUADS);await h.mux.revalidate()
 const before=h.r.selection,k=h.launch();h.settle(0,{active:'B'});assert.equal(await k.done,false);assert.equal(h.r.selection,before)
})
test('idle authenticated native scope is sticky-revoked on authority/document/geometry ABA, not restored by returning host state',async()=>{
 for(const mutate of [
  h=>{h.auth('e'.repeat(64));h.auth('c'.repeat(64))},
  h=>{h.r.documentEpoch++;h.changed();h.r.documentEpoch--;h.changed()},
  h=>{const saved=h.r.state;h.r.state={...saved};h.changed();h.r.state=saved;h.changed()},
  h=>{const old=h.r.mesh.tri[0];h.r.mesh.tri[0]=[0,3,1,0];h.changed();h.r.mesh.tri[0]=old;h.changed()},
  h=>{h.r.workspace='other';h.changed();h.r.workspace='layout';h.changed()}
 ]){
  const h=harness();h.mux.setLane(UI30_LANE_QUADS);assert.ok(await h.mux.revalidate());assert.equal(h.watchers.size,1)
  mutate(h);assert.equal(h.mux.capability,null);assert.equal(h.watchers.size,0)
  const k=h.launch();assert.equal(k.route,'native');assert.equal(k.event.defaultPrevented,true);assert.equal(h.pending.length,0)
  assert.equal(h.mux.lane,UI30_LANE_QUADS,'explicit native disabled not fallback')
 }
})
test('idle watcher does not revoke normal local continuous selection/render/focus and stops on explicit lane switch/disposal',async()=>{
 const h=harness();h.mux.setLane(UI30_LANE_QUADS);const c=await h.mux.revalidate();assert.ok(c);assert.equal(h.watchers.size,1)
 h.r.selection={selected:['B'],active:'A'};h.r.selectionEpoch++;h.drawNow();h.r.focusEpoch++;h.changed()
 assert.equal(h.mux.capability,c);assert.equal(h.watchers.size,1)
 const p=h.launch();h.settle(0);assert.equal(await p.done,true);assert.equal(h.mux.capability,c)
 h.drawNow();h.changed();assert.equal(h.mux.capability,c);assert.equal(h.watchers.size,1)
 h.mux.setLane(UI30_LANE_LEGACY);assert.equal(h.watchers.size,0)
 h.mux.setLane(UI30_LANE_QUADS);assert.ok(await h.mux.revalidate());assert.equal(h.watchers.size,1)
 h.mux.dispose();assert.equal(h.watchers.size,0)
})
test('legitimate newly-completed render stamp with wrong absolute world transform rejects, exact native matrix conversion accepts',()=>{
 for(const target of ['A','B','C']){
  const f=fixture(),r=f.r,draw=f.actualDraw
  assert.ok(captureNativeQuadRenderedWitness(r))
  const object=target==='A'?draw.root:r.renderStamp.objects.find(o=>o.userData.name===target)
  object.matrix.identity();draw.scene.updateMatrixWorld(true)
  const wrong=captureNativeSelectionRender(draw);assert.ok(wrong,'old membership witness still sees a genuine completed identity-bound stamp')
  r.renderStamp=wrong;r.renderedIds=wrong.ids
  assert.equal(captureNativeQuadRenderedWitness(r),null);assert.equal(V2.captureNativeSelectScope(r),null)
  applySourceMatrix(object,target==='A'?r.mesh:r.state.context.find(g=>g.name===target));draw.scene.updateMatrixWorld(true)
  const correct=captureNativeSelectionRender(draw);assert.ok(correct);r.renderStamp=correct;r.renderedIds=correct.ids
  assert.ok(captureNativeQuadRenderedWitness(r));assert.ok(V2.captureNativeSelectScope(r))
 }
})
test('sync publishing auth ABA immediately disables old cap, defers retirement until atomic three-ref commit, forgets session and prevents second dispatch',async()=>{
 let flips=0;const h=harness(mixedCages(),undefined,{publishHook:h=>{
  if(flips++)return
  // Inside the real controller's synchronous selectionRef publication, its
  // owner is still publishing: cannot cancel this request or switch lane.
  assert.equal(h.anchorRef.value,'keep-anchor');assert.deepEqual(h.editSelectionRef.value,['old-edit'])
  h.auth('e'.repeat(64));assert.equal(h.mux.capability,null)
  assert.equal(h.mux.setLane(UI30_LANE_TETRA),false)
  const inPublish=h.launch();assert.equal(inPublish.route,'native');assert.equal(h.pending.length,1)
  h.auth('c'.repeat(64));assert.equal(h.mux.capability,null,'auth ABA must stay retired while owner publishes')
  assert.equal(h.mux.setLane(UI30_LANE_LEGACY),false)
  assert.equal(h.calls.filter(x=>x.kind==='cancel').length,0,'do not cancel own publishing request')
 }})
 h.mux.setLane(UI30_LANE_QUADS);assert.ok(await h.mux.revalidate());assert.ok(h.mux.capability)
 const k=h.launch();h.settle(0);assert.equal(await k.done,true)
 assert.equal(flips,1);assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'})
 assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[]);assert.equal(h.mux.capability,null)
 assert.equal(h.watchers.size,0);assert.equal(h.calls.filter(x=>x.kind==='cancel').length,0)
 h.drawNow();h.changed();const second=h.launch('KeyA',{altKey:true});assert.equal(second.route,'native')
 assert.equal(second.event.defaultPrevented,true);assert.equal(h.pending.length,1,'second dispatch must not start')
 assert.equal(h.mux.lane,UI30_LANE_QUADS,'no fallback on sticky retirement')
 assert.ok(await h.mux.revalidate());assert.equal(h.calls.filter(x=>x.kind==='scope').at(-1).req.session,null,'ABA forgets original session')
 const third=h.launch('KeyA',{altKey:true});assert.equal(h.pending.length,2)
 assert.equal(h.pending[1].req.sequence,2,'no sequence reuse');h.settle(1);assert.equal(await third.done,true)
})
test('reentrant explicit dispose during publishing leaves atomic local result, drains deferred retirement and closes all owners',async()=>{
 let seen=0;const h=harness(mixedCages(),undefined,{publishHook:h=>{if(seen++)return;h.mux.dispose();assert.equal(h.mux.capability,null);assert.equal(h.mux.setLane(UI30_LANE_TETRA),false)}})
 h.mux.setLane(UI30_LANE_QUADS);assert.ok(await h.mux.revalidate())
 const k=h.launch();h.settle(0);assert.equal(await k.done,true)
 assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'});assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[])
 assert.equal(h.watchers.size,0);assert.equal(await h.mux.revalidate(),null)
 assert.equal(h.mux.setLane(UI30_LANE_QUADS),false);assert.equal(h.calls.filter(x=>x.kind==='cancel').length,0)
})
