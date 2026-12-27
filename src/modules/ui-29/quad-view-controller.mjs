import {createQuadViewLayout,quadPaneIds} from './quad-view-layout.mjs'

const primaryId='perspective'
const sideIds=Object.freeze(['top','front','right'])
const defaults=Object.freeze({top:'top',front:'front',right:'side'})
// Blender's standard orthographic regions share the axes visible in both
// regions, not each other's hidden/depth axis.
const sideAxes=Object.freeze({top:[0,1],front:[0,2],right:[1,2]})
const names=Object.freeze({top:'顶视',bottom:'底视',front:'前视',back:'后视',side:'右视',left:'左视',iso:'用户'})
const shared=new Set(['setMesh','setState','setReferenceImages','linearPreview','insetPreview','weldPreview','duplicatePreview','clearCubePlacement'])
const poseMethods=new Set(['view','nativeView','project','stepPan','stepRoll','stepOpposite','alignActiveView','stepOrbit',
  'focus','frameAll','frameSelected','localView','showSceneCamera','filmAction'])
const sameCenter=(a,b)=>!!a&&!!b&&a.length===3&&b.length===3&&a.every((v,i)=>Math.abs(v-b[i])<=1e-10)
const validCenter=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
const clonePose=p=>p?{...p,rotation:[...p.rotation],target:[...p.target]}:null
const safeMeta=p=>({view:p.view,projection:p.projection})
const labelFor=p=>p.projection==='camera'?'相机视图':(names[p.view]||names.iso)+(p.projection==='ortho'?'正交':'透视')

