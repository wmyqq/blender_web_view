// DOM evidence for the actual UI integrator. No native/transport behavior.
const roles='[role="menu"],[role="dialog"],[role="alertdialog"]'
export const volumeOpenSelector='[role="menu"][data-state="open"],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'
const portalRoles=new Set(['menu','dialog','alertdialog'])
// Inspect records, not just final document: an inserted and removed foreign
// portal may no longer be connected/open when the callback runs. Exact owned
// element identities only. A role removed/changed in the same batch still
// counts through attributeOldValue. No blanket marker exemption.
export function volumePortalRecordsUnsafe(records,allowed){
 try{for(const r of records){if(r.type==='attributes'){
   if(r.attributeName==='role'&&portalRoles.has(r.oldValue)&&!allowed.has(r.target))return true
   if(r.target?.matches?.(roles)&&!allowed.has(r.target))return true
  }else if(r.type==='childList')for(const node of [...r.addedNodes,...r.removedNodes]){
   if(node?.matches?.(roles)&&!allowed.has(node))return true
   for(const child of node?.querySelectorAll?.(roles)??[])if(!allowed.has(child))return true
  }}return false}catch{return true}
}
export function observeVolumePortals(doc,allowedNow,onUnsafe){
 const M=doc?.defaultView?.MutationObserver??globalThis.MutationObserver
 if(typeof M!=='function'||!doc?.documentElement)return null
 let closed=false
 const inspect=records=>{if(closed)return true;const allowed=allowedNow();if(!allowed||volumePortalRecordsUnsafe(records,allowed)){onUnsafe();return false}return true}
 let obs;try{obs=new M(inspect);obs.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['role','data-state']})}catch{obs?.disconnect?.();return null}
 return Object.freeze({flush:()=>inspect(obs.takeRecords()),disconnect(){if(!closed){closed=true;obs.disconnect()}}})
}
// Exact typed fingerprint for temporary RMB context scope, including signed
// zero; backed by the leaf's bounded immutable source snapshot. Never plan.
export function volumeScopeFingerprint(scope){if(!scope)return null;try{const typed=v=>v===null?['null']:Array.isArray(v)?['a',v.map(typed)]:typeof v==='object'?['o',Object.entries(v).map(([k,x])=>[k,typed(x)])] :[typeof v,typeof v==='number'&&Object.is(v,-0)?'-0':String(v)];return JSON.stringify(typed([scope.object,scope.revision,scope.epoch,scope.generation,scope.workspace,scope.camera,scope.projection,scope.snapshot]))}catch{return null}}
export function sameVolumeEntryScope(a,b){return !!a&&!!b&&['state','mesh','selection','canvas','document','object','revision','epoch','generation','workspace','camera','projection','display','tool'].every(k=>Object.is(a[k],b[k]))&&volumeScopeFingerprint(a)!==null&&volumeScopeFingerprint(a)===volumeScopeFingerprint(b)}

// Temporary RMB handoff from the exact source popup(s) to the same canvas.
// Two independent leases overlap across synchronous component emit; neither
// may revive after any foreign portal, focus, input, or window transition.
export function createVolumeRmbBridge(doc,portals,canvas,win){
 if(!doc||!canvas?.isConnected||canvas.ownerDocument!==doc||!Array.isArray(portals)||new Set(portals).size!==portals.length||!win)return null
 const allowed=new Set(portals);let stale=false,closed=false
 const invalidate=()=>{stale=true}
 const focus=e=>{if(e.target!==canvas)invalidate()}
 const observer=observeVolumePortals(doc,()=>allowed,invalidate)
 if(!observer)return null
 const disconnect=()=>{if(closed)return;closed=true;observer.disconnect();doc.removeEventListener('focusin',focus,true);doc.removeEventListener('pointerdown',invalidate,true);win.removeEventListener('blur',invalidate);win.removeEventListener('resize',invalidate);win.removeEventListener('scroll',invalidate,true)}
 const flush=()=>{if(closed||stale)return false;try{if(!observer.flush()||!canvas.isConnected||canvas.ownerDocument!==doc||[...doc.querySelectorAll(volumeOpenSelector)].some(p=>!allowed.has(p)))invalidate()}catch{invalidate()}return !stale}
 try{doc.addEventListener('focusin',focus,true);doc.addEventListener('pointerdown',invalidate,true);win.addEventListener('blur',invalidate);win.addEventListener('resize',invalidate);win.addEventListener('scroll',invalidate,true);if(!flush()){disconnect();return null}}catch{disconnect();return null}
 return Object.freeze({flush,disconnect})
}
