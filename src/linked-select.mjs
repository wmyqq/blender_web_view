export function linkedSelection(mesh,mode,source){
  if(!mesh||!['v','e','f'].includes(mode)||!source?.length)return []
  const {vertices,edges,faces}=mesh
  const hidden=Object.fromEntries(['v','e','f'].map(k=>[k,new Set(mesh.hidden?.[k]??[])]))
  const validV=n=>Number.isInteger(n)&&!!vertices[n]&&!hidden.v.has(n)
  const validE=n=>Number.isInteger(n)&&!!edges[n]&&!hidden.e.has(n)&&edges[n].every(validV)
  const walk=(start,next)=>{
    const hits=new Set(start),queue=[...hits]
    for(let j=0;j<queue.length;j++)for(const i of next(queue[j])){
      if(!hits.has(i)){hits.add(i);queue.push(i)}
    }
    return queue
  }
  if(mode==='f'){
    const pair=(a,b)=>a<b?a+':'+b:b+':'+a
    const ids=new Map(edges.map(([a,b],i)=>[pair(a,b),i]))
    const byFace=[], byEdge=new Map()
    const validF=n=>Number.isInteger(n)&&!!faces[n]&&!hidden.f.has(n)&&faces[n].every(validV)
    for(let f=0;f<faces.length;f++){
      if(!validF(f))continue
      const face=faces[f]
      byFace[f]=face.map((v,i)=>ids.get(pair(v,face[(i+1)%face.length]))).filter(validE)
      for(const e of byFace[f]){
        if(!byEdge.has(e))byEdge.set(e,[])
        byEdge.get(e).push(f)
      }
    }
    // In face mode, touching at a vertex is not a shared boundary.
    const expanded=new Set()
    return walk(source.filter(validF),f=>byFace[f].flatMap(e=>{
      if(expanded.has(e))return []
      expanded.add(e)
      return byEdge.get(e)
    }))
  }
  const incident=new Map()
  for(let i=0;i<edges.length;i++){
    if(!validE(i))continue
    for(const v of edges[i]){
      if(!incident.has(v))incident.set(v,[])
      incident.get(v).push(i)
    }
  }
  if(mode==='e'){
    const expanded=new Set()
    return walk(source.filter(validE),i=>edges[i].flatMap(v=>{
      if(expanded.has(v))return []
      expanded.add(v)
      return incident.get(v)
    }))
  }
  return walk(source.filter(validV),v=>(incident.get(v)??[]).map(e=>edges[e][0]===v?edges[e][1]:edges[e][0]))
}

// Linked Pick is intentionally distinct from Ctrl+L. For the native fresh
// vertex/edge defaults there is no delimiter; face mode has a seam delimiter
// and is not implemented here. A loose isolated point is not a traversable
// edge shell in native Linked Pick. Preserve unrelated selections and never
// invent direct pick order for newly selected vertices.
export function linkedPickSelection(mesh,mode,seed,selected,history,deselect=false){
  if(!mesh||!['v','e'].includes(mode)||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.edges)||
    !Array.isArray(selected)||!Array.isArray(history)||typeof deselect!=='boolean')return null
  const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[])
  const visibleV=id=>Number.isSafeInteger(id)&&id>=0&&id<mesh.vertices.length&&!hiddenV.has(id)
  const visibleE=id=>Number.isSafeInteger(id)&&id>=0&&id<mesh.edges.length&&!hiddenE.has(id)&&
    Array.isArray(mesh.edges[id])&&mesh.edges[id].length===2&&mesh.edges[id].every(visibleV)
  const valid=mode==='v'?visibleV:visibleE
  if(!valid(seed)||new Set(selected).size!==selected.length||selected.some(id=>!valid(id)))return null
  const component=linkedSelection(mesh,mode,[seed])
  if(!component.length||mode==='v'&&component.length<2||component.some(id=>!valid(id)))return null
  const group=new Set(component)
  const next=deselect?selected.filter(id=>!group.has(id)):[...new Set([...selected,...component])]
  const retained=new Set(next),old=new Set(selected)
  return {selected:next,history:[...new Set(history.filter(id=>old.has(id)&&retained.has(id)&&valid(id)))],component}
}
