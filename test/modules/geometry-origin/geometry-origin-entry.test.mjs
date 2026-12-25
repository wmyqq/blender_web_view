import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as ui from '../../../src/modules/geometry-origin/geometry-origin-ui.mjs'
import {menuResults} from '../../../src/menu-search.mjs'
import {fixture,fixtureState} from './synthetic-ui-fixture.mjs'
const req=createRequire(import.meta.url),{ref,shallowRef,computed,watch,nextTick}=req('vue')
const sfc=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const app=parseVueApp(sfc,'App.vue')
const extraction=appDeclarations(app,['executingSearch','launchOperator','geometryOriginGeneration','geometryOriginPlan','geometryOriginPortal',
 'geometryOriginPortalBlocked','geometryOriginOwnFocus','geometryOriginLiveState','geometryOriginMenuScope','launchGeometryOriginEntry',
 'cancelGeometryOriginProof','closeGeometryOriginOwner','interruptGeometryOrigin','runGeometryOrigin','confirmGeometryOrigin'])
const catalogNode=appDeclarations(app,['opCatalog']).nodes[0]
const catalog=app.source.slice(catalogNode.start,catalogNode.end)
const start=catalog.indexOf("  add('origin-to-cursor'")
const end=catalog.indexOf("  add('join'",start)
assert.ok(start>=0&&end>start)
const geometryCatalogSource=catalog.slice(start,end)
const p=fixture('CURSOR',[5,3,1])
function harness(entry='search'){
 const state=shallowRef(fixtureState(p)),mesh=computed(()=>state.value.mesh),selection=shallowRef({active:p.object,selected:[p.object]})
 const menubarValue=ref(entry==='menu'?'object':''),opSearchOpen=ref(entry==='search'),peer=ref(false),owner=shallowRef(null),busy=ref(false)
 const requests=[],edits=[],listeners=new Map()
 const body={},trigger={},sourceFocus={},outsider={isConnected:true,matches:()=>false},foreignPortals=[]
 const marker=entry==='search'?
  '[role="dialog"][data-geometry-origin-entry="search"][data-state="open"]':
  '[role="menu"][data-geometry-origin-entry="menu"][data-geometry-origin-portal="set-origin"][data-state="open"]'
 const mainMarker='[role="menu"][data-geometry-origin-entry="menu"][data-geometry-origin-portal="object-main"][data-state="open"]'
 const portal={isConnected:true,contains:t=>t===sourceFocus,matches:q=>q===marker}
 const mainPortal={isConnected:true,matches:q=>q===mainMarker}
 const doc={body,activeElement:sourceFocus,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},querySelector(q){
  if(q==='[data-geometry-origin-trigger="object"]')return trigger
  return peer.value?outsider:null
 },querySelectorAll(q){
  assert.equal(q,'[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
  const own=entry==='search'?(opSearchOpen.value?[portal]:[]):menubarValue.value==='object'?[portal,mainPortal]:[]
  return [...own,...foreignPortals]
 }}
 sourceFocus.closest=q=>portal.matches(q)?portal:null
 const canvas={isConnected:true,ownerDocument:doc,focus(){doc.activeElement=canvas;listeners.get('focusin')?.({target:canvas})}}
 const host=shallowRef({querySelector:q=>q==='canvas'?canvas:null})
 const args={ref,shallowRef,computed,watch,nextTick,...ui,state,mesh,objectSelection:selection,name:ref(p.object),
  display:ref('object'),tool:ref('select'),vertexGroupDocumentEpoch:ref(1),workspace:ref('layout'),camera:ref('iso'),projection:ref('persp'),
  online:ref(true),busy,previewing:ref(false),pendingFrame:ref(null),inCamera:ref(false),localTarget:ref(null),numericTransform:ref(null),
  readOnlyObject:ref(null),objectDeleteOpen:ref(false),geometryOriginOwner:owner,originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),menubarValue,opSearchOpen,host,
  objectDeleteCompeting:(allowSearch=false,_context,_keep,_individual,_active,allowGeometry=false)=>peer.value||(!allowSearch&&opSearchOpen.value)||(!allowGeometry&&!!owner.value),
  pointerAddModalPresent:()=>peer.value||!!menubarValue.value||opSearchOpen.value,
  status:ref(''),err:ref(''),auth:'synthetic-authority',
  api(url,opts){const body=JSON.parse(opts.body);requests.push({url,body});if(url.includes('cancel'))return Promise.resolve({cancelled:true});return new Promise(resolve=>{requests.at(-1).resolve=resolve})},
  edit(op,data,object,authority){assert.equal(owner.value.stage,'commit');assert.equal(authority,owner.value.authority);edits.push({op,data,object,authority});return Promise.resolve(true)}
 }
 const catalogRows=new Function('display','state','opSearchOpen','captureGeometryOriginScope','geometryOriginLiveState','launchGeometryOriginEntry','canApplyTransform','openOriginToCursor','add',geometryCatalogSource)
 let exposed
 args.opCatalog=computed(()=>{const rows=[];catalogRows(args.display,state,opSearchOpen,ui.captureGeometryOriginScope,exposed.geometryOriginLiveState,exposed.launchGeometryOriginEntry,ref(true),()=>true,(id,label,aliases,path,enabled,run)=>rows.push({id,label,aliases,path,enabled,run}));return rows})
 exposed=runAppExtraction(extraction,args,['geometryOriginLiveState','geometryOriginMenuScope','launchGeometryOriginEntry','launchOperator','geometryOriginPlan','interruptGeometryOrigin','confirmGeometryOrigin'])
 return {args,exposed,requests,edits,state,mesh,selection,owner,busy,peer,doc,sourceFocus,portal,mainPortal,foreignPortals,canvas,host,outsider,listeners,menubarValue,opSearchOpen}
}
const flush=async()=>{await nextTick();await Promise.resolve()}
function replyFor(h){
 const rq=h.requests.find(x=>x.url==='/api/preflight-geometry-to-origin')
 assert.ok(rq);return {...structuredClone(p),revision:rq.body.revision,sequence:rq.body.sequence,proof:'a'.repeat(64)}
}
function launch(h,entry){return entry==='search'?h.exposed.launchOperator('geometry-to-origin'):h.exposed.launchGeometryOriginEntry('menu')}
test('UI24 actual source menu relative order and one gated F3 row route only to existing Geometry to Origin authority',()=>{
 const menu=sfc.slice(sfc.indexOf('<MenubarSub><MenubarSubTrigger data-origin-to-surface-trigger="set-origin" data-origin-to-volume-trigger="set-origin">设置原点'),sfc.indexOf('</MenubarSub>',sfc.indexOf('<MenubarSub><MenubarSubTrigger data-origin-to-surface-trigger="set-origin" data-origin-to-volume-trigger="set-origin">设置原点')))
 assert.match(menu,/:disabled="state\?\.geometryOriginEnabled!==true\|\|!geometryOriginMenuScope" @select="launchGeometryOriginEntry\('menu'\)">几何体到原点…/)
 assert.match(menu,/MenubarItem :disabled="!canApplyTransform" @select="openOriginToCursor">原点到 3D 游标/)
 const names=['几何体到原点…','原点到几何体','原点到 3D 游标','原点到质心（表面）','原点到质心（体积）']
 const rows=[...menu.matchAll(/<MenubarItem([^>]*)>(.*?)<\/MenubarItem>/gs)]
 assert.equal(rows.length,5)
 assert.deepEqual(rows.map(m=>m[2].replace(/<small>未实现<\/small>/,'').trim()),names)
 assert.match(rows[1][1],/:disabled="state\?\.originToGeometryEnabled!==true\|\|!originToGeometryMenuScope" @select="launchOriginToGeometryEntry\('menu'\)"/)
 assert.equal(rows.filter(m=>m[1].includes('@select=')).length,5)
 assert.match(rows[3][1],/launchOriginToSurfaceEntry\('menu',\$event\)/)
 assert.match(rows[4][1],/state\?\.originToVolumeEnabled!==true\|\|!originToVolumeMenuScope/);assert.match(rows[4][1],/launchOriginToVolumeEntry\('menu',\$event\)/)
 assert.match(menu,/data-geometry-origin-entry="menu" data-geometry-origin-portal="set-origin"/)
 assert.match(sfc,/data-geometry-origin-entry="menu" data-geometry-origin-portal="object-main"/)
 assert.match(sfc,/class="help opsearch" data-geometry-origin-entry="search"/)
 assert.doesNotMatch(geometryCatalogSource,/Origin to Geometry|Center of Mass|原点到几何体|原点到质心/)
 assert.match(geometryCatalogSource,/add\('geometry-to-origin'.*Geometry to Origin/)
 assert.match(app.source,/if\(id==='geometry-to-origin'\)return launchGeometryOriginEntry\('search'\)/)
 assert.doesNotMatch(appDeclarations(app,['launchGeometryOriginEntry']).code,/api\(|edit\(|geometry_to_origin|preflight-geometry/)
 assert.match(appDeclarations(app,['runGeometryOrigin']).code,/api\('\/api\/preflight-geometry-to-origin'/)
 assert.match(appDeclarations(app,['confirmGeometryOrigin']).code,/await edit\(command.op,command.data,command.object,owner.authority\)/)
})
test('UI24 F3 actual catalog entry visible only for exact gated eligibility; unsupported stays disabled, no RPC',()=>{
 const h=harness()
 assert.equal(h.args.opCatalog.value.find(r=>r.id==='geometry-to-origin').enabled,true)
 assert.equal(menuResults(h.args.opCatalog.value,'Set Origin')[0].id,'origin-to-cursor')
 assert.equal(menuResults(h.args.opCatalog.value,'设置原点')[0].id,'origin-to-cursor')
 assert.equal(menuResults(h.args.opCatalog.value,'Geometry to Origin')[0].id,'geometry-to-origin')
 h.state.value={...h.state.value,geometryOriginEnabled:false}
 assert.deepEqual(h.args.opCatalog.value.map(r=>r.id),['origin-to-cursor'])
 assert.equal(launch(h,'search'),undefined)
 h.state.value=fixtureState(p);h.state.value={...h.state.value,mesh:{...h.state.value.mesh,geometryOrigin:{...h.state.value.mesh.geometryOrigin,actionBlock:'native no-op'}}}
 assert.equal(h.args.opCatalog.value.find(r=>r.id==='geometry-to-origin').enabled,false)
 assert.deepEqual(menuResults(h.args.opCatalog.value,'Geometry to Origin'),[])
 assert.equal(launch(h,'search'),undefined);assert.equal(h.requests.length,0)
 const m=harness('menu');assert.ok(m.exposed.geometryOriginMenuScope.value)
 m.state.value={...m.state.value,geometryOriginEnabled:false};assert.equal(m.exposed.geometryOriginMenuScope.value,null)
 m.state.value=fixtureState(p);m.peer.value=true;assert.equal(m.exposed.geometryOriginMenuScope.value,null)
 assert.equal(launch(m,'menu'),false);assert.equal(m.requests.length,0)
})
for(const entry of ['search','menu']){
 test(`UI24 ${entry} exact portal close + canvas focus enters unchanged native proof and only explicit Apply may edit`,async()=>{
  const h=harness(entry)
  assert.equal(launch(h,entry),true)
  assert.equal(h.requests.length,0)
  assert.equal(h.opSearchOpen.value,false);assert.equal(h.menubarValue.value,'')
  await flush();assert.equal(h.doc.activeElement,h.canvas);assert.equal(h.requests.length,1)
  assert.deepEqual(h.requests[0].body,{object:'A',revision:5,sequence:1,selection:{target:'GEOMETRY_ORIGIN',object:'A'}})
  assert.equal(h.edits.length,0);assert.equal(h.owner.value.stage,'preflight')
  const reply=replyFor(h);h.requests[0].resolve(reply);await flush()
  assert.equal(h.owner.value.stage,'ready');assert.equal(h.edits.length,0)
  const ready=h.exposed.geometryOriginPlan.value
  assert.equal(await h.exposed.confirmGeometryOrigin({sequence:2,plan:ready}),false)
  assert.equal(h.edits.length,0)
  assert.equal(await h.exposed.confirmGeometryOrigin({sequence:1,plan:ready}),true)
  assert.equal(h.edits.length,1)
  const {op,data,object}=h.edits[0]
  assert.equal(op,'geometry_to_origin');assert.equal(object,'A')
  assert.deepEqual(data,{target:'GEOMETRY_ORIGIN',object:'A',sequence:1,proof:'a'.repeat(64),confirm:true})
  assert.equal(h.owner.value,null)
 })
 test(`UI24 ${entry} cancellation of live/late proof goes only to matching cancel route, never edit`,async()=>{
  const h=harness(entry);assert.equal(launch(h,entry),true);await flush()
  assert.equal(h.requests.length,1)
  const reply=replyFor(h)
  assert.equal(h.exposed.interruptGeometryOrigin(undefined,false),true)
  assert.equal(h.edits.length,0)
  h.requests[0].resolve(reply);await flush()
  assert.equal(h.requests.length,2)
  assert.equal(h.requests[1].url,'/api/cancel-geometry-to-origin')
  assert.deepEqual(h.requests[1].body,{object:'A',revision:5,sequence:1,proof:'a'.repeat(64)})
  assert.equal(h.owner.value,null);assert.equal(h.edits.length,0)
 })
 test(`UI24 ${entry} cancelled READY plan uses exact own token and no edit`,async()=>{
  const h=harness(entry);assert.equal(launch(h,entry),true);await flush()
  h.requests[0].resolve(replyFor(h));await flush()
  assert.equal(h.owner.value.stage,'ready')
  const ready=h.exposed.geometryOriginPlan.value
  assert.equal(h.exposed.interruptGeometryOrigin(undefined,false),true)
  assert.deepEqual(h.requests[1].body,{object:'A',revision:5,sequence:1,proof:'a'.repeat(64)})
  assert.equal(h.requests[1].url,'/api/cancel-geometry-to-origin')
  assert.equal(await h.exposed.confirmGeometryOrigin({sequence:1,plan:ready}),false)
  assert.equal(h.edits.length,0)
 })
 test(`UI24 ${entry} foreign DOM portal at click cannot authorize dispatch even when removed before nextTick`,async()=>{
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
 test(`UI24 ${entry} actual foreign open-portal guard rejects before stealing focus or issuing preflight`,async()=>{
  const h=harness(entry),prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  try{
   Object.defineProperty(globalThis,'document',{configurable:true,value:{querySelector:q=>{
    assert.match(q,/role="dialog"/);return h.outsider
   }}})
   assert.equal(launch(h,entry),true);await flush()
   assert.equal(h.doc.activeElement,h.sourceFocus)
   assert.equal(h.requests.length,0);assert.equal(h.owner.value,null)
  }finally{
   if(prior)Object.defineProperty(globalThis,'document',prior)
   else delete globalThis.document
  }
 })
 test(`UI24 ${entry} stale/ref/feature/owner/focus ABA after close refuses before existing handler`,async()=>{
  for(const mutate of [
   h=>{const initial=h.selection.value;h.selection.value={selected:[],active:null};h.selection.value=initial},
   h=>{const initial=h.state.value;h.state.value={...initial,revision:6};h.state.value=initial},
   h=>{const initial=h.state.value;h.state.value={...initial,geometryOriginEnabled:false};h.state.value=initial},
   h=>{h.peer.value=true;h.peer.value=false},
   h=>{h.args.workspace.value='model';h.args.workspace.value='layout'},
   h=>{h.doc.activeElement=h.outsider;h.listeners.get('focusin')?.({target:h.outsider});h.doc.activeElement=h.sourceFocus},
   h=>{h.doc.activeElement=h.outsider},
   h=>{h.menubarValue.value='view';h.menubarValue.value=''},
   h=>{h.state.value.mesh.geometryOrigin.protectedDigest='d'.repeat(64)}
  ]){
   const h=harness(entry);assert.equal(launch(h,entry),true);mutate(h);await flush()
   assert.equal(h.requests.length,0,mutate.toString());assert.equal(h.edits.length,0);assert.equal(h.owner.value,null)
  }
  const h=harness(entry);h.doc.activeElement=h.outsider
  assert.equal(launch(h,entry),false);assert.equal(h.requests.length,0)
 })
}
