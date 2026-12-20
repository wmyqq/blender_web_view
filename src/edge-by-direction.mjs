import {normalTree,hasNearby} from './direction-tree.mjs'

// A unit-vector chord encodes the world-space angle. Insert both edge orientations.
export function similarEdgeDirections(mesh,selected,degrees){
  const {vertices,edges,matrix}=mesh??{}
  if(!Array.isArray(vertices)||!Array.isArray(edges)||!Array.isArray(matrix)||
    matrix.length!==16||!matrix.every(Number.isFinite)||!Array.isArray(selected)||
    !Number.isFinite(degrees)||degrees<0||degrees>90)return null
  const [a,b,c,,d,e,f,,g,h,i]=matrix
  const hidden=new Set(mesh.hidden?.e), hiddenVertices=new Set(mesh.hidden?.v)
  const directions=edges.map(([j,k],id)=>{
    if(hidden.has(id)||hiddenVertices.has(j)||hiddenVertices.has(k))return null
    const p=vertices[j],q=vertices[k]
    if(!p||!q)return null
    const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2]
    const u=a*x+b*y+c*z,v=d*x+e*y+f*z,w=g*x+h*y+i*z,n=Math.hypot(u,v,w)
    return n>0&&Number.isFinite(n)?[u/n,v/n,w/n]:null
  })
  const seeds=[...new Set(selected)].filter(Number.isInteger).map(id=>directions[id]).filter(Boolean)
  if(!seeds.length)return null
  const root=normalTree(seeds.flatMap(n=>[n,n.map(v=>-v)]))
  const r2=(2*Math.sin(degrees*Math.PI/360)+1e-12)**2
  const matches=[]
  directions.forEach((n,id)=>{if(n&&hasNearby(root,n,r2))matches.push(id)})
  return matches
}
