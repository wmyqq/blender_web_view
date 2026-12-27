// Layout only. The controller creates and disposes the real viewport renderers
// inside the permanent primary and three temporary region hosts.
import {gizmoEndpoints} from '../../view-camera.js'

export const quadPaneIds=Object.freeze(['top','perspective','front','right'])
export const quadPaneLabels=Object.freeze({
 top:'顶视正交',perspective:'用户透视',front:'前视正交',right:'右视正交'
})
const idOK=id=>quadPaneIds.includes(id)
const layouts=new WeakMap()
const svgNS='http://www.w3.org/2000/svg'
const validAxisPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
 p[0]>=0&&p[0]<=80&&p[1]>=0&&p[1]<=72&&p[2]>=0&&p[2]<=100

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
  moving=true
  try{
   if(typeof host.moveBefore==='function')host.moveBefore(node,host.firstChild)
   else host.insertBefore(node,host.firstChild)
   if(focused&&node.contains(focused)&&doc.activeElement!==focused)focused.focus({preventScroll:true})
  }finally{moving=false}
  // Some browsers finish a focus transition after moving a region inside
  // its focusin dispatch. Recover focus only if it fell back to the document.
  if(focused&&node.contains(focused))queueMicrotask(()=>{
   if(!closed&&pane(active)===node&&node.contains(focused)&&doc.activeElement===doc.body){
    moving=true
    try{focused.focus({preventScroll:true})}finally{moving=false}
   }
  })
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
   // A gizmo is a complete click action, not a renderer pointer gesture.
   // Reordering a pane before pointerup can cancel the browser's click target.
   // Keep focus stable here; its button click runs the same activation guard.
   if(e.target?.closest?.('.quad-pane-gizmo button')){e.preventDefault();return}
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
 function buildGizmo(id,entry){
  const group=doc.createElement('div'),svg=doc.createElementNS(svgNS,'svg')
  group.className='quad-pane-gizmo';group.setAttribute('role','group')
  group.setAttribute('aria-label','视口方向导航')
  svg.setAttribute('viewBox','0 0 80 72')
  svg.setAttribute('width','80');svg.setAttribute('height','72')
  svg.setAttribute('aria-hidden','true');group.append(svg)
  const endpoints=new Map()
  for(const e of gizmoEndpoints){
   const path=doc.createElementNS(svgNS,'path'),button=doc.createElement('button')
   path.dataset.axis=e.id;path.setAttribute('opacity',e.sign<0?'.35':'.85')
   path.setAttribute('stroke',e.c);path.setAttribute('fill','none')
   svg.append(path)
   button.type='button';button.dataset.axis=e.id
   button.className='quad-pane-axis'+(e.sign<0?' negative':'')
   button.style.setProperty('--quad-axis-color',e.c)
   button.textContent=(e.sign<0?'−':'')+e.axis.toUpperCase()
   button.setAttribute('aria-label',e.label+' '+(e.sign<0?'−':'+')+e.axis.toUpperCase())
   button.setAttribute('aria-pressed','false');button.title=e.label+' '+e.shortcut
   button.addEventListener('click',event=>{
    event.preventDefault();event.stopPropagation()
    const data=entry.gizmo
    if(button.disabled||!quad||data?.group.hidden||!data?.onView||closed||!nodes.has(id))return
    if(!activateInternal(id,{reason:'gizmo',event})||active!==id)return
    try{data.onView(e.view)}finally{focusPane(active)}
   })
   group.append(button);endpoints.set(e.id,{path,button,endpoint:e})
  }
  entry.host.insertBefore(group,entry.host.firstChild)
  entry.gizmo={group,endpoints,onView:null}
  return entry.gizmo
 }
 function setGizmoView(id,view,projection,rotationLocked=false){
  const data=nodes.get(id)?.gizmo
  if(!data)return false
  for(const {button,endpoint} of data.endpoints.values()){
   const disabled=rotationLocked===true&&view!==endpoint.view
   button.setAttribute('aria-pressed',String(projection==='ortho'&&view===endpoint.view))
   button.disabled=disabled
   button.title=endpoint.label+' '+endpoint.shortcut+(disabled?'（三视图旋转已锁定）':'')
  }
  return true
 }
 function setGizmo(id,axes,onView,meta={}){
  const entry=nodes.get(id)
  if(!entry||closed)return false
  if(typeof onView!=='function'||!axes||!gizmoEndpoints.every(e=>validAxisPoint(axes[e.id]))){
   if(entry.gizmo){entry.gizmo.group.hidden=true;entry.gizmo.onView=null}
   return false
  }
  const data=entry.gizmo??buildGizmo(id,entry)
  data.group.hidden=false;data.onView=onView
  for(const [key,{path,button}] of data.endpoints){
   const [x,y,depth]=axes[key]
   path.setAttribute('d',`M40 36 L${x} ${y}`)
   button.style.left=x+'px';button.style.top=y+'px'
   button.style.zIndex=String(Math.round(depth))
  }
  setGizmoView(id,meta?.rotationLocked===true?(meta?.canonicalView||meta?.view):meta?.view,meta?.projection,meta?.rotationLocked===true)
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
 const api=Object.freeze({pane,enter,exit,close,setLabel,setGizmo,setGizmoView,activate:activateInternal,
  get primaryId(){return primary},get activeId(){return active},get quad(){return quad},
  get panes(){return Object.freeze(Object.fromEntries([...nodes].map(([id,entry])=>[id,entry.host])))}})
 layouts.set(host,api)
 return api
}
