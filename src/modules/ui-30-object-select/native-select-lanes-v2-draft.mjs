// Isolated lane core; legacy draft API remains TEST-only. Formal App
// entry requires a separately branded scope+transport binding. No URLs,
// fetch, server adapter, broker or capability synthesized here.
import * as V1 from './native-select-ui.mjs'
import * as V2 from './native-select-ui-quads-v2-draft.mjs'
import {claimNativeQuadAppAuthority} from './native-select-quad-app-binding.mjs'
export const UI30_QUADS_PRODUCT_DEFAULT=false
export const UI30_LANE_LEGACY='legacy'
export const UI30_LANE_TETRA='tetra-v1'
export const UI30_LANE_QUADS='quads-v2'
const laneNames=[UI30_LANE_TETRA,UI30_LANE_QUADS]
const definitions=Object.freeze({
 [UI30_LANE_TETRA]:Object.freeze({leaf:V1,scopeRequest:'UI30_SELECT_SCOPE_REQUEST_V1',cancel:'UI30_SELECT_CANCEL_V1',cancelled:'UI30_SELECT_CANCELLED_V1'}),
 [UI30_LANE_QUADS]:Object.freeze({leaf:V2,scopeRequest:'UI30_SELECT_SCOPE_REQUEST_V2_QUADS',cancel:'UI30_SELECT_CANCEL_V2_QUADS',cancelled:'UI30_SELECT_CANCELLED_V2_QUADS'})
})
const validLane=x=>laneNames.includes(x),token=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const sessionId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER
const own=(x,k)=>Object.hasOwn(x,k)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const keys=(x,k)=>plain(x)&&Reflect.ownKeys(x).length===k.length&&k.every(y=>own(x,y))
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]))
const exact=(a,b)=>{
 if(Object.is(a,b))return true
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>exact(x,b[i]))
 return plain(a)&&plain(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>own(b,k)&&exact(a[k],b[k]))
}
// Own finite display DTOs copied now, including signed-zero and same-ref
// content. A transient host change must retire even if later restored.
function publicWitness(r,sourceOnly=false){
 try{
  let cells=0,bytes=0;const seen=new WeakSet()
  function visit(x,depth){
   if(++cells>500000||depth>32)throw Error('witness budget')
   if(x===null||typeof x==='boolean')return x
   if(typeof x==='number'&&Number.isFinite(x))return x
   if(typeof x==='string'){bytes+=x.length*4;if(bytes>8*1024*1024)throw Error('witness bytes');return x}
   if(!x||typeof x!=='object'||seen.has(x))throw Error('display witness')
   seen.add(x);const d=Object.getOwnPropertyDescriptors(x),names=Reflect.ownKeys(d);let out
   if(Array.isArray(x)){if(names.length!==x.length+1)throw Error('display array');out=[]
    for(let i=0;i<x.length;i++){if(!d[i]?.enumerable||!own(d[i],'value'))throw Error('display array item');out.push(visit(d[i].value,depth+1))}
   }else{
    if(!plain(x))throw Error('display object');out=Object.create(null)
    for(const k of names){if(typeof k!=='string'||['__proto__','constructor','prototype'].includes(k)||!d[k].enumerable||!own(d[k],'value'))throw Error('display key');out[k]=visit(d[k].value,depth+1)}
   }
   seen.delete(x);return Object.freeze(out)
  }
  const s=r.state
  const src={mesh:r.mesh,objects:s.objects,context:s.context,archived:s.objectSelection,layout:r.layout,timeline:s.timeline}
  return visit(sourceOnly?src:{...src,selection:r.selection,rendered:r.renderedIds,selectable:r.selectableIds},0)
 }catch{return null}
}
const blocked=['busy','preview','framePending','sceneCamera','local','readOnly','numericTransform','gesture','peerPending','modal','search','importing','closing']
const authorityKeys=['session','revision','entry','mainGeneration']
// Capabilities are held directly under authenticated lane identity. The
// transport is a dependency injection seam, never a route adapter. Two
// explicit distinct lane transport slots are required for test activation.
function createNativeSelectLaneCore({authorized=false,allowedLanes=laneNames,readHost,subscribe,authNow,transportByLane,
 selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,notify=()=>{}}={}){
 if(![readHost,subscribe,authNow,closeOwnedMenu,notify].every(x=>typeof x==='function')||!selectionRef||!anchorRef||!editSelectionRef)
  throw Error('detached UI30 lane draft dependencies')
 const testGate=authorized===true&&transportByLane?.[UI30_LANE_TETRA]!==transportByLane?.[UI30_LANE_QUADS]&&laneNames.every(l=>['scope','select','cancel'].every(k=>typeof transportByLane?.[l]?.[k]==='function'))
 const slots=new Map(laneNames.map(l=>[l,{session:null,sessionAuth:null,capability:null,capabilityAuth:null}]))
 let mode=UI30_LANE_LEGACY,generation=0,flight=null,readyWatch=null,disposed=false,menuOwner=null,invalidating=false,deferredRetirement=null
 const controllers=new Map(),launched=new WeakMap(),retired=new WeakSet()
 const tell=x=>{try{notify(x)}catch{}}
 function host(){try{return readHost()}catch{return null}}
 function authority(){try{const a=authNow();return token(a)?a:null}catch{return null}}
 function currentCap(l){
  const s=slots.get(l);return !disposed&&!deferredRetirement&&mode===l&&s?.capabilityAuth===authority()?s.capability:null
 }
 function laneRead(l){
  const r=host()
  return {...r,activated:testGate&&!disposed&&mode===l,capability:currentCap(l)}
 }
 function stopFlight(){
  const f=flight;flight=null
  if(f){f.retired=true;f.abort.abort();f.stop?.()}
 }
 function stopReady(){
  const w=readyWatch;readyWatch=null
  if(w){w.retired=true;w.stop?.()}
 }
 // Match the existing App's persistent scope retirement watcher, plus
 // authentication and same-reference original public-source data. Exclude
 // local selection and completed-render/focus epochs: those are per-request
 // proofs and must remain usable for continuous native selection.
 function readySource(l){
  const r=host(),auth=authority()
  if(!r||!token(auth)||!r.state||!epoch(r.documentEpoch)||!epoch(r.state.revision))return null
  const witness=publicWitness(r,true);if(!witness)return null
  return {l,auth,state:r.state,mesh:r.mesh,layout:r.layout,revision:r.state.revision,scene:r.state.scene,version:r.state.version,buildHash:r.state.buildHash,
   documentEpoch:r.documentEpoch,workspace:r.workspace,display:r.display,online:r.online,preview:r.preview,sceneCamera:r.sceneCamera,local:r.local,witness}
 }
 function sameReady(a,b){
  return !!a&&!!b&&['l','auth','state','mesh','layout','revision','scene','version','buildHash','documentEpoch','workspace','display','online','preview','sceneCamera','local'].every(k=>a[k]===b[k])&&exact(a.witness,b.witness)
 }
 function watchReady(l,cap){
  const source=readySource(l);if(!source)return false
  const w={l,cap,source,retired:false,stop:null};readyWatch=w
  try{
   const un=subscribe(()=>{
    if(readyWatch!==w||w.retired||invalidating)return
    if(mode!==l||currentCap(l)!==cap||!sameReady(w.source,readySource(l)))invalidate()
   })
   if(typeof un!=='function')throw Error('idle scope observer missing')
   w.stop=un
   if(readyWatch!==w){un();w.stop=null;return false}
   if(!sameReady(source,readySource(l))){stopReady();return false}
   return true
  }catch{if(readyWatch===w)stopReady();return false}
 }
 function invalidate({forgetSession=false,afterDispose=false}={}){
  if(invalidating)return false
  invalidating=true
  try{
   // Cancel while the old owner and old lane authority still exist.
   // A synchronous local commit holds its owner until all three refs are
   // published. A reentrant reactive watcher cannot switch lanes mid-write.
   // Latch loss of authority BEFORE returning: auth may ABA while publishing
   // and must never resurrect a capability or session. Do not cancel the
   // committing request, tear down the owner, switch lanes, or interrupt its
   // three synchronous ref writes. The terminal owner notification drains
   // this sticky retirement only after the commit owner is clear.
   const current=controllers.get(mode)
   const lostAuth=[...slots.values()].some(s=>s.sessionAuth!==null&&s.sessionAuth!==authority())
   if(current?.pending&&current.cancel()===false&&current.pending){
    deferredRetirement={lane:mode,forgetSession:forgetSession||lostAuth||deferredRetirement?.forgetSession===true,
      afterDispose:afterDispose||deferredRetirement?.afterDispose===true}
    for(const s of slots.values()){s.capability=null;s.capabilityAuth=null}
    return false
   }
   const deferred=deferredRetirement;deferredRetirement=null
   stopReady();stopFlight();menuOwner=null
   if(current?.pending)current.cancel()
   for(const s of slots.values()){
    s.capability=null;s.capabilityAuth=null
    if(forgetSession||lostAuth||deferred?.forgetSession===true||s.sessionAuth!==authority()){s.session=null;s.sessionAuth=null}
   }
   if(generation===Number.MAX_SAFE_INTEGER-1){disposed=true;return false}
   generation++
   if(afterDispose||deferred?.afterDispose===true){
    disposed=true;for(const controller of controllers.values())controller.dispose()
   }
   return true
  }finally{invalidating=false}
 }
 function setLane(next){
  if(disposed||deferredRetirement||invalidating||!testGate||next!==UI30_LANE_LEGACY&&(!validLane(next)||!allowedLanes.includes(next)))return false
  if(next===mode)return true
  const r=host()
  if(next!==UI30_LANE_LEGACY&&(!r||r.display!=='object'||r.busy!==false||r.closing!==false))return false
  if(!invalidate()||disposed)return false
  mode=next;return true
 }
 function scopeStart(l){
  const r=host(),auth=authority(),slot=slots.get(l)
  if(!r||!token(auth)||!slot||r.display!=='object'||r.tool!=='select'||r.workspace!=='layout'||r.online!==true||
   blocked.some(k=>r[k]!==false)||!r.state||r.state.version!=='5.3.1'||r.state.buildHash!=='6dba84d904e6'||
   !epoch(r.state.revision)||!['documentEpoch','selectionEpoch','renderEpoch','focusEpoch'].every(k=>epoch(r[k])))return null
  if(slot.sessionAuth!==auth){slot.session=null;slot.sessionAuth=null}
  const witness=publicWitness(r);if(!witness)return null
  return {witness,auth,state:r.state,mesh:r.mesh,selection:r.selection,host:r.host,canvas:r.canvas,layout:r.layout,rev:r.state.revision,scene:r.state.scene,
   values:[r.workspace,r.display,r.tool,r.online,r.camera,r.projection,r.documentEpoch,r.selectionEpoch,r.renderEpoch,r.focusEpoch,...blocked.map(k=>r[k])],
   session:slot.session,generation,l}
 }
 function unchanged(start){
  const b=scopeStart(start.l)
  return !disposed&&mode===start.l&&generation===start.generation&&!!b&&
   ['auth','state','mesh','selection','host','canvas','layout','rev','scene','session','generation','l'].every(k=>b[k]===start[k])&&same(b.values,start.values)&&exact(b.witness,start.witness)
 }
 async function revalidate(){
  if(!testGate||disposed||deferredRetirement||invalidating||!validLane(mode)||flight)return null
  const l=mode,slot=slots.get(l),def=definitions[l]
  // Retire even on a revalidate attempt: old proof/ticket cannot survive a
  // rejected or stale new handshake.
  const controller=controllers.get(l)
  if(controller.pending&&controller.cancel()===false&&controller.pending)return null
  stopReady();menuOwner=null;slot.capability=null;slot.capabilityAuth=null
  const start=scopeStart(l);if(!start)return null
  const f={abort:new AbortController(),retired:false,stop:null,start};flight=f
  try{
   const un=subscribe(()=>{if(flight===f&&!unchanged(start)){f.retired=true;f.abort.abort()}})
   if(typeof un!=='function')throw Error('scope observation missing');f.stop=un
   if(flight!==f){f.stop();f.stop=null;return null}
   if(f.retired||!unchanged(start))return null
   const raw=await transportByLane[l].scope(Object.freeze({schema:def.scopeRequest,session:start.session}),Object.freeze({lane:l,auth:start.auth,signal:f.abort.signal}))
   if(flight!==f||f.retired||f.abort.signal.aborted||!unchanged(start))return null
   const cap=def.leaf.parseNativeSelectCapability(raw)
   if(!cap||cap.revision!==start.rev||cap.scene!==start.scene||start.session!==null&&cap.session!==start.session)return null
   // Reject a server erroneously returning the other lane's authenticated
   // session, even if it labels its public DTO with the current lane schema.
   const other=slots.get(l===UI30_LANE_TETRA?UI30_LANE_QUADS:UI30_LANE_TETRA)
   if(other.sessionAuth===start.auth&&other.session===cap.session)return null
   slot.session=cap.session;slot.sessionAuth=start.auth;slot.capability=cap;slot.capabilityAuth=start.auth
   if(!watchReady(l,cap)){slot.capability=null;slot.capabilityAuth=null;return null}
   return cap
  }catch{return null}
  finally{if(flight===f){flight=null;f.stop?.()}}
 }
 async function select(l,req){
  const cap=currentCap(l),auth=authority(),def=definitions[l],s=slots.get(l)
  if(!cap||!token(auth)||!sessionId(cap.session)||!req||req.schema!==def.leaf.UI30_REQUEST||launched.has(req)||retired.has(req)||
   !epoch(req.sequence)||req.sequence<1||s.session!==cap.session||s.sessionAuth!==auth||!authorityKeys.every(k=>req[k]===cap[k]))throw Error('separate lane authority unavailable')
  const owner=Object.freeze({lane:l,auth,session:req.session,sequence:req.sequence,generation})
  launched.set(req,owner)
  // Actual controller owns stale reply rejection and one-use publication.
  // This adapter never switches endpoints or selection algorithm.
  return transportByLane[l].select(req,owner)
 }
 async function cancel(l,req){
  const owner=launched.get(req)
  if(!owner||owner.lane!==l||retired.has(req))return false
  retired.add(req);launched.delete(req)
  const def=definitions[l]
  try{
   const reply=await transportByLane[l].cancel(Object.freeze({schema:def.cancel,session:owner.session,sequence:owner.sequence}),owner)
   return keys(reply,['schema','session','sequence','cancelled'])&&reply.schema===def.cancelled&&
    reply.session===owner.session&&reply.sequence===owner.sequence&&reply.cancelled===true
  }catch{return false}
 }
 for(const l of laneNames){
  const def=definitions[l]
  controllers.set(l,def.leaf.createNativeObjectSelectionController({
   read:()=>laneRead(l),subscribe,transport:req=>select(l,req),cancelRequest:req=>cancel(l,req),
   selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,notify:x=>{
    // Controller clears the owner immediately before notifying. Drain any
    // sticky deferred retirement before exposing terminal status to callbacks.
    if(deferredRetirement?.lane===l&&mode===l&&!controllers.get(l)?.pending)invalidate()
    if(mode===l&&!disposed){menuOwner=null;tell({...x,lane:l})}
   }
  }))
 }
 function keyboardRoute(e){
  if(disposed||!testGate||!validLane(mode)||host()?.display!=='object')return false
  // Exactly the active native controller. Its 'ignore' and 'native'
  // consume recognized strokes; explicit native unavailability is not a
  // legacy fallback. Existing App handles legacy/unrelated/Edit actions.
  return controllers.get(mode).handleKey(e).route!=='legacy'
 }
 function keyboard(e){
  if(disposed||!testGate||!validLane(mode)||host()?.display!=='object')return {route:'legacy',done:null}
  return controllers.get(mode).handleKey(e)
 }
 function rows(trigger=null,menu=null){
  if(disposed||!testGate||!validLane(mode)||host()?.display!=='object')return []
  return controllers.get(mode).rows(trigger,menu)
 }
 function openMenu(trigger,menu){
  if(disposed||deferredRetirement||!testGate||!validLane(mode)||menuOwner)return null
  const l=mode,controller=controllers.get(l),ticket=controller.openMenu(trigger,menu)
  if(!ticket)return null
  const handle=Object.freeze({});menuOwner={l,ticket,handle,generation}
  return handle
 }
 async function selectMenu(handle,row,event){
  const m=menuOwner
  if(!m||m.handle!==handle||m.l!==mode||m.generation!==generation)return false
  menuOwner=null
  return controllers.get(m.l).selectMenu(m.ticket,row,event)
 }
 function closeMenu(){menuOwner=null;return validLane(mode)&&controllers.get(mode).cancel()}
 function revoke({forgetSession=false}={}){return invalidate({forgetSession})}
 function dispose(){if(disposed)return;invalidate({forgetSession:true,afterDispose:true})}
 return Object.freeze({setLane,revalidate,revoke,dispose,keyboardRoute,keyboard,rows,openMenu,selectMenu,closeMenu,
  get lane(){return mode},get capability(){return validLane(mode)?currentCap(mode):null},
  get pending(){return !!flight||validLane(mode)&&controllers.get(mode).pending===true},
  get testOnlyAuthorized(){return testGate}})
}

