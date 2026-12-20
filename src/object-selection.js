export const emptySelection=()=>({selected:[],active:null})

// Object-mode viewport XOR is not an unordered toggle. It may keep an
// unselected active object. Outliner Ctrl-click is additive, not XOR.
export function pickObject(state,id,gesture='replace'){
  if(!id)return gesture==='replace'?{selected:[],active:state.active}:state
  const has=state.selected.includes(id)
  if(gesture==='replace')return {selected:[id],active:id}
  if(gesture==='extend')return {selected:has?state.selected:[...state.selected,id],active:id}
  if(gesture==='viewport-xor'){
    if(has&&id===state.active)return {selected:state.selected.filter(v=>v!==id),active:id}
    return {selected:has?state.selected:[...state.selected,id],active:id}
  }
  return state
}

export function activeSelected(state){
  return state.selected.includes(state.active)?state.active:null
}

export function invertVisibleObjects(state,eligible){
  const allowed=new Set(eligible)
  const previous=new Set(state.selected)
  return {
    active:state.active,
    selected:[...state.selected.filter(id=>!allowed.has(id)),...[...allowed].filter(id=>!previous.has(id))]
  }
}

// The active object is independent of the SELECT / DESELECT actions.
export function setObjectSelectionAll(state,eligible,select){
  const allowed=new Set(eligible)
  const selected=select?[...new Set([...state.selected,...allowed])]:
    state.selected.filter(id=>!allowed.has(id))
  return {active:state.active,selected}
}
