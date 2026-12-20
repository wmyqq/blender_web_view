// Blender measures the Newell area vector after applying object-to-world's 3x3.
export function similarFaceArea(mesh, selected, threshold) {
  return similarFaceMetric(mesh,selected,threshold,'AREA')
}
export function similarFaceMetric(mesh, selected, threshold, metric) {
  const {vertices,faces,matrix}=mesh??{}
  if(!['AREA','PERIMETER'].includes(metric)||!Array.isArray(vertices)||!Array.isArray(faces)||!Array.isArray(matrix)||
    matrix.length!==16||!matrix.every(Number.isFinite)||!Array.isArray(selected)||
    !Number.isFinite(threshold)||threshold<0||threshold>1)return null
  const hidden=new Set(mesh.hidden?.f)
  const points=vertices.map(([x,y,z])=>[matrix[0]*x+matrix[1]*y+matrix[2]*z,
    matrix[4]*x+matrix[5]*y+matrix[6]*z,matrix[8]*x+matrix[9]*y+matrix[10]*z])
  const area=(face)=>{
    let a=0,b=0,c=0,length=0
    for(let j=0;j<face.length;j++){
      const [x,y,z]=points[face[j]], [u,v,w]=points[face[(j+1)%face.length]]
      if(metric==='PERIMETER')length+=Math.hypot(u-x,v-y,w-z)
      else{a+=(y-v)*(z+w); b+=(z-w)*(x+u); c+=(x-u)*(y+v)}
    }
    return metric==='PERIMETER'?length:Math.hypot(a,b,c)*0.5
  }
  const areas=faces.map(f=>area(f)), seeds=[...new Set(selected)].filter(i=>Number.isInteger(i)&&i>=0&&i<faces.length&&!hidden.has(i))
  if(!seeds.length||!areas.every(Number.isFinite))return null
  const values=seeds.map(i=>areas[i]).sort((a,b)=>a-b)
  const ids=[]
  for(const [i,value] of areas.entries()){
    if(hidden.has(i))continue
    let lo=0,hi=values.length
    while(lo<hi){const m=(lo+hi)>>>1;if(values[m]<value)lo=m+1;else hi=m}
    if(Math.min(Math.abs((values[lo]??Infinity)-value),Math.abs((values[lo-1]??-Infinity)-value))<=threshold)ids.push(i)
  }
  return ids
}
