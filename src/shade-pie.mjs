// Blender 4.3.2 expands the four shading enums in RNA order (W/E/S/N).
export const shadeSlots=Object.freeze([
  {value:'WIREFRAME',direction:'w',arrow:'ArrowLeft',label:'线框着色',enabled:true},
  {value:'SOLID',direction:'e',arrow:'ArrowRight',label:'实心着色',enabled:true},
  {value:'MATERIAL',direction:'s',arrow:'ArrowDown',label:'材质预览',enabled:false},
  {value:'RENDERED',direction:'n',arrow:'ArrowUp',label:'渲染',enabled:false},
].map(Object.freeze))

export const shadeSize=Object.freeze({width:360,height:220})
export function placeShadePie(rect,mouse,inset=8){
  if(!rect||!['left','top','right','bottom'].every(k=>Number.isFinite(rect[k]))||!Number.isFinite(inset)||inset<0)return null
  const x0=rect.left+inset+shadeSize.width/2,x1=rect.right-inset-shadeSize.width/2
  const y0=rect.top+inset+shadeSize.height/2,y1=rect.bottom-inset-shadeSize.height/2
  if(x0>x1||y0>y1)return null
  const hasPointer=Number.isFinite(mouse?.x)&&Number.isFinite(mouse?.y)&&
    mouse.x>=rect.left&&mouse.x<=rect.right&&mouse.y>=rect.top&&mouse.y<=rect.bottom
  return {x:Math.min(x1,Math.max(x0,hasPointer?mouse.x:(x0+x1)/2)),
          y:Math.min(y1,Math.max(y0,hasPointer?mouse.y:(y0+y1)/2))}
}

export function shadeArrow(key){
  return shadeSlots.find(x=>x.enabled&&x.arrow===key)?.value??null
}
