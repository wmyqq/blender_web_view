// Blender 5.3.1 VIEW3D_MT_view_pie expands view_axis's RNA order,
// then Camera and View Selected. See view3d_navigate_view_axis.cc:35–42,
// interface.cc:1612–1624 and interface_handlers.cc:11831–11856.
// Only names and directional order are mirrored; actions use existing Web routes.
import {visibleViewport} from '../ui-05/add-menu.mjs'
export const viewSlots=Object.freeze([
 {id:'left',direction:'w',label:'左视',shortcut:'4',viewportShortcut:'Ctrl Num3',arrow:'ArrowLeft'},
 {id:'side',direction:'e',label:'右视',shortcut:'6',viewportShortcut:'Num3',arrow:'ArrowRight'},
 {id:'bottom',direction:'s',label:'底视',shortcut:'2',viewportShortcut:'Ctrl Num7',arrow:'ArrowDown'},
 {id:'top',direction:'n',label:'顶视',shortcut:'8',viewportShortcut:'Num7',arrow:'ArrowUp'},
 {id:'front',direction:'nw',label:'前视',shortcut:'7',viewportShortcut:'Num1'},
 {id:'back',direction:'ne',label:'后视',shortcut:'9',viewportShortcut:'Ctrl Num1'},
 {id:'camera',direction:'sw',label:'场景相机',shortcut:'1',viewportShortcut:'Num0'},
 {id:'frame',direction:'se',label:'框入选中',shortcut:'3',viewportShortcut:'Num.'}
].map(Object.freeze))
export const viewPieActions=Object.freeze([...viewSlots.map(x=>x.id),'iso'])
export function viewPieArrow(key){return viewSlots.find(row=>row.arrow===key)?.id??null}
export function viewPieNumber(code,key){
 const match=typeof code==='string'?/^(?:Digit|Numpad)([12346789])$/.exec(code):null
 const number=match?.[1]??(!code&&/^[12346789]$/.test(key??'')?key:null)
 return viewSlots.find(row=>row.shortcut===number)?.id??null
}
export function canOpenViewPie(event,canvas,blocked=false){
 return Boolean(event&&canvas&&!blocked&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
   event.code==='Backquote'&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey&&
   !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229)
}
export function viewPieLayout(rect,point,width,height){
 const bounds=visibleViewport(rect,width,height)
 if(!bounds||bounds.width<120||bounds.height<100)return null
 const pie=bounds.width>=516&&bounds.height>=276
 const w=pie?500:Math.min(250,bounds.width-16),h=pie?260:Math.min(400,bounds.height-16)
 const inside=Number.isFinite(point?.x)&&Number.isFinite(point?.y)&&
   point.x>=bounds.left&&point.x<=bounds.right&&point.y>=bounds.top&&point.y<=bounds.bottom
 const x=inside?point.x:(bounds.left+bounds.right)/2,y=inside?point.y:(bounds.top+bounds.bottom)/2
 return {pie,left:Math.max(bounds.left+8,Math.min(bounds.right-w-8,x-w/2)),
   top:Math.max(bounds.top+8,Math.min(bounds.bottom-h-8,y-h/2)),width:w,height:h}
}
