import {pickObject} from './object-selection.js'
export const isVisibleSupportedObject=o=>!!o&&!o.hidden&&['MESH','CAMERA','LIGHT','EMPTY'].includes(o.kind)
export const canSelectObject=o=>isVisibleSupportedObject(o)&&o.selectableInView!==false
export const rowKey=(collection,name)=>JSON.stringify([collection,name])

export function visibleObjectRows(groups,closed){
  return groups.flatMap(([group,objects])=>closed.has(group)?[]:
    objects.filter(canSelectObject)
      .map(o=>({key:rowKey(group,o.name),name:o.name})))
}

// Select from the active visible, selected row without moving the anchor.
// This Outliner command is intentionally distinct from the viewport XOR.
export function outlinerRange(state,rows,anchorKey,targetKey,extend=false){
  const to=rows.findIndex(row=>row.key===targetKey)
  if(to<0)return {state,anchorKey}
  const target=rows[to]
  const from=anchorKey===null?rows.findIndex(row=>row.name===state.active):
    rows.findIndex(row=>row.key===anchorKey&&row.name===state.active)
  if(from<0||!state.selected.includes(state.active)){
    return {state:pickObject(state,target.name,extend?'extend':'replace'),anchorKey:target.key}
  }
  const section=rows.slice(Math.min(from,to),Math.max(from,to)+1).map(row=>row.name)
  return {state:{selected:[...new Set([...(extend?state.selected:[]),...section])],active:state.active},
    anchorKey:rows[from].key}
}
