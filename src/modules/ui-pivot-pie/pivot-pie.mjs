// Blender 5.3.1 VIEW3D_MT_pivot_pie (space_view3d.py:6277–6297),
// mesh Edit mode, five RNA pivot items in native pie order. PERIOD is
// the ordinary key, not NUMPAD_PERIOD (View Selected) or modified period.
// Only the two existing Web numeric edit R/S pivots are actionable.
import {viewPieLayout} from '../ui-view-pie/view-pie.mjs'
export const pivotSlots=Object.freeze([
 {id:'BOUNDING_BOX_CENTER',direction:'w',label:'包围盒中心',shortcut:'4',arrow:'ArrowLeft'},
 {id:'CURSOR',direction:'e',label:'3D 游标',shortcut:'6',arrow:'ArrowRight',supported:true},
 {id:'INDIVIDUAL_ORIGINS',direction:'s',label:'各自原点',shortcut:'2',arrow:'ArrowDown'},
 {id:'MEDIAN_POINT',direction:'n',label:'选点中心',detail:'Blender 质心位置菜单项；此实现仅取选中唯一顶点的平均位置，供网页 R/S 使用',shortcut:'8',arrow:'ArrowUp',supported:true},
 {id:'ACTIVE_ELEMENT',direction:'nw',label:'活动元素',shortcut:'7'}
].map(Object.freeze))
export const pivotActions=Object.freeze(pivotSlots.filter(x=>x.supported).map(x=>x.id))
export function pivotPieArrow(key){return pivotSlots.find(row=>row.arrow===key)?.id??null}
export function pivotPieNumber(code,key){
 const match=typeof code==='string'?/^(?:Digit|Numpad)([24678])$/.exec(code):null
 const number=match?.[1]??(!code&&/^[24678]$/.test(key??'')?key:null)
 return pivotSlots.find(row=>row.shortcut===number)?.id??null
}
export function canOpenPivotPie(event,canvas,blocked=false){
 return Boolean(event&&canvas&&!blocked&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
  event.code==='Period'&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey&&
  !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229)
}
export const pivotPieLayout=viewPieLayout
