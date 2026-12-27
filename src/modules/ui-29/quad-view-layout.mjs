// Layout only. The controller creates and disposes the real viewport renderers
// inside the permanent primary and three temporary region hosts.
export const quadPaneIds=Object.freeze(['top','perspective','front','right'])
export const quadPaneLabels=Object.freeze({
 top:'顶视正交',perspective:'用户透视',front:'前视正交',right:'右视正交'
})
const idOK=id=>quadPaneIds.includes(id)
const layouts=new WeakMap()

export function createQuadViewLayout(host,{primary='perspective',onActivate=()=>{},onActivated=()=>{}}={}){
 if(!host?.ownerDocument||typeof host.append!=='function'||!idOK(primary)||typeof onActivate!=='function'||typeof onActivated!=='function'||
   layouts.has(host)||host.childNodes.length!==0)throw Error('Quad View requires an empty viewport host')
 const doc=host.ownerDocument,nodes=new Map(),listeners=new Map()
 let active=primary,quad=false,closed=false,moving=false
 host.classList.add('quad-view-root')
 host.dataset.quadView='single'
 const pane=id=>nodes.get(id)?.host??null
 function update(){
  for(const [id,entry] of nodes){
   entry.host.dataset.active=String(id===active)
   if(id===active)entry.host.setAttribute('aria-current','true')
   else entry.host.removeAttribute('aria-current')
  }
 }
 function moveFirst(node){
  if(host.firstChild===node)return
  const focused=doc.activeElement
  // moveBefore preserves focus and pointer state when a focused canvas is
  // reordered. Older browsers need to restore focus after the synchronous move.
  if(typeof host.moveBefore==='function')host.moveBefore(node,host.firstChild)
  else{
   moving=true
   try{
    host.insertBefore(node,host.firstChild)
    if(focused&&node.contains(focused)&&doc.activeElement!==focused)focused.focus({preventScroll:true})
   }finally{moving=false}
  }
 }
 function focusPane(id){
  const node=pane(id),canvas=node?.querySelector('canvas')
  if(!canvas)return
  moving=true
  try{canvas.focus({preventScroll:true})}finally{moving=false}
 }
 function activateInternal(id,{focus=false,notify=true,reason='programmatic',event=null}={}){
  if(closed||!nodes.has(id))return false
  if(id!==active){
   const previous=active
   if(notify&&onActivate(id,{previous,reason,event})===false)return false
   // The callback may intentionally change state or close the layout.
   if(closed||!nodes.has(id))return false
   active=id;moveFirst(pane(id));update()
   if(notify)onActivated(id,{previous,reason,event})
  }
  if(focus)focusPane(id)
  return true
 }
 function make(id){
  const element=doc.createElement('div'),label=doc.createElement('div')
  element.className='quad-view-pane'
  element.dataset.pane=id
  element.setAttribute('role','group')
  label.className='quad-view-pane-label'
  label.setAttribute('aria-hidden','true')
  const entry={host:element,label}
  nodes.set(id,entry)
  setLabel(id,quadPaneLabels[id])
  element.append(label)
  const pointer=e=>{
   if(moving||id===active)return
   if(!activateInternal(id,{reason:'pointerdown',event:e})){
    e.preventDefault();e.stopImmediatePropagation()
   }
  }
  const focus=e=>{
   if(moving||id===active)return
   if(!activateInternal(id,{reason:'focusin',event:e})){
    // Focus cannot be cancelled directly; return it to the active renderer.
    focusPane(active)
   }
  }
  const wheel=e=>{
   if(moving||id===active)return
   if(!activateInternal(id,{focus:true,reason:'wheel',event:e})){
    e.preventDefault();e.stopImmediatePropagation()
   }
  }
  element.addEventListener('pointerdown',pointer,true)
  element.addEventListener('wheel',wheel,{capture:true,passive:false})
  element.addEventListener('focusin',focus,true)
  listeners.set(id,{pointer,focus,wheel})
  host.append(element)
  return element
 }
 function setLabel(id,label){
  const entry=nodes.get(id)
  if(!entry||typeof label!=='string'||!label.trim())return false
  entry.label.textContent=label
  entry.host.setAttribute('aria-label',label)
  // Existing viewport() assigns its generic canvas label later; the region
  // group retains the unique view label independently.
  return true
 }
 function remove(id){
  const entry=nodes.get(id),hooks=listeners.get(id)
  if(!entry)return
  entry.host.removeEventListener('pointerdown',hooks.pointer,true)
  entry.host.removeEventListener('wheel',hooks.wheel,true)
  entry.host.removeEventListener('focusin',hooks.focus,true)
  entry.host.remove()
  listeners.delete(id);nodes.delete(id)
 }
 function enter(){
  if(closed||quad)return false
  for(const id of quadPaneIds)if(id!==primary)make(id)
  quad=true;host.dataset.quadView='quad';active=primary
  moveFirst(pane(primary));update()
  return true
 }
 function exit(){
  if(closed||!quad)return false
  // Renderer instances inside the extras must already have been closed by the
  // caller. Keep the primary host/children intact and restore single geometry.
  const shouldFocus=host.contains(doc.activeElement)&&!pane(primary).contains(doc.activeElement)
  active=primary
  for(const id of quadPaneIds)if(id!==primary)remove(id)
  quad=false;host.dataset.quadView='single';update()
  if(shouldFocus)focusPane(primary)
  return true
 }
 function close(){
  if(closed)return false
  closed=true;quad=false
  for(const id of [...nodes.keys()])remove(id)
  host.classList.remove('quad-view-root')
  delete host.dataset.quadView
  layouts.delete(host)
  return true
 }
 make(primary);update()
 const api=Object.freeze({pane,enter,exit,close,setLabel,activate:activateInternal,
  get primaryId(){return primary},get activeId(){return active},get quad(){return quad},
  get panes(){return Object.freeze(Object.fromEntries([...nodes].map(([id,entry])=>[id,entry.host])))}})
 layouts.set(host,api)
 return api
}
