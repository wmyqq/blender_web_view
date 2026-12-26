// Blender 4.3.2 bl_operators.object.SelectCamera chooses the reference
// VIEW_3D's local camera if enabled, otherwise scene.camera. The Blender
// snapshot proves view-layer membership/visibility/selection eligibility;
// no fall back to camera preview, to an arbitrary camera, or to its name.
export function activeCameraTarget(snapshot,reference){
  if(!snapshot||!Array.isArray(snapshot.layout)||!Array.isArray(snapshot.objects))return null
  const layouts=snapshot.layout.filter(layout=>layout?.name===reference)
  if(layouts.length!==1)return null
  const v=layouts[0].view, target=v?.selectionCamera
  if(!target||typeof target.name!=='string'||!target.name||!['LOCAL','SCENE'].includes(target.source))return null
  const actual=target.source==='LOCAL'?v.localCamera:snapshot.sceneCamera
  if(actual?.name!==target.name)return null
  const rows=snapshot.objects.filter(o=>o?.name===target.name)
  if(rows.length!==1||rows[0].kind!=='CAMERA'||rows[0].hidden!==false||
    rows[0].visibleInView!==true||rows[0].selectableInView!==true||
    target.source==='SCENE'&&rows[0].inspection?.sceneCamera!==true)return null
  return target
}
export function selectActiveCamera(current,snapshot,reference){
  const target=activeCameraTarget(snapshot,reference)
  if(!target||!current||!Array.isArray(current.selected))return null
  const byName=new Map(snapshot.objects.map(o=>[o?.name,o]))
  if(byName.size!==snapshot.objects.length||snapshot.objects.some(o=>!o||typeof o.name!=='string'||
    typeof o.visibleInView!=='boolean')||current.selected.some(n=>!byName.has(n)))return null
  // Native default Extend=false invokes object.select_all(DESELECT), then
  // activates the camera and selects it. Only visible selection is cleared.
  const preserved=current.selected.filter(n=>!byName.get(n).visibleInView)
  return {active:target.name,selected:[...new Set([...preserved,target.name])]}
}
