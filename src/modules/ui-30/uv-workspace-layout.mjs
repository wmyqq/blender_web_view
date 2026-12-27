// Blender 4.3.2 factory-startup, bpy.data.screens['UV Editing'].areas.
// Native areas use lower-left coordinates. The editor band below excludes the
// native Outliner/Properties column: UI-01 owns those sibling areas.
export const NATIVE_UV_WORKSPACE = Object.freeze({
  blender:'4.3.2', screen:'UV Editing',
  uv:Object.freeze({type:'IMAGE_EDITOR',uiType:'UV',x:0,y:20,width:802,height:1034}),
  viewport:Object.freeze({type:'VIEW_3D',uiType:'VIEW_3D',x:803,y:20,width:783,height:1034}),
  outliner:Object.freeze({type:'OUTLINER',x:1587,y:872,width:333,height:182}),
  properties:Object.freeze({type:'PROPERTIES',x:1587,y:20,width:333,height:851}),
});
export const DEFAULT_UV_RATIO=NATIVE_UV_WORKSPACE.uv.width/(
  NATIVE_UV_WORKSPACE.uv.width+NATIVE_UV_WORKSPACE.viewport.width);
export const UV_STACK_BREAKPOINT=550;
const margins={x:[220,300],y:[120,160]};
const dimension=value=>{
  if(!Number.isSafeInteger(value)||value<0)throw new RangeError('Invalid workspace size');
  return value;
};
const normalized=value=>{
  if(!Number.isFinite(value)||value<0||value>1)throw new RangeError('Invalid UV split ratio');
  return value;
};
const rect=(x,y,w,h)=>({x,y,w,h});

/** CSS client pixels; wide areas are left/right, constrained hosts stack top/bottom. */
export function arrangeUvWorkspace(width,height,ratio=DEFAULT_UV_RATIO,open=true){
  width=dimension(width);height=dimension(height);ratio=normalized(ratio);
  if(!open)return {width,height,open:false,axis:null,uv:null,viewport:rect(0,0,width,height),
    separator:null,firstSize:0,total:0,minFirst:0,maxFirst:0,ratio};
  const axis=width>UV_STACK_BREAKPOINT?'x':'y', horizontal=axis==='x';
  const extent=horizontal?width:height, gap=extent>=3?1:0, total=extent-gap;
  const [minA,minB]=margins[axis];
  // Preserve both regions when space is cramped. Scale minima down only in the
  // fallback layout rather than forcing horizontal/vertical overflow.
  const minFirst=total>=minA+minB?minA:Math.floor(total*minA/(minA+minB));
  const minSecond=total>=minA+minB?minB:Math.floor(total*minB/(minA+minB));
  const lo=total>=2?Math.max(1,minFirst):minFirst;
  const hi=total>=2?total-Math.max(1,minSecond):total-minSecond;
  const firstSize=Math.max(lo,Math.min(hi,Math.round(total*ratio))),second=total-firstSize;
  const uv=horizontal?rect(0,0,firstSize,height):rect(0,0,width,firstSize);
  const viewport=horizontal?rect(firstSize+gap,0,second,height):rect(0,firstSize+gap,width,second);
  const separator=gap?(horizontal?rect(firstSize,0,1,height):rect(0,firstSize,width,1)):null;
  return {width,height,open:true,axis,uv,viewport,separator,firstSize,total,minFirst:lo,maxFirst:hi,ratio};
}

export function resizeUvWorkspace(layout,pixels){
  if(!Number.isFinite(pixels))throw new RangeError('Invalid UV separator position');
  if(!layout?.open||!layout.separator||layout.total<2||layout.minFirst===layout.maxFirst)return layout?.ratio??DEFAULT_UV_RATIO;
  const current=layout.firstSize;
  const next=Math.max(layout.minFirst,Math.min(layout.maxFirst,Math.round(pixels)));
  // Do not replace the preferred native/previous ratio with a constrained
  // temporary resize if the separator did not move at this host size.
  return next===current?layout.ratio:next/layout.total;
}
