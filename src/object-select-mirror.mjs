const supported=new Set(['MESH','CAMERA','LIGHT','EMPTY'])
function validSeedName(name){
  return typeof name==='string'&&!!name&&!name.includes('\0')&&
    new TextEncoder().encode(name).length<=62
}
export function objectMirrorAvailable(current,objects){
  if(!current||!Array.isArray(current.selected)||!Array.isArray(objects)||
    !current.selected.length||current.selected.length>2048)return false
  const byName=new Map(objects.map(o=>[o?.name,o]))
  if(byName.size!==objects.length||objects.some(o=>typeof o?.name!=='string'||typeof o.visibleInView!=='boolean')||
    new Set(current.selected).size!==current.selected.length||current.selected.some(n=>!byName.has(n)))return false
  const visible=current.selected.map(n=>byName.get(n)).filter(o=>o.visibleInView)
  return !!visible.length&&visible.every(o=>supported.has(o.kind)&&o.selectableInView===true&&validSeedName(o.name))
}
export function applyObjectMirrorQuery(current,objects,draft,result){
  if(!objectMirrorAvailable(current,objects)||!draft||!result||result.revision!==draft.revision||
    typeof draft.extend!=='boolean'||result.extend!==draft.extend||
    !Array.isArray(draft.selected)||!Array.isArray(result.selected)||
    draft.selected.length!==current.selected.length||result.selected.length!==draft.selected.length||
    draft.selected.some((n,i)=>n!==current.selected[i]||n!==result.selected[i])||
    !Array.isArray(result.visible)||!Array.isArray(result.steps))return null
  const byName=new Map(objects.map(o=>[o.name,o])),visible=new Set(result.visible)
  if(visible.size!==result.visible.length||[...visible].some(n=>!byName.has(n))||
    objects.some(o=>o.visibleInView!==visible.has(o.name)))return null
  const initial=new Set(current.selected)
  const ordered=result.visible.filter(n=>initial.has(n))
  if(result.steps.length!==ordered.length)return null
  const selected=new Set(current.selected)
  // The native loop acts on the original selected list in view-layer order,
  // not a simultaneous swap. Both sides selected can therefore leave only
  // the first side selected after default replacement.
  for(const [i,step] of result.steps.entries()){
    if(!step||step.source!==ordered[i]||typeof step.flipped!=='string')return null
    if(step.target!==null){
      const target=byName.get(step.target)
      if(step.flipped!==step.target||step.target===step.source||!visible.has(step.target)||
        !target||target.selectableInView!==true||!supported.has(target.kind))return null
      selected.add(step.target)
    }
    if(!draft.extend)selected.delete(step.source)
  }
  return {active:current.active,selected:[...selected]}
}
