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

import {bindNativeQuadAppAuthority,readNativeQuadAppAuthority,currentNativeQuadAppBinding,canClaimNativeQuadAppAuthority,subscribeCurrentNativeQuadAppBinding} from '../../../src/modules/ui-30-object-select/native-select-quad-app-binding.mjs'
import {createNativeQuadAppGate,createNativeSelectAppControllerRouter} from '../../../src/modules/ui-30-object-select/native-select-quad-app-gate.mjs'
const authToken='c'.repeat(64)
let scopeSerial=0
const uniqueScope=()=>cap(UI30_LANE_QUADS,{session:(++scopeSerial).toString(16).padStart(32,'0')})
function adapter(scope,over={}){
 return {schema:'UI30_SELECT_TRANSPORT_V2_QUADS',geometryProfile:scope.geometryProfile,childProtocol:scope.childProtocol,
  session:scope.session,revision:scope.revision,entry:scope.entry,mainGeneration:scope.mainGeneration,
  scope:async()=>scope,select:async req=>reply(req),cancel:async req=>({schema:'UI30_SELECT_CANCELLED_V2_QUADS',session:req.session,sequence:req.sequence,cancelled:true}),...over}
}
function harness({withBinding=true,publishHook,scopeReply,adapterOver,tetraAuthorityNow}={}){
 const f=fixture(),{r,doc,canvas,header}=f,watchers=new Set(),bindingWatchers=new Set(),calls=[],pending=[],notes=[],changes=[]
 let auth=authToken,menu=null,trigger=null,rows=[],binding=null
 const changed=()=>{for(const watcher of [...watchers])watcher()}
 const selectionRef={get value(){return r.selection},set value(v){r.selection=v;r.selectionEpoch++;changed();publishHook?.(h)}},anchorRef={value:'keep-anchor'},editSelectionRef={value:['old-edit']}
 const scope=scopeReply??uniqueScope()
 const transport=adapter(scope,{
  scope:(req,owner)=>{calls.push({kind:'scope',req,owner});return Promise.resolve(scope)},
  select:(req,owner)=>{calls.push({kind:'select',req,owner});return new Promise((resolve,reject)=>pending.push({req,owner,resolve,reject}))},
  cancel:(req,owner)=>{calls.push({kind:'cancel',req,owner});return Promise.resolve({schema:'UI30_SELECT_CANCELLED_V2_QUADS',session:req.session,sequence:req.sequence,cancelled:true})},...adapterOver
 })
 if(withBinding)binding=bindNativeQuadAppAuthority(scope,transport,auth)
 function openPortal(){
  trigger=header.append(new Elem(doc,'BUTTON',{id:'select-trigger',role:'menuitem','aria-haspopup':'menu','data-state':'open','data-ui30-object-select-trigger':'','aria-controls':'select-menu','aria-expanded':'true'}))
  menu=doc.documentElement.append(new Elem(doc,'DIV',{id:'select-menu',role:'menu','data-state':'open','data-reka-menubar-content':'','aria-labelledby':'select-trigger','data-ui30-object-select-menu':''}))
  rows=V2.nativeSelectRows.map(v=>menu.append(new Elem(doc,'DIV',{role:'menuitem','data-ui30-object-select-action':v.action})));doc.focus(rows[0]);return{menu,trigger,rows}
 }
 const closeOwnedMenu=async o=>{assert.equal(o.menu,menu);assert.equal(o.trigger,trigger);assert.equal(o.canvas,canvas)
  menu.setAttribute('data-state','closed');trigger.removeAttribute('aria-controls');trigger.setAttribute('aria-expanded','false');doc.documentElement.remove(menu);doc.focus(canvas)
 }
 const gate=createNativeQuadAppGate({bindingNow:()=>binding,subscribeBinding:fn=>{bindingWatchers.add(fn);return()=>bindingWatchers.delete(fn)},readHost:()=>r,subscribe:fn=>{watchers.add(fn);return()=>watchers.delete(fn)},authNow:()=>auth,
  tetraAuthorityNow,selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,notify:v=>notes.push(v),onChange:()=>changes.push(gate.active)})
 const h={...f,gate,calls,pending,notes,changes,watchers,bindingWatchers,changed,selectionRef,anchorRef,editSelectionRef,openPortal,scope,transport,
  auth:x=>{auth=x;changed()},replaceBinding:x=>{binding=x;for(const fn of [...bindingWatchers])fn()},get binding(){return binding},
  makeFreshBinding:next=>bindNativeQuadAppAuthority(next,adapter(next,{scope:async()=>next,select:transport.select,cancel:transport.cancel}),auth),
  launch:(code='KeyA',mods={})=>{const e=key(canvas,code,mods);return {...gate.keyboard(e),event:e}},
  settle:(i,over={})=>pending[i].resolve(reply(pending[i].req,over))}
 return h
}
test('formal actual App source: current provider hard-null, verified optional switch hidden and old key/menu paths retained',()=>{
 assert.equal(currentNativeQuadAppBinding(),null)
 const h=harness({withBinding:false});assert.equal(h.gate.available(),false);assert.equal(h.gate.activate(),false)
 assert.equal(h.gate.active,false);assert.equal(h.gate.availableCapability,null);assert.deepEqual(h.gate.rows(),[])
 assert.equal(h.launch().route,'legacy');assert.equal(h.calls.length,0);assert.equal(h.watchers.size,0)
 const txt=readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8'),desc=sfcParse(txt,{filename:'App.vue'}).descriptor
 const script=desc.scriptSetup.content,nodes=jsParse(script,{sourceType:'module'}).program.body
 const fn=name=>{const f=nodes.find(x=>x.type==='FunctionDeclaration'&&x.id.name===name);assert.ok(f,name);return script.slice(f.start,f.end)}
 assert.match(txt,/bindingNow:currentNativeQuadAppBinding/)
 assert.match(txt,/subscribeBinding:subscribeCurrentNativeQuadAppBinding/)
 assert.match(txt,/nativeSelectQuadProviderStop=subscribeCurrentNativeQuadAppBinding/)
 assert.match(fn('refresh'),/if\(previousAuth!==auth\)nativeSelectQuadAuthEpoch.value\+\+/)
 assert.match(fn('nativeSelectQuadSubscribe'),/nativeSelectQuadAuthEpoch.value/);assert.match(txt,/createNativeSelectAppControllerRouter\(\{tetra:nativeSelectTetraController,quad:nativeSelectQuadGate/)
 assert.match(desc.template.content,/v-if="display==='object'&&!nativeSelectMode&&nativeSelectQuadAvailable"/)
 assert.match(desc.template.content,/data-ui30-object-select-action="item.action"/)
 assert.match(desc.template.content,/@click="toggleNativeSelectAppMode"/);assert.match(desc.template.content,/@click="revalidateNativeSelectAppCapability"/)
 assert.match(fn('nativeSelectKeyboardRoute'),/nativeSelectController.handleKey\(event\)/)
 assert.match(fn('keyboard'),/if\(nativeSelectKeyboardRoute\(e\)\)return\s+if\(e.ctrlKey[^\n]+KeyI[^\n]+invertCurrentObjectSelection/)
 assert.match(fn('nativeSelectQuadRead'),/renderStamp:stamp&&original.renderedIds===stamp.ids\?stamp:null/)
 const compiled=compileScript(desc,{id:'ui30-quad-formal'}),t=compileTemplate({id:'ui30-quad-formal',filename:'App.vue',source:desc.template.content,compilerOptions:{bindingMetadata:compiled.bindings}})
 assert.deepEqual(t.errors,[])
 for(const name of ['toggleNativeSelectQuadMode','revalidateNativeSelectAppCapability','toggleNativeSelectAppMode'])assert.doesNotMatch(fn(name),/\b(api|fetch|edit|refresh|applyObjectSelection|selectObjects|deselectAll)\s*\(/)
 const provider=readFileSync(new URL('../../../src/modules/ui-30-object-select/native-select-quad-app-binding.mjs',import.meta.url),'utf8')
 for(const s of [provider,readFileSync(new URL('../../../src/modules/ui-30-object-select/native-select-quad-app-gate.mjs',import.meta.url),'utf8')])
  assert.doesNotMatch(s,/\/api\/|fetch\(|window\.|localStorage\.|sessionStorage\./)
})
test('exact V2 public scope and separate injected transport brand; V1, fake provider, mismatched authority or malformed scope refuse',()=>{
 const v=cap(UI30_LANE_QUADS),t=adapter(v)
 const b=bindNativeQuadAppAuthority(v,t,authToken);assert.ok(b);assert.ok(readNativeQuadAppAuthority(b))
 assert.equal(readNativeQuadAppAuthority({...b}),null);assert.equal(currentNativeQuadAppBinding(),null)
 for(const [scope,transport,auth]of [
  [cap(UI30_LANE_TETRA),t,authToken],[{...v,geometryProfile:'wrong'},t,authToken],[{...v,childProtocol:'UI30_COLD_SELECTION_V1'},t,authToken],
  [v,null,authToken],[v,{...t,schema:'UI30_SELECT_TRANSPORT_V1'},authToken],[v,{...t,session:'a'.repeat(32)},authToken],
  [v,{...t,entry:'a'.repeat(36)},authToken],[v,{...t,revision:13},authToken],[v,{...t,evil:true},authToken],[v,t,'fake']
 ])assert.equal(bindNativeQuadAppAuthority(scope,transport,auth),null)
 let reads=0;const getter={...t,get select(){reads++;return t.select}};assert.equal(bindNativeQuadAppAuthority(v,getter,authToken),null);assert.equal(reads,0)
})
test('actual formal gate with injected TEST-only binding consumes initial authenticated scope, no scope request or legacy route; strict actual receipt publication',async()=>{
 const h=harness();assert.equal(h.gate.available(),true);assert.ok(h.gate.activate());assert.equal(h.gate.available(),false)
 assert.ok(await h.gate.revalidate());assert.equal(h.calls.length,0,'provided verified scope consumed, no actual network')
 assert.ok(h.gate.rows().every(r=>r.enabled))
 let oldCalls=0;const tetra={handleKey:()=>{oldCalls++;return {route:'legacy'}},openMenu:()=>{oldCalls++;return null},selectMenu:()=>{oldCalls++;return false},cancel:()=>{oldCalls++;return false},dispose:()=>{}}
 let quadSelected=true
 const router=createNativeSelectAppControllerRouter({tetra,quad:h.gate,quadSelected:()=>quadSelected})
 const e=key(h.canvas),k=router.handleKey(e);assert.equal(k.route,'native');assert.equal(e.defaultPrevented,true)
 assert.equal(h.pending.length,1);assert.equal(h.pending[0].req.schema,V2.UI30_REQUEST);h.settle(0);assert.equal(await k.done,true)
 assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'});assert.equal(oldCalls,0);assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[])
 h.drawNow();h.changed();const q=router.handleKey(key(h.canvas,'KeyA',{altKey:true}));h.settle(1,{schema:V1.UI30_RESULT});assert.equal(await q.done,false)
 assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'});assert.equal(oldCalls,0)
 assert.equal(h.gate.deactivate(),true);quadSelected=false;assert.equal(router.handleKey(key(h.canvas)).route,'legacy');assert.equal(oldCalls,1)
})
test('binding replaced or auth ABA during explicit native lane remains disabled, exact request cancellation uses old injected owner',async()=>{
 const h=harness();h.gate.activate();await h.gate.revalidate()
 const prior=h.binding,k=h.launch();assert.equal(h.pending.length,1)
 h.replaceBinding(null);h.replaceBinding(prior);assert.equal(h.gate.retired,true);assert.equal(h.gate.availableCapability,null)
 assert.equal(h.calls.filter(c=>c.kind==='cancel').length,1)
 const cancel=h.calls.find(c=>c.kind==='cancel');assert.equal(cancel.req.schema,'UI30_SELECT_CANCEL_V2_QUADS');assert.equal(cancel.owner.auth,authToken)
 h.settle(0);assert.equal(await k.done,false);assert.deepEqual(h.r.selection,{selected:['A'],active:'A'})
 assert.equal(h.launch().route,'native');assert.equal(h.pending.length,1)
 assert.equal(await h.gate.revalidate(),null);assert.equal(h.gate.deactivate(),true);assert.equal(h.watchers.size,0)
})
test('formal gate preserves deferred sticky publication auth ABA and all three refs, no second dispatch or hidden fallback',async()=>{
 let flipped=0;const h=harness({publishHook:h=>{if(flipped++)return;h.auth('e'.repeat(64));assert.equal(h.gate.availableCapability,null);h.auth(authToken);assert.equal(h.gate.availableCapability,null);assert.equal(h.gate.deactivate(),false)}})
 h.gate.activate();await h.gate.revalidate();const k=h.launch();h.settle(0);assert.equal(await k.done,true)
 assert.equal(flipped,1);assert.equal(h.gate.retired,true);assert.equal(h.gate.availableCapability,null)
 assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'});assert.equal(h.anchorRef.value,null);assert.deepEqual(h.editSelectionRef.value,[])
 h.drawNow();h.changed();assert.equal(h.launch('KeyA',{altKey:true}).route,'native');assert.equal(h.pending.length,1)
 assert.equal(h.calls.filter(c=>c.kind==='cancel').length,0);assert.equal(h.gate.deactivate(),true);assert.equal(h.watchers.size,0)
})
test('same actual menubar markers/mouse handoff uses the active V2 only; no new menu or unsupported action',async()=>{
 const h=harness();h.gate.activate();await h.gate.revalidate();const o=h.openPortal()
 const ticket=h.gate.openMenu(o.trigger,o.menu);assert.ok(ticket)
 const e=menuEvent();const p=h.gate.selectMenu(ticket,o.rows[0],e);assert.equal(e.defaultPrevented,true)
 await tick();assert.equal(h.pending.length,1);h.settle(0);assert.equal(await p,true)
 assert.equal(await h.gate.selectMenu(ticket,o.rows[0],e),false)
 assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'})
})
function appToggleExtraction(h){
 const txt=readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8'),script=sfcParse(txt).descriptor.scriptSetup.content,nodes=jsParse(script,{sourceType:'module'}).program.body
 const get=n=>{const f=nodes.find(x=>x.type==='FunctionDeclaration'&&x.id.name===n);return script.slice(f.start,f.end)}
 const ref=value=>({value}),events=[],r={nativeSelectMode:ref(false),nativeSelectQuadActive:ref(false),nativeSelectTicket:ref(null),nativeSelectMenuValue:ref(''),status:ref(''),
  busy:ref(false),display:ref('object'),nativeSelectDisposed:false,nativeSelectQuadGate:h.gate,
  nativeSelectAppLoading:{get value(){return h.gate.loading}},
  nativeSelectStartObservation:()=>events.push('start-observer'),nativeSelectStopObservation:()=>events.push('stop-observer'),
  toggleNativeSelectMode:()=>events.push('old-v1-toggle'),revalidateNativeSelectCapability:()=>{events.push('old-v1-revalidation');return 'v1'}}
 const names=['toggleNativeSelectAppMode','toggleNativeSelectQuadMode','revalidateNativeSelectAppCapability']
 const f=new Function(...Object.keys(r),names.map(get).join('\n')+';return {'+names.join(',')+'}')(...Object.values(r))
 return {...r,...f,events}
}
test('actual App extracted controls when provider absent behave exactly V1; when qualified explicit switch shares one observer',async()=>{
 const missing=harness({withBinding:false}),old=appToggleExtraction(missing)
 old.toggleNativeSelectAppMode();assert.equal(await old.revalidateNativeSelectAppCapability(),'v1')
 old.toggleNativeSelectQuadMode();assert.equal(old.nativeSelectMode.value,false);assert.deepEqual(old.events,['old-v1-toggle','old-v1-revalidation']);assert.equal(missing.calls.length,0)
 const h=harness(),a=appToggleExtraction(h)
 a.toggleNativeSelectQuadMode();await new Promise(r=>setImmediate(r))
 assert.equal(a.nativeSelectMode.value,true);assert.equal(a.nativeSelectQuadActive.value,true);assert.ok(h.gate.availableCapability)
 assert.deepEqual(a.events,['start-observer']);assert.equal(h.calls.length,0)
 a.toggleNativeSelectAppMode();assert.equal(a.nativeSelectMode.value,false);assert.equal(a.nativeSelectQuadActive.value,false)
 assert.deepEqual(a.events,['start-observer','stop-observer']);assert.equal(h.watchers.size,0)
 a.toggleNativeSelectAppMode();assert.equal(a.events.at(-1),'old-v1-toggle')
})
test('formal gate rejects incompatible current workspace/runtime/scene even with branded scope, no transport side effects',()=>{
 for(const mutate of [r=>r.workspace='uv',r=>r.display='edit',r=>r.online=false,r=>r.sceneCamera=true,r=>r.state.revision=13,r=>r.state.scene='Other',r=>r.state.buildHash='unknown']){
  const h=harness();mutate(h.r);assert.equal(h.gate.available(),false);assert.equal(h.gate.activate(),false);assert.equal(h.calls.length,0)
 }
})
test('hard-null built-in provider requires no viewport/host read, watcher or transport even if probed repeatedly',async()=>{
 let reads=0,watchers=0,changes=0
 const gate=createNativeQuadAppGate({bindingNow:currentNativeQuadAppBinding,subscribeBinding:()=>{watchers++;throw Error('no live provider subscription')},readHost:()=>{reads++;throw Error('should not be read')},
  subscribe:()=>{watchers++;throw Error('should not subscribe')},authNow:()=>{throw Error('no auth required when disabled')},
  selectionRef:{value:{}},anchorRef:{value:null},editSelectionRef:{value:[]},closeOwnedMenu:()=>{},onChange:()=>changes++})
 for(let i=0;i<5;i++){assert.equal(gate.available(),false);assert.equal(gate.activate(),false);assert.equal(await gate.revalidate(),null)}
 assert.equal(reads,0);assert.equal(watchers,0);assert.equal(changes,0)
})
test('formal Quad gate refuses reuse of the retained existing V1 session even if separately V2-labeled',()=>{
 const scope=uniqueScope(),h=harness({scopeReply:scope,tetraAuthorityNow:()=>({auth:authToken,session:scope.session})})
 assert.equal(h.gate.available(),false);assert.equal(h.gate.activate(),false);assert.equal(h.calls.length,0)
 const ordinary=harness({tetraAuthorityNow:()=>({auth:authToken,session:cap(UI30_LANE_TETRA).session})})
 assert.equal(ordinary.gate.available(),true)
})
test('sticky one-use authenticated session admission: same handle and rebrand after retire refused; fresh distinct session only',async()=>{
 const h=harness(),first=h.binding;assert.ok(canClaimNativeQuadAppAuthority(first))
 assert.equal(bindNativeQuadAppAuthority(h.scope,h.transport,authToken),null,'same auth/session cannot be minted again even before claim')
 assert.ok(h.gate.activate());assert.equal(canClaimNativeQuadAppAuthority(first),false);assert.ok(await h.gate.revalidate())
 const k=h.launch();assert.equal(h.pending[0].req.sequence,1);h.settle(0);assert.equal(await k.done,true)
 h.drawNow();h.changed();const q=h.launch('KeyA',{altKey:true});assert.equal(h.pending[1].req.sequence,2);h.settle(1);assert.equal(await q.done,true);h.drawNow();h.changed()
 assert.equal(h.gate.deactivate(),true);assert.equal(h.watchers.size,0);assert.equal(h.bindingWatchers.size,0)
 assert.equal(h.gate.available(),false);assert.equal(h.gate.activate(),false)
 assert.equal(bindNativeQuadAppAuthority(h.scope,h.transport,authToken),null,'same session cannot be rebranded after retirement')
 const sameSessionNewRevision={...h.scope,revision:h.scope.revision+1}
 assert.equal(bindNativeQuadAppAuthority(sameSessionNewRevision,adapter(sameSessionNewRevision),authToken),null,'changed revision does not erase same authenticated session retirement')
 h.replaceBinding(first);assert.equal(h.gate.available(),false);assert.equal(h.gate.activate(),false);assert.equal(h.pending.length,2)
 const next=uniqueScope(),newBinding=h.makeFreshBinding(next);assert.ok(newBinding)
 h.replaceBinding(newBinding);assert.ok(h.gate.available());assert.ok(h.gate.activate());assert.ok(await h.gate.revalidate())
 const third=h.launch();assert.equal(h.pending.length,3);assert.equal(h.pending[2].req.session,next.session);assert.notEqual(next.session,h.scope.session)
 assert.equal(h.pending[2].req.sequence,1,'only distinct authenticated session has new sequence')
 h.settle(2);assert.equal(await third.done,true);assert.deepEqual(h.r.selection,{selected:['A','B','C'],active:'A'})
})
test('tracked provider binding signal alone revokes active authority on ABA without any host/state reactive update',async()=>{
 const h=harness();h.gate.activate();await h.gate.revalidate()
 const old=h.binding,hostRef=h.r.state;assert.equal(h.bindingWatchers.size,1)
 h.replaceBinding(null);assert.equal(h.gate.retired,true);h.replaceBinding(old)
 assert.equal(h.r.state,hostRef);assert.equal(h.gate.availableCapability,null)
 assert.equal(h.launch().route,'native');assert.equal(h.pending.length,0)
 assert.equal(h.gate.deactivate(),true);assert.equal(h.bindingWatchers.size,0)
 let calls=0;const off=subscribeCurrentNativeQuadAppBinding(()=>calls++);assert.equal(calls,0);off();assert.equal(calls,0)
 assert.throws(()=>createNativeQuadAppGate({bindingNow:()=>null,readHost:()=>null,subscribe:()=>()=>{},authNow:()=>null,
 selectionRef:{},anchorRef:{},editSelectionRef:{},closeOwnedMenu:()=>{}}),/dependencies/,'explicit provider lifecycle mandatory')
})
test('actual App extracted provider availability callback and plain auth refresh signal fire before state accept',async()=>{
 const txt=readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8'),script=sfcParse(txt).descriptor.scriptSetup.content,nodes=jsParse(script,{sourceType:'module'}).program.body
 const epoch={value:0},authEpoch={value:0};let wake,stopped=0
 const declaration=nodes.find(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='nativeSelectQuadProviderStop'))
 const stop=new Function('subscribeCurrentNativeQuadAppBinding','nativeSelectQuadEpoch',script.slice(declaration.start,declaration.end)+';return nativeSelectQuadProviderStop')(
  cb=>{wake=cb;return()=>stopped++},epoch)
 wake();wake();assert.equal(epoch.value,2);stop();assert.equal(stopped,1)
 let answer='d'.repeat(64);const order=[]
 const refresh=nodes.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='refresh')
 const f=new Function('api','state','name','nativeSelectQuadAuthEpoch','accept','restoreNative',"let auth='c'.repeat(64);"+script.slice(refresh.start,refresh.end)+';return refresh')(
  async()=>({token:answer}),{value:{}},{value:'A'},authEpoch,()=>order.push(authEpoch.value),()=>{})
 await f();assert.deepEqual(order,[1]);await f();assert.deepEqual(order,[1,1])
 answer='c'.repeat(64);await f();assert.deepEqual(order,[1,1,2],'auth ABA signaled before each accept')
})
