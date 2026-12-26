// Blender 4.3.2 rna_enum_object_type_items, including native separators.
// Only types the current viewport/outliner can really select are enabled.
export const objectSelectTypeRows=Object.freeze([
  ['MESH','网格'],['CURVE','曲线'],['SURFACE','曲面'],['META','融球'],['FONT','文本'],
  ['CURVES','毛发曲线'],['POINTCLOUD','点云'],['VOLUME','体积'],['GPENCIL','蜡笔'],['GREASEPENCIL','蜡笔 v3'],
  null,['ARMATURE','骨架'],['LATTICE','晶格'],null,['EMPTY','空物体'],null,['LIGHT','灯光'],
  ['LIGHT_PROBE','光照探针'],null,['CAMERA','相机'],null,['SPEAKER','扬声器']
])
const supported=new Set(['MESH','EMPTY','LIGHT','CAMERA'])
export function objectSelectTypeSupported(kind){return supported.has(kind)}

// object.select_by_type defaults extend=false, clears the visible selection
// first, then selects the matching selectable native type. With extend=true it
// only adds matches. The active object is independent of the selected set.
// Browser scope matches the existing normal view-layer selection domain.
// Hidden selection stays untouched; unselectable/unsupported rows are never
// added. Native visibility/selection restrictions themselves are unchanged.
export function selectObjectsByType(current,objects,kind,extend=false){
  if(!current||!Array.isArray(current.selected)||!Array.isArray(objects)||!supported.has(kind)||typeof extend!=='boolean')return null
  if(objects.some(o=>!o||typeof o.name!=='string'||!o.name||
      typeof o.hidden!=='boolean'||typeof o.selectableInView!=='boolean')||
    new Set(objects.map(o=>o.name)).size!==objects.length)return null
  const eligible=objects.filter(o=>supported.has(o.kind)&&o.hidden===false&&o.selectableInView===true)
  const byName=new Map(objects.map(o=>[o.name,o]))
  if(current.selected.some(n=>!byName.has(n)))return null
  const matches=eligible.filter(o=>o.kind===kind).map(o=>o.name)
  const preserved=extend?current.selected:current.selected.filter(n=>byName.get(n).hidden)
  return {active:current.active,selected:[...new Set([...preserved,...matches])]}
}
