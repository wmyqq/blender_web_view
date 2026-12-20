// Read-only traversal of the base cage, separate from cutting or modifier evaluation.
export function edgeSelection(mesh,seed,kind){
  const {edges,faces}=mesh
  const hiddenV=new Set(mesh.hidden?.v||[]),hiddenE=new Set(mesh.hidden?.e||[]),hiddenF=new Set(mesh.hidden?.f||[])
  const visible=i=>!!edges[i]&&!hiddenE.has(i)&&!edges[i].some(v=>hiddenV.has(v))
  if(!Number.isInteger(seed)||!visible(seed)||(kind!=='loop'&&kind!=='ring'))return []
  const edgeKey=(u,v)=>u<v?u+':'+v:v+':'+u
  const edgeId=new Map(edges.map(([u,v],i)=>[edgeKey(u,v),i]))
  const incidence=edges.map(()=>[])
  const spokes=new Map()
  for(let i=0;i<edges.length;i++) for(const v of edges[i]){
    if(!spokes.has(v))spokes.set(v,[])
    spokes.get(v).push(i)
  }
  const order=faces.map((face,f)=>face.map((v,i)=>{
    const e=edgeId.get(edgeKey(v,face[(i+1)%face.length]))
    if(e!==undefined)incidence[e].push(f)
    return e
  }))
  const selected=new Set([seed])
  if(kind==='ring'){
    // Unlike a cut, selection does not need consistent endpoint orientation.
    const queue=[seed]
    for(let cursor=0;cursor<queue.length;cursor++){
      const i=queue[cursor]
      if(incidence[i].length>2)continue
      for(const f of incidence[i]){
        const boundary=order[f]
        if(hiddenF.has(f)||boundary.length!==4||!boundary.every(visible))continue
        const next=boundary[(boundary.indexOf(i)+2)%4]
        if(selected.has(next)||incidence[next].length>2)continue
        selected.add(next)
        queue.push(next)
      }
    }
    return [...selected]
  }
  // At a regular quad vertex, continue along the sole non-adjacent edge.
  const advance=(incoming,v)=>{
    const around=spokes.get(v)||[]
    if(around.length!==4||incidence[incoming].length!==2||
      around.some(e=>hiddenE.has(e)||edges[e].some(i=>hiddenV.has(i))||
        incidence[e].length!==2||incidence[e].some(f=>hiddenF.has(f)||order[f].length!==4)))return null
    const ring=new Set(around.flatMap(e=>incidence[e]))
    if(ring.size!==4)return null
    const sameFace=new Set(incidence[incoming].flatMap(f=>order[f]))
    const options=around.filter(e=>!sameFace.has(e))
    return options.length===1?options[0]:null
  }
  for(const start of edges[seed]){
    let edge=seed,v=start
    while(true){
      const next=advance(edge,v)
      if(next===null||selected.has(next))break
      selected.add(next)
      edge=next
      v=edges[edge][0]===v?edges[edge][1]:edges[edge][0]
    }
  }
  return [...selected]
}

export function applyEdgeSelection(current,route,extend=false){
  return route.length?[...new Set(extend?[...current,...route]:route)]:current
}
