// Blender Link's layout data, no Blender source code dependency. Positions
// follow the direction ordering of the Blender Snap pie.
export const snapSlots=Object.freeze([
  {id:'cursor-grid',direction:'w',label:'游标到栅格'},
  {id:'selection-grid',direction:'e',label:'选中项到栅格'},
  {id:'cursor-selection',direction:'s',label:'游标到选中'},
  {id:'selection-cursor',direction:'n',label:'选中项到游标'},
  {id:'selection-cursor-offset',direction:'nw',label:'选中项到游标（保留偏移）'},
  {id:'selection-active',direction:'ne',label:'选中项到活动项'},
  {id:'cursor-origin',direction:'sw',label:'游标到世界原点'},
  {id:'cursor-active',direction:'se',label:'游标到活动项'},
].map(Object.freeze))
export const pieSize=Object.freeze({width:600,height:278})
export function snapPieLayout(bounds,pointer,inset=8){
  const {left,top,right,bottom}=bounds
  if(![left,top,right,bottom,inset].every(Number.isFinite)||inset<0)return null
  const hw=pieSize.width/2, hh=pieSize.height/2
  const x0=left+inset+hw,x1=right-inset-hw,y0=top+inset+hh,y1=bottom-inset-hh
  if(x0>x1||y0>y1)return null
  const inside=Number.isFinite(pointer?.x)&&Number.isFinite(pointer?.y)&&
    pointer.x>=left&&pointer.x<=right&&pointer.y>=top&&pointer.y<=bottom
  return {x:Math.max(x0,Math.min(x1,inside?pointer.x:(left+right)/2)),
    y:Math.max(y0,Math.min(y1,inside?pointer.y:(top+bottom)/2))}
}
