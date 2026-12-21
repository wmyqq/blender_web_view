import {switchMeshSelection} from '../../mesh-selection-domains.mjs'

const domains=['v','e','f']

// Report editable cage domains using the same semantics as a mode switch.
export function selectionStatus(mesh,mode,ids,{editing=false,previewing=false}={}){
  if(!Array.isArray(mesh?.count))return null
  const totals=mesh.count.slice(0,3)
  if(!editing||previewing||!mesh.editable||mesh.tooLarge||mesh.objectHidden)return {totals,selected:null}
  const active=[...new Set(switchMeshSelection(mesh,mode,mode,ids))]
  if(!active.length)return {totals,selected:[0,0,0]}
  return {
    totals,
    selected:domains.map(domain=>domain===mode?active.length:switchMeshSelection(mesh,mode,domain,active).length),
  }
}
