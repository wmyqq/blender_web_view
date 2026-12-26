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

// The native fresh pure-face Linked Pick default is Seam. Verify complete
// original boundary topology and the actual seam edge indices first; the
// existing edge-adjacency face walk can then use a temporary barrier mask.
// Do not change the separate Ctrl+L route or the original mesh's hide flags.
function faceLinkedPickSource(mesh){
  if(!Array.isArray(mesh.faces)||!mesh.faces.length||!Array.isArray(mesh.seamEdges)||
    !['v','e','f'].every(k=>Array.isArray(mesh.hidden?.[k])))return null
  const index=(id,count)=>Number.isSafeInteger(id)&&id>=0&&id<count
  const counts=[mesh.vertices.length,mesh.edges.length,mesh.faces.length]
  if(Array.isArray(mesh.count)&&(mesh.count.length!==3||mesh.count.some((n,i)=>n!==counts[i])))return null
  if(['v','e','f'].some((k,i)=>new Set(mesh.hidden[k]).size!==mesh.hidden[k].length||
    mesh.hidden[k].some(id=>!index(id,counts[i])))||
    new Set(mesh.seamEdges).size!==mesh.seamEdges.length||mesh.seamEdges.some(id=>!index(id,counts[1])))return null
  const pair=(a,b)=>a<b?a+':'+b:b+':'+a,edges=new Set()
  for(const edge of mesh.edges){
    if(!Array.isArray(edge)||edge.length!==2||edge[0]===edge[1]||!edge.every(v=>index(v,counts[0])))return null
    const k=pair(...edge)
    if(edges.has(k))return null
    edges.add(k)
  }
  const hiddenF=new Set(mesh.hidden.f),hiddenV=new Set(mesh.hidden.v)
  for(const [id,face] of mesh.faces.entries()){
    if(!Array.isArray(face)||face.length<3||new Set(face).size!==face.length||
      !face.every(v=>index(v,counts[0]))||!face.every((v,i)=>edges.has(pair(v,face[(i+1)%face.length]))))return null
    // A visible face with hidden vertices is not a coherent ordinary cage.
    // Refuse a missing/inconsistent hide domain rather than changing reach.
    if(!hiddenF.has(id)&&face.some(v=>hiddenV.has(v)))return null
  }
  return {...mesh,hidden:{...mesh.hidden,e:[...new Set([...mesh.hidden.e,...mesh.seamEdges])]}}
}

// Linked Pick is distinct from Ctrl+L: no delimiter in the fresh point/edge
// defaults, seam delimiter in pure face mode. A loose isolated point is not
// a traversable edge shell. Preserve unrelated selections and manual history.
export function linkedPickSelection(mesh,mode,seed,selected,history,deselect=false){
  if(!mesh||!['v','e','f'].includes(mode)||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.edges)||
    !Array.isArray(selected)||!Array.isArray(history)||typeof deselect!=='boolean')return null
  const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[])
  const visibleV=id=>Number.isSafeInteger(id)&&id>=0&&id<mesh.vertices.length&&!hiddenV.has(id)
  const visibleE=id=>Number.isSafeInteger(id)&&id>=0&&id<mesh.edges.length&&!hiddenE.has(id)&&
    Array.isArray(mesh.edges[id])&&mesh.edges[id].length===2&&mesh.edges[id].every(visibleV)
  const faceSource=mode==='f'?faceLinkedPickSource(mesh):null
  if(mode==='f'&&!faceSource)return null
  const hiddenF=new Set(mesh.hidden?.f??[])
  const visibleF=id=>Number.isSafeInteger(id)&&id>=0&&id<mesh.faces.length&&!hiddenF.has(id)&&mesh.faces[id].every(visibleV)
  const valid=mode==='v'?visibleV:mode==='e'?visibleE:visibleF
  if(!valid(seed)||new Set(selected).size!==selected.length||selected.some(id=>!valid(id)))return null
  const component=linkedSelection(faceSource??mesh,mode,[seed])
  if(!component.length||mode==='v'&&component.length<2||component.some(id=>!valid(id)))return null
  const group=new Set(component)
  const next=deselect?selected.filter(id=>!group.has(id)):[...new Set([...selected,...component])]
  const retained=new Set(next),old=new Set(selected)
  return {selected:next,history:[...new Set(history.filter(id=>old.has(id)&&retained.has(id)&&valid(id)))],component}
}
