// Convert native (Blender-local) triangle corner normals to indexed render
// attributes. Blender's vertex IDs occupy their original slots. Separate
// slots exist only where the same source point has different corner normals.
export function nativeCornerSurface(vertices,triangles,triNormals,triangleIds){
  if(!Array.isArray(triNormals)||triNormals.length!==triangles.length||!triangleIds.length)return null
  const positions=[],normals=new Array(vertices.length*3).fill(0),indices=[]
  for(const [x,y,z] of vertices)positions.push(x,z,-y)
  const first=new Array(vertices.length),splits=new Map(),copies=new Map()
  const key=n=>n.join(',')
  function slot(id,normal){
    let result=id
    const previous=first[id]
    if(!previous)first[id]=normal
    else{
      if(previous[0]===normal[0]&&previous[1]===normal[1]&&previous[2]===normal[2])return id
      let choices=splits.get(id)
      if(!choices){choices=new Map();splits.set(id,choices);copies.set(id,[])}
      const k=key(normal),existing=choices.get(k)
      if(existing!==undefined)return existing
      result=positions.length/3
      const [x,y,z]=vertices[id]
      positions.push(x,z,-y)
      choices.set(k,result)
      copies.get(id).push(result)
    }
    const [x,y,z]=normal,offset=result*3
    normals[offset]=x;normals[offset+1]=z;normals[offset+2]=-y
    return result
  }
  for(const i of triangleIds){
    const t=triangles[i],corner=triNormals[i]
    if(!t||!Array.isArray(corner)||corner.length!==3)return null
    for(let j=0;j<3;j++){
      const n=corner[j]
      if(!vertices[t[j]]||!Array.isArray(n)||n.length!==3||!n.every(Number.isFinite))return null
      indices.push(slot(t[j],n))
    }
  }
  return {positions,normals,indices,copies}
}

export function moveCornerVertex(position,copies,id,x,y,z){
  position.setXYZ(id,x,y,z)
  const slots=copies?.get(id)
  if(slots)for(const copy of slots)position.setXYZ(copy,x,y,z)
}
