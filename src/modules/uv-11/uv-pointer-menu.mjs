// Blender 4.3.2 VIEW3D_MT_uv_map / IMAGE_MT_uvs_unwrap.
// Keep product-only UV editor extensions out of the native U popup.
const leaf=(id,label)=>Object.freeze({id,label})
const sep=id=>Object.freeze({id,separator:true})
const unwrap=Object.freeze([
 leaf('uv-unwrap-ANGLE_BASED','基于角度（Angle Based）'),
 leaf('uv-unwrap-CONFORMAL','保角（Conformal）'),
 leaf('uv-unwrap-minimum-stretch','最小拉伸（Minimum Stretch）'),
 sep('uv-unwrap-projections'),
 leaf('uv-smart-project','智能 UV 投影'),
 leaf('uv-lightmap-pack','光照贴图打包'),
 leaf('uv-follow-active-quads','沿活动四边面展开'),
 sep('uv-unwrap-primitives'),
 leaf('uv-cube-project','立方体投影'),
 leaf('uv-cylinder-project','圆柱体投影'),
 leaf('uv-sphere-project','球体投影')
])
export const uvPointerRows=Object.freeze([
 Object.freeze({id:'uv-unwrap-menu',label:'展开',children:unwrap}),
 sep('uv-project-sep'),
 leaf('uv-project-view','从视角投影'),
 leaf('uv-project-view-bounds','从视角投影（边界）'),
 sep('uv-seam-sep'),
 leaf('mark-seam','标记接缝'),
 leaf('clear-seam','清除接缝'),
 sep('uv-reset-sep'),
 leaf('uv-reset','重置所选面 UV…')
])
export function canOpenUvMenu(event,canvas,display,blocked=false){
 return !!event&&!!canvas&&display==='edit'&&!blocked&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
  event.code==='KeyU'&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey&&
  !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229
}
export function uvMenuLeafIds(rows=uvPointerRows){
 return rows.flatMap(r=>r.children?uvMenuLeafIds(r.children):r.separator?[]:[r.id])
}
// Use the current shared top-bar registry, not a second implementation of UV eligibility.
export function uvMenuAllowed(liveRows){
 const result=new Set()
 function collect(rows){for(const row of rows??[])if(row.children)collect(row.children);else if(row.enabled===true&&typeof row.run==='function')result.add(row.id)}
 collect(liveRows)
 return uvMenuLeafIds().filter(id=>result.has(id))
}
export function uvMenuRowEnabled(row,allowed){
 return !row.separator&&(row.children?true:allowed.includes(row.id))
}
export function uvMenuStep(rows,allowed,active,step){
 const ids=rows.filter(r=>uvMenuRowEnabled(r,allowed)).map(r=>r.id)
 if(!ids.length)return null
 const i=ids.indexOf(active)
 return ids[i<0?(step<0?ids.length-1:0):(i+step+ids.length)%ids.length]
}

// A submenu is taller than its parent and can use an independently clamped
// vertical anchor. Before measurement, cap it at the remaining visible space;
// after measurement, move it up by only what is needed. Both states guarantee
// a scrolling popup never extends beyond the same clipped canvas bounds.
export function fitUvSubmenu(main,side,bounds,naturalHeight=null,inset=4){
 if(!main||!bounds)return null
 const top=bounds.top+inset,bottom=bounds.bottom-inset,left=bounds.left+inset,right=bounds.right-inset
 const width=Math.min(main.width,right-left)
 if(!(bottom>top&&width>0))return null
 const height=Number.isFinite(naturalHeight)&&naturalHeight>0?Math.min(naturalHeight,bottom-top):0
 const x=Math.min(Math.max(main.x+(side==='right'?main.width:side==='left'?-main.width:0),left),right-width)
 const y=Math.min(Math.max(main.y,top),bottom-height)
 return {x,y,width,maxHeight:bottom-y}
}