// Preserve the detached test-only API unchanged. A formal App lane uses
// the separately branded scope+transport authority, never a test flag.
export function createNativeSelectLaneDraft({testOnlyAuthorized=false,mockByLane,...deps}={}){
 return createNativeSelectLaneCore({...deps,authorized:testOnlyAuthorized===true,transportByLane:mockByLane,allowedLanes:laneNames})
}
export function createVerifiedNativeQuadAppLane({binding,bindingNow,...deps}={}){
 if(typeof bindingNow!=='function'||bindingNow()!==binding)return null
 const proof=claimNativeQuadAppAuthority(binding)
 if(!proof)return null
 const denied=()=>{throw Error('tetra belongs to separate existing App lane')}
 // First request is the already supplied authenticated scope. Subsequent
 // scope refresh is possible only through the injected distinct transport.
 let initial=true
 function current(owner){return bindingNow()===binding&&deps.authNow()===proof.auth&&owner?.lane===UI30_LANE_QUADS&&owner.auth===proof.auth}
 const transport=Object.freeze({
  scope:(req,owner)=>{
   if(!current(owner)||req?.schema!=='UI30_SELECT_SCOPE_REQUEST_V2_QUADS')throw Error('quad binding retired')
   if(initial){initial=false;if(req.session!==null)throw Error('quad first scope must start fresh');return proof.scope}
   return proof.transport.scope(req,owner)
  },
  select:(req,owner)=>{if(!current(owner))throw Error('quad binding retired');return proof.transport.select(req,owner)},
  // Retired exact owner must remain cancellable through captured old
  // transport even if current binding/auth changed; no new authority.
  cancel:(req,owner)=>{
   if(owner?.lane!==UI30_LANE_QUADS||owner.auth!==proof.auth)return false
   return proof.transport.cancel(req,owner)
  }
 })
 return createNativeSelectLaneCore({...deps,authorized:true,allowedLanes:[UI30_LANE_QUADS],
   transportByLane:{[UI30_LANE_TETRA]:Object.freeze({scope:denied,select:denied,cancel:denied}),[UI30_LANE_QUADS]:transport}})
}
