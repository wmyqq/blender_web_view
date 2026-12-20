import {canSelectObject} from './outliner-range.js'

// A transient navigation route, not an instruction to edit either object.
export function booleanReturnTarget(route,objects,selection){
  if(!route?.cutter||!route?.owner||route.cutter===route.owner||
    selection?.active!==route.cutter||selection.selected?.length!==1||
    selection.selected[0]!==route.cutter)return null
  const owner=objects?.find(o=>o.name===route.owner)
  const cutter=objects?.find(o=>o.name===route.cutter)
  return owner?.kind==='MESH'&&cutter?.kind==='MESH'&&canSelectObject(owner)&&canSelectObject(cutter)?owner.name:null
}
