// Convert a face region into its boundary, including exterior edges, holes and
// edges next to hidden faces. Mesh indices follow the native snapshot.
export function regionBoundary(mesh, selectedFaces){
  const {vertices, edges, faces, hidden}=mesh??{}
  if(![vertices,edges,faces,selectedFaces].every(Array.isArray))return []
  const hide={v:new Set(hidden?.v),e:new Set(hidden?.e),f:new Set(hidden?.f)}
  const selected=new Set(selectedFaces.filter(i=>Number.isInteger(i)&&i>=0&&i<faces.length&&!hide.f.has(i)))
  if(!selected.size)return []
  const n=vertices.length
  const key=(a,b)=>Math.min(a,b)*n+Math.max(a,b)
  const map=new Map()
  for(let i=0;i<edges.length;i++){
    const [a,b]=edges[i]
    if(!hide.e.has(i)&&!hide.v.has(a)&&!hide.v.has(b))map.set(key(a,b),i)
  }
  const total=new Uint32Array(edges.length)
  const inside=new Uint32Array(edges.length)
  for(let f=0;f<faces.length;f++){
    const corners=faces[f], selectedFace=selected.has(f)
    for(let j=0;j<corners.length;j++){
      const e=map.get(key(corners[j],corners[(j+1)%corners.length]))
      if(e===undefined)continue
      total[e]++
      if(selectedFace)inside[e]++
    }
  }
  const out=[]
  for(let e=0;e<edges.length;e++){
    if(inside[e]>0&&(total[e]===1||inside[e]<total[e]))out.push(e)
  }
  return out
}
