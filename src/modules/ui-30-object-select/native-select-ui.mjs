// UI30 isolated native Object Select frontend leaf. No App import, edit,
// state refresh, storage or direct HTTP; dedicated DI transport only.
// No production activation until independently qualified server capability.
export const UI30_REQUEST='UI30_SELECT_REQUEST_V1', UI30_RESULT='UI30_SELECT_RESULT_V1', UI30_SCOPE='UI30_SELECT_SCOPE_V1'
export const UI30_FEATURE_DEFAULT=false
export const nativeSelectRows=Object.freeze([
 Object.freeze({action:'SELECT',english:'All',label:'全选',shortcut:'A'}),
 Object.freeze({action:'DESELECT',english:'None',label:'取消选择',shortcut:'Alt+A'}),
 Object.freeze({action:'INVERT',english:'Invert',label:'反选',shortcut:'Ctrl+I'})
])
const action=a=>nativeSelectRows.some(r=>r.action===a)
const own=(x,k)=>Object.hasOwn(x,k)
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const keys=(x,k)=>obj(x)&&Reflect.ownKeys(x).length===k.length&&k.every(y=>own(x,y))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Object.keys(a).length===n&&Array.from({length:n},(_,i)=>own(a,i)).every(Boolean)
const textEncoder=new TextEncoder()
const safeId=v=>typeof v==='string'&&v.length>0&&textEncoder.encode(v).length<=63&&!/[\x00-\x1f\x7f\uD800-\uDFFF]/u.test(v)&&!['__proto__','prototype','constructor'].includes(v)
const token=v=>typeof v==='string'&&/^[0-9a-f]{32}$/.test(v)
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const epoch=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER
const ids=a=>Array.isArray(a)&&a.length<=24&&dense(a,a.length)&&a.every(safeId)&&new Set(a).size===a.length
const sameSet=(a,b)=>ids(a)&&ids(b)&&a.length===b.length&&a.every(v=>b.includes(v))
const sorted=a=>[...a].sort()
const ordered=(a,b)=>ids(a)&&ids(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const canonical=a=>ids(a)&&ordered(a,sorted(a))
const member=(v,d)=>v===null||safeId(v)&&d.includes(v)
const exactSelection=(s,d)=>keys(s,['selected','active'])&&ids(s.selected)&&s.selected.every(v=>d.includes(v))&&member(s.active,d)
const exact=(a,b)=>{
 if(Object.is(a,b))return true
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,a.length)&&a.every((v,i)=>exact(v,b[i]))
 return obj(a)&&obj(b)&&Reflect.ownKeys(a).length===Reflect.ownKeys(b).length&&Object.keys(a).every(k=>own(b,k)&&exact(a[k],b[k]))
}
// Own finite JSON data only. Preserve signed zero and immutable nested
// content, so shallow-ref in-place drift cannot reuse an issued scope.
function copyData(value,{nodes=500000,bytes=8*1024*1024}={}){
 let n=0,b=0;const seen=new WeakSet()
 function visit(v,depth){
  if(++n>nodes||depth>32)throw Error('budget')
  if(v===null||typeof v==='boolean')return v
  if(typeof v==='string'){b+=textEncoder.encode(v).length;if(b>bytes)throw Error('budget');return v}
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('number');return v}
  if(typeof v!=='object'||seen.has(v))throw Error('not json')
  seen.add(v);let out
  const descriptors=Object.getOwnPropertyDescriptors(v)
  if(Array.isArray(v)){
   if(!dense(v,v.length)||Reflect.ownKeys(descriptors).length!==v.length+1)throw Error('array')
   out=Array.from({length:v.length},(_,i)=>{const d=descriptors[i];if(!d||!own(d,'value')||!d.enumerable)throw Error('getter');return visit(d.value,depth+1)})
  }else{
   if(!obj(v))throw Error('object')
   out=Object.create(null)
   for(const k of Reflect.ownKeys(descriptors)){
    const d=descriptors[k]
    if(typeof k!=='string'||['__proto__','prototype','constructor'].includes(k)||!own(d,'value')||!d.enumerable)throw Error('key')
    b+=textEncoder.encode(k).length;if(b>bytes)throw Error('budget');out[k]=visit(d.value,depth+1)
   }
  }
  seen.delete(v);return Object.freeze(out)
 }
 try{return visit(value,0)}catch{return null}
}
const scopeKeys=['schema','enabled','runtime','buildHash','revision','entry','mainGeneration','session','scene','layer','workspace','domain']
export function parseNativeSelectCapability(raw){
 const c=copyData(raw,{nodes:1024,bytes:16384})
 return keys(c,scopeKeys)&&c.schema===UI30_SCOPE&&c.enabled===true&&exact(c.runtime,[5,3,1])&&c.buildHash==='6dba84d904e6'&&
  epoch(c.revision)&&uuid(c.entry)&&token(c.mainGeneration)&&token(c.session)&&safeId(c.scene)&&safeId(c.layer)&&
  c.workspace==='Layout'&&canonical(c.domain)&&c.domain.length>0?c:null
}
const clearFlags=['busy','preview','framePending','sceneCamera','local','readOnly','numericTransform','gesture','peerPending','modal','search','importing','closing']
const count=c=>dense(c,3)&&c.every(v=>Number.isSafeInteger(v)&&v>0&&v<=12000)&&c.reduce((a,b)=>a+b,0)<=12000
const iok=(i,n)=>Number.isSafeInteger(i)&&i>=0&&i<n
const f32=v=>typeof v==='number'&&Number.isFinite(v)&&Math.fround(v)===v
const v3=x=>dense(x,3)&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e8)
const nondegenerate=(p,t)=>{
 const a=p[t[0]],u=p[t[1]].map((v,i)=>v-a[i]),v=p[t[2]].map((q,i)=>q-a[i])
 return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]].some(v=>Number.isFinite(v)&&v!==0)
}
function geometry(g,c){
 return obj(g)&&count(c)&&dense(g.vertices,c[0])&&g.vertices.every(v3)&&dense(g.edges,c[1])&&g.edges.every(e=>dense(e,2)&&e.every(i=>iok(i,c[0]))&&e[0]!==e[1])&&
  dense(g.faces,c[2])&&g.faces.every(f=>dense(f,3)&&f.every(i=>iok(i,c[0]))&&new Set(f).size===3&&nondegenerate(g.vertices,f))&&
  dense(g.tri,c[2])&&g.tri.every((t,i)=>dense(t,4)&&t[3]===i&&exact(t.slice(0,3),g.faces[i]))&&
  keys(g.hidden,['v','e','f'])&&['v','e','f'].every(k=>dense(g.hidden[k],0))&&
  dense(g.matrix,16)&&g.matrix.every(f32)&&g.matrix.slice(12).every((v,i)=>v===[0,0,0,1][i])
}
const scopes=new WeakSet()
const roleSelector='[role="menu"],[role="dialog"],[role="alertdialog"]'
const markers={header:'[data-ui30-object-select-header]',trigger:'[data-ui30-object-select-trigger]',menu:'[data-ui30-object-select-menu]',row:'[data-ui30-object-select-action]'}
const connected=(x,doc)=>!!x&&x.isConnected===true&&x.ownerDocument===doc
const all=(doc,sel)=>Array.from(doc.querySelectorAll(sel))
const hasForeign=(doc,allowed=null)=>all(doc,roleSelector).some(x=>x!==allowed&&x.getAttribute('data-state')!=='closed')
function canvasOwner(r){
 const {host,canvas}=r??{},doc=canvas?.ownerDocument
 return !!doc&&!!doc.defaultView&&connected(host,doc)&&connected(canvas,doc)&&canvas.tagName==='CANVAS'&&host.contains(canvas)&&
  all(host,'canvas').length===1&&host.querySelector('canvas')===canvas&&typeof doc.hasFocus==='function'&&doc.hasFocus()===true?doc:null
}
// Menu prospective scope excludes its exact own portal only. The controller
// authenticates that portal independently, never passing arbitrary caller DOM.
export function captureNativeSelectScope(r,{allowedPortal=null}={}){
 try{
  const doc=canvasOwner(r),c=parseNativeSelectCapability(r?.capability),s=r?.state,m=r?.mesh,sel=r?.selection
  if(doc&&allowedPortal&&allowedPortal.getAttribute('data-state')==='open'&&!menuOwner(r,doc.querySelector(markers.trigger),allowedPortal))return null
  if(!doc||hasForeign(doc,allowedPortal)||r.activated!==true||r.display!=='object'||r.tool!=='select'||r.online!==true||
    !clearFlags.every(k=>r[k]===false)||!c||!obj(s)||m!==s.mesh||s.revision!==c.revision||s.scene!==c.scene||
    s.version!=='5.3.1'||s.buildHash!==c.buildHash||s.sceneCamera!==null||r.workspace!=='layout'||r.layout?.name!==c.workspace||
    r.layout.screen!=='Layout'||!Array.isArray(s.layout)||s.layout.filter(x=>x?.name==='Layout').length!==1||
    r.layout!==s.layout.find(x=>x.name==='Layout')||!Array.isArray(r.layout.areas)||r.layout.areas.filter(x=>x?.kind==='VIEW_3D').length!==1||
    r.layout.view?.localCamera!==null||r.layout.view.shading!=='SOLID'||!['PERSP','ORTHO'].includes(r.layout.view.projection)||
    !Number.isSafeInteger(s.frame)||s.timeline?.frame!==s.frame||!f32(s.timeline?.subframe)||s.timeline.subframe<0||s.timeline.subframe>=1||
    !['documentEpoch','selectionEpoch','renderEpoch','focusEpoch'].every(k=>epoch(r[k]))||
    typeof r.camera!=='string'||!r.camera||!['persp','ortho'].includes(r.projection)||!Array.isArray(s.objects)||!dense(s.objects,c.domain.length)||
    !exactSelection(sel,c.domain)||!exactSelection(s.objectSelection,c.domain)||!sameSet(r.renderedIds,c.domain)||!sameSet(r.selectableIds,c.domain)||
    !obj(m)||!c.domain.includes(m.name)||m.editable!==true||m.objectHidden!==false||m.evaluated!==null||!dense(m.modifiers,0)||
    !dense(m.modifierInfo,0)||m.tooLarge===true||!Array.isArray(s.context)||!dense(s.context,c.domain.length-1)||
    (sel.active!==null&&sel.active!==m.name))return null
  const names=s.objects.map(o=>o?.name)
  if(!sameSet(names,c.domain)||s.objects.some(o=>!obj(o)||o.kind!=='MESH'||o.hidden!==false||o.viewportHidden!==false||
   o.viewportGloballyHidden!==false||o.selectableInView!==true||o.editable!==true||o.parent!==null||!count(o.count))||
   s.context.some(g=>!obj(g)||g.kind!=='MESH'||g.surfaceSource!=='ORIGINAL')||!sameSet([m,...s.context].map(g=>g?.name),c.domain))return null
  let budget=0
  for(const o of s.objects){const g=[m,...s.context].find(x=>x.name===o.name);if(!geometry(g,o.count))return null;budget+=o.count.reduce((a,b)=>a+b,0)}
  if(budget>12000)return null
  const bytes=copyData({capability:c,objects:s.objects,mesh:m,context:s.context,archived:s.objectSelection,layout:r.layout,timeline:s.timeline,
    selection:sel,renderedIds:r.renderedIds,selectableIds:r.selectableIds,camera:r.camera,projection:r.projection,frame:s.frame,
    documentEpoch:r.documentEpoch,selectionEpoch:r.selectionEpoch,renderEpoch:r.renderEpoch,focusEpoch:r.focusEpoch})
  if(!bytes)return null
  const scope=Object.freeze({state:s,mesh:m,selection:sel,host:r.host,canvas:r.canvas,doc,layout:r.layout,capabilityRef:r.capability,
    renderedRef:r.renderedIds,selectableRef:r.selectableIds,header:r.header??null,bytes})
  scopes.add(scope);return scope
 }catch{return null}
}
export function sameNativeSelectScope(a,b){
 return scopes.has(a)&&scopes.has(b)&&['state','mesh','selection','host','canvas','doc','layout','capabilityRef','renderedRef','selectableRef','header'].every(k=>a[k]===b[k])&&exact(a.bytes,b.bytes)
}
const requestKeys=['schema','revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action','selected','active','view']
const resultKeys=['schema','revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action','selected','active','nativeStatus','domain','readOnly','archiveWritten','nativeDispatch']
const issuedRequests=new WeakMap()
export function buildNativeSelectRequest(scope,which,seq){
 if(!scopes.has(scope)||!action(which)||!epoch(seq)||seq<1)return null
 const b=scope.bytes,c=b.capability
 const r=copyData({schema:UI30_REQUEST,revision:c.revision,entry:c.entry,mainGeneration:c.mainGeneration,session:c.session,sequence:seq,
  documentEpoch:b.documentEpoch,selectionEpoch:b.selectionEpoch,renderEpoch:b.renderEpoch,focusEpoch:b.focusEpoch,action:which,
  selected:[...b.selection.selected],active:b.selection.active,view:{workspace:'layout',mode:'OBJECT',rendered:[...b.renderedIds],selectable:[...b.selectableIds],
   local:false,sceneCamera:false,preview:false,tool:'select'}})
 if(!keys(r,requestKeys))return null;issuedRequests.set(r,scope);return r
}
// Validation-only expected set/status. Always return the actual server
// selected order, never use the formula as local selection authority.
export function normalizeNativeSelectResult(req,raw,scope){
 const issued=issuedRequests.get(req);issuedRequests.delete(req)
 if(issued!==scope||!scopes.has(scope))return null
 const r=copyData(raw,{nodes:1024,bytes:16384}),b=scope.bytes,c=b.capability
 if(!keys(r,resultKeys)||r.schema!==UI30_RESULT||!['revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action'].every(k=>Object.is(r[k],req[k]))||
  !exact(c.domain,r.domain)||!canonical(r.selected)||!r.selected.every(v=>r.domain.includes(v))||r.active!==req.active||
  r.readOnly!==true||r.archiveWritten!==false||r.nativeDispatch!==1||!['FINISHED','CANCELLED'].includes(r.nativeStatus)||
  !exact(req.selected,b.selection.selected)||req.active!==b.selection.active||req.revision!==c.revision||req.entry!==c.entry||req.mainGeneration!==c.mainGeneration||req.session!==c.session||
  !['documentEpoch','selectionEpoch','renderEpoch','focusEpoch'].every(k=>req[k]===b[k]))return null
 const expected=req.action==='SELECT'?r.domain:req.action==='DESELECT'?[]:r.domain.filter(v=>!req.selected.includes(v))
 if(!sameSet(r.selected,expected)||r.nativeStatus!==(sameSet(expected,req.selected)?'CANCELLED':'FINISHED'))return null
 return Object.freeze({selected:r.selected,active:r.active,noOp:r.nativeStatus==='CANCELLED'})
}
const eventAction=e=>{
 if(!e||e.metaKey||e.shiftKey)return null
 if(e.code==='KeyA'&&!e.ctrlKey)return e.altKey?'DESELECT':'SELECT'
 if(e.code==='KeyI'&&e.ctrlKey&&!e.altKey)return 'INVERT'
 return null
}
function menuOwner(r,trigger,menu){
 const doc=canvasOwner(r)
 const header=r.header
 if(!doc||!connected(header,doc)||header.getAttribute('role')!=='menubar'||!header.contains(trigger)||all(doc,markers.header).length!==1||all(doc,markers.header)[0]!==header||
  !connected(trigger,doc)||!connected(menu,doc)||all(doc,markers.trigger).length!==1||all(doc,markers.trigger)[0]!==trigger||
  all(doc,markers.menu).length!==1||all(doc,markers.menu)[0]!==menu||menu.getAttribute('role')!=='menu'||menu.getAttribute('data-state')!=='open'||
  menu.getAttribute('data-reka-menubar-content')===null||trigger.getAttribute('role')!=='menuitem'||trigger.getAttribute('aria-haspopup')!=='menu'||
  trigger.getAttribute('data-state')!=='open'||trigger.getAttribute('data-disabled')!==null||
  !menu.id||!trigger.id||doc.getElementById(menu.id)!==menu||doc.getElementById(trigger.id)!==trigger||
  all(doc,'[id]').filter(x=>x.id===menu.id).length!==1||all(doc,'[id]').filter(x=>x.id===trigger.id).length!==1||
  trigger.getAttribute('aria-controls')!==menu.id||trigger.getAttribute('aria-expanded')!=='true'||
  menu.getAttribute('aria-labelledby')!==trigger.id||hasForeign(doc,menu))return null
 const rows=all(menu,markers.row)
 if(rows.length!==3||!nativeSelectRows.every((v,i)=>rows[i].getAttribute('data-ui30-object-select-action')===v.action&&rows[i].getAttribute('role')==='menuitem'))return null
 return {doc,header,trigger,menu,rows,menuId:menu.id,triggerId:trigger.id}
}
function ownsMenu(old,r){
 const fresh=menuOwner(r,old.trigger,old.menu)
 return !!fresh&&fresh.header===old.header&&fresh.menuId===old.menuId&&fresh.triggerId===old.triggerId&&fresh.rows.every((row,i)=>row===old.rows[i])
}
function menuFocus(o){return o.doc.activeElement===o.trigger||o.rows.includes(o.doc.activeElement)||o.doc.activeElement===o.menu}
function portalRole(x){return x?.nodeType===1&&['menu','dialog','alertdialog'].includes(x.getAttribute?.('role'))}
function foreignMutation(records,owner){
 const menu=owner.menu?.menu??null
 const owned=x=>!!menu&&(x===menu||menu.contains?.(x))
 for(const rec of records){
  if(rec.type==='attributes'){
   const x=rec.target,k=rec.attributeName
   if(owned(x)){if(k==='data-state'&&owner.phase==='handoff'&&x===menu&&x.getAttribute(k)==='closed')continue
    if(['id','role','data-ui30-object-select-menu','data-ui30-object-select-action','aria-labelledby','data-reka-menubar-content','aria-disabled','data-disabled'].includes(k))return true
    if(owner.phase==='pending'&&x===menu)return true
   }else if(x===owner.menu?.trigger||x===owner.menu?.header){if(['id','role','data-ui30-object-select-trigger','data-ui30-object-select-header','aria-haspopup','aria-disabled','data-disabled'].includes(k))return true}
   else if(portalRole(x)||['menu','dialog','alertdialog'].includes(rec.oldValue)||k==='data-state'&&rec.oldValue==='open')return true
  }else if(rec.type==='childList'){
   for(const x of [...rec.addedNodes,...rec.removedNodes]){
    if(x?.nodeType!==1)continue
    // A transient canvas/host replacement is terminal even when the same
    // reference is reattached before the asynchronous result.
    const {host,canvas}=owner.scope
    if(x===host||x===canvas||x.contains?.(host)||x.contains?.(canvas)||
      (rec.target===host||host.contains(rec.target))&&(x.tagName==='CANVAS'||!!x.querySelector?.('canvas')))return true
    // Inspect even detached/mutated nodes; oldValue handling above
    // catches a transient role/state which disappeared in same turn.
    const candidates=[...(portalRole(x)?[x]:[]),...all(x,roleSelector)]
    if(candidates.some(q=>!owned(q)||owner.phase==='pending'))return true
    if(owner.menu&&(x===owner.menu.header||x.contains?.(owner.menu.header)||x===owner.menu.trigger||x.contains?.(owner.menu.trigger)))return true
    if(owner.phase==='menu'&&(x===menu||x.contains?.(menu)||owned(x)))return true
   }
  }
 }
 return false
}
// subscribe MUST deliver synchronous (flush:'sync') changes including
// in-place watched data/epoch changes. No listener/observer => fail closed.
// Only these three actual Vue refs may be written. The transport receives
// the frozen dedicated read-only request and returns the public DTO.
export function createNativeObjectSelectionController({read,subscribe,transport,selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,cancelRequest,notify=()=>{},initialSequence=0}={}){
 if(typeof read!=='function'||typeof subscribe!=='function'||typeof transport!=='function'||!selectionRef||!anchorRef||!editSelectionRef||new Set([selectionRef,anchorRef,editSelectionRef]).size!==3||!epoch(initialSequence))throw Error('missing exact UI30 adapter')
 let owner=null,sequence=initialSequence,destroyed=false
 const tell=(s)=>{try{notify(s)}catch{}}
 const clear=(o)=>{if(owner!==o)return;owner=null;o.retired=true;try{o.cleanup?.()}catch{}}
 const fail=(o,reason)=>{
  if(owner!==o)return false
  const req=o.request;clear(o)
  // Cancel only the exact retired attempted request, never another owner.
  if(req&&typeof cancelRequest==='function'){try{void Promise.resolve(cancelRequest(req,reason)).catch(()=>{})}catch{}}
  tell({kind:'refused',reason});return false
 }
 function activeScope(o,portal=null){
  if(!o||owner!==o||o.retired||destroyed)return false
  try{
   if(o.observer&&foreignMutation(o.observer.takeRecords(),o))return fail(o,'foreign-portal')
   const r=read(),fresh=captureNativeSelectScope(r,{allowedPortal:portal})
   if(!sameNativeSelectScope(o.scope,fresh)||selectionRef.value!==o.scope.selection)return fail(o,'scope-changed')
   return true
  }catch{return fail(o,'scope-changed')}
 }
 function watchOwner(o){
  const {doc,canvas}=o.scope,win=doc.defaultView
  if(typeof win?.MutationObserver!=='function'||typeof doc.addEventListener!=='function'||typeof win.addEventListener!=='function')return false
  const events=[];let unsub=null
  const listen=(t,k,f)=>{t.addEventListener(k,f,true);events.push([t,k,f])}
  try{
   o.observer=new win.MutationObserver(recs=>{if(owner===o&&o.phase!=='publishing'){try{if(foreignMutation(recs,o))fail(o,'foreign-portal')}catch{fail(o,'dom-observation-error')}}})
   o.observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,
    attributeFilter:['role','data-state','id','aria-labelledby','aria-controls','aria-expanded','aria-haspopup','aria-disabled','data-disabled','data-reka-menubar-content','data-ui30-object-select-menu','data-ui30-object-select-header','data-ui30-object-select-trigger','data-ui30-object-select-action']})
   listen(doc,'focusin',e=>{
    if(owner!==o||o.phase==='publishing')return
    if(o.phase==='menu'&&o.menu&&menuFocus(o.menu))return
    if(o.phase==='handoff'&&(e.target===canvas||e.target===o.chosenRow))return
    if(o.phase==='pending'&&e.target===canvas)return
    fail(o,'focus-changed')
   })
   listen(doc,'pointerdown',e=>{if(owner===o&&o.phase!=='publishing'&&!(o.phase==='menu'&&o.menu?.menu.contains(e.target)))fail(o,'pointer-changed')})
   listen(doc,'keydown',e=>{if(owner===o&&e.code==='Escape')fail(o,'escape')})
   for(const k of ['blur','resize','scroll','pagehide'])listen(win,k,()=>{if(owner===o&&o.phase!=='publishing')fail(o,'window-changed')})
   o.cleanup=()=>{o.observer.disconnect();for(const [t,k,f]of events)t.removeEventListener(k,f,true);if(typeof unsub==='function')unsub()}
   unsub=subscribe(()=>{if(owner===o&&o.phase!=='publishing')activeScope(o,o.phase==='menu'||o.phase==='handoff'?o.menu?.menu:null)})
   if(typeof unsub!=='function')throw Error('subscribe disposer')
   if(owner!==o){unsub();return false}
   return true
  }catch{
   o.observer?.disconnect();for(const [t,k,f]of events)t.removeEventListener(k,f,true);if(typeof unsub==='function')unsub();return false
  }
 }
 function claim(scope,phase,menu=null){
  if(owner||destroyed||!scope)return null
  const o={scope,phase,menu,retired:false,request:null}
  owner=o;if(!watchOwner(o)){clear(o);return null}return o
 }
 async function dispatch(o,which){
  if(owner!==o||o.request||!action(which)||!activeScope(o,null)||o.scope.doc.activeElement!==o.scope.canvas)return fail(o,'canvas-not-focused')
  if(sequence>=Number.MAX_SAFE_INTEGER-1)return fail(o,'sequence-exhausted')
  o.phase='pending';const req=buildNativeSelectRequest(o.scope,which,++sequence)
  if(!req)return fail(o,'request-invalid');o.request=req
  try{
   // One asynchronous dispatch only, no retry. No state/archive fallback.
   const reply=await transport(req)
   if(owner!==o||!activeScope(o,null)||o.scope.doc.activeElement!==o.scope.canvas)return fail(o,'stale-reply')
   const result=normalizeNativeSelectResult(req,reply,o.scope)
   if(!result||!activeScope(o,null)||selectionRef.value!==o.scope.selection)return fail(o,'invalid-receipt')
   if(result.noOp){clear(o);tell({kind:'unchanged',action:which,nativeStatus:'CANCELLED'});return true}
   // Synchronous local-only publication. Hold owner during three writes.
   o.phase='publishing';selectionRef.value={selected:[...result.selected],active:result.active};anchorRef.value=null;editSelectionRef.value=[]
   clear(o);tell({kind:'selected',action:which,nativeStatus:'FINISHED',selected:[...result.selected],active:result.active});return true
  }catch{return fail(o,'transport-or-publication-failed')}
 }
 function handleKey(e){
  let r;try{r=read()}catch{return {route:'ignore',done:null}}
  const which=eventAction(e)
  if(destroyed||r?.activated!==true||r?.display!=='object'||!which)return {route:'legacy',done:null}
  const doc=canvasOwner(r)
  if(e?.defaultPrevented||e?.isComposing||e?.keyCode===229||!doc||e.target!==r.canvas||doc.activeElement!==r.canvas||hasForeign(doc))
   return {route:'ignore',done:null}
  e.preventDefault()
  if(e.repeat||owner)return {route:'native',done:null}
  const o=claim(captureNativeSelectScope(r),'pending')
  if(!o)tell({kind:'refused',reason:'native-scope-unavailable'})
  return {route:'native',done:o?dispatch(o,which):null}
 }
 function openMenu(trigger,menu){
  if(owner||destroyed)return null
  let r,m;try{r=read();m=menuOwner(r,trigger,menu)}catch{return null}
  if(!m||!menuFocus(m))return null
  const o=claim(captureNativeSelectScope(r,{allowedPortal:menu}),'menu',m)
  if(!o)return null
  const ticket=Object.freeze({});o.ticket=ticket;return ticket
 }
 async function selectMenu(ticket,row,event){
  const o=owner
  if(!o||o.phase!=='menu'||o.ticket!==ticket)return false
  // Reka MenuItem.handleSelect emits an undispatched CustomEvent:
  // menu.itemSelect has target=null. The host provides that bound item's
  // actual DOM ref; never derive a row from text or the custom event target.
  try{if(!event||event.type!=='menu.itemSelect'||event.cancelable!==true||event.defaultPrevented||
     (event.target!==null&&event.target!==row)||typeof event.preventDefault!=='function'||!ownsMenu(o.menu,read())||!activeScope(o,o.menu.menu))return fail(o,'menu-owner')}
  catch{return fail(o,'menu-owner')}
  if(o.menu.doc.activeElement!==row||!o.menu.rows.includes(row)||row.getAttribute('data-disabled')!==null||row.getAttribute('aria-disabled')==='true')return fail(o,'menu-row')
  const which=row.getAttribute('data-ui30-object-select-action')
  if(!action(which)||typeof closeOwnedMenu!=='function')return fail(o,'menu-action')
  // Prevent Reka generic nextTick auto-close, then close only owned menu.
  try{event.preventDefault()}catch{return fail(o,'menu-auto-close-not-owned')}
  if(event.defaultPrevented!==true)return fail(o,'menu-auto-close-not-owned')
  o.chosenRow=row;o.phase='handoff'
  try{
   // Adapter MUST prevent generic auto-focus and resolve only after
   // exact owned menu closed and exact main canvas focused.
   await closeOwnedMenu({trigger:o.menu.trigger,menu:o.menu.menu,row,canvas:o.scope.canvas})
   if(owner!==o||!activeScope(o,null)||o.scope.doc.activeElement!==o.scope.canvas||
      o.menu.menu.isConnected===true&&o.menu.menu.getAttribute('data-state')!=='closed')return fail(o,'menu-close-focus')
   return dispatch(o,which)
  }catch{return fail(o,'menu-close-error')}
 }
 function rows(trigger=null,menu=null){
  let r;try{r=read()}catch{return []}if(r?.activated!==true||r.display!=='object')return []
  const m=trigger&&menu?menuOwner(r,trigger,menu):null
  const enabled=(!owner||owner.phase==='menu'&&owner.menu?.menu===menu)&&(!menu||!!m)&&!!captureNativeSelectScope(r,{allowedPortal:m?.menu??null})
  return nativeSelectRows.map(row=>({...row,enabled}))
 }
 return Object.freeze({handleKey,openMenu,selectMenu,rows,cancel:()=>owner&&owner.phase!=='publishing'?fail(owner,'cancelled'):false,
  dispose:()=>{destroyed=true;if(owner&&owner.phase!=='publishing')fail(owner,'disposed')},get pending(){return owner!==null}})
}
