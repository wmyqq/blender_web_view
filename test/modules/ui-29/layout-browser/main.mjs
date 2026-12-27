// DOM fixture only. No camera or geometry assertions are simulated here;
// independent App tests exercise all four actual WebGL viewport instances.
if(typeof document!=='undefined'){
 const {createQuadViewLayout,quadPaneIds}=await import('../../../../src/modules/ui-29/quad-view-layout.mjs')
 await import('../../../../src/modules/ui-29/quad-view-controller.css')
 const {gizmoProjection,gizmoEndpoints}=await import('../../../../src/view-camera.js')
 const T=await import('three')
 const host=document.querySelector('#host'),controls=document.querySelector('#shared-controls'),records=[]
 let blocked=null
 const projections={},views={perspective:'iso',top:'top',front:'front',right:'side'}
 const coords={perspective:[5,4,5],top:[0,5,0],front:[0,0,5],right:[5,0,0]}
 function projected(id){const camera=new T.PerspectiveCamera(36,1,.01,1000);camera.position.set(...coords[id]);if(id==='top')camera.up.set(0,0,-1);camera.lookAt(0,0,0);camera.updateMatrixWorld();return gizmoProjection(camera.quaternion)}
 const layout=createQuadViewLayout(host,{onActivate:(id,meta)=>{
  records.push(['activate',id,meta.previous,meta.reason])
  return id!==blocked
 },onActivated:(id,meta)=>records.push(['activated',id,layout.activeId,host.querySelector('canvas')?.dataset.renderer,meta.reason])})
 const made=new Map()
 function mount(id){
  const pane=layout.pane(id),canvas=document.createElement('canvas'),overlay=document.createElement('div')
  canvas.tabIndex=0;canvas.dataset.renderer=id
  overlay.className='mock-overlay';overlay.dataset.owner=id
  canvas.addEventListener('pointerdown',()=>records.push(['renderer',id,layout.activeId,host.querySelector('canvas')?.dataset.renderer]))
  canvas.addEventListener('wheel',()=>records.push(['wheel-renderer',id,layout.activeId,host.querySelector('canvas')?.dataset.renderer]))
  pane.append(canvas,overlay);made.set(id,{pane,canvas,overlay})
  projections[id]=projected(id)
  layout.setGizmo(id,projections[id],view=>{records.push(['view',id,view,layout.activeId]);layout.setGizmoView(id,view,'ortho');return true},{view:views[id],projection:id==='perspective'?'persp':'ortho'})
 }
 mount('perspective')
 const initial=made.get('perspective')
 const identity=()=>layout.pane('perspective')===initial.pane&&
   initial.canvas.parentNode===initial.pane&&initial.overlay.parentNode===initial.pane&&
   [...initial.pane.children].slice(-2)[0]===initial.canvas&&[...initial.pane.children].at(-1)===initial.overlay
 window.quadLayoutFixture={
  enter(){const ok=layout.enter();if(ok){controls.hidden=false;for(const id of quadPaneIds)if(id!=='perspective')mount(id)}return ok},
  exit(){for(const id of quadPaneIds)if(id!=='perspective'){const old=made.get(id);old?.canvas.remove();old?.overlay.remove();made.delete(id)}
   controls.hidden=true;return layout.exit()},
  close:()=>{controls.hidden=true;return layout.close()},activate:(id,focus=false)=>layout.activate(id,{focus}),focus:id=>layout.pane(id)?.querySelector('canvas')?.focus(),
  label:(id,label)=>layout.setLabel(id,label),rotationLock:(id,value)=>layout.setGizmoView(id,views[id],'ortho',value),block:id=>{blocked=id},identity,
  get records(){return [...records]},get active(){return layout.activeId},
  get projections(){return projections},
  gizmos:()=>Object.fromEntries(Object.entries(layout.panes).map(([id,pane])=>[id,{display:getComputedStyle(pane.querySelector('.quad-pane-gizmo')).display,axes:Object.fromEntries(gizmoEndpoints.map(({id:key})=>{const button=pane.querySelector('button[data-axis='+key+']'),path=pane.querySelector('path[data-axis='+key+']');return [key,{x:parseFloat(button.style.left),y:parseFloat(button.style.top),z:parseInt(button.style.zIndex),d:path.getAttribute('d'),label:button.getAttribute('aria-label'),pressed:button.getAttribute('aria-pressed')}]}))}])),
  getOrder:()=>[...host.children].map(x=>x.dataset.pane),
  getLabels:()=>Object.entries(layout.panes).map(([id,pane])=>[id,pane.getAttribute('aria-label'),pane.getAttribute('aria-current')]),
  getRects:()=>Object.fromEntries(Object.entries(layout.panes).map(([id,pane])=>{
   const {x,y,width,height}=pane.getBoundingClientRect()
   return [id,{x,y,width,height,cw:pane.clientWidth,ch:pane.clientHeight}]
  }))
 }
}
