// Reuses the actual scene & renderer. No object or archive writer exists in
// this module. A transparent input overlay keeps all editing routes inert.
import {QUAD_PANES,createQuadState,quadActivate,quadSetSync,quadRects,quadDrag,quadWheel,quadCamera} from './quad-view-state.mjs'
import {gizmoProjection} from '../../view-camera.js'
import './quad-view.css'
const NS='http://www.w3.org/2000/svg'
const el=(doc,name,cls,text='')=>{const n=doc.createElement(name);n.className=cls;n.textContent=text;return n}
const svg=(doc)=>doc.createElementNS(NS,'svg')
export function mountQuadNavigation({host,pose,onRender,onExit}){
 const state0=createQuadState(pose)
 if(!state0)return null
 const doc=host.ownerDocument,win=doc.defaultView,root=el(doc,'div','quad-nav')
 root.dataset.quadView='true';root.setAttribute('role','group');root.setAttribute('aria-label','四视图（仅导航）')
 let state=state0,closed=false,drag=null
 const elements={}
 for(const pane of QUAD_PANES){
  const body=el(doc,'div','quad-pane'),title=el(doc,'span','quad-title',pane.label),gizmo=svg(doc)
  gizmo.setAttribute('class','quad-gizmo');gizmo.setAttribute('viewBox','0 0 80 72');gizmo.setAttribute('aria-hidden','true')
  body.dataset.quadPane=pane.key;body.tabIndex=0;body.setAttribute('role','group');body.setAttribute('aria-label',pane.label)
  body.append(title,gizmo);root.append(body);elements[pane.key]={body,gizmo,camera:null}
 }
 const controls=el(doc,'div','quad-controls')
 const badge=el(doc,'span','quad-notice','四视图 · 仅导航');badge.title='Shift+中键平移；用户透视中键旋转；滚轮缩放'
 const sync=el(doc,'button','quad-sync','同步正交视图');sync.type='button';sync.setAttribute('aria-pressed','false')
 const exit=el(doc,'button','quad-exit','恢复单视口');exit.type='button';exit.title='Ctrl+Alt+Q / Esc'
 controls.append(badge,sync,exit);root.append(controls);host.append(root)
 const region=host.parentElement
 host.classList.add('quad-active');region?.classList.add('quad-nav-active')
 const canvas=host.querySelector('canvas'),tab=canvas?.getAttribute('tabindex')
 if(canvas)canvas.tabIndex=-1
 function update(next){state=next;for(const p of QUAD_PANES)elements[p.key].body.classList.toggle('active',state.active===p.key);sync.setAttribute('aria-pressed',String(state.sync));onRender()}
 function pointerdown(e){
  if(closed)return
  const panel=e.target.closest('.quad-pane');if(!panel)return
  const key=panel.dataset.quadPane
  panel.focus({preventScroll:true});update(quadActivate(state,key))
  e.preventDefault();e.stopPropagation()
  if(e.button!==1||e.ctrlKey||e.altKey||e.metaKey||(key!=='user'&&!e.shiftKey))return // Stock Blender: rotation poll locks three orthos; Shift+MMB pans.
  const rect=panel.getBoundingClientRect()
  drag={id:e.pointerId,key,x:e.clientX,y:e.clientY,w:rect.width,h:rect.height,kind:key==='user'&&!e.shiftKey?'orbit':'pan'}
  try{panel.setPointerCapture(e.pointerId)}catch{}
 }
 function move(e){
  if(!drag||drag.id!==e.pointerId)return
  e.preventDefault();e.stopPropagation()
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY
  update(quadDrag(state,drag.key,dx,dy,drag.w,drag.h,drag.kind))
 }
 function end(e){
  if(!drag||drag.id!==e.pointerId)return
  const panel=elements[drag.key].body
  try{if(panel.hasPointerCapture(e.pointerId))panel.releasePointerCapture(e.pointerId)}catch{}
  drag=null
 }
 function wheel(e){
  const panel=e.target.closest('.quad-pane');if(!panel||!e.deltaY)return
  e.preventDefault();e.stopPropagation()
  update(quadWheel(state,panel.dataset.quadPane,Math.sign(e.deltaY)))
 }
 function outside(e){
  if(!closed&&!root.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}
 }
 function keys(e){
  if(closed)return
  if(e.code==='Escape'||e.code==='KeyQ'&&e.ctrlKey&&e.altKey&&!e.shiftKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();onExit();return}
  // Controls retain accessible keyboard activation; no modeling key may reach
  // App keyboard handlers or the original canvas behind this overlay.
  const control=root.contains(e.target)&&e.target instanceof win.HTMLButtonElement
  if(e.key==='Tab'&&root.contains(e.target))return
  if(control&&['Enter',' '].includes(e.key)){e.stopImmediatePropagation();return}
  e.preventDefault();e.stopImmediatePropagation()
 }
 function focus(e){if(!closed&&!root.contains(e.target))elements[state.active].body.focus({preventScroll:true})}
 function clearDrag(){drag=null}
 root.addEventListener('pointerdown',pointerdown);root.addEventListener('pointermove',move);root.addEventListener('pointerup',end)
 root.addEventListener('pointercancel',end);root.addEventListener('lostpointercapture',end);root.addEventListener('wheel',wheel,{passive:false})
 root.addEventListener('contextmenu',e=>e.preventDefault());root.addEventListener('auxclick',e=>e.preventDefault())
 for(const type of ['pointerdown','click','contextmenu','wheel','mousedown','dblclick'])doc.addEventListener(type,outside,{capture:true,passive:false})
 win.addEventListener('keydown',keys,true);win.addEventListener('blur',clearDrag);doc.addEventListener('focusin',focus,true)
 sync.addEventListener('click',()=>update(quadSetSync(state,!state.sync)));exit.addEventListener('click',onExit)
 update(state);elements.user.body.focus({preventScroll:true})
 function drawGizmo(node,camera){
  const a=gizmoProjection(camera.quaternion)
  const names=[['px','X','#ed6b70'],['py','Y','#6abe6b'],['pz','Z','#719fea']].sort((x,y)=>a[x[0]][2]-a[y[0]][2])
  node.replaceChildren()
  for(const [id,label,color] of names){
   const [x,y]=a[id],line=doc.createElementNS(NS,'line'),dot=doc.createElementNS(NS,'circle'),text=doc.createElementNS(NS,'text')
   for(const [k,v] of Object.entries({x1:40,y1:36,x2:x,y2:y,stroke:color,'stroke-width':1.8}))line.setAttribute(k,v)
   for(const [k,v] of Object.entries({cx:x,cy:y,r:8,fill:color}))dot.setAttribute(k,v)
   for(const [k,v] of Object.entries({x,y:y+3,'text-anchor':'middle',fill:'#141414','font-size':9,'font-weight':700}))text.setAttribute(k,v)
   text.textContent=label;node.append(line,dot,text)
  }
 }
 function render(renderer,scene,prepare,restore){
  if(closed)return
  const w=Math.round(host.clientWidth),h=Math.round(host.clientHeight)
  const rects=quadRects(w,h)
  if(!rects.length)return
  const oldAuto=renderer.autoClear
  renderer.autoClear=true
  try{
   renderer.setScissorTest(true)
   for(const r of rects){
    const output=elements[r.key]
    const camera=quadCamera(state,r.key,r.w,r.h,output.camera);if(!camera)continue
    output.camera=camera
    // Useful observable navigation witness (no private edit state).
    output.body.dataset.target=JSON.stringify(state.panes[r.key].target)
    output.body.dataset.span=String(state.panes[r.key].span)
    output.body.dataset.back=JSON.stringify(state.panes[r.key].back)
    output.body.dataset.projection=r.key==='user'?'PERSP':'ORTHO'
    renderer.setViewport(r.x,r.glY,r.w,r.h);renderer.setScissor(r.x,r.glY,r.w,r.h)
    prepare(camera,r.key);renderer.render(scene,camera);drawGizmo(output.gizmo,camera)
   }
  }finally{renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.autoClear=oldAuto;restore()}
 }
 function close(){
  if(closed)return null
  closed=true;clearDrag()
  for(const type of ['pointerdown','click','contextmenu','wheel','mousedown','dblclick'])doc.removeEventListener(type,outside,true)
  win.removeEventListener('keydown',keys,true);win.removeEventListener('blur',clearDrag);doc.removeEventListener('focusin',focus,true)
  root.remove();host.classList.remove('quad-active');region?.classList.remove('quad-nav-active')
  if(canvas){if(tab===null)canvas.removeAttribute('tabindex');else canvas.setAttribute('tabindex',tab);canvas.focus({preventScroll:true})}
  return state
 }
 return {render,close}
}
