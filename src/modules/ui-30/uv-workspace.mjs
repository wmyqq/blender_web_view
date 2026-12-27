// Blender 4.3.2 factory UV Editing workspace measured from RNA:
// IMAGE_EDITOR/UV (802×1034), VIEW_3D (783×1034), adjacent 1px border;
// right Outliner (333×182), Properties (333×851), no timeline.
export const UV_WORKSPACE='UV Editing'
const near=(a,b)=>Math.abs(a-b)<=3
const right=a=>a.x+a.w,bottom=a=>a.y+a.h
const valid=a=>['x','y','w','h'].every(k=>Number.isFinite(a?.[k]))&&a.w>0&&a.h>0
export const factoryUvPanels=Object.freeze({
 source:false,left:100*1586/(1586+333),outliner:100*182/(182+851),timeline:null,uvSplit:100*802/(802+783),
})
export function deriveUvWorkspace(workspace){
 const areas=workspace?.areas
 if(workspace?.name!==UV_WORKSPACE||!Array.isArray(areas)||areas.length!==4||!areas.every(valid))return {...factoryUvPanels}
 const uv=areas.find(a=>a.kind==='IMAGE_EDITOR'&&a.ui==='UV')
 const v=areas.find(a=>a.kind==='VIEW_3D'),o=areas.find(a=>a.kind==='OUTLINER'),p=areas.find(a=>a.kind==='PROPERTIES')
 if(!uv||!v||!o||!p||!near(uv.y,v.y)||!near(uv.h,v.h)||!near(right(uv),v.x)||
    !near(right(v),o.x)||!near(o.x,p.x)||!near(o.w,p.w)||
    !near(bottom(p),o.y)||!near(bottom(o),bottom(v))||!near(p.y,v.y))return {...factoryUvPanels}
 const combined=right(v)-uv.x
 return {source:true,left:100*combined/(combined+o.w),outliner:100*o.h/(o.h+p.h),timeline:null,uvSplit:100*uv.w/(uv.w+v.w)}
}
// Both editors remain side by side; extremely narrow regions use a feasible
// symmetric minimum instead of creating a negative or overflowing track.
export function uvWorkspaceSplit(width,percent,minimum=160){
 if(!Number.isFinite(width)||width<2)return {left:0,right:0,percent:50}
 const room=Math.max(1,Math.floor(width)-1)
 const min=Math.min(minimum,Math.floor(room/2))
 const ratio=Number.isFinite(percent)?percent:50
 const left=Math.max(min,Math.min(room-min,Math.round(room*ratio/100)))
 return {left,right:room-left,percent:100*left/room}
}
