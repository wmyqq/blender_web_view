// UI30 prospective native 3/4-corner public geometry envelope, source-only.
// Reject malformed source/triangles. Never constructs, chooses or modifies a
// diagonal, polygon, tessellation or selection. No active App import.
const own=(o,k)=>Object.hasOwn(o,k)
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)
export const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Object.keys(a).length===n&&Array.from({length:n},(_,i)=>own(a,i)).every(Boolean)
const eq=(a,b)=>Object.is(a,b)||Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,a.length)&&a.every((v,i)=>eq(v,b[i]))
const int=x=>Number.isSafeInteger(x)&&!Object.is(x,-0)
const idx=(x,n)=>int(x)&&x>=0&&x<n
const f32=x=>typeof x==='number'&&Number.isFinite(x)&&Math.fround(x)===x
const need=(x,why)=>{if(!x)throw Error(why)}
const edge=(a,b)=>a<b?a+':'+b:b+':'+a
const keyFace=f=>[...f].sort((a,b)=>a-b).join(':')
const unique=a=>new Set(a).size===a.length
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0n)
function convex(points){
 need([3,4].includes(points.length)&&unique(points.map(p=>p.join(':'))),'face positions')
 const n=cross(sub(points[1],points[0]),sub(points[2],points[0]))
 need(n.some(x=>x!==0n),'degenerate face')
 if(points.length===4){
  need(dot(n,sub(points[3],points[0]))===0n,'nonplanar quad')
  for(let i=0;i<4;i++)need(dot(cross(sub(points[(i+1)%4],points[i]),sub(points[(i+2)%4],points[(i+1)%4])),n)>0n,'nonconvex quad')
 }
}
// Actual worker public coordinates are Python round(f32,7). Convert only
// exact representable decimal-grid coordinates; reject any collapsed or
// nonplanar public quad rather than relaxing native original tolerances.
function decimalPoint(p){
 need(dense(p,3),'point')
 return p.map(n=>{
  need(typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e8,'point bounded')
  const scaled=Math.round(n*1e7)
  need(Number.isSafeInteger(scaled)&&scaled/1e7===n,'public precision')
  return BigInt(scaled)
 })
}
// Common rejection-only topology. Original edge/corner order remains
// verbatim. No implied edge/face or triangle row created in output.
export function validateTopology(points,edges,faces){
 need(Array.isArray(points)&&points.length>=3&&points.length<=12000,'vertex budget')
 need(Array.isArray(edges)&&edges.length>0&&edges.length<=12000&&dense(edges,edges.length)&&
  Array.isArray(faces)&&faces.length>0&&faces.length<=12000&&dense(faces,faces.length),'face/edge budget')
 const n=points.length,edgeIndex=new Map()
 for(const [i,e] of edges.entries()){
  need(dense(e,2)&&e.every(x=>idx(x,n))&&e[0]!==e[1],'edge index')
  const k=edge(...e);need(!edgeIndex.has(k),'duplicate edge');edgeIndex.set(k,i)
 }
 const seen=new Set(),used=new Map(),verts=new Set(),corners=[]
 let offset=0,triCount=0
 for(const f of faces){
  need(Array.isArray(f)&&[3,4].includes(f.length)&&dense(f,f.length)&&f.every(x=>idx(x,n))&&unique(f),'face index')
  const k=keyFace(f);need(!seen.has(k),'duplicate face');seen.add(k);convex(f.map(i=>points[i]))
  const range=[]
  for(let j=0;j<f.length;j++){
   const a=f[j],b=f[(j+1)%f.length],e=edge(a,b);need(edgeIndex.has(e),'missing face edge')
   const rows=used.get(e)??[];rows.push([a,b]);used.set(e,rows);verts.add(a)
   range.push([offset++,a,edgeIndex.get(e)])
  }
  corners.push(range);triCount+=f.length-2
 }
 need(offset<=18000&&triCount<=18000&&verts.size===n&&used.size===edgeIndex.size,'corner/triangle or loose geometry')
 for(const rows of used.values())need(rows.length===1||rows.length===2&&eq(rows[0],[rows[1][1],rows[1][0]]),'nonmanifold or inconsistent winding')
 return {corners,loopCount:offset,triCount}
}
// Consumes the actual ordered triangles (vertex IDs, original face ordinal).
// For each original polygon, directed outer boundary occurs exactly once,
// shared internal diagonal twice in opposite directions and only opposing
// corners for quads. Both legal diagonals can pass shape; the independent
// native/public comparison later requires the *same actual order*.
export function validateTriangleRows(points,faces,rows,triCount){
 need(dense(rows,triCount),'triangle count')
 let offset=0
 for(const [i,f] of faces.entries()){
  const count=f.length-2,outer=new Map(f.map((v,j)=>[edge(v,f[(j+1)%f.length]),[v,f[(j+1)%f.length]]]))
  const parts=new Set(),edges=new Map()
  for(let j=0;j<count;j++){
   const t=rows[offset++]
   need(dense(t,4)&&idx(t[3],faces.length)&&t[3]===i,'triangle face ordinal')
   const v=t.slice(0,3);need(v.every(x=>idx(x,points.length)&&f.includes(x))&&unique(v),'triangle vertex')
   const k=keyFace(v);need(!parts.has(k),'duplicate triangle');parts.add(k)
   convex(v.map(x=>points[x]))
   for(let q=0;q<3;q++){const a=v[q],b=v[(q+1)%3],e=edge(a,b),list=edges.get(e)??[];list.push([a,b]);edges.set(e,list)}
  }
  for(const [e,v] of outer)need(eq(edges.get(e),[v]),'triangle boundary winding')
  const inner=[...edges].filter(([e])=>!outer.has(e))
  need(inner.length===f.length-3&&inner.every(([,v])=>v.length===2&&eq(v[0],[v[1][1],v[1][0]])),'triangle internal incidence')
  if(f.length===4)need(inner.every(([e])=>[edge(f[0],f[2]),edge(f[1],f[3])].includes(e)),'triangle opposing diagonal')
 }
 need(offset===rows.length,'triangle row order')
}
export function publicQuadDisplayGeometry(g,c){
 try{
  need(plain(g)&&dense(c,3)&&c.every(v=>int(v)&&v>0&&v<=12000)&&c.reduce((a,b)=>a+b,0)<=12000&&
   dense(g.vertices,c[0])&&dense(g.edges,c[1])&&dense(g.faces,c[2])&&plain(g.hidden)&&
   Object.keys(g.hidden).length===3&&['v','e','f'].every(k=>dense(g.hidden[k],0))&&dense(g.matrix,16)&&g.matrix.every(f32)&&
   g.matrix.every((x,i)=>i%4===3&&i<12?Math.abs(x)<=1e8:x===(i%5===0?1:0)),'ordinary public cage / initial known translation')
  const points=g.vertices.map(decimalPoint),topo=validateTopology(points,g.edges,g.faces)
  validateTriangleRows(points,g.faces,g.tri,topo.triCount)
  return Object.freeze({vertexCount:c[0],edgeCount:c[1],faceCount:c[2],loops:topo.loopCount,triangleCount:topo.triCount})
 }catch{return null}
}
