// Edges in the input selection are barriers between adjacent faces.
// Work in mesh snapshot order; Blender's radial tie order can differ.
export function loopRegion(mesh, selectedEdges, preferLarger=false){
  const {vertices, edges, faces, hidden}=mesh??{}
  if(![vertices,edges,faces,selectedEdges].every(Array.isArray))return []
  const hideV=new Set(hidden?.v), hideE=new Set(hidden?.e), hideF=new Set(hidden?.f)
  const visible=i=>!hideE.has(i)&&edges[i].every(v=>!hideV.has(v))
  const cuts=new Set(selectedEdges.filter(i=>Number.isInteger(i)&&i>=0&&i<edges.length&&visible(i)))
  if(!cuts.size)return []
  const key=(a,b)=>Math.min(a,b)*vertices.length+Math.max(a,b)
  const ids=new Map(edges.map(([a,b],i)=>[key(a,b),i]))
  const adjacent=edges.map(()=>[])
  const sides=faces.map((vs,f)=>vs.flatMap((v,j)=>{
    const e=ids.get(key(v,vs[(j+1)%vs.length]))
    if(e===undefined)return []
    adjacent[e].push(f)
    return [e]
  }))
  const groups=[], groupId=new Int32Array(faces.length).fill(-1)
  const traversed=new Uint8Array(edges.length)
  for(let f=0;f<faces.length;f++){
    if(groupId[f]>=0)continue
    const id=groups.length, queue=[f], perimeter=new Set()
    groupId[f]=id
    for(let j=0;j<queue.length;j++){
      for(const e of sides[queue[j]]){
        if(cuts.has(e)){perimeter.add(e);continue}
        if(traversed[e])continue
        traversed[e]=1
        for(const g of adjacent[e]){
          if(groupId[g]<0){groupId[g]=id;queue.push(g)}
        }
      }
    }
    groups.push({faces:queue,perimeter})
  }
  const ordered=[...cuts].sort((a,b)=>adjacent[b].length-adjacent[a].length||a-b)
  function choose(larger){
    const visited=new Set(), consumed=new Set(), chosen=[]
    let count=0
    for(const e of ordered){
      if(consumed.has(e))continue
      let best=-1
      for(let k=0, n=adjacent[e].length;k<n;k++){
        // On mesh-to-BMesh conversion the last added face anchors the radial ring.
        const f=adjacent[e][(k+n-1)%n]
        const id=groupId[f]
        if(visited.has(id))continue
        visited.add(id)
        const size=groups[id].faces.length
        if(best<0||(larger?size>=groups[best].faces.length:size<groups[best].faces.length))best=id
      }
      if(best<0)continue
      const g=groups[best]
      count+=g.faces.length
      chosen.push(g)
      for(const boundary of g.perimeter)consumed.add(boundary)
    }
    return {chosen,count}
  }
  const a=choose(false), b=choose(true)
  const result=preferLarger?(b.count>a.count?b:a):(a.count<=b.count?a:b)
  const out=new Set()
  for(const g of result.chosen)for(const f of g.faces){
    if(!hideF.has(f))for(const e of sides[f])if(visible(e))out.add(e)
  }
  return [...out].sort((a,b)=>a-b)
}
