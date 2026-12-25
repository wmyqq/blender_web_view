import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as shade from '../../../src/modules/core-16/object-shading-ui.mjs'
import * as auto from '../../../src/modules/core-21-auto-smooth/auto-smooth-ui.mjs'
import {fixture,fixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
const req=createRequire(import.meta.url),{ref,shallowRef,computed,watch,nextTick,effectScope}=req('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),app=parseVueApp(sfc,'App.vue')
const names=['objectShadeGeneration','objectShadeLiveState','runObjectShading','autoSmoothGeneration','autoSmoothAngle','autoSmoothPlan',
 'autoSmoothPortal','autoSmoothPortalBlocked','autoSmoothOwnFocus','autoSmoothLiveState','cancelAutoSmoothProof','retireAutoSmoothAttempt',
 'setAutoSmoothStage','closeAutoSmoothOwner','interruptAutoSmooth','openAutoSmooth','changeAutoSmoothAngle','preflightAutoSmooth','confirmAutoSmooth',
 'objectShadeMenuTicket','objectShadeMenuScope','objectShadeMenuWitness','sameObjectShadeMenuScope','objectShadeMenuReturnFocus','launchObjectShadeMenu']
const extraction=appDeclarations(app,names)
const p=fixture(),all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
const rootMarker='[role="menu"][data-state="open"][data-reka-menubar-content][data-object-shade-menu="main"]'
const triggerMarker='[role="menuitem"][data-object-shade-trigger="object"]'
function harness(t,kind='smooth'){
 const initial=fixtureState(p);initial.objectShadeEnabled=true;initial.mesh.objectShade={block:null,smoothCount:2,faceCount:4}
 const state=shallowRef(initial),mesh=computed(()=>state.value.mesh),menubarValue=ref('object'),opSearchOpen=ref(false),autoSmoothOwner=shallowRef(null),busy=ref(false),peer=ref(false)
 const foreign=[],edits=[],requests=[],listeners=new Map(),winListeners=new Map(),ownerPortalFlag=ref(false),keepMenu=ref(false)
 const body={},outside={},trigger={id:'tr',isConnected:true,getAttribute:k=>k==='aria-controls'?'mn':null}
 const row=(kind)=>({kind,isConnected:true,disabled:false,hasAttribute(k){return k==='data-disabled'&&this.disabled},getAttribute(k){return k==='aria-disabled'&&this.disabled?'true':null}})
 const items={smooth:row('smooth'),auto:row('auto'),flat:row('flat')}
 const portal={id:'mn',isConnected:true,getAttribute:k=>k==='aria-labelledby'?'tr':null,contains:e=>Object.values(items).includes(e),querySelectorAll:q=>Object.values(items).filter(i=>q==='[role="menuitem"][data-object-shade-action="'+i.kind+'"]')}
 const dialogButton={},dialog={contains:e=>e===dialogButton}
 const extras={duplicatePortal:false,duplicateTrigger:false}
 const doc={body,activeElement:items[kind],addEventListener(k,f){listeners.set(k,f)},removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},
  querySelectorAll(q){const visible=menubarValue.value==='object'||keepMenu.value
   if(q===rootMarker)return visible?[portal,...(extras.duplicatePortal?[{...portal}]:[])]:[]
   if(q===triggerMarker)return [trigger,...(extras.duplicateTrigger?[{...trigger}]:[])]
   assert.equal(q,all);return [...(visible?[portal]:[]),...(ownerPortalFlag.value?[dialog]:[]),...foreign]
  },querySelector(q){if(q.includes('.auto-smooth-dialog[data-auto-smooth-owner=')&&!q.includes(':not('))return ownerPortalFlag.value?dialog:null
   return (menubarValue.value||keepMenu.value||foreign.length||ownerPortalFlag.value&&!q.includes(':not(.auto-smooth-dialog'))?{}:null}}
 const canvas={ownerDocument:doc,isConnected:true,focus(){doc.activeElement=canvas;listeners.get('focusin')?.({target:canvas})}},host=shallowRef({querySelector:q=>q==='canvas'?canvas:null})
 const args={beautifyOwner:ref(null),beautifyEntry:null,...shade,...auto,ref,shallowRef,computed,watch,nextTick,state,mesh,menubarValue,opSearchOpen,autoSmoothOwner,busy,host,
  objectSelection:shallowRef({active:'A',selected:['A']}),name:ref('A'),display:ref('object'),tool:ref('select'),vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),
  online:ref(true),objectPicked:ref(true),modelLocked:ref(false),readOnlyObject:ref(false),previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),objectDeleteOpen:ref(false),nativeObjectSnapOwner:ref(null),nativeObjectSnapOpen:ref(false),
  vp:{hasGrab:()=>false,isLassoSelecting:()=>false,isCircleSelecting:()=>false},
  objectDeleteCompeting:(allowSearch=false,_context,_keep,_individual,_active,_geometry,allowAuto=false)=>peer.value||(!allowSearch&&opSearchOpen.value)||(!allowAuto&&!!autoSmoothOwner.value),
  pointerAddModalPresent:()=>!!doc.querySelectorAll(all).length,status:ref(''),err:ref(''),auth:'pure-test',mirror:ref(false),propTab:ref('object'),
  globalThis:{document:doc,window:{addEventListener:(k,f)=>winListeners.set(k,f),removeEventListener:(k,f)=>{if(winListeners.get(k)===f)winListeners.delete(k)}}},
  api(url,opts){const body=JSON.parse(opts.body);requests.push({url,body});if(url.includes('cancel'))return Promise.resolve({cancelled:true});return new Promise(resolve=>requests.at(-1).resolve=resolve)},
  edit(op,data,object,authority){assert.ok(authority.checkRequest(op,data,object));edits.push({op,data,object,authority});return Promise.resolve(true)}}
 const scope=effectScope();t.after(()=>scope.stop())
 const ex=scope.run(()=>runAppExtraction(extraction,args,['objectShadeMenuScope','launchObjectShadeMenu','objectShadeMenuReturnFocus','autoSmoothLiveState','autoSmoothAngle','autoSmoothPlan','autoSmoothPhase','preflightAutoSmooth','confirmAutoSmooth','interruptAutoSmooth']))
 const event=()=>({type:'menu.itemSelect',defaultPrevented:false,preventDefault(){this.defaultPrevented=true}})
 function launch(k=kind,e=event()){return ex.launchObjectShadeMenu(k,e)}
 function focusDialog(){ownerPortalFlag.value=true;doc.activeElement=dialogButton;listeners.get('focusin')?.({target:dialogButton})}
 return {args,ex,state,mesh,menubarValue,opSearchOpen,autoSmoothOwner,busy,peer,foreign,edits,requests,listeners,winListeners,ownerPortalFlag,keepMenu,extras,doc,canvas,host,trigger,portal,items,body,outside,event,launch,focusDialog}
}
const flush=async()=>{await nextTick();await Promise.resolve();await nextTick()}
test('UI26 actual template: exactly three consecutive native rows after Set Origin, no other menu action or F3 alias added',()=>{
 const start=sfc.indexOf('<MenubarMenu v-if="display===\'object\'" value="object">'),end=sfc.indexOf('<MenubarMenu value="view">',start)
 const text=sfc.slice(start,end);assert.ok(start>=0&&end>start)
 assert.match(text,/data-object-shade-trigger="object"/);assert.match(text,/data-object-shade-menu="main" @close-auto-focus="objectShadeMenuReturnFocus"/)
 const rows=[...text.matchAll(/<MenubarItem data-object-shade-action="([^"]+)" :disabled="!objectShadeMenuScope\('([^']+)'\)" @select="launchObjectShadeMenu\('([^']+)',\$event\)"[^>]*>(.*?)<\/MenubarItem>/gs)]
 assert.deepEqual(rows.map(r=>r.slice(1,5)),[['smooth','smooth','smooth','平滑着色（保留锐边）'],['auto','auto','auto','自动平滑着色…'],['flat','flat','flat','平直着色（保留锐边）']]);assert.ok(rows[0].index>text.indexOf('</MenubarSub>'))
 assert.equal(text.slice(rows[0].index,rows[2].index+rows[2][0].length).match(/<MenubarItem/g).length,3)
 assert.match(app.source,/add\('shade-smooth-object'.*runObjectShading\(true\)/);assert.match(app.source,/add\('shade-auto-smooth-object'.*openAutoSmooth\(autoSmooth\?\.key\)/);assert.match(app.source,/add\('shade-flat-object'.*runObjectShading\(false\)/)
 assert.match(app.source,/if\(kind==='SHADE_AUTO_SMOOTH'\)return openAutoSmooth\(intent.scope.autoSmooth\)/)
 assert.doesNotMatch(appDeclarations(app,['launchObjectShadeMenu']).code,/\bedit\(|\bapi\(/)
})
test('UI26 ordinary native rows execute existing guarded singleton command once; no direct edit on click, preserved sharp flags',async t=>{
 for(const [kind,smooth] of [['smooth',true],['flat',false]]){
  const h=harness(t,kind),e=h.event();assert.ok(h.ex.objectShadeMenuScope(kind));assert.equal(h.launch(kind,e),true);assert.equal(e.defaultPrevented,true)
  assert.equal(h.edits.length,0);assert.equal(h.launch(kind),false);assert.equal(h.menubarValue.value,'')
  const close={target:h.portal,prevented:false,preventDefault(){this.prevented=true}};h.ex.objectShadeMenuReturnFocus(close);assert.ok(close.prevented)
  await flush();assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.requests.length,0);assert.equal(h.edits.length,1)
  assert.deepEqual({op:h.edits[0].op,object:h.edits[0].object,data:h.edits[0].data},{op:'object_shading',object:'A',data:{mode:'OBJECT',selected:['A'],smooth,keepSharpEdges:true}})
  assert.equal(h.listeners.size,0);assert.equal(h.winListeners.size,0);assert.equal(h.launch(kind),false)
  const after={...close,prevented:false};h.ex.objectShadeMenuReturnFocus(after);assert.equal(after.prevented,false)
 }
})
test('UI26 Auto Smooth top entry opens old params only; original real preflight/confirmation authority must do native write',async t=>{
 const h=harness(t,'auto');assert.equal(h.ex.autoSmoothLiveState().enabled,false,'old path still blocked by open menu');assert.ok(h.ex.objectShadeMenuScope('auto'));assert.equal(h.launch(),true)
 await flush();const o=h.autoSmoothOwner.value;assert.ok(o);assert.equal(h.ex.autoSmoothPhase.value,'params');assert.equal(h.requests.length,0);assert.equal(h.edits.length,0)
 assert.equal(await h.ex.confirmAutoSmooth({ownerId:o.id,confirm:true}),false)
 h.focusDialog();const pending=h.ex.preflightAutoSmooth({ownerId:o.id,angle:30});const rq=h.requests[0];assert.equal(rq.url,'/api/preflight-object-auto-smooth')
 assert.deepEqual(rq.body.selection,{mode:'OBJECT',selected:['A'],angleDegrees:30});assert.equal(h.edits.length,0)
 rq.resolve({...structuredClone(p),revision:rq.body.revision,sequence:rq.body.sequence,proof:'a'.repeat(64)});assert.equal(await pending,true)
 const confirmation={ownerId:o.id,sequence:rq.body.sequence,plan:h.ex.autoSmoothPlan.value,confirm:true}
 assert.equal(await h.ex.confirmAutoSmooth({...confirmation,confirm:false}),false);assert.equal(h.edits.length,0)
 assert.equal(await h.ex.confirmAutoSmooth(confirmation),true);assert.equal(h.edits.length,1);assert.equal(h.edits[0].op,'object_auto_smooth')
 assert.equal(h.edits[0].data.proof,'a'.repeat(64));assert.equal(await h.ex.confirmAutoSmooth(confirmation),false)
})
test('UI26 independent gates, no-op, unsupported runtime/stock, shared/locked/selection/Edit disabled; no fallback',t=>{
 const h=harness(t);assert.ok(h.ex.objectShadeMenuScope('smooth'));assert.ok(h.ex.objectShadeMenuScope('flat'));assert.ok(h.ex.objectShadeMenuScope('auto'))
 const reset=()=>{h.state.value=fixtureState(p);h.state.value.objectShadeEnabled=true;h.state.value.mesh.objectShade={block:null,smoothCount:2,faceCount:4}}
 reset();h.state.value.objectShadeEnabled=false;assert.equal(h.ex.objectShadeMenuScope('smooth'),null);assert.equal(h.ex.objectShadeMenuScope('flat'),null);assert.ok(h.ex.objectShadeMenuScope('auto'))
 reset();h.state.value.objectAutoSmoothEnabled=false;assert.equal(h.ex.objectShadeMenuScope('auto'),null);assert.ok(h.ex.objectShadeMenuScope('smooth'))
 for(const [mutate,kind] of [[s=>s.mesh.objectShade.smoothCount=4,'smooth'],[s=>s.mesh.objectShade.smoothCount=0,'flat'],[s=>s.mesh.objectShade.block='shared','smooth'],[s=>s.version='4.3.2','auto'],[s=>s.mesh.objectAutoSmooth.canAdd=false,'auto'],[s=>s.mesh.modifiers=['NODES'],'auto'],[s=>s.mesh.modifiers=['NODES'],'smooth'],[s=>s.mesh.modifierInfo=[{kind:'NODES'}],'flat'],[s=>delete s.mesh.modifierInfo,'smooth'],[s=>s.version='4.2.0','flat'],[s=>s.mesh.objectShade.faceCount=999,'smooth'],[s=>s.mesh.objectShade.smoothCount=NaN,'flat']]){reset();mutate(h.state.value);assert.equal(h.ex.objectShadeMenuScope(kind),null)}
 reset();for(const [key,value] of [['modelLocked',true],['readOnlyObject',true],['objectPicked',false],['display','edit'],['nativeObjectSnapOpen',true],['nativeObjectSnapOwner',{}]]){const old=h.args[key].value;h.args[key].value=value;for(const k of ['smooth','auto','flat'])assert.equal(h.ex.objectShadeMenuScope(k),null,key);h.args[key].value=old}
 h.args.objectSelection.value={active:'A',selected:['A','D']};assert.equal(h.ex.objectShadeMenuScope('smooth'),null);assert.equal(h.edits.length,0)
})
test('UI26 exact Reka root/trigger linkage, active enabled item, no foreign portal even if it vanishes, invalid event rejected at click',async t=>{
 const cases=[h=>{h.foreign.push({})},h=>{h.extras.duplicatePortal=true},h=>{h.extras.duplicateTrigger=true},h=>{h.trigger.id='foreign'},h=>{h.portal.id='foreign'},h=>{h.doc.activeElement=h.items.flat},h=>{h.items.smooth.disabled=true},h=>{h.doc.activeElement=h.trigger}]
 for(const change of cases){const h=harness(t);change(h);assert.equal(h.launch(),false);h.foreign.length=0;await flush();assert.equal(h.edits.length,0);assert.equal(h.requests.length,0)}
 const h=harness(t);assert.equal(h.launch('smooth',{type:'click',preventDefault(){}}),false);assert.equal(h.launch('smooth',{type:'menu.itemSelect',defaultPrevented:true,preventDefault(){}}),false)
})
test('UI26 between click and close: sync reactive ABA, foreign pointer/focus, transient menu, blur/resize reject both action families',async t=>{
 for(const kind of ['smooth','auto'])for(const mutate of [
  h=>{const a=h.args.objectSelection.value;h.args.objectSelection.value={active:'D',selected:['D']};h.args.objectSelection.value=a},
  h=>{const a=h.state.value;h.state.value=structuredClone(a);h.state.value=a},
  h=>{h.args.camera.value='front';h.args.camera.value='iso'},h=>{h.args.busy.value=true;h.args.busy.value=false},
  h=>{h.args.nativeObjectSnapOpen.value=true;h.args.nativeObjectSnapOpen.value=false},h=>{h.peer.value=true;h.peer.value=false},
  h=>{h.menubarValue.value='view';h.menubarValue.value=''},h=>{h.opSearchOpen.value=true;h.opSearchOpen.value=false},
  h=>{h.listeners.get('focusin')({target:h.outside});h.listeners.get('focusin')({target:h.trigger})},h=>h.listeners.get('pointerdown')({target:h.trigger}),
  h=>h.winListeners.get('blur')(),h=>h.winListeners.get('resize')(),h=>{h.keepMenu.value=true},h=>{h.foreign.push({})},
  h=>{h.canvas.isConnected=false},h=>{h.doc.activeElement=h.outside},h=>{h.canvas.focus=()=>{h.doc.activeElement=h.outside}},
 ]){const h=harness(t,kind);assert.equal(h.launch(),true);mutate(h);await flush();assert.equal(h.edits.length,0,kind);assert.equal(h.requests.length,0);assert.equal(h.autoSmoothOwner.value,null);assert.equal(h.listeners.size,0);assert.equal(h.winListeners.size,0)}
})
test('UI26 in-place same-ref publication changes (same counts, signed zero pose, metadata, subframe) cannot retarget handoff',async t=>{
 for(const [kind,change] of [['smooth',h=>h.mesh.value.vertices[0][0]=.5],['smooth',h=>h.mesh.value.matrix[1]=-0],['smooth',h=>h.mesh.value.objectShade.smoothCount=1],['flat',h=>h.state.value.timeline.subframe=.5],['auto',h=>h.mesh.value.objectAutoSmooth.protectedDigest='f'.repeat(64)]]){
  const h=harness(t,kind);assert.equal(h.launch(),true);change(h);await flush();assert.equal(h.edits.length,0);assert.equal(h.requests.length,0);assert.equal(h.autoSmoothOwner.value,null)
 }
})
test('UI26 Auto Smooth late native preflight after cancellation uses old exact proof cancel, never edits',async t=>{
 const h=harness(t,'auto');assert.equal(h.launch(),true);await flush();h.focusDialog();const o=h.autoSmoothOwner.value
 const pending=h.ex.preflightAutoSmooth({ownerId:o.id,angle:30}),rq=h.requests[0];assert.equal(h.ex.interruptAutoSmooth(o,false),true)
 h.ownerPortalFlag.value=false;rq.resolve({...structuredClone(p),revision:rq.body.revision,sequence:rq.body.sequence,proof:'b'.repeat(64)})
 assert.equal(await pending,false);assert.deepEqual(h.requests[1],{url:'/api/cancel-object-auto-smooth',body:{object:'A',revision:rq.body.revision,sequence:rq.body.sequence,proof:'b'.repeat(64)}});assert.equal(h.edits.length,0)
})
