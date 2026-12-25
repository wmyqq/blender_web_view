const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const eqSet=(a,b)=>a.size===b.size&&[...a].every(v=>b.has(v))
const cycle=f=>{let m=0;for(let i=1;i<f.length;i++)if(f[i]<f[m])m=i;return [...f.slice(m),...f.slice(0,m)].join(':')}
const fail=reason=>({scope:null,reason})
const coordsValid=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
const index=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<n
const topology=(mesh)=>{
 const {vertices,edges,faces}=mesh||{}
 if(!Array.isArray(vertices)||!Array.isArray(edges)||!Array.isArray(faces)||!vertices.every(coordsValid))return null
 const edgeIds=new Map(),faceIds=new Map(),refs=edges.map(()=>[]),faceEdges=[],starts=[];let loops=0
 for(let i=0;i<edges.length;i++){
  const e=edges[i];if(!Array.isArray(e)||e.length!==2||e.some(v=>!index(v,vertices.length))||e[0]===e[1]||edgeIds.has(key(...e)))return null
  edgeIds.set(key(...e),i)
 }
 for(let i=0;i<faces.length;i++){
  const f=faces[i];if(!Array.isArray(f)||f.length<3||f.some(v=>!index(v,vertices.length))||new Set(f).size!==f.length||faceIds.has(cycle(f)))return null
  faceIds.set(cycle(f),i);starts.push(loops);loops+=f.length
  const fe=[]
  for(let j=0;j<f.length;j++){
   const a=f[j],b=f[(j+1)%f.length],e=edgeIds.get(key(a,b));if(e===undefined)return null
   refs[e].push([i,a,b]);fe.push(e)
  }
  faceEdges.push(fe)
 }
 return {vertices,edges,faces,edgeIds,faceIds,refs,faceEdges,starts,loops}
}
export function solidifyFacesEligibility(live){
 const {enabled,mesh,object,revision,epoch,workspace,mode,ids}=live??{}
 if(!enabled||mode!=='f'||mesh?.name!==object||mesh?.solidifyFacesBlock!==null||
    !Number.isSafeInteger(revision)||!Number.isSafeInteger(epoch)||mesh?.objectHidden)
    return fail(mesh?.solidifyFacesBlock||'需要可写原始网格的面选择模式。')
 const t=topology(mesh)
 if(!t||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(i=>!index(i,t.faces.length))||
    Object.values(mesh.hidden??{}).some(a=>a.length))return fail('选择可见的原始面。')
 const {vertices,edges,faces,faceEdges,refs}=t,selected=new Set(ids)
 const vs=new Set(),es=new Set(),boundary=[],degree=new Map()
 for(const i of ids){for(const v of faces[i])vs.add(v);for(const e of faceEdges[i])es.add(e)}
 let first=Infinity;for(const v of vs)first=Math.min(first,v)
 let eps=1e-7;for(const v of vs)eps=Math.max(eps,dist(vertices[v],vertices[first])*2e-6,...vertices[v].map(x=>Math.abs(x)*3e-7))
 for(const e of es){
  if(dist(vertices[edges[e][0]],vertices[edges[e][1]])<=eps)return fail('选区边退化')
  const r=refs[e],chosen=r.filter(row=>selected.has(row[0]))
  if(r.length>2||(r.length===2&&(r[0][1]!==r[1][2]||r[0][2]!==r[1][1]))||chosen.length<1||chosen.length>2)return fail('选区边存在非流形扇或绕向不连续')
  if(chosen.length===1){const [,a,b]=chosen[0];boundary.push([e,a,b]);for(const v of [a,b])degree.set(v,(degree.get(v)||0)+1)}
 }
 if([...degree.values()].some(n=>n!==2))return fail('选区边界分叉或自接触')
 const after=[vertices.length+vs.size,edges.length+es.size+degree.size,faces.length+ids.length+boundary.length]
 if(after.some(n=>n>30000)||t.loops+ids.reduce((sum,i)=>sum+faces[i].length,0)+4*boundary.length>120000)return fail('实体化结果超过编辑上限')
 const min=eps*16,max=10000
 if(min>=max)return fail('厚度精度区间为空')
 return {scope:{mesh,object,revision,epoch,workspace,ids:[...ids],topology:t,vs,es,boundary,degree,eps,min,max,before:[vertices.length,edges.length,faces.length],after},reason:null}
}
export function sameSolidifyFacesScope(a,b){
 return !!(a&&b&&a.mesh===b.mesh&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&same(a.ids,b.ids))
}
export const solidifyFacesDefaults=scope=>({thickness:String(.25>scope.min?Math.min(.25,scope.max):(scope.min+scope.max)/2)})
export function solidifyFacesThickness(scope,draft){
 if(!scope||typeof draft?.thickness!=='string'||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(draft.thickness.trim()))return null
 const t=Number(draft.thickness)
 return Number.isFinite(t)&&Math.abs(t)>scope.min&&Math.abs(t)<=scope.max?t:null
}
export function solidifyFacesCommand(scope,live,draft){
 const t=solidifyFacesThickness(scope,draft)
 return t!==null&&sameSolidifyFacesScope(scope,solidifyFacesEligibility(live).scope)?{op:'solidify_faces',object:scope.object,data:{mode:'f',ids:[...scope.ids],thickness:t}}:null
}
export function validSolidifyFacesReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.solidifyFaces
 if(!scope||!r||!m||m.name!==scope.object||reply.revision!==scope.revision+1||r.thickness!==data.thickness||
    !same(r.before,scope.before)||!same(r.after,scope.after)||Object.values(m.hidden??{}).some(a=>a.length)||
    typeof r.sideUvCollapsed!=='boolean'||(Array.isArray(scope.mesh.uvInfo?.maps)&&r.sideUvCollapsed!==!!(scope.mesh.uvInfo.maps.length&&scope.boundary.length))||
    !Array.isArray(r.faces)||!same(reply.selected,r.faces))return false
 const t=topology(m),o=scope.topology
 if(!t||!same([t.vertices.length,t.edges.length,t.faces.length],r.after))return false
 const [V,E,F]=scope.before,[NV,NE,NF]=r.after
 const {vertexSources,edgeSources,faceSources,cornerSources,originalVertices:v0,capVertices:v1}=r
 const array=(a,n,p)=>Array.isArray(a)&&a.length===n&&a.every(p)
 if(!array(vertexSources,NV,i=>index(i,V))||!array(edgeSources,NE,i=>i===null||index(i,E))||
    !array(faceSources,NF,i=>index(i,F))||!array(cornerSources,t.loops,i=>index(i,o.loops))||
    !array(v0,V,i=>index(i,NV))||!array(v1,V,i=>i===null||index(i,NV)))return false
 const used=new Set()
 for(let i=0;i<V;i++){
  if(vertexSources[v0[i]]!==i||used.has(v0[i])||!same(t.vertices[v0[i]],o.vertices[i]))return false
  used.add(v0[i])
  if(scope.vs.has(i)){if(v1[i]===null||vertexSources[v1[i]]!==i||used.has(v1[i])||dist(t.vertices[v1[i]],o.vertices[i])<=scope.eps)return false;used.add(v1[i])}
  else if(v1[i]!==null)return false
 }
 if(used.size!==NV)return false
 const edgeSeen=new Set(),faceSeen=new Set(),cap=[],orig=[],sides=[],chosen=new Set(scope.ids)
 function edge(a,b,source){const id=t.edgeIds.get(key(a,b));if(id===undefined||edgeSources[id]!==source||edgeSeen.has(id))return false;edgeSeen.add(id);return true}
 for(let i=0;i<E;i++){const [a,b]=o.edges[i];if(!edge(v0[a],v0[b],i)||scope.es.has(i)&&!edge(v1[a],v1[b],i))return false}
 for(const v of scope.degree.keys())if(!edge(v0[v],v1[v],null))return false
 if(edgeSeen.size!==NE)return false
 function face(f,source){
  const id=t.faceIds.get(cycle(f));if(id===undefined||faceSeen.has(id)||source!==null&&faceSources[id]!==source)return null
  faceSeen.add(id);return id
 }
 function corner(of,ov,nf,nv){
  const old=o.faces[of].indexOf(ov),next=t.faces[nf].indexOf(nv)
  return old>=0&&next>=0&&cornerSources[t.starts[nf]+next]===o.starts[of]+old
 }
 for(let i=0;i<F;i++){
  const f=o.faces[i],j=face(f.map(v=>v0[v]),i);if(j===null||f.some(v=>!corner(i,v,j,v0[v])))return false
  orig.push(j)
  if(chosen.has(i)){const k=face([...f].reverse().map(v=>v1[v]),i);if(k===null||f.some(v=>!corner(i,v,k,v1[v])))return false;cap.push(k)}
 }
 for(const [e,a,b] of scope.boundary){
  const j=face([v0[b],v0[a],v1[a],v1[b]],null);if(j===null)return false
  const donor=faceSources[j];if(!o.refs[e].some(row=>row[0]===donor)||[a,b].some(v=>!corner(donor,v,j,v0[v])||!corner(donor,v,j,v1[v])))return false
  sides.push(j)
 }
 const sorted=a=>a.sort((a,b)=>a-b)
 return faceSeen.size===NF&&same(r.faces,sorted(cap))&&same(r.originalFaces,sorted(orig))&&same(r.sideFaces,sorted(sides))
}