// The façade is API-compatible with one ordinary viewport. Each real
// viewport keeps its own renderer, camera, controls, event listeners and
// size-bearing host. Only the active record can originate App/tool writes.
export function createQuadViewController(host,handlers,{createViewport,canSwitch=()=>true,onChange=()=>{},createLayout=createQuadViewLayout}={}){
 if(typeof createViewport!=='function'||typeof canSwitch!=='function'||typeof onChange!=='function')throw Error('Invalid Quad View adapter')
 const records=new Map(),functions=new Map()
 let activeId=primaryId,enabled=false,linked=false,rotationLocked=true,closed=false,transition=false,syncing=false
 let savedPose=null,savedMeta=null,meshArgs=null,stateArgs=null,referenceArgs=null,lastSide='top'
 let draftOwner=null
 let layout
 const active=()=>records.get(activeId)
 const recordPose=p=>clonePose(p?.vp?.currentNativePose?.())
 const centerOf=p=>{
  const c=p?.vp?.quadGetCenter?.()??p?.vp?.currentNativePose?.()?.target
  return validCenter(c)?[...c]:null
 }
 const emitGizmo=p=>{if(p?.lastGizmo&&typeof handlers.gizmo==='function')handlers.gizmo(...p.lastGizmo)}
 function snapshot(){
  const row=active(),meta=row?safeMeta(row):{view:'iso',projection:'persp'}
  return {enabled,activeId,linked,rotationLocked,...meta,pose:recordPose(row),panes:quadPaneIds
    .filter(id=>records.has(id)).map(id=>({id,...safeMeta(records.get(id)),pose:recordPose(records.get(id))}))}
 }
 function notify(){if(!closed&&!transition)onChange(snapshot())}
 function clearPassiveDraft(){
  if(draftOwner===null)return
  const previous=draftOwner;draftOwner=null
  for(const pane of records.values())if(pane.id!==previous)pane.vp?.quadDraftPreview?.(null)
 }
 function relayDraft(p,draft){
  if(!enabled||closed||transition||activeId!==p.id)return
  if(draft==null){clearPassiveDraft();return}
  if(draft.kind!=='vertices'&&draft.kind!=='matrix')return
  if(draftOwner!==null&&draftOwner!==p.id)clearPassiveDraft()
  draftOwner=p.id
  for(const pane of records.values())if(pane!==p)pane.vp?.quadDraftPreview?.(draft)
 }
 function publishPaneGizmo(p){
  if(!closed&&records.get(p.id)===p&&p.lastGizmo)
   layout?.setGizmo?.(p.id,p.lastGizmo[0],view=>choosePaneView(p.id,view),{
    ...safeMeta(p),rotationLocked:enabled&&rotationLocked&&sideIds.includes(p.id),
    canonicalView:defaults[p.id]??null
   })
 }
 function updateLabel(p){layout?.setLabel(p.id,labelFor(p));publishPaneGizmo(p)}
 function syncCenters(origin,reconcile=false){
  if(!enabled||!rotationLocked||!linked||closed||transition||syncing||!sideIds.includes(origin?.id))return
  const c=centerOf(origin)
  if(!c)return
  syncing=true
  try{
   // Re-enable the link by taking the anchor pane's visible axes, then
   // resolving the remaining axis from a pane that actually displays it.
   // This does not change any region's hidden/depth coordinate.
   const reconciled=[...c]
   if(reconcile)for(const axis of [0,1,2]){
    if(sideAxes[origin.id].includes(axis))continue
    const fallback=sideIds.find(id=>sideAxes[id].includes(axis))
    const d=centerOf(records.get(fallback))
    if(d)reconciled[axis]=d[axis]
   }
   for(const id of sideIds){
    const other=records.get(id)
    const old=centerOf(other)
    if(!other||other===origin||!old)continue
    const axes=sideAxes[id].filter(axis=>reconcile||sideAxes[origin.id].includes(axis))
    const next=[...old]
    for(const axis of axes)next[axis]=reconciled[axis]
    if(!sameCenter(next,old))other.vp?.quadSetCenter?.(next)
   }
  }finally{syncing=false}
 }
 function canActivate(id,reason){
  if(closed||transition||!records.has(id))return false
  if(id===activeId)return true
  return canChange(reason,id)
 }
 function canChange(reason,id=activeId){
  const p=active()?.vp
  if(closed||transition||p?.quadBusy?.()||p?.hasGrab?.()||p?.isLassoSelecting?.()||p?.isCircleSelecting?.())return false
  return canSwitch({from:activeId,to:id,reason})!==false
 }
 function activate(id){
  const p=records.get(id)
  if(!p)return false
  const prior=active()
  // The preceding gesture may have finished before its next render
  // emitted the null draft. Never promote a stale passive overlay.
  if(prior!==p)clearPassiveDraft()
  activeId=id
  if(sideIds.includes(id)){lastSide=id;syncCenters(p)}
  emitGizmo(p)
  // UV Project From View and other view-dependent readers must obtain the
  // new active camera even if its native projection did not move.
  handlers.projectionViewChanged?.()
  notify()
  // Tool-handle scopes are gated by active pane. After App camera refs
  // receive the new pane, reapply unchanged shared state so the prior
  // renderer clears handles and the new renderer gets its own.
  if(stateArgs&&prior!==p){
   prior?.vp?.setState(...stateArgs)
   p.vp?.setState(...stateArgs)
  }
  return true
 }
 layout=createLayout(host,{primary:primaryId,onActivate:(id,meta)=>canActivate(id,meta.reason),
  onActivated:(id)=>activate(id)})

 function build(id){
  const p={id,view:'iso',projection:'persp',vp:null,lastGizmo:null}
  records.set(id,p)
  const live=()=>!closed&&!transition&&activeId===id&&records.get(id)===p&&!!p.vp
  const wrapped=new Proxy({},{
   get(_target,key){
    if(key==='gizmo')return (...args)=>{
     p.lastGizmo=args
     // Per-pane gizmos are display-only; inactive renderers may publish
     // their own axes but never call the shared App gizmo callback.
     publishPaneGizmo(p)
     if(live())handlers.gizmo?.(...args)
    }
    if(key==='quadDraftActive')return ()=>enabled&&live()
    if(key==='quadRotationLocked')return ()=>!closed&&enabled&&rotationLocked&&sideIds.includes(id)&&records.get(id)===p
    if(key==='quadDraftChanged')return draft=>{if(live()&&enabled)relayDraft(p,draft)}
    if(key==='orbitStarted')return (projection,key='iso')=>{
     p.view=key;p.projection=projection;updateLabel(p)
     if(live()){
      handlers.orbitStarted?.(projection,key)
      syncCenters(p);notify()
     }
    }
    if(key==='projectionViewChanged'||key==='quadPoseChanged')return (...args)=>{
     if(live()){
      syncCenters(p)
      if(key==='projectionViewChanged')handlers.projectionViewChanged?.(...args)
      else handlers.quadPoseChanged?.(...args)
     }
    }
    const fn=handlers[key]
    // Each region renders its own reference layer. Its specific packed-image
    // HTTP reader retains the App revision/document authorization and may run
    // for passive panes during creation. Other App/tool handlers stay active-only.
    if(key==='loadReferenceImage'&&typeof fn==='function')
     return (...args)=>!closed&&records.get(id)===p?fn(...args):undefined
    return typeof fn==='function'?(...args)=>live()?fn(...args):undefined:fn
   }
  })
  try{p.vp=createViewport(layout.pane(id),wrapped);updateLabel(p);return p}
  catch(error){records.delete(id);throw error}
 }
 const primary=build(primaryId)
 emitGizmo(primary)

 function quadEnter(){
  if(closed||enabled||!canChange('enter'))return false
  const pose=recordPose(primary)
  if(!pose)return false // scene-camera mode does not provide a user pose
  savedPose=pose;savedMeta=safeMeta(primary)
  transition=true
  try{
   if(!layout.enter()){savedPose=null;savedMeta=null;return false}
   for(const id of sideIds){
    const p=build(id)
    if(meshArgs)p.vp.setMesh(meshArgs[0],false,meshArgs[2])
    if(stateArgs)p.vp.setState(...stateArgs)
    if(referenceArgs)p.vp.setReferenceImages?.(...referenceArgs)
    // Native pose provides shared starting target/span/lens; presets
    // change only orientation/projection and retain the initial framing.
    p.vp.nativeView(pose)
    p.vp.view(defaults[id],false)
    p.view=defaults[id];p.projection='ortho';updateLabel(p)
   }
   enabled=true
   activeId=primaryId;lastSide='top'
   for(const p of records.values())updateLabel(p)
  }catch{
   for(const id of sideIds){
    const p=records.get(id)
    if(p){try{p.vp?.close()}catch{};records.delete(id)}
   }
   layout.exit();enabled=false;activeId=primaryId;savedPose=null;savedMeta=null
   return false
  }finally{transition=false}
  emitGizmo(primary);handlers.projectionViewChanged?.();notify();return true
 }
 function quadExit(options={}){
  const force=options===true||options?.force===true
  // Blender's locked quad retains the *current* User (top-right) region
  // when collapsing to one view. In particular, do not discard changes
  // made to User while the active region happened to be another pane.
  const restore=options?.restoreOriginal===true||options?.restore===true
  if(closed||!enabled||(!force&&!canChange('exit',primaryId)))return false
  transition=true
  try{
   // Suppress every retiring pane's callbacks (including global blur and
   // cancellation listeners). Preserve the permanent primary renderer.
   clearPassiveDraft();activeId=primaryId;enabled=false
   for(const id of sideIds){
    const p=records.get(id)
    if(p){try{p.vp.close()}catch{}finally{records.delete(id)}}
   }
   layout.exit()
   if(restore&&savedPose&&savedMeta){
    primary.vp.nativeView(savedPose,savedMeta.view)
    primary.view=savedMeta.view;primary.projection=savedMeta.projection
    updateLabel(primary)
   }
   savedPose=null;savedMeta=null
  }finally{transition=false}
  emitGizmo(primary);handlers.projectionViewChanged?.();notify();return true
 }
 function quadSetActive(id){
  if(closed||!enabled||!records.has(id))return false
  return layout.activate(id,{focus:true,reason:'programmatic'})
 }
 function choosePaneView(id,view){
  if(closed||!enabled||!records.has(id)||!Object.hasOwn(names,view)||!canChange('gizmo',id))return false
  if(!orientationAllowed(records.get(id),'view',[view]))return false
  // Even an active-pane gizmo honors the modal guard (normal pointer
  // activation is a no-op for the current pane). Reorder and focus before
  // applying the view so App's trusted first canvas and refs are current.
  if(!layout.activate(id,{focus:true,reason:'gizmo'}))return false
  if(activeId!==id)return false
  return invoke('view',[view,false])!==false
 }
 function quadSetLinked(value){
  if(typeof value!=='boolean'||closed||!enabled||!canChange('link-center')||(value&&!rotationLocked))return false
  if(linked===value)return true
  linked=value
  if(linked)syncCenters(records.get(sideIds.includes(activeId)?activeId:lastSide),true)
  layout.setLockedCenter?.(value)
  notify();return true
 }
 function quadSetRotationLocked(value){
  if(typeof value!=='boolean'||closed||!enabled||!canChange('rotation-lock'))return false
  if(rotationLocked===value)return true
  rotationLocked=value
  if(!value){
   // Blender's Sync Pan/Zoom requires the standard regions to be locked.
   linked=false
   layout.setLockedCenter?.(false)
   for(const id of sideIds)updateLabel(records.get(id))
  }else{
   // Restore canonical orthographic orientations through the existing
   // view API; fit=false retains each region's center and apparent span.
   transition=true
   try{
    for(const id of sideIds){
     const p=records.get(id)
     p.vp.view(defaults[id],false)
     p.view=defaults[id];p.projection='ortho';updateLabel(p)
    }
   }finally{transition=false}
   emitGizmo(active());handlers.projectionViewChanged?.()
  }
  notify();return true
 }
 function orientationAllowed(p,key,args){
  if(!enabled||!rotationLocked||!sideIds.includes(p?.id))return true
  if(key==='view')return args[0]===defaults[p.id]
  if(key==='project')return args[0]==='ortho'
  return !['stepOrbit','stepRoll','stepOpposite','nativeView','alignActiveView','showSceneCamera'].includes(key)
 }

 function close(){
  if(closed)return
  closed=true;transition=true
  clearPassiveDraft()
  for(const p of records.values()){try{p.vp.close()}catch{}}
  records.clear();functions.clear()
  layout.close()
  delete host.dataset.tool
 }
 function broadcast(key,args){
  if(key==='setMesh'){clearPassiveDraft();meshArgs=[args[0],Boolean(args[1]),args[2]||[]]}
  if(key==='setState'){stateArgs=args;if(args[0]?.tool!=null)host.dataset.tool=args[0].tool}
  if(key==='setReferenceImages')referenceArgs=args
  const p=active()
  if(!enabled||records.size===1){
   const result=p.vp[key]?.(...args)
   if(key==='setMesh'&&args[1]){p.view='iso';p.projection='persp';updateLabel(p)}
   return result
  }
  let result
  // A new archive or object should populate every viewport, not make three
  // preset views perspective through setMesh(...,fit=true).
  const fit=key==='setMesh'&&Boolean(args[1])
  const data=fit?[args[0],false,args[2]||[]]:args
  for(const item of records.values()){
   if(item===p)continue
   item.vp[key]?.(...data)
  }
  result=p.vp[key]?.(...data)
  if(fit)p.vp.frameAll?.()
  syncCenters(p)
  return result
 }
 function invoke(key,args){
  if(closed)return undefined
  if(shared.has(key))return broadcast(key,args)
  const p=active()
  if(!p?.vp||typeof p.vp[key]!=='function')return undefined
  if(!orientationAllowed(p,key,args))return false
  const result=p.vp[key](...args)
  if(poseMethods.has(key)&&result!==false){
   if(key==='view'){
    p.view=args[0];p.projection=args[0]==='iso'?'persp':'ortho'
   }else if(key==='nativeView'){
    p.view=args[1]||'iso';p.projection=args[0]?.projection==='ORTHO'?'ortho':'persp'
   }else if(key==='project')p.projection=args[0]
   else if(key==='showSceneCamera'){
    if(args[0])p.projection='camera'
    else p.projection=recordPose(p)?.projection==='ORTHO'?'ortho':'persp'
   }
   updateLabel(p);syncCenters(p)
   if(enabled)notify()
  }
  return result
 }

 const local={
  quadEnter,quadExit,quadToggle:()=>enabled?quadExit():quadEnter(),quadSetActive,
  quadSnapshot:snapshot,quadActiveId:()=>activeId,quadLinked:()=>linked,quadSetLinked,
  quadRotationLocked:()=>rotationLocked,quadSetRotationLocked,close,
 }
 return new Proxy(local,{
  get(target,key){
   if(Object.hasOwn(target,key))return target[key]
   const method=active()?.vp?.[key]
   if(typeof method!=='function')return method
   if(!functions.has(key))functions.set(key,(...args)=>invoke(key,args))
   return functions.get(key)
  }
 })
}
