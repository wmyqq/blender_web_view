import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {parse as sfcParse,compileScript,compileTemplate} from '@vue/compiler-sfc'
import {parse as jsParse} from '@babel/parser'
import {captureNativeSelectionRender,sameNativeSelectionRender} from '../../../src/modules/ui-30-object-select/viewport-read.mjs'
import {createNativeObjectSelectHttp,nativeObjectSelectRoutes} from '../../../src/modules/ui-30-object-select/native-select-http.mjs'
import {nativeSelectRows,UI30_REQUEST,UI30_SCOPE} from '../../../src/modules/ui-30-object-select/native-select-ui.mjs'

const source=new URL('../../../src/App.vue',import.meta.url)
const sfc=readFileSync(source,'utf8'),desc=sfcParse(sfc,{filename:'App.vue'}).descriptor
const script=desc.scriptSetup.content,ast=jsParse(script,{sourceType:'module'}).program.body
const getFn=n=>{const f=ast.find(x=>x.type==='FunctionDeclaration'&&x.id.name===n);assert.ok(f,n);return script.slice(f.start,f.end)}
const ref=value=>({value})
const cap=()=>({schema:UI30_SCOPE,enabled:true,runtime:[5,3,1],buildHash:'6dba84d904e6',revision:8,entry:'01234567-89ab-cdef-0123-456789abcdef',mainGeneration:'a'.repeat(32),session:'b'.repeat(32),scene:'Scene',layer:'ViewLayer',workspace:'Layout',domain:['A','B']})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function rendererFixture(){
 const scene=new T.Scene(),root=new T.Group(),meshGroup=new T.Group(),surroundings=new T.Group()
 scene.add(root,surroundings);root.add(meshGroup)
 const surface=name=>{const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3)).setIndex([0,1,2])
  const o=new T.Mesh(geo,new T.MeshStandardMaterial());o.userData.name=name;return o}
 const solid=surface('A'),peer=surface('B');meshGroup.add(solid);surroundings.add(peer);peer.userData.operandSolid=true
 const aid=(data)=>{const x=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial());x.userData=data;surroundings.add(x);return x}
 const outline=aid({operandOutline:true,operandName:'B'}),pickOutline=aid({selectionName:'B'})
 const camera=new T.PerspectiveCamera(50,1,.1,100);camera.position.set(2,3,4);camera.lookAt(0,0,0);camera.updateMatrixWorld();scene.updateMatrixWorld(true)
 const host={},canvas={isConnected:true,parentNode:host,width:800,height:600,getBoundingClientRect:()=>({left:10,top:20,width:800,height:600})},renderer={domElement:canvas}
 const mesh={name:'A',objectHidden:false,evaluated:null}
 return {scene,root,meshGroup,surroundings,solid,peer,outline,pickOutline,camera,host,canvas,renderer,mesh,meshBase:mesh,
  objectSelection:{selected:['A'],active:'A'},forbidden:new Set(),meshRaycast:T.Mesh.prototype.raycast,orbitTarget:new T.Vector3(),hidden:{v:new Set(),e:new Set(),f:new Set()},
  display:'object',tool:'select',shading:'SOLID',materialType:'SINGLE',previewing:false,busy:false,moving:false,sceneView:null,localPose:null,grab:null,boxDrag:null,navGesture:null,operandWire:'',solved:null,evaluated:null}
}
test('actual Three meshes and aids form an exact identity-bound render witness; not state-derived IDs',()=>{
 const f=rendererFixture(),a=captureNativeSelectionRender(f)
 assert.ok(a);assert.deepEqual(a.ids,['A','B']);assert.deepEqual(a.objects,[f.solid,f.peer])
 assert.equal(a.camera,f.camera);assert.equal(a.renderer,f.renderer);assert.equal(a.canvas,f.canvas);assert.equal(a.selection,f.objectSelection)
 assert.ok(sameNativeSelectionRender(a,captureNativeSelectionRender(f)))
 f.camera.position.x++;f.camera.updateMatrixWorld();assert.equal(sameNativeSelectionRender(a,captureNativeSelectionRender(f)),false)
 f.camera.position.x--;f.camera.updateMatrixWorld();assert.ok(sameNativeSelectionRender(a,captureNativeSelectionRender(f)))
 f.peer.geometry.index.needsUpdate=true;assert.equal(sameNativeSelectionRender(a,captureNativeSelectionRender(f)),false)
 const b=captureNativeSelectionRender(f);f.peer.position.x=3;f.scene.updateMatrixWorld(true);assert.equal(sameNativeSelectionRender(b,captureNativeSelectionRender(f)),false)
 const c=captureNativeSelectionRender(f);f.renderer={domElement:f.canvas};assert.equal(sameNativeSelectionRender(c,captureNativeSelectionRender(f)),false)
})
test('actual missing, hidden, unpickable, unknown, evaluated and modal renderer membership fail closed',()=>{
 const mutations=[
  f=>f.peer.visible=false,f=>f.peer.material.visible=false,f=>f.root.visible=false,f=>f.surroundings.visible=false,
  f=>f.peer.layers.set(1),f=>f.peer.raycast=()=>{},f=>f.forbidden.add('B'),f=>f.peer.userData.operandSolid=false,
  f=>f.surroundings.remove(f.pickOutline),f=>f.surroundings.add(new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial())),
  f=>f.surroundings.remove(f.peer),f=>f.peer.userData.name='A',f=>f.solid.geometry.setIndex(null),f=>f.meshGroup.add(new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial())),
  f=>f.mesh.evaluated={},f=>f.mesh.objectHidden=true,f=>f.meshBase={},f=>f.hidden.v.add(1),f=>f.sceneView={},
  f=>f.localPose={},f=>f.previewing=true,f=>f.busy=true,f=>f.moving=true,f=>f.solved={},f=>f.evaluated={},f=>f.navGesture={},f=>f.operandWire='B',
  f=>f.shading='WIREFRAME',f=>f.materialType='MATERIAL',f=>f.canvas.isConnected=false
 ]
 for(let i=0;i<mutations.length;i++){const f=rendererFixture();assert.ok(captureNativeSelectionRender(f));mutations[i](f);assert.equal(captureNativeSelectionRender(f),null,'mutation '+i)}
})
test('dedicated authenticated scope, ACT and cancellation preserve exact owner without a generic fallback',async()=>{
 let auth='c'.repeat(64),qualified=cap(),response=qualified
 const calls=[]
 const adapter=createNativeObjectSelectHttp({api:async(path,options)=>{calls.push({path,options});return response},authNow:()=>auth,capabilityNow:()=>qualified})
 const first=await adapter.scope();assert.equal(first.session,qualified.session)
 assert.equal(calls[0].path,nativeObjectSelectRoutes.scope);assert.equal(calls[0].options.headers['X-Modeler-UI30-Session'],undefined)
 assert.deepEqual(JSON.parse(calls[0].options.body),{schema:'UI30_SELECT_SCOPE_REQUEST_V1',session:null})
 assert.equal(calls[0].options.headers['X-Modeler-Token'],'c'.repeat(64));assert.equal(calls[0].options.redirect,'error')
 await adapter.scope(qualified.session)
 assert.equal(calls[1].options.headers['X-Modeler-UI30-Session'],qualified.session)
 assert.equal(JSON.parse(calls[1].options.body).session,qualified.session)
 response={...qualified,session:'f'.repeat(32)}
 assert.equal(await adapter.scope(qualified.session),null)
 response={ok:false,code:'UI30_NATIVE_QUALIFICATION_REQUIRED'};assert.equal(await adapter.scope(),null)
 const req=Object.freeze({schema:UI30_REQUEST,revision:qualified.revision,entry:qualified.entry,mainGeneration:qualified.mainGeneration,session:qualified.session,sequence:1,action:'SELECT'})
 const count=calls.length
 await assert.rejects(adapter.select({...req,mainGeneration:'f'.repeat(32)}));assert.equal(calls.length,count)
 response={actual:'reply'};assert.equal(await adapter.select(req),response);assert.equal(calls.at(-1).path,nativeObjectSelectRoutes.select)
 await assert.rejects(adapter.select(req));assert.equal(calls.length,count+1)
 const prior=qualified.session;auth='d'.repeat(64);qualified={...qualified,session:'e'.repeat(32)}
 response={schema:'UI30_SELECT_CANCELLED_V1',session:prior,sequence:1,cancelled:true}
 assert.equal(await adapter.cancel(req),true)
 assert.equal(calls.at(-1).path,nativeObjectSelectRoutes.cancel)
 assert.equal(calls.at(-1).options.headers['X-Modeler-Token'],'c'.repeat(64))
 assert.equal(calls.at(-1).options.headers['X-Modeler-UI30-Session'],prior)
 assert.deepEqual(JSON.parse(calls.at(-1).options.body),{schema:'UI30_SELECT_CANCEL_V1',session:prior,sequence:1})
 assert.equal(await adapter.cancel(req),false);assert.equal(calls.length,count+2)
})
test('scope captures original authorization and refusal never dispatches another endpoint',async()=>{
 let auth='c'.repeat(64),release
 const calls=[],adapter=createNativeObjectSelectHttp({api:(path,opts)=>{calls.push(path);return new Promise(r=>release=r)},authNow:()=>auth,capabilityNow:()=>null})
 const handshake=adapter.scope();auth='d'.repeat(64);release(cap());assert.equal(await handshake,null)
 assert.deepEqual(calls,[nativeObjectSelectRoutes.scope])
 await assert.rejects(adapter.select({schema:UI30_REQUEST,sequence:1}))
 assert.equal(calls.length,1)
})
test('actual App keyboard branch is additive and only explicit Object native mode owns recognized actions',()=>{
 const mode=ref(false),display=ref('object'),events=[]
 const route=new Function('nativeSelectMode','display','nativeSelectController',getFn('nativeSelectKeyboardRoute')+';return nativeSelectKeyboardRoute')(mode,display,{handleKey:e=>{events.push(e);return e.code==='KeyA'?{route:'native'}:e.code==='KeyI'?{route:'ignore'}:{route:'legacy'}}})
 assert.equal(route({code:'KeyA'}),false);assert.equal(events.length,0)
 mode.value=true;display.value='edit';assert.equal(route({code:'KeyA'}),false);assert.equal(events.length,0)
 display.value='object';assert.equal(route({code:'KeyA'}),true);assert.equal(route({code:'KeyI'}),true);assert.equal(route({code:'F3'}),false)
 const keyboard=getFn('keyboard');assert.match(keyboard,/if\(e.repeat&&nativeSelectKeyboardRoute\(e\)\)return\s+if\(e.target.closest/);assert.match(keyboard,/if\(nativeSelectKeyboardRoute\(e\)\)return\s+if\(e.ctrlKey[^\n]+KeyI[^\n]+invertCurrentObjectSelection\(\)[^\n]+\n\s+if\(e.code==='KeyA'[^\n]+deselectAll\(\):selectAll\(\)/)
 assert.ok(keyboard.indexOf("openApplyTransform()")<keyboard.lastIndexOf('nativeSelectKeyboardRoute(e)'))
 assert.ok(keyboard.indexOf("openOperatorSearch()")<keyboard.indexOf('nativeSelectKeyboardRoute(e)'))
})
function extractScopeMock({scope}){
 const f={nativeSelectMode:ref(false),nativeSelectCapability:ref(null),nativeSelectSession:ref(null),nativeSelectLoading:ref(false),nativeSelectMenuValue:ref(''),nativeSelectTicket:ref(null),
  display:ref('object'),workspace:ref('layout'),online:ref(true),busy:ref(false),previewing:ref(false),inCamera:ref(false),localTarget:ref(null),state:ref({revision:8,scene:'Scene',version:'5.3.1',buildHash:'6dba84d904e6'}),vertexGroupDocumentEpoch:ref(1),status:ref('')}
 const calls=[];const ctx={...f,nativeSelectController:{cancel:()=>calls.push('cancel')},nativeSelectHttp:{scope:(session,signal)=>{calls.push(['scope',session]);return scope(session,signal)}},
   nativeSelectStartObservation:()=>calls.push('observe'),nativeSelectStopObservation:()=>calls.push('stop')}
 const names=['invalidateNativeSelectCapability','revalidateNativeSelectCapability','toggleNativeSelectMode']
 const closures=new Function(...Object.keys(ctx),"let auth='c'.repeat(64),nativeSelectScopeIntent=0,nativeSelectCapabilityAuth=null,nativeSelectSessionAuth=null,nativeSelectScopeAbort=null,nativeSelectDisposed=false;"+names.map(getFn).join('\n')+";return {"+names.join(',')+",auth:v=>auth=v}")(...Object.values(ctx))
 return {...f,...closures,calls}
}
test('actual App explicit opt-in scope, null broker refusal, revalidation and retired scope do not auto fallback',async()=>{
 const fail=extractScopeMock({scope:async()=>{throw Error('503')}})
 await fail.revalidateNativeSelectCapability();assert.deepEqual(fail.calls,[])
 fail.toggleNativeSelectMode();await tick();assert.equal(fail.nativeSelectMode.value,true);assert.equal(fail.nativeSelectCapability.value,null);assert.equal(fail.nativeSelectLoading.value,false)
 assert.deepEqual(fail.calls,['observe','cancel',['scope',null]])
 assert.match(fail.status.value,/未执行旧版替代/)
 fail.toggleNativeSelectMode();assert.equal(fail.nativeSelectMode.value,false);assert.deepEqual(fail.calls.slice(-2),['cancel','stop'])
 const ready=extractScopeMock({scope:async()=>cap()});ready.toggleNativeSelectMode();await tick();assert.equal(ready.nativeSelectCapability.value.session,cap().session)
 await ready.revalidateNativeSelectCapability();assert.deepEqual(ready.calls.at(-1),['scope',cap().session])
 ready.auth('d'.repeat(64));await ready.revalidateNativeSelectCapability();assert.deepEqual(ready.calls.at(-1),['scope',null])
 let resolve;const stale=extractScopeMock({scope:()=>new Promise(r=>resolve=r)});stale.toggleNativeSelectMode();stale.state.value={...stale.state.value};stale.invalidateNativeSelectCapability();resolve(cap());await tick()
 assert.equal(stale.nativeSelectCapability.value,null);assert.equal(stale.nativeSelectSession.value,null)
})
test('real App SFC compiles native marked Object Select menu and no unsupported action is attached',()=>{
 const compiled=compileScript(desc,{id:'ui30-test'});assert.ok(compiled.content.includes('createNativeObjectSelectionController'))
 const template=compileTemplate({id:'ui30-test',filename:'App.vue',source:desc.template.content,compilerOptions:{bindingMetadata:compiled.bindings}})
 assert.deepEqual(template.errors,[])
 const t=desc.template.content,section=t.slice(t.indexOf('ref="nativeSelectHeader"'),t.indexOf('ref="nativeSelectHeader"')+5000).split('<div v-if="display===\'edit\'"')[0]
 assert.match(section,/v-model="nativeSelectMenuValue"[^>]+data-ui30-object-select-header/)
 assert.match(section,/<MenubarTrigger as-child><button ref="nativeSelectTrigger"[^>]+data-ui30-object-select-trigger/)
 assert.match(section,/<MenubarContent as-child[^>]+@close-auto-focus="nativeSelectCloseAutoFocus">\s*<div ref="nativeSelectContent" data-ui30-object-select-menu/)
 assert.match(section,/<MenubarItem v-for="item in nativeSelectRows"[^>]+as-child :disabled="!nativeSelectRowEnabled"\s+@select="selectNativeObjectMenuRow\(item.action,\$event\)">\s*<div :ref="el=>nativeSelectRowRef\(item.action,el\)" :data-ui30-object-select-action="item.action"/)
 assert.deepEqual(nativeSelectRows.map(x=>x.action),['SELECT','DESELECT','INVERT'])
 assert.equal((section.match(/<MenubarItem disabled>/g)||[]).length,11)
 assert.equal((section.match(/@select=/g)||[]).length,1)
 assert.ok(!getFn('nativeSelectKeyboardRoute').includes('selectObjects'))
 for(const name of ['toggleNativeSelectMode','revalidateNativeSelectCapability','closeNativeSelectOwnedMenu','selectNativeObjectMenuRow'])assert.doesNotMatch(getFn(name),/\b(edit|refresh|applyObjectSelection|selectObjects|deselectAll)\s*\(/)
})
test('actual viewport frame accessor is dormant off and only publishes completed actual render',()=>{
 const v=readFileSync(new URL('../../../src/viewport.js',import.meta.url),'utf8'),s=v.slice(v.indexOf('  const frame=()=>{'),v.indexOf('  function showSceneCamera'))
 const calls=[],queue=[]
 // Reconstruct with retained hooks to verify actual extracted branch, no mock renderer qualification claim.
 const hooks={};const frame2=new Function('requestAnimationFrame','renderScene','nativeSelectRenderCheck','hooks',"let nativeSelectRenderObserver=null,nativeSelectRendered=null,scheduled=0;"+s+";hooks.set=v=>nativeSelectRenderObserver=v;return frame")(
  f=>{queue.push(f);return 1},()=>calls.push('render'),complete=>calls.push(complete?'complete':'invalidate'),hooks)
 frame2();assert.deepEqual(calls,[]);queue.shift()();assert.deepEqual(calls,['render'])
 hooks.set(()=>{});frame2();assert.deepEqual(calls,['render','invalidate']);queue.shift()();assert.deepEqual(calls,['render','invalidate','render','complete'])
})

test('actual App scope adapter binds completed viewport stamp and exact local source, not guessed state membership',()=>{
 const f=rendererFixture(),stamp=captureNativeSelectionRender(f),a=ref(stamp),mode=ref(false),raw=ref(f.mesh)
 let current=stamp,reads=0
 const refs={nativeSelectMode:mode,nativeSelectRendered:a,nativeSelectCapability:ref(cap()),state:ref({mesh:f.mesh}),mesh:raw,objectSelection:ref(f.objectSelection),
  tool:ref('select'),display:ref('object'),online:ref(true),workspace:ref('layout'),activeLayout:ref({name:'Layout'}),camera:ref('iso'),projection:ref('persp'),
  host:ref(f.host),nativeSelectHeader:ref({nodeType:1}),inversionObjects:ref(['A','B']),vertexGroupDocumentEpoch:ref(1),
  nativeSelectSelectionEpoch:ref(0),nativeSelectRenderEpoch:ref(0),nativeSelectFocusEpoch:ref(0),busy:ref(false),previewing:ref(false),pendingFrame:ref(null),
  inCamera:ref(false),localTarget:ref(null),readOnlyObject:ref(null),numericTransform:ref(null),duplicatePlacement:ref(null),extrudeGesture:ref(null),
  insetGesture:ref(null),slideVertexGesture:ref(null),proportionalSession:ref(null),knifeScope:ref(null),opSearchOpen:ref(false)}
 const ctx={...refs,nativeSelectActualCanvas:()=>f.canvas,vp:{readNativeObjectSelectionRender:()=>{reads++;return current},hasGrab:()=>false},
 nativeSelectElement:x=>x,nativeSelectBlocked:()=>false,nativeSelectCapabilityAuth:'auth',auth:'auth',nativeSelectDisposed:false}
 const read=new Function(...Object.keys(ctx),getFn('nativeSelectRead')+';return nativeSelectRead')(...Object.values(ctx))
 assert.equal(read().renderedIds,null);assert.equal(reads,0)
 mode.value=true;let r=read();assert.equal(reads,1);assert.equal(r.renderedIds,stamp.ids);assert.equal(r.state,refs.state.value)
 assert.equal(r.selection,f.objectSelection);assert.equal(r.mesh,f.mesh);assert.equal(r.canvas,f.canvas)
 current=captureNativeSelectionRender(f);assert.notEqual(current,stamp);assert.equal(read().renderedIds,null)
 current=stamp;raw.value={...f.mesh};assert.equal(read().renderedIds,null);raw.value=f.mesh
 refs.objectSelection.value={...f.objectSelection};assert.equal(read().renderedIds,null);refs.objectSelection.value=f.objectSelection
 assert.equal(read().renderedIds,stamp.ids);ctx.vp.readNativeObjectSelectionRender=()=>null;assert.equal(read().renderedIds,null)
})
test('actual isolated App own menu close uses exact references and actual focus; rejects foreign portal after tick',async()=>{
 const body={},doc={body,activeElement:body,hasFocus:()=>true,querySelectorAll:()=>[]}
 const canvas={isConnected:true,ownerDocument:doc,focus:()=>doc.activeElement=canvas},trigger={},menu={},row={getAttribute:()=> 'SELECT'}
 const mode=ref(true),value=ref('ui30-select'),ticket=ref({}),content=ref(menu),tr=ref(trigger),rows=new Map([['SELECT',row]])
 let duringTick=()=>{}
 const ctx={nativeSelectMode:mode,nativeSelectMenuValue:value,nativeSelectTicket:ticket,nativeSelectTrigger:tr,nativeSelectContent:content,nativeSelectRowsDom:rows,
 nativeSelectElement:x=>x,nativeSelectActualCanvas:()=>canvas,nextTick:async()=>duringTick()}
 const close=new Function(...Object.keys(ctx),'let nativeSelectOwnClose=false;'+getFn('nativeSelectCloseAutoFocus')+';'+getFn('closeNativeSelectOwnedMenu')+';return {closeNativeSelectOwnedMenu,nativeSelectCloseAutoFocus,own:()=>nativeSelectOwnClose}')(...Object.values(ctx))
 const args={canvas,trigger,menu,row}
 await assert.rejects(close.closeNativeSelectOwnedMenu({...args,trigger:{}}));assert.equal(value.value,'ui30-select');assert.ok(ticket.value)
 let prevented=0;duringTick=()=>{assert.equal(close.own(),true);close.nativeSelectCloseAutoFocus({preventDefault:()=>prevented++})}
 await close.closeNativeSelectOwnedMenu(args);assert.equal(prevented,1);assert.equal(value.value,'');assert.equal(ticket.value,null);assert.equal(doc.activeElement,canvas);assert.equal(close.own(),false)
 value.value='ui30-select';ticket.value={};doc.activeElement=body;duringTick=()=>{doc.querySelectorAll=()=>[{getAttribute:()=> 'open'}]}
 await assert.rejects(close.closeNativeSelectOwnedMenu(args));assert.equal(doc.activeElement,body);assert.equal(close.own(),false)
})
