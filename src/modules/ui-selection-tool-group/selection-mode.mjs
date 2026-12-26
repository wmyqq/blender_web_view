// The tool's unmodified stroke uses the configured operator mode. The
// explicit Blender keymap properties override it only for this stroke.
export const SELECTION_MODES=Object.freeze(['SET','ADD','SUB'])
export function selectionStrokeMode(event,configured='SET'){
  if(!SELECTION_MODES.includes(configured)||event.altKey||event.metaKey||
    event.shiftKey&&event.ctrlKey)return null
  return event.shiftKey?'ADD':event.ctrlKey?'SUB':configured
}
