// Blender 4.3.2 default Windows/Linux keymap; canvas only is enforced by the
// app. In a browser this triggers downloading the existing saved .blend.
export function blendSaveKey(e){
  if(e?.code!=='KeyS'||!e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing)return null
  return e.shiftKey?'named':'quick'
}

// Modifier state is kept exact: Ctrl+Shift+O and Ctrl+Alt+O do not open files.
export function blendOpenKey(e){
  return !!e && e.code==='KeyO'&&e.ctrlKey===true&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing
}
