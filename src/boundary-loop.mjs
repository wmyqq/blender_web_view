// Trace visible closed boundaries over Blender topology, not viewport pixels.
// A hidden neighbor never creates a synthetic mesh boundary.
export function expandBoundaryLoops({vertices,edges,faces,hidden}={},seeds){
  if(!Array.isArray(vertices)||!Array.isArray(edges)||!Array.isArray(faces)||!Array.isArray(seeds)||!seeds.length)return null
  if(new Set(seeds).size!==seeds.length||seeds.some(i=>!Number.isInteger(i)||!edges[i]))return null
  const key=(a,b)=>a<b?a+':'+b:b+':'+a
  const edgeId=new Map(edges.map(([a,b],i)=>[key(a,b),i]))
  const faceCount=new Uint32Array(edges.length)
  const hiddenFaces=new Set(hidden?.f||[]),adjacentHidden=new Uint8Array(edges.length)
  faces.forEach((face,fi)=>{
    for(let j=0;j<face.length;j++){
      const i=edgeId.get(key(face[j],face[(j+1)%face.length]))
      if(i!==undefined){faceCount[i]++;if(hiddenFaces.has(fi))adjacentHidden[i]=1}
    }
  })
  const es=new Set(hidden?.e||[]),vs=new Set(hidden?.v||[])
  const eligible=i=>faceCount[i]<=1&&!adjacentHidden[i]&&!es.has(i)&&edges[i].every(v=>!vs.has(v))
  const boundary=new Map()
  edges.forEach(([a,b],i)=>{
    // Build the full boundary graph including blocked edges. Keep hidden
    // edge gaps distinguishable from true branches or interior edges.
    if(faceCount[i]>1)return
    for(const v of [a,b]){
      if(!boundary.has(v))boundary.set(v,[])
      boundary.get(v).push(i)
    }
  })
  if(seeds.some(i=>!eligible(i)))return null
  const visited=new Set()
  for(const start of seeds){
    if(visited.has(start))continue
    const stack=[start];let size=0
    while(stack.length){
      const i=stack.pop()
      if(visited.has(i))continue
      if(!eligible(i))return null
      visited.add(i);size++
      for(const v of edges[i]){
        const neighbors=boundary.get(v)
        if(neighbors.length!==2)return null
        for(const next of neighbors){
          if(faceCount[next]!==faceCount[start])return null
          if(!visited.has(next))stack.push(next)
        }
      }
    }
    if(size<3)return null
  }
  return [...visited].sort((a,b)=>a-b)
}
