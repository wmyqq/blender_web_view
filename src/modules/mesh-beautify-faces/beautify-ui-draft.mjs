// Prospective disconnected UI leaf. No actual adapter, request transport,
// product entry enablement or geometry computation. Native backend contract
// must be independently frozen/certified before any integration.
export const beautifyDraftIdentity=Object.freeze({op:'beautify_faces',faceKind:'BEAUTIFY_FILL',searchId:'beautify-faces',label:'优化填充',english:'Beautify Faces',angle:'DEFAULT_180',angleDegrees:180,route:false,
 preflight:'/api/preflight-beautify-faces',cancel:'/api/cancel-beautify-faces',receipt:'meshBeautifyFaces'})
const I=beautifyDraftIdentity
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(x,i)).every(Boolean)
const keys=(x,ks)=>obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k))
const name=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/[\u0000-\u001f\u007f]/u.test(x)
const nat=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const runtime=(v,b)=>v==='4.3.2'&&b===null||v==='5.3.1'&&b==='6dba84d904e6'
const idx=(x,n)=>nat(x)&&x<n
const ids=(x,n,lo=0,hi=n)=>Array.isArray(x)&&x.length>=lo&&x.length<=hi&&dense(x,x.length)&&x.every(v=>idx(v,n))&&new Set(x).size===x.length
const frozen=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(frozen);Object.freeze(x)}return x}
function copy(v){
 let count=0
 function walk(x,depth){if(++count>1000000||depth>30)throw Error('witness budget')
  if(x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x))return x
  if(Array.isArray(x)){if(x.length>120000||!dense(x,x.length))throw Error('array witness');return x.map(y=>walk(y,depth+1))}
  if(obj(x))return Object.fromEntries(Object.entries(x).map(([k,y])=>[k,walk(y,depth+1)]))
  throw Error('typed witness')
 }
 return frozen(walk(v,0))
}
function same(a,b){if(Object.is(a,b))return true;if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,a.length)&&a.every((v,i)=>same(v,b[i]));if(!obj(a)||!obj(b))return false;const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return same(ak,bk)&&ak.every(k=>same(a[k],b[k]))}
const keyEdge=e=>[...e].sort((a,b)=>a-b).join(':')
const keyFace=f=>[f, f.slice(1).concat(f[0]), f.slice(2).concat(f.slice(0,2))].map(a=>a.join(':')).sort()[0] // cyclic order, never reverse
const keySet=(rows,key)=>rows.map(key).sort()
function sortedIds(xs){return [...xs].sort((a,b)=>a-b)}
function triRows(f,n){return Array.isArray(f)&&dense(f,f.length)&&f.every(r=>ids(r,n,3,3))&&new Set(f.map(r=>[...r].sort((a,b)=>a-b).join(':'))).size===f.length}
function edgeRows(e,n){return Array.isArray(e)&&dense(e,e.length)&&e.every(r=>ids(r,n,2,2))&&new Set(e.map(keyEdge)).size===e.length}
function noHidden(m){return keys(m.hidden,['v','e','f'])&&Object.values(m.hidden).every(x=>dense(x,0))}
function meshTopology(m,n){
 const count=[4*n,5*n,2*n]
 if(!obj(m)||!same(m.count,count)||!dense(m.vertices,count[0])||!m.vertices.every(p=>dense(p,3)&&p.every(x=>typeof x==='number'&&Number.isFinite(x)))||
  !dense(m.edges,count[1])||!edgeRows(m.edges,count[0])||!dense(m.faces,count[2])||!triRows(m.faces,count[0])||!noHidden(m)||
  !dense(m.tri,count[2])||!m.tri.every((t,i)=>same(t,[...m.faces[i],i])))return null
 return {count,vertices:m.vertices,edges:m.edges,faces:m.faces,hidden:m.hidden,tri:m.tri}
}
function boundary(tris){
 const directed=new Map()
 for(const t of tris)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],k=a+':'+b,r=b+':'+a;if(directed.has(r))directed.delete(r);else if(directed.has(k))return null;else directed.set(k,[a,b])}
 const e=[...directed.values()];return e.length===4?e.map(r=>r.join(':')).sort():null
}
// The first draft deliberately supports isolated complete patch-only mesh,
// 4V/5E/2F per pair. Raw geometry/ownership/convexity remains native authority.
// Validate actual candidate topology relation by IDs/winding only; never
// select or construct a replacement diagonal based on geometry or cost.
function validatePairs(before,after,pairs,selected,changed){
 const n=selected.length/2,N=before.count[0]
 if(!dense(pairs,changed?n:0))return false
 if(!changed)return same(before.edges,after.edges)&&same(before.faces,after.faces)&&same(before.tri,after.tri)
 const usedF=new Set(),usedV=new Set(),old=new Set(),next=new Set(),expectedEdges=new Set(before.edges.map(keyEdge)),expectedFaces=[]
 for(const p of pairs){
  if(!keys(p,['beforeFaces','oldEdge','newEdge','afterFaces'])||!ids(p.beforeFaces,before.count[2],2,2)||!ids(p.oldEdge,N,2,2)||!ids(p.newEdge,N,2,2)||
     !dense(p.afterFaces,2)||!triRows(p.afterFaces,N))return false
  if(p.beforeFaces.some(i=>!selected.includes(i)||usedF.has(i)))return false
  const original=p.beforeFaces.map(i=>before.faces[i]),vs=new Set(original.flat()),common=original[0].filter(v=>original[1].includes(v))
  if(vs.size!==4||common.length!==2||[...vs].some(v=>usedV.has(v))||!same(sortedIds(common),sortedIds(p.oldEdge))||
    !same(sortedIds([...vs].filter(v=>!common.includes(v))),sortedIds(p.newEdge))||p.afterFaces.flat().some(v=>!vs.has(v)))return false
  const ac=p.afterFaces[0].filter(v=>p.afterFaces[1].includes(v))
  if(ac.length!==2||!same(sortedIds(ac),sortedIds(p.newEdge)))return false
  const b=boundary(original),a=boundary(p.afterFaces);if(!b||!a||!same(a,b))return false
  const oe=keyEdge(p.oldEdge),ne=keyEdge(p.newEdge)
  if(old.has(oe)||next.has(ne)||!expectedEdges.has(oe)||expectedEdges.has(ne))return false
  const ownEdges=before.edges.filter(e=>e.some(v=>vs.has(v)))
  const permitted=new Set([...b.map(x=>keyEdge(x.split(':').map(Number))),oe])
  if(ownEdges.length!==5||ownEdges.some(e=>!permitted.has(keyEdge(e))))return false
  for(const v of vs)usedV.add(v)
  for(const i of p.beforeFaces)usedF.add(i)
  old.add(oe);next.add(ne);expectedEdges.delete(oe);expectedEdges.add(ne)
  expectedFaces.push(...p.afterFaces)
 }
 return usedF.size===selected.length&&usedV.size===N&&same([...expectedEdges].sort(),keySet(after.edges,keyEdge))&&same(keySet(expectedFaces,keyFace),keySet(after.faces,keyFace))
}
const overlays=new Set(['token']) // Local scope never copies authentication
const stableMeshKeys=['vertices','position','matrix','rotation','scale','dimensions','transformLocks','objectHidden','meshUsers','sharedObjectTransform','mirror','modifiers','modifierInfo','materialSlotInfo','uvInfo','uvRoleInfo','vertexGroupInfo','evaluated']
const otherReceipts=new Set(['collapseWire','deleteEdgeLoop','subdivideWire','extrudeVertex','objectDeletion','objectKeepOffset','objectIndividualSnap','objectActiveSnap','objectGeometryOrigin','objectAutoSmooth','objectAutoSmoothAngle','objectOriginToGeometry','objectOriginToSurface','objectOriginToVolume','objectShading','individualInset','shrinkFatten','bisect','extrudeNormals','planarizeFaces','splitNonplanar','deleteLoose','degenerateDissolve','solidifyFaces','spinWire','outset','individualExtrude','vertexBevel','gridFill','knifeFoldedPathResult','knifePathResult','knifeResult','toSphere','proportionalMove','materialSlotCreateBind','materialSlotBind','materialSlotEmptyAdd','materialSlotLinkMode','materialSlotMove','materialSlotRename','materialSlotRemove','materialSlotAttach','materialSlotColor','materialSlotCreate','materialSlotAssign','materialSlotActivate','uvReset','uvPin','uvRename','uvAverage','uvPack','uvActivate','uvCreate','uvUnwrap'])
const sourceRefs=['state','mesh','selection','selected','history','canvas','document','object','revision','epoch','generation','workspace','camera','projection','display','mode','tool']
function exactScope(a,b){return !!a&&!!b&&sourceRefs.every(k=>Object.is(a[k],b[k]))&&same(a.snapshot,b.snapshot)&&same(a.certificate,b.certificate)}
const roles='[role="menu"],[role="dialog"],[role="alertdialog"]'
const open='[role="menu"][data-state="open"],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'
const portalRoles=new Set(['menu','dialog','alertdialog'])
const matches=(n,selector)=>n?.matches?.(selector)===true
function unsafeRecords(records,allowed,pinned){try{for(const r of records){if(r.type==='attributes'){if((r.attributeName==='role'&&portalRoles.has(r.oldValue)||matches(r.target,roles))&&!allowed.has(r.target))return true}else if(r.type==='childList'){if(pinned&&[...r.removedNodes].some(x=>x===pinned||x.contains?.(pinned)))return true;for(const x of [...r.addedNodes,...r.removedNodes]){if(matches(x,roles)&&!allowed.has(x))return true;for(const y of x.querySelectorAll?.(roles)??[])if(!allowed.has(y))return true}}}return false}catch{return true}}
function lease(doc,win,allowed,focusOK,pointerOK,scrollOK,onInvalid,pinned=()=>null){
 const M=doc?.defaultView?.MutationObserver;if(typeof M!=='function'||!win||!doc.documentElement)return null
 let stopped=false,stale=false,observer
 const invalid=()=>{if(stopped||stale)return;stale=true;onInvalid?.()}
 const inspect=records=>{if(stopped)return false;try{if(unsafeRecords(records,new Set(allowed()),pinned()))invalid()}catch{invalid()}return !stale}
 const focus=e=>{if(!focusOK(e.target))invalid()},pointer=e=>{if(!pointerOK(e.target))invalid()},scroll=e=>{if(!scrollOK(e.target))invalid()}
 const stop=()=>{if(stopped)return;stopped=true;observer?.disconnect();doc.removeEventListener('focusin',focus,true);doc.removeEventListener('pointerdown',pointer,true);win.removeEventListener('blur',invalid);win.removeEventListener('resize',invalid);win.removeEventListener('scroll',scroll,true)}
 const flush=()=>{if(stopped||stale)return false;try{if(!inspect(observer.takeRecords())||[...doc.querySelectorAll(open)].some(p=>!allowed().includes(p)))invalid()}catch{invalid()}return !stale}
 try{observer=new M(inspect);observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['role','data-state']})
  doc.addEventListener('focusin',focus,true);doc.addEventListener('pointerdown',pointer,true);win.addEventListener('blur',invalid);win.addEventListener('resize',invalid);win.addEventListener('scroll',scroll,true)
  if(!flush()){stop();return null}
 }catch{stop();return null}
 return Object.freeze({flush,stop})
}
function one(root,s){const a=[...root.querySelectorAll(s)];return a.length===1?a[0]:null}
function enabledElement(x,doc){return !!x?.isConnected&&x.ownerDocument===doc&&x.disabled!==true&&x.getAttribute?.('aria-disabled')!=='true'&&!x.hasAttribute?.('data-disabled')}
function entryPortal(scope,entry){
 const doc=scope.document,p=entry?.portal,row=entry?.row,e=entry?.event
 if(!p?.isConnected||p.ownerDocument!==doc||!enabledElement(row,doc)||!p.contains(row)||one(doc,open)!==p||!e||e.defaultPrevented||e.repeat||e.isComposing||e.keyCode===229)return false
 if(e.type==='click'){if(e.target!==row&&!row.contains(e.target))return false}
 else if(e.type==='keydown'){if(!(e.key==='Enter'||entry.kind==='face'&&e.key===' ')||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.target!==doc.activeElement)return false}
 else return false
 if(entry.kind==='face'){return matches(p,'[role="menu"][data-state="open"].face-pointer-popup')&&one(p,'[role="menuitem"][data-face-pointer-kind="BEAUTIFY_FILL"]')===row&&doc.activeElement===row}
 if(entry.kind==='search'){const input=entry.input,list=one(p,'[role="listbox"]')
  return matches(p,'[role="dialog"][data-state="open"].opsearch')&&enabledElement(input,doc)&&doc.activeElement===input&&p.contains(input)&&one(p,'[role="combobox"]')===input&&!!list?.id&&list.contains(row)&&input.getAttribute('aria-controls')===list.id&&row.id==='os-beautify-faces'&&one(list,'[role="option"]#os-beautify-faces')===row&&input.getAttribute('aria-activedescendant')===row.id&&row.getAttribute('aria-selected')==='true'
 }
 return false
}
const receiptKeys=['object','revision','sequence','proof','nativeVersion','buildHash','nativeStatus','changed','sourceDigest','ownershipDigest','expectedDigest','selection','afterTopology','pairs','selectedAfter','historyAfter','activeAfter']
function validatePlan(p,scope,sequence){
 const s=scope.snapshot,old=s.topology,selection=s.selection,n=selection.ids.length/2
 if(!keys(p,receiptKeys)||p.object!==scope.object||p.revision!==scope.revision||p.sequence!==sequence||p.nativeVersion!==s.source.version||p.buildHash!==s.source.buildHash||
  p.nativeStatus!=='FINISHED'||typeof p.changed!=='boolean'||!same(p.selection,selection)||p.sourceDigest!==scope.certificate.sourceDigest||p.ownershipDigest!==scope.certificate.ownershipDigest||
  !sha(p.expectedDigest)||(p.changed?!sha(p.proof):p.proof!==null))return null
 if(!keys(p.afterTopology,['count','vertices','edges','faces','hidden','tri']))return null
 const after=meshTopology(p.afterTopology,n)
 if(!after||!same(old.vertices,after.vertices)||!same(old.count,after.count)||!same(old.hidden,after.hidden)||!validatePairs(old,after,p.pairs,selection.ids,p.changed)||
  !ids(p.selectedAfter,after.count[2],selection.ids.length,selection.ids.length)||!(p.activeAfter===null||p.selectedAfter.includes(p.activeAfter))||
  !ids(p.historyAfter,after.count[2])||p.historyAfter.some(i=>!p.selectedAfter.includes(i)))return null
 if(p.changed&&p.sourceDigest===p.expectedDigest)return null
 return copy(p)
}
// Adapter functions are future trusted local wrappers around independently
// validated raw/public native source/receipt. Normalized schema below is only
// this leaf's provisional internal ABI, not a claim of an existing HTTP DTO.
// Any missing adapter function, certification or metadata fails closed.
const required=['captureBefore','isBefore','normalizePreview','cancelEnvelope','normalizeCommit']
export function createBeautifyUiDraft({enabled=false,certifiedRuntimes=[],adapter=null}={}){
 const use=enabled===true&&Array.isArray(certifiedRuntimes)&&certifiedRuntimes.length>0&&certifiedRuntimes.every(x=>keys(x,['version','buildHash','pairCounts'])&&runtime(x.version,x.buildHash)&&ids(x.pairCounts,17,1,16)&&x.pairCounts.every(v=>v>=1))&&required.every(k=>typeof adapter?.[k]==='function')
 const cert=use?copy(certifiedRuntimes):[],api=use?Object.freeze(Object.fromEntries(required.map(k=>[k,adapter[k].bind(adapter)]))):null
 const issued=new WeakSet(),used=new WeakSet();let entryOwner=null,attemptOwner=null,serial=0
 function capture(live){try{
  const {eligible,state,mesh,selection,selected,history,activeFace,object,display,mode,tool,epoch,generation,workspace,camera,projection,canvas}=live??{}
  if(!use||eligible!==true||state?.beautifyFacesEnabled!==true||mesh!==state?.mesh||display!=='edit'||mode!=='f'||tool!=='select'||!name(object)||!nat(epoch)||!nat(generation)||!nat(state.revision)||!name(state.scene)||!Number.isSafeInteger(state.frame)||!Number.isFinite(state.timeline?.subframe)||![workspace,camera,projection].every(name)||
   !canvas?.isConnected||!canvas.ownerDocument||typeof canvas.ownerDocument.querySelectorAll!=='function'||mesh?.name!==object||mesh.editable!==true||mesh.objectHidden!==false||mesh.meshUsers!==1||mesh.sharedObjectTransform!==false||mesh.mirror!==false||!dense(mesh.modifiers,0)||!dense(mesh.modifierInfo,0)||mesh.evaluated!==null||
   !keys(mesh.transformLocks,['position','rotation','scale'])||!Object.values(mesh.transformLocks).every(x=>same(x,[false,false,false]))||!obj(mesh.beautifyFacesEligibility)||mesh.beautifyFacesEligibility.block!==null||
   !keys(selection,['active','selected'])||selection.active!==object||!same(selection.selected,[object])||!Array.isArray(selected)||selected.length%2!==0||selected.length<2||selected.length>32||
   !cert.some(x=>x.version===state.version&&x.buildHash===state.buildHash&&x.pairCounts.includes(selected.length/2)))return null
  const m=meshTopology(mesh,selected.length/2)
  if(!m||!ids(selected,m.count[2],m.count[2],m.count[2])||!ids(history,m.count[2],1,m.count[2])||history.some(i=>!selected.includes(i))||history.at(-1)!==activeFace||selected.at(-1)!==activeFace)return null
  const commandSelection=copy({mode:'f',ids:selected,activeFace,angle:I.angle})
  const snap=copy({source:Object.fromEntries(Object.entries(state).filter(([k])=>!overlays.has(k))),selection:commandSelection,history,topology:m})
  const before=api.captureBefore(state,commandSelection)
  if(!before||!Object.isFrozen(before)||!keys(before.certificate,['sourceDigest','ownershipDigest','pairCount'])||!sha(before.certificate.sourceDigest)||!sha(before.certificate.ownershipDigest)||before.certificate.pairCount!==selected.length/2||api.isBefore(before,state,commandSelection)!==true)return null
  const scope=Object.freeze({state,mesh,selection,selected,history,canvas,document:canvas.ownerDocument,object,revision:state.revision,epoch,generation,workspace,camera,projection,display,mode,tool,snapshot:snap,before,certificate:copy(before.certificate)})
  issued.add(scope);return scope
 }catch{return null}}
 const fresh=(scope,live)=>exactScope(scope,capture(live))
 function entryTicket(scope,entry,live){
  if(!issued.has(scope)||used.has(scope)||entryOwner||attemptOwner||!fresh(scope,live)||!entryPortal(scope,entry))return null
  const doc=scope.document,portal=entry.portal,win=doc.defaultView
  let handoff,stale=false,done=false
  const stop=()=>{done=true;stale=true;handoff?.stop();if(entryOwner===ticket)entryOwner=null}
  const ticket=Object.freeze({observe(l,{interrupt=false}={}){if(done||stale||interrupt||!fresh(scope,l)||!handoff?.flush()){stop();return false}return true},cancel:stop,
   afterClose(l){if(done||stale||entryOwner!==ticket||!handoff?.flush()||!fresh(scope,l)||doc.activeElement!==scope.canvas||[...doc.querySelectorAll(open)].length||portal.isConnected){stop();return null}
    const a=start(scope,l);done=true;handoff.stop();entryOwner=null
    if(!a)stale=true;return a}})
  handoff=lease(doc,win,()=>[portal],x=>x===scope.canvas||portal.contains(x),()=>false,x=>portal.contains(x),()=>{stale=true})
  if(!handoff)return null
  used.add(scope);entryOwner=ticket;return ticket
 }
 function start(scope,live){
  if(attemptOwner||!fresh(scope,live)||serial>=Number.MAX_SAFE_INTEGER)return null
  const doc=scope.document,canvas=scope.canvas,win=doc.defaultView,sequence=++serial
  let stage='draft',done=false,sent=false,inFlight=false,proof=null,cancelled=false,ready=null,owned=null,guard=null,pendingCancel=null
  const request=copy({object:scope.object,revision:scope.revision,sequence,selection:scope.snapshot.selection})
  const selector='[role="dialog"][data-state="open"].beautify-faces-dialog[data-beautify-owner="'+sequence+'"]'
  // Exact trusted component ref must be handed in once by host, never
  // infer ownership from marker/class/query. The observer predates mount.
  function modal(){return owned?.isConnected&&owned.ownerDocument===doc&&one(doc,selector)===owned?owned:null}
  function bindDialog(ref,l){
   if(done||attemptOwner!==a)return false
   if(stage!=='draft'||owned||!ref?.isConnected||ref.ownerDocument!==doc||!matches(ref,selector)||one(doc,selector)!==ref||one(doc,open)!==ref||doc.activeElement!==canvas||!fresh(scope,l)){interrupt();return false}
   owned=ref // allow only true mounted ref when draining prior mutation records
   if(!guard?.flush()||done||!modal()){interrupt();return false}
   return true
  }
  function cancelFrom(raw){
   if(cancelled)return null
   try{const v=api.cancelEnvelope(raw,request,scope.before)
    if(!keys(v,['object','revision','sequence','proof'])||v.object!==request.object||v.revision!==request.revision||v.sequence!==sequence||!sha(v.proof)||proof&&v.proof!==proof)return null
    cancelled=true;return copy(v)
   }catch{return null}
  }
  function release(){if(!inFlight&&attemptOwner===a)attemptOwner=null}
  function retire(){if(stage==='finished'||done)return null
   stage='retired';done=true;guard?.stop();release()
   const c=proof&&!cancelled?copy({object:request.object,revision:request.revision,sequence,proof}):null
   if(c)cancelled=true
   return c
  }
  function interrupt(){const c=retire();if(c)pendingCancel=c}
  function position(button=null,allowMount=false){const p=modal();if(!p)return allowMount&&!owned&&doc.activeElement===canvas&&doc.querySelectorAll(open).length===0
   if(one(doc,open)!==p||!p.contains(doc.activeElement))return false
   if(button!==null){const b=one(p,button);if(!enabledElement(b,doc)||b.disabled!==false||!p.contains(b)||doc.activeElement!==b)return false}
   return true
  }
  const current=(l,button=null,mount=false)=>!done&&attemptOwner===a&&fresh(scope,l)&&guard?.flush()&&position(button,mount)
  function isPlan(raw){try{return validatePlan(api.normalizePreview(raw,request,scope.before),scope,sequence)}catch{return null}}
  function validateCommitted(result){
   if(!obj(result)||result.revision!==scope.revision+1||!obj(result.mesh)||result.mesh.name!==scope.object||!Object.hasOwn(result,I.receipt)||Object.keys(result).some(k=>otherReceipts.has(k)))return false
   const c=api.normalizeCommit(result,ready.plan,request,scope.before)
   if(!keys(c,['object','revision','sequence','proof','nativeStatus','sourceDigest','ownershipDigest','actualDigest','selectedAfter','historyAfter','activeAfter'])||c.object!==scope.object||c.revision!==scope.revision+1||c.sequence!==sequence||c.proof!==proof||c.nativeStatus!=='FINISHED'||c.sourceDigest!==ready.plan.sourceDigest||c.ownershipDigest!==ready.plan.ownershipDigest||c.actualDigest!==ready.plan.expectedDigest||
    !same(c.selectedAfter,ready.plan.selectedAfter)||!same(c.historyAfter,ready.plan.historyAfter)||c.activeAfter!==ready.plan.activeAfter||!same(result.selected,c.selectedAfter))return false
   const actual=meshTopology(result.mesh,scope.snapshot.selection.ids.length/2)
   if(!actual||!same(actual,ready.plan.afterTopology)||stableMeshKeys.some(k=>!same(scope.mesh[k],result.mesh[k])))return false
   return true
  }
  const a=Object.freeze({scope,sequence,request,stage:()=>stage,retire,bindDialog,
   observe(l,{interrupt:abort=false}={}){if(done)return a.takeCancellation();if(abort||!current(l,null,stage==='draft'))interrupt();return a.takeCancellation()},
   takeCancellation(){const c=pendingCancel;pendingCancel=null;return c},
   preview(l){if(stage!=='draft'||!current(l,'button.beautify-preview')){if(stage==='draft')interrupt();return null}stage='pending';inFlight=true;return request},
   acceptPreview(raw,l){
    if(stage==='retired'&&!sent){inFlight=false;release();return {ready:null,noOp:false,cancel:cancelFrom(raw)??a.takeCancellation()}}
    if(stage!=='pending')return {ready:null,noOp:false,cancel:null}
    inFlight=false;const p=isPlan(raw)
    if(!p||!current(l)){if(p?.changed)proof=p.proof;const c=cancelFrom(raw);const own=retire();return {ready:null,noOp:false,cancel:c??own??a.takeCancellation()}}
    if(!p.changed){stage='finished';done=true;guard.stop();attemptOwner=null;return {ready:null,noOp:true,cancel:null}}
    proof=p.proof;ready=Object.freeze({plan:p,sequence,revision:scope.revision,overlay:copy(p.pairs.map(x=>({removed:x.oldEdge,added:x.newEdge})))})
    stage='ready';return {ready,noOp:false,cancel:null}
   },
   confirm(intent,l){
    if(stage!=='ready')return {command:null,cancel:null}
    if(!keys(intent,['ready','confirm'])||intent.ready!==ready||intent.confirm!==true||!current(l,'button.beautify-apply'))return {command:null,cancel:retire()??a.takeCancellation()}
    const p=modal(),close=one(p,'button.beautify-close')
    if(!enabledElement(close,doc)||close.disabled!==false||typeof close.focus!=='function'||!p.contains(close))return {command:null,cancel:retire()}
    close.focus({preventScroll:true})
    if(stage!=='ready'||!current(l,'button.beautify-close'))return {command:null,cancel:retire()??a.takeCancellation()}
    stage='commit';return {command:copy({op:I.op,object:scope.object,revision:scope.revision,data:{...request.selection,sequence,proof,confirm:true}}),cancel:null}
   },
   checkRequest(command,l){if(stage!=='commit'||done||sent)return false
    const expect={op:I.op,object:scope.object,revision:scope.revision,data:{...request.selection,sequence,proof,confirm:true}}
    if(!same(command,expect)||!current(l,'button.beautify-close')){interrupt();return false}
    sent=true;inFlight=true;return true
   },
   transportFailed(){if(!inFlight)return null;inFlight=false;const c=retire();release();return c??a.takeCancellation()},
   checkReceipt(result,l){if(stage==='retired'&&sent&&inFlight){inFlight=false;release();return false}if(stage!=='commit'||done||!sent||!inFlight)return false
    inFlight=false
    let valid=false;try{valid=current(l)&&validateCommitted(result)}catch{}
    stage=valid?'finished':'retired';done=true;guard.stop();if(attemptOwner===a)attemptOwner=null
    return valid===true
   }
  })
  guard=lease(doc,win,()=>{const p=modal();return p?[p]:[]},x=>{const p=modal();return p?!!p.contains(x):!owned&&x===canvas},x=>!!modal()?.contains(x),x=>!!modal()?.contains(x),interrupt,()=>owned)
  if(!guard||done){guard?.stop();return null}
  attemptOwner=a;return a
 }
 return Object.freeze({capture,entryTicket})
}
