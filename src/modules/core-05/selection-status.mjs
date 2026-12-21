import {switchMeshSelection} from '../../mesh-selection-domains.mjs'

const domains=['v','e','f']

// Report editable cage domains using the same semantics as a mode switch.
export function selectionStatus(mesh,mode,ids,{editing=false,previewing=false}={}){
  if(!Array.isArray(mesh?.count))return null
  const totals=mesh.count.slice(0,3)
  if(!editing||previewing||!mesh.editable||mesh.tooLarge||mesh.objectHidden)return {totals,selected:null}
  const active=[...new Set(switchMeshSelection(mesh,mode,mode,ids))]
  if(!active.length)return {totals,selected:[0,0,0]}
  if(mode==='f')return {totals,selected:faceCounts(mesh,active)}
  return {
    totals,
    selected:domains.map(domain=>domain===mode?active.length:switchMeshSelection(mesh,mode,domain,active).length),
  }
}

// Both projected domains share the same walk over selected faces. Walk native
// edges without allocating a result array; never count hidden edge IDs.
function faceCounts(mesh,active){
  const span=mesh.vertices.length
  const pair=(a,b)=>Math.min(a,b)*span+Math.max(a,b)
  const hiddenVertices=new Set(mesh.hidden?.v??[])
  const hiddenEdges=new Set(mesh.hidden?.e??[])
  const verts=new Set(), boundary=new Set()
  for(const id of active){
    const face=mesh.faces[id]
    for(let j=0;j<face.length;j++){
      const a=face[j], b=face[(j+1)%face.length]
      if(!hiddenVertices.has(a))verts.add(a)
      if(!hiddenVertices.has(a)&&!hiddenVertices.has(b))boundary.add(pair(a,b))
    }
  }
  let edges=0
  for(let i=0;i<mesh.edges.length;i++){
    const [a,b]=mesh.edges[i]
    if(!hiddenEdges.has(i)&&boundary.has(pair(a,b)))edges++
  }
  return [verts.size,edges,active.length]
}
