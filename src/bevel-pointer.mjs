// Width gesture behavior reference: Blender 4.3.2 editmesh_bevel.cc.
// Width is computed from the original radius in CSS pixels, not integrated.
const distance=(p,c)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
  ? Math.hypot(p[0]-c[0],p[1]-c[1]) : NaN
export function bevelPointer({center,start,worldPerPixel,objectScale}){
  if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite))return null
  const origin=[...center]
  const radius=distance(start,origin),slope=worldPerPixel/objectScale
  if(!Number.isFinite(radius)||!(worldPerPixel>0)||!(objectScale>0)||!Number.isFinite(slope)||slope<=0)return null
  return pointer=>{
    const current=distance(pointer,origin)
    if(!Number.isFinite(current))return null
    return Math.max(0,(current-radius-5)*slope)
  }
}
