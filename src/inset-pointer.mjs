// Interaction basis: Blender v4.3.2 editmesh_inset.cc and math_matrix_c.cc.
// This is input mapping only. Blender still validates and produces all topology.
export function insetScale(matrix){
  if(!Array.isArray(matrix)||matrix.length!==16||!matrix.every(Number.isFinite))return null
  const k=Math.hypot(...[0,4,8].map(i=>matrix[i]+matrix[i+1]+matrix[i+2]))/Math.sqrt(3)
  return Number.isFinite(k)&&k>1e-9?k:null
}

function radius(p,c){
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return NaN
  return Math.hypot(p[0]-c[0],p[1]-c[1])
}

export function insetPointer({center,start,worldPerPixel,objectScale}){
  if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite))return null
  const begin=radius(start,center), slope=worldPerPixel/objectScale
  if(!Number.isFinite(begin)||!Number.isFinite(slope)||worldPerPixel<=0||objectScale<=0)return null
  return point=>{
    const now=radius(point,center)
    if(!Number.isFinite(now))return null
    return Math.max(0,(begin-now)*slope)
  }
}
