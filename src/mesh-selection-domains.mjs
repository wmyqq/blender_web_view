// Ordinary single-domain mode switches: no Blender expand/contract modifier.
const channels={v:'vertices',e:'edges',f:'faces'}
const key=(a,b)=>a<b?a+':'+b:b+':'+a

export function switchMeshSelection(mesh,from,to,ids){
  if(!Object.hasOwn(channels,from)||!Object.hasOwn(channels,to)||!Array.isArray(ids))return []
  const {vertices,edges,faces,hidden}=mesh??{}
  if(![vertices,edges,faces].every(Array.isArray))return []
  const hiddenIds=new Set(hidden?.[from]??[])
  const valid=ids.filter(i=>Number.isInteger(i)&&i>=0&&i<mesh[channels[from]].length&&!hiddenIds.has(i))
  if(from===to||!valid.length)return valid
  const hiddenVerts=new Set(hidden?.v??[])
  const hiddenEdges=new Set(hidden?.e??[])
  const hiddenFaces=new Set(hidden?.f??[])
  const vertexIds=new Set()
  for(const id of valid){
    for(const v of (from==='v'?[id]:mesh[channels[from]][id]))if(!hiddenVerts.has(v))vertexIds.add(v)
  }
  if(to==='v')return [...vertexIds].sort((a,b)=>a-b)
  if(from==='v'&&to==='e'){
    return edges.flatMap(([a,b],i)=>!hiddenEdges.has(i)&&vertexIds.has(a)&&vertexIds.has(b)?[i]:[])
  }
  if(from==='v'&&to==='f'){
    return faces.flatMap((face,i)=>!hiddenFaces.has(i)&&face.every(v=>vertexIds.has(v))?[i]:[])
  }
  if(from==='e'&&to==='f'){
    const selectedKeys=new Set(valid.map(i=>key(...edges[i])))
    return faces.flatMap((face,i)=>!hiddenFaces.has(i)&&face.every((v,j)=>
      !hiddenVerts.has(v)&&selectedKeys.has(key(v,face[(j+1)%face.length])))?[i]:[])
  }
  const edgeKeys=new Set()
  for(const id of valid)faces[id].forEach((v,j,face)=>edgeKeys.add(key(v,face[(j+1)%face.length])))
  return edges.flatMap(([a,b],i)=>!hiddenEdges.has(i)&&vertexIds.has(a)&&vertexIds.has(b)&&edgeKeys.has(key(a,b))?[i]:[])
}

// The ordered history is only direct picks, not the order of a bulk result.
// Match SET/XOR selection history, not Blender's separate active-face cache.
export function pickMeshElement(mesh,mode,selected,history,id,toggle){
  if(!Object.hasOwn(channels,mode))return null
  const items=mesh?.[channels[mode]]
  if(id===null)return toggle?null:{selected:[],history:[]}
  if(!Array.isArray(items)||!Number.isInteger(id)||id<0||id>=items.length||
    mesh.hidden?.[mode]?.includes(id))return null
  if(!toggle)return {selected:[id],history:[id]}
  const prior=history.filter(p=>p!==id&&selected.includes(p)&&!mesh.hidden?.[mode]?.includes(p))
  return selected.includes(id)
    ? {selected:selected.filter(p=>p!==id),history:prior}
    : {selected:[...selected,id],history:[...prior,id]}
}
