import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as ui from '../../../src/modules/core-23-origin-to-geometry/origin-to-geometry-ui.mjs'
import {menuResults} from '../../../src/menu-search.mjs'
import {plan as fixture,state as fixtureState} from './synthetic-ui-fixture.mjs'
const req=createRequire(import.meta.url),{ref,shallowRef,computed,watch,nextTick}=req('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const app=parseVueApp(sfc,'App.vue')
const extraction=appDeclarations(app,['executingSearch','launchOperator','originToGeometryGeneration','originToGeometryPlan','originToGeometryPortal',
 'originToGeometryPortalBlocked','originToGeometryOwnFocus','originToGeometryLiveState','originToGeometryMenuScope','launchOriginToGeometryEntry',
 'cancelOriginToGeometryProof','closeOriginToGeometryOwner','interruptOriginToGeometry','runOriginToGeometry','confirmOriginToGeometry'])
const catalogNode=appDeclarations(app,['opCatalog']).nodes[0]
const catalog=app.source.slice(catalogNode.start,catalogNode.end)
const start=catalog.indexOf("  add('origin-to-cursor'")
const end=catalog.indexOf("  add('separate'",start)
assert.ok(start>=0&&end>start)
const geometryCatalogSource=catalog.slice(start,end)
const p=fixture()
function harness(entry='search'){
 const state=shallowRef(fixtureState(p)),mesh=computed(()=>state.value.mesh),selection=shallowRef({active:p.object,selected:[p.object]})
 const menubarValue=ref(entry==='menu'?'object':''),opSearchOpen=ref(entry==='search'),peer=ref(false),owner=shallowRef(null),busy=ref(false)
 const requests=[],edits=[],listeners=new Map(),ownPortalVisible=ref(true)
 const body={},trigger={},sourceFocus={},outsider={isConnected:true,matches:()=>false},foreignPortals=[]
 const marker=entry==='search'?
  '[role="dialog"][data-origin-to-geometry-entry="search"][data-state="open"]':
  '[role="menu"][data-origin-to-geometry-entry="menu"][data-origin-to-geometry-portal="set-origin"][data-state="open"]'
 const mainMarker='[role="menu"][data-origin-to-geometry-entry="menu"][data-origin-to-geometry-portal="object-main"][data-state="open"]'
 const portal={isConnected:true,contains:t=>t===sourceFocus,matches:q=>q===marker}
 const mainPortal={isConnected:true,matches:q=>q===mainMarker}
 const confirmButton={},confirmationPortal={isConnected:true,contains:t=>t===confirmButton}
 const doc={body,activeElement:sourceFocus,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},querySelector(q){
  if(q==='[data-origin-to-geometry-trigger="object"]')return trigger
  return peer.value||foreignPortals.length?outsider:null
 },querySelectorAll(q){
  if(q.includes('.origin-to-geometry-dialog'))return owner.value&&ownPortalVisible.value?[confirmationPortal]:[]
  assert.equal(q,'[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
  const own=entry==='search'?(opSearchOpen.value?[portal]:[]):menubarValue.value==='object'?[portal,mainPortal]:[]
  return [...own,...(owner.value&&ownPortalVisible.value?[confirmationPortal]:[]),...(peer.value?[outsider]:[]),...foreignPortals]
 }}
 sourceFocus.closest=q=>portal.matches(q)?portal:null
 const canvas={isConnected:true,ownerDocument:doc,focus(){doc.activeElement=canvas;listeners.get('focusin')?.({target:canvas})}}
 const host=shallowRef({querySelector:q=>q==='canvas'?canvas:null})
 const args={ref,shallowRef,computed,watch,nextTick,...ui,state,mesh,objectSelection:selection,name:ref(p.object),
  display:ref('object'),tool:ref('select'),vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),
  online:ref(true),busy,previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),
  readOnlyObject:ref(null),objectDeleteOpen:ref(false),originToGeometryOwner:owner,originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),nativeObjectSnapOwner:ref(null),nativeObjectSnapOpen:ref(false),vp:{hasGrab:()=>false},menubarValue,opSearchOpen,host,
  objectDeleteCompeting:(allowSearch=false,_context,_keep,_individual,_active,_geometry,_auto,_stock,allowGeometry=false)=>peer.value||(!allowSearch&&opSearchOpen.value)||(!allowGeometry&&!!owner.value),
  pointerAddModalPresent:()=>peer.value||!!menubarValue.value||opSearchOpen.value,
  status:ref(''),err:ref(''),auth:'synthetic-authority',
  api(url,opts){const body=JSON.parse(opts.body);requests.push({url,body});if(url.includes('cancel'))return Promise.resolve({cancelled:true});return new Promise(resolve=>{requests.at(-1).resolve=resolve})},
  edit(op,data,object,authority){assert.equal(owner.value.stage,'commit');assert.equal(authority,owner.value.authority);edits.push({op,data,object,authority});return Promise.resolve(true)}
 }
 const catalogRows=new Function('display','state','opSearchOpen','captureOriginToGeometryScope','originToGeometryLiveState','launchOriginToGeometryEntry','canApplyTransform','openOriginToCursor','joinPair','openJoin','add','captureGeometryOriginScope','geometryOriginLiveState','launchGeometryOriginEntry',geometryCatalogSource)
 let exposed
 args.opCatalog=computed(()=>{const rows=[];catalogRows(args.display,state,opSearchOpen,ui.captureOriginToGeometryScope,exposed.originToGeometryLiveState,exposed.launchOriginToGeometryEntry,ref(true),()=>true,ref(null),()=>true,(id,label,aliases,path,enabled,run)=>rows.push({id,label,aliases,path,enabled,run}),()=>({key:'old-native-scope'}),()=>({}),()=>true);return rows})
 exposed=runAppExtraction(extraction,args,['originToGeometryLiveState','originToGeometryMenuScope','launchOriginToGeometryEntry','launchOperator','originToGeometryPlan','interruptOriginToGeometry','confirmOriginToGeometry'])
 return {args,exposed,requests,edits,state,mesh,selection,owner,busy,peer,doc,sourceFocus,portal,mainPortal,confirmButton,confirmationPortal,ownPortalVisible,foreignPortals,canvas,host,outsider,listeners,menubarValue,opSearchOpen}
}
const flush=async()=>{await nextTick();await Promise.resolve()}
function replyFor(h){
 const rq=h.requests.find(x=>x.url==='/api/preflight-origin-to-geometry')
 assert.ok(rq);return {...structuredClone(p),revision:rq.body.revision,sequence:rq.body.sequence,proof:'a'.repeat(64)}
}
function launch(h,entry){return entry==='search'?h.exposed.launchOperator('origin-to-geometry'):h.exposed.launchOriginToGeometryEntry('menu')}
test('CORE23 precise distinct routes; old direction and cursor preserved, Surface independent, Volume disabled',()=>{
 const menu=sfc.slice(sfc.indexOf('<MenubarSub><MenubarSubTrigger data-origin-to-surface-trigger="set-origin" data-origin-to-volume-trigger="set-origin">设置原点'),sfc.indexOf('</MenubarSub>',sfc.indexOf('<MenubarSub><MenubarSubTrigger data-origin-to-surface-trigger="set-origin" data-origin-to-volume-trigger="set-origin">设置原点')))
 assert.match(menu,/launchGeometryOriginEntry\('menu'\)/)
 assert.match(menu,/state\?\.originToGeometryEnabled!==true\|\|!originToGeometryMenuScope" @select="launchOriginToGeometryEntry\('menu'\)"/)
 assert.match(menu,/openOriginToCursor/)
 const rows=[...menu.matchAll(/<MenubarItem([^>]*)>(.*?)<\/MenubarItem>/gs)]
 assert.equal(rows.length,5);assert.deepEqual(rows.map(m=>m[2].replace(/<small>未实现<\/small>/,'').trim()),['几何体到原点…','原点到几何体','原点到 3D 游标','原点到质心（表面）','原点到质心（体积）'])
 assert.equal(rows.filter(m=>m[1].includes('@select=')).length,5)
 assert.match(rows[3][1],/launchOriginToSurfaceEntry\('menu',\$event\)/)
 assert.match(rows[4][1],/state\?\.originToVolumeEnabled!==true\|\|!originToVolumeMenuScope/);assert.match(rows[4][1],/launchOriginToVolumeEntry\('menu',\$event\)/)
 assert.match(app.source,/if\(id==='origin-to-geometry'\)return launchOriginToGeometryEntry\('search'\)/)
 assert.match(appDeclarations(app,['runOriginToGeometry']).code,/api\('\/api\/preflight-origin-to-geometry'/)
 assert.match(appDeclarations(app,['confirmOriginToGeometry']).code,/await edit\(command.op,command.data,command.object,owner.authority\)/)
})
test('CORE23 F3 actual catalog entry visible only for exact gated eligibility; unsupported stays disabled, no RPC',()=>{
 const h=harness()
 assert.equal(h.args.opCatalog.value.find(r=>r.id==='origin-to-geometry').enabled,true)
 assert.equal(menuResults(h.args.opCatalog.value,'Set Origin')[0].id,'origin-to-cursor')
 assert.equal(menuResults(h.args.opCatalog.value,'设置原点')[0].id,'origin-to-cursor')
 assert.equal(menuResults(h.args.opCatalog.value,'Origin to Geometry')[0].id,'origin-to-geometry')
 h.state.value={...h.state.value,originToGeometryEnabled:false}
 assert.deepEqual(h.args.opCatalog.value.map(r=>r.id),['origin-to-cursor','join'])
 assert.equal(launch(h,'search'),undefined)
 h.state.value=fixtureState(p);h.state.value={...h.state.value,mesh:{...h.state.value.mesh,originToGeometry:{...h.state.value.mesh.originToGeometry,actionBlock:'native no-op'}}}
 assert.equal(h.args.opCatalog.value.find(r=>r.id==='origin-to-geometry').enabled,false)
 assert.deepEqual(menuResults(h.args.opCatalog.value,'Origin to Geometry'),[])
 assert.equal(launch(h,'search'),undefined);assert.equal(h.requests.length,0)
 const m=harness('menu');assert.ok(m.exposed.originToGeometryMenuScope.value)
 m.state.value={...m.state.value,originToGeometryEnabled:false};assert.equal(m.exposed.originToGeometryMenuScope.value,null)
 m.state.value=fixtureState(p);m.peer.value=true;assert.equal(m.exposed.originToGeometryMenuScope.value,null)
 assert.equal(launch(m,'menu'),false);assert.equal(m.requests.length,0)
})
for(const entry of ['search','menu']){
 test(`CORE23 ${entry} exact portal close + canvas focus enters unchanged native proof and only explicit Apply may edit`,async()=>{
  const h=harness(entry)
  assert.equal(launch(h,entry),true)
  assert.equal(h.requests.length,0)
  assert.equal(h.opSearchOpen.value,false);assert.equal(h.menubarValue.value,'')
  await flush();assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.requests.length,1)
  assert.deepEqual(h.requests[0].body,{object:'A',revision:7,sequence:1,selection:{target:'ORIGIN_GEOMETRY',object:'A'}})
  assert.equal(h.edits.length,0);assert.equal(h.owner.value.stage,'preflight')
  const reply=replyFor(h);h.requests[0].resolve(reply);await flush()
  assert.equal(h.owner.value.stage,'ready');assert.equal(h.edits.length,0)
  const ready=h.exposed.originToGeometryPlan.value
  assert.equal(await h.exposed.confirmOriginToGeometry({sequence:2,plan:ready}),false)
  assert.equal(h.edits.length,0)
  h.doc.activeElement=h.confirmButton
  assert.equal(await h.exposed.confirmOriginToGeometry({sequence:1,plan:ready,confirm:true}),true)
  assert.equal(h.edits.length,1)
  const {op,data,object}=h.edits[0]
  assert.equal(op,'origin_to_geometry');assert.equal(object,'A')
  assert.deepEqual(data,{target:'ORIGIN_GEOMETRY',object:'A',sequence:1,proof:'a'.repeat(64),confirm:true})
  assert.equal(h.owner.value,null)
 })
 test(`CORE23 ${entry} cancellation of live/late proof goes only to matching cancel route, never edit`,async()=>{
  const h=harness(entry);assert.equal(launch(h,entry),true);await flush()
  assert.equal(h.requests.length,1)
  const reply=replyFor(h)
  assert.equal(h.exposed.interruptOriginToGeometry(undefined,false),true)
  assert.equal(h.edits.length,0)
  h.requests[0].resolve(reply);await flush()
  assert.equal(h.requests.length,2)
  assert.equal(h.requests[1].url,'/api/cancel-origin-to-geometry')
  assert.deepEqual(h.requests[1].body,{object:'A',revision:7,sequence:1,proof:'a'.repeat(64)})
  assert.equal(h.owner.value,null);assert.equal(h.edits.length,0)
 })
 test(`CORE23 ${entry} cancelled READY plan uses exact own token and no edit`,async()=>{
  const h=harness(entry);assert.equal(launch(h,entry),true);await flush()
  h.requests[0].resolve(replyFor(h));await flush()
  assert.equal(h.owner.value.stage,'ready')
  const ready=h.exposed.originToGeometryPlan.value
  assert.equal(h.exposed.interruptOriginToGeometry(undefined,false),true)
  assert.deepEqual(h.requests[1].body,{object:'A',revision:7,sequence:1,proof:'a'.repeat(64)})
  assert.equal(h.requests[1].url,'/api/cancel-origin-to-geometry')
  assert.equal(await h.exposed.confirmOriginToGeometry({sequence:1,plan:ready,confirm:true}),false)
  assert.equal(h.edits.length,0)
 })
 test(`CORE23 ${entry} foreign DOM portal at click cannot authorize dispatch even when removed before nextTick`,async()=>{
  const h=harness(entry)
  h.foreignPortals.push(h.outsider)
  assert.equal(launch(h,entry),false)
  h.foreignPortals.pop();await flush()
  assert.equal(h.requests.length,0);assert.equal(h.owner.value,null)
  assert.equal(entry==='search'?h.opSearchOpen.value:h.menubarValue.value==='object',true)
  assert.equal(h.doc.activeElement,h.sourceFocus)
  assert.equal(h.listeners.size,0)
  // Also reject an additional marked main portal: exact ownership is a
  // single source portal, with at most one matching Object main parent.
  h.foreignPortals.push(h.mainPortal)
  assert.equal(launch(h,entry),false)
  h.foreignPortals.pop();await flush()
  assert.equal(h.requests.length,0)
 })
 test(`CORE23 ${entry} actual foreign open-portal guard rejects before stealing focus or issuing preflight`,async()=>{
  const h=harness(entry)
  assert.equal(launch(h,entry),true);h.foreignPortals.push(h.outsider);await flush()
  assert.equal(h.doc.activeElement,h.sourceFocus);assert.equal(h.requests.length,0);assert.equal(h.owner.value,null)

 })
 test(`CORE23 ${entry} stale/ref/feature/owner/focus ABA after close refuses before existing handler`,async()=>{
  for(const mutate of [
   h=>{const initial=h.selection.value;h.selection.value={selected:[],active:null};h.selection.value=initial},
   h=>{const initial=h.state.value;h.state.value={...initial,revision:8};h.state.value=initial},
   h=>{const initial=h.state.value;h.state.value={...initial,originToGeometryEnabled:false};h.state.value=initial},
   h=>{h.peer.value=true;h.peer.value=false},
   h=>{h.args.nativeObjectSnapOwner.value={stage:'handoff'};h.args.nativeObjectSnapOwner.value=null},
   h=>{h.args.nativeObjectSnapOpen.value=true;h.args.nativeObjectSnapOpen.value=false},
   h=>{h.args.workspace.value='model';h.args.workspace.value='layout'},
   h=>{h.doc.activeElement=h.outsider;h.listeners.get('focusin')?.({target:h.outsider});h.doc.activeElement=h.sourceFocus},
   h=>{h.doc.activeElement=h.outsider},
   h=>{h.listeners.get('pointerdown')?.({type:'pointerdown',target:h.canvas})},
   h=>{h.canvas.ownerDocument={}},
   h=>{h.menubarValue.value='view';h.menubarValue.value=''},
   h=>{h.state.value.mesh.originToGeometry.protectedDigest='d'.repeat(64)}
  ]){
   const h=harness(entry);assert.equal(launch(h,entry),true);mutate(h);await flush()
   assert.equal(h.requests.length,0,mutate.toString());assert.equal(h.edits.length,0);assert.equal(h.owner.value,null)
  }
  const h=harness(entry);h.doc.activeElement=h.outsider
  assert.equal(launch(h,entry),false);assert.equal(h.requests.length,0)
 })
}

test('CORE23 READY click requires explicit confirm and owned dialog focus, no canvas/programmatic fallback',async()=>{
 const h=harness();assert.equal(launch(h,'search'),true);await flush()
 h.requests[0].resolve(replyFor(h));await flush()
 const plan=h.exposed.originToGeometryPlan.value
 assert.equal(await h.exposed.confirmOriginToGeometry({sequence:1,plan}),false)
 assert.equal(h.owner.value.stage,'ready')
 assert.equal(await h.exposed.confirmOriginToGeometry({sequence:1,plan,confirm:true}),false)
 assert.equal(h.owner.value,null);assert.equal(h.edits.length,0)
 assert.equal(h.requests[1].url,'/api/cancel-origin-to-geometry')
})

test('CORE23 F3 exact legacy priority with both independent gates present, no generic Set Origin alias',()=>{
 const h=harness()
 h.state.value={...h.state.value,geometryOriginEnabled:true}
 const rows=h.args.opCatalog.value
 assert.equal(menuResults(rows,'Set Origin')[0].id,'origin-to-cursor')
 assert.equal(menuResults(rows,'设置原点')[0].id,'origin-to-cursor')
 assert.equal(menuResults(rows,'Geometry to Origin')[0].id,'geometry-to-origin')
 assert.equal(menuResults(rows,'Origin to Geometry')[0].id,'origin-to-geometry')
 assert.equal(menuResults(rows,'原点到几何体')[0].id,'origin-to-geometry')
})

test('CORE23 READY loses actual connected own dialog: no confirm even while owner ref remains',async()=>{
 const h=harness();assert.equal(launch(h,'search'),true);await flush()
 h.requests[0].resolve(replyFor(h));await flush()
 const plan=h.exposed.originToGeometryPlan.value
 h.ownPortalVisible.value=false;h.doc.activeElement=h.canvas
 assert.equal(await h.exposed.confirmOriginToGeometry({sequence:1,plan,confirm:true}),false)
 assert.equal(h.owner.value,null);assert.equal(h.edits.length,0)
})
