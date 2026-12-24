// Validate only the native path certificate; the browser never searches the mesh.
export const SHORTEST_PATH_KIND='SHORTEST_PATH'
const limit=8000
const index=(id,size)=>Number.isSafeInteger(id)&&id>=0&&id<size
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const sorted=values=>[...values].sort((a,b)=>a-b)
const inDomain=(items,ids,hidden)=>Array.isArray(ids)&&ids.every(id=>index(id,items.length)&&!hidden.has(id))
const pair=(edge,a,b)=>Array.isArray(edge)&&edge.length===2&&(edge[0]===a&&edge[1]===b||edge[1]===a&&edge[0]===b)
export function shortestPathScope({enabled,object,mode,ids,revision,mesh}){
  if(!enabled||typeof object!=='string'||!object||mesh?.name!==object||!Number.isSafeInteger(revision)||revision<0||
    !['v','e'].includes(mode)||!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1]||
    ![mesh?.vertices,mesh?.edges,mesh?.faces].every(items=>Array.isArray(items)&&items.length<=limit))return null
  const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[])
  if(!inDomain(mode==='v'?mesh.vertices:mesh.edges,ids,mode==='v'?hiddenV:hiddenE))return null
  if(mode==='e'&&ids.some(e=>{const edge=mesh.edges[e];return !inDomain(mesh.vertices,edge,hiddenV)||edge.length!==2||edge[0]===edge[1]}))return null
  return {object,mode,ids:[...ids],revision,mesh}
}
export function shortestPathRequest(scope){
  return {object:scope.object,revision:scope.revision,selection:{kind:SHORTEST_PATH_KIND,mode:scope.mode,ids:scope.ids}}
}
export function validateShortestPathReceipt(receipt,scope){
  if(!receipt||receipt.kind!==SHORTEST_PATH_KIND||receipt.object!==scope.object||receipt.revision!==scope.revision||
    receipt.mode!==scope.mode||!same(receipt.seeds,scope.ids)||typeof receipt.toggledOff!=='boolean')return false
  const {vertices,edges}=receipt,{mesh,mode,ids}=scope
  if(!Array.isArray(vertices)||!Array.isArray(edges)||edges.length<1||vertices.length!==edges.length+1||
    vertices.length>mesh.vertices.length||edges.length>mesh.edges.length||
    new Set(vertices).size!==vertices.length||new Set(edges).size!==edges.length||
    !inDomain(mesh.vertices,vertices,new Set(mesh.hidden?.v??[]))||
    !inDomain(mesh.edges,edges,new Set(mesh.hidden?.e??[]))||
    !edges.every((id,i)=>pair(mesh.edges[id],vertices[i],vertices[i+1])))return false
  const path=mode==='v'?vertices:edges
  if(path[0]!==ids[0]||path.at(-1)!==ids[1])return false
  return receipt.toggledOff?path.length===2&&same(receipt.ids,[]):same(receipt.ids,sorted(path))
}
