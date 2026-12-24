// Blender 5.3.1 Ctrl+Tab is a pie for mesh objects, but directly toggles
// Object/Pose for non-edit armatures. This Web entry supports only editable
// single meshes; no Pose/paint/sculpt/particle mode is simulated.
// Native mode enum filtered by object_modes.cc mode_compat_test:
// OBJECT, EDIT, SCULPT, VERTEX_PAINT, WEIGHT_PAINT, TEXTURE_PAINT,
// and PARTICLE_EDIT conditionally. The last is shown as an explicit disabled
// conditional placeholder; other object types' modes are not mesh menu items.
export const modeSlots=Object.freeze([
 {id:'object',direction:'w',label:'物体模式',shortcut:'4',supported:true,arrow:'ArrowLeft'},
 {id:'edit',direction:'e',label:'编辑模式',shortcut:'6',supported:true,arrow:'ArrowRight'},
 {id:'sculpt',direction:'s',label:'雕刻模式',shortcut:'2',supported:false,arrow:'ArrowDown'},
 {id:'vertex-paint',direction:'n',label:'顶点绘制',shortcut:'8',supported:false,arrow:'ArrowUp'},
 {id:'weight-paint',direction:'nw',label:'权重绘制',shortcut:'7',supported:false},
 {id:'texture-paint',direction:'ne',label:'纹理绘制',shortcut:'9',supported:false},
 {id:'particle-edit',direction:'sw',label:'粒子编辑（条件项）',shortcut:'1',supported:false}
].map(Object.freeze))
export const modePieActions=Object.freeze(modeSlots.filter(row=>row.supported).map(row=>row.id))
export function canOpenModePie(event,canvas,blocked=false){
 return Boolean(event&&canvas&&!blocked&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
   event.code==='Tab'&&event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey&&
   !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229)
}
export function modePieKey(code,key){
 const number=typeof code==='string'?/^(?:Digit|Numpad)([0-9])$/.exec(code)?.[1]:null
 if(number||!code&&/^[0-9]$/.test(key??''))return modeSlots.find(row=>row.shortcut===(number??key))?.id??null
 return modeSlots.find(row=>row.arrow&&row.arrow===key)?.id??null
}
