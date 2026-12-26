// The tool's unmodified stroke uses the configured operator mode. Explicit
// Blender keymap properties override it only for this stroke. Circle has
// three RNA modes; Box/Lasso also have XOR and AND in a proven scope.
export const SELECTION_MODES=Object.freeze(['SET','ADD','SUB'])
export const COMBINE_MODES=Object.freeze(['XOR','AND'])
export function selectionStrokeMode(event,configured='SET',allowCombine=false){
  if(![...SELECTION_MODES,...(allowCombine?COMBINE_MODES:[])].includes(configured)||event.altKey||event.metaKey)return null
  if(event.shiftKey&&event.ctrlKey)return allowCombine?'AND':null
  return event.shiftKey?'ADD':event.ctrlKey?'SUB':configured
}
// XOR changes only hits. AND changes previously selected eligible IDs outside
// the gesture, while preserving non-participating IDs (hidden / unselectable,
// or clipped from edit-mode X-Ray's projected iteration).
export function combineSelection(selected,hits,mode,eligible){
  if(!Array.isArray(selected)||!Array.isArray(hits)||!Array.isArray(eligible))return null
  const inside=new Set(hits),before=new Set(selected),scope=new Set(eligible)
  if(!hits.every(id=>scope.has(id)))return null
  if(mode==='XOR')return [...selected.filter(id=>!inside.has(id)),...hits.filter(id=>!before.has(id))]
  if(mode==='AND')return selected.filter(id=>!scope.has(id)||inside.has(id))
  return null
}
