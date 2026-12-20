// Blender 4.3.2 compares the squared world lengths with an absolute threshold.
export function similarEdgeLengths(mesh,selected,threshold){
  const {vertices,edges,matrix}=mesh??{}
  if(!Array.isArray(vertices)||!Array.isArray(edges)||!Array.isArray(matrix)||
    matrix.length!==16||!matrix.every(Number.isFinite)||!Array.isArray(selected)||
    !Number.isFinite(threshold)||threshold<0||threshold>1)return null
  const hidden=new Set(mesh.hidden?.e), hiddenVertices=new Set(mesh.hidden?.v)
  const lengths=edges.map(([i,j],id)=>{
    if(hidden.has(id)||hiddenVertices.has(i)||hiddenVertices.has(j))return null
    const a=vertices[i],b=vertices[j],x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2]
    return (matrix[0]*x+matrix[1]*y+matrix[2]*z)**2+
           (matrix[4]*x+matrix[5]*y+matrix[6]*z)**2+
           (matrix[8]*x+matrix[9]*y+matrix[10]*z)**2
  })
  const seeds=[...new Set(selected)].filter(Number.isInteger).map(i=>lengths[i]).filter(Number.isFinite).sort((a,b)=>a-b)
  if(!seeds.length)return null
  const ids=[]
  lengths.forEach((v,j)=>{
    if(!Number.isFinite(v))return
    let lo=0,hi=seeds.length
    while(lo<hi){const mid=(lo+hi)>>>1;if(seeds[mid]<v)lo=mid+1;else hi=mid}
    if(Math.min(Math.abs((seeds[lo]??Infinity)-v),Math.abs((seeds[lo-1]??-Infinity)-v))<=threshold)ids.push(j)
  })
  return ids
}
