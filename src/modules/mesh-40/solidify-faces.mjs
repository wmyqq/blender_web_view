const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const cycle=f=>{const m=f.indexOf(Math.min(...f));return [...f.slice(m),...f.slice(0,m)].join(':')}
const fail=reason=>({scope:null,reason})
export function solidifyFacesEligibility(live){
 const {enabled,mesh,object,revision,epoch,workspace,mode,ids}=live??{}
 if(!enabled||mode!=='f'||mesh?.name!==object||mesh?.solidifyFacesBlock!==null||
    !Number.isSafeInteger(revision)||!Number.isSafeInteger(epoch)||mesh?.objectHidden)
    return fail(mesh?.solidifyFacesBlock||'需要可写原始网格的面选择模式。')
 const {vertices,edges,faces}=mesh
 if(!Array.isArray(vertices)||!Array.isArray(edges)||!Array.isArray(faces)||faces.length<1||faces.length>8||
    vertices.length<3||vertices.length>64||edges.length>96||!Array.isArray(ids)||ids.length!==faces.length||
    [...ids].sort((a,b)=>a-b).some((v,i)=>v!==i)||Object.values(mesh.hidden??{}).some(a=>a.length))
    return fail('选择全部 1–8 个可见面。')
 const coords=vertices
 if(coords.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v)||Math.abs(v)>10000)))return fail('坐标无效')
 const refs=new Map(edges.map(([a,b])=>[key(a,b),[]])),normal0=cross(sub(coords[faces[0][1]],coords[faces[0][0]]),sub(coords[faces[0][2]],coords[faces[0][0]]))
 const norm=Math.hypot(...normal0)
 if(!norm||refs.size!==edges.length)return fail('原始面或边无效')
 const normal=normal0.map(v=>v/norm)
 const area=faces.reduce((sum,f)=>sum+.5*f.reduce((s,v,i)=>s+dot(cross(sub(coords[v],coords[f[0]]),sub(coords[f[(i+1)%f.length]],coords[f[0]])),normal),0),0)
 for(const face of faces)for(let i=0;i<face.length;i++){
   const a=face[i],b=face[(i+1)%face.length],r=refs.get(key(a,b))
   if(!r||r.length>1)return fail('非流形边')
   r.push([a,b])
 }
 const boundary=[...refs.values()].filter(r=>r.length===1).map(r=>r[0])
 const eps=Math.max(1e-7,...coords.map(p=>dist(p,coords[0])*2e-6),...coords.flat().map(x=>Math.abs(x)*3e-7))
 const min=eps*16,max=Math.min(1000,...edges.map(([a,b])=>dist(coords[a],coords[b])/4))
 if(max<=min)return fail('厚度精度区间为空')
 return {scope:{mesh,object,revision,epoch,workspace,ids:[...ids],normal,area,boundary,eps,min,max,
    before:[vertices.length,edges.length,faces.length],after:[2*vertices.length,2*edges.length+boundary.length,2*faces.length+boundary.length]},reason:null}
}
export function sameSolidifyFacesScope(a,b){
 return !!(a&&b&&a.mesh===b.mesh&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&same(a.ids,b.ids))
}
export const solidifyFacesDefaults=scope=>({thickness:String(Math.min(.25,scope.max)>scope.min?Math.min(.25,scope.max):(scope.min+scope.max)/2)})
export function solidifyFacesThickness(scope,draft){
 if(!scope||typeof draft?.thickness!=='string'||!/^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(draft.thickness.trim()))return null
 const t=Number(draft.thickness)
 return Number.isFinite(t)&&t>scope.min&&t<=scope.max?t:null
}
export function solidifyFacesCommand(scope,live,draft){
 const t=solidifyFacesThickness(scope,draft)
 return t!==null&&sameSolidifyFacesScope(scope,solidifyFacesEligibility(live).scope)?{op:'solidify_faces',object:scope.object,data:{mode:'f',ids:[...scope.ids],thickness:t}}:null
}
export function validSolidifyFacesReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.solidifyFaces
 if(!scope||!r||!m||m.name!==scope.object||reply.revision!==scope.revision+1||r.thickness!==data.thickness||
    !same(r.before,scope.before)||!same(r.after,scope.after)||!Array.isArray(m.vertices)||!Array.isArray(m.edges)||!Array.isArray(m.faces)||
    !same([m.vertices.length,m.edges.length,m.faces.length],scope.after)||Object.values(m.hidden??{}).some(a=>a.length)||
    !Array.isArray(r.normal)||r.normal.length!==3||r.normal.some(v=>!Number.isFinite(v))||dist(r.normal,scope.normal)>1e-5||!Number.isFinite(r.vol)||Math.abs(r.vol-scope.area*data.thickness)>Math.max(1e-6,scope.area*data.thickness*1e-5)||
    typeof r.sideUvCollapsed!=='boolean'||(Array.isArray(scope.mesh.uvInfo?.maps)&&r.sideUvCollapsed!==!!scope.mesh.uvInfo.maps.length)||!Array.isArray(r.faces)||!same(reply.selected,r.faces))return false
 const {mesh,normal,eps}=scope
 const originals=[],newCaps=[]
 function found(target){
   const hits=m.vertices.flatMap((v,i)=>dist(v,target)<=eps?[i]:[])
   return hits.length===1?hits[0]:null
 }
 for(const p of mesh.vertices){originals.push(found(p));newCaps.push(found(p.map((v,i)=>v-normal[i]*data.thickness)))}
 const mapped=[...originals,...newCaps]
 if(mapped.includes(null)||new Set(mapped).size!==m.vertices.length||m.vertices.some(v=>!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x))))return false
 const faces=new Map(m.faces.map((f,i)=>[cycle(f),i])),edges=new Set(m.edges.map(e=>key(...e)))
 const cap=mesh.faces.map(f=>faces.get(cycle([...f].reverse().map(i=>newCaps[i])))).sort((a,b)=>a-b)
 const original=mesh.faces.map(f=>faces.get(cycle(f.map(i=>originals[i])))).sort((a,b)=>a-b)
 const sides=scope.boundary.map(([a,b])=>faces.get(cycle([originals[b],originals[a],newCaps[a],newCaps[b]]))).sort((a,b)=>a-b)
 if(!same(r.faces,cap)||!same(r.originalFaces,original)||!same(r.sideFaces,sides)||[...cap,...original,...sides].includes(undefined)||
   new Set([...cap,...original,...sides]).size!==m.faces.length||edges.size!==m.edges.length)return false
 for(const [a,b] of mesh.edges)if(!edges.has(key(originals[a],originals[b]))||!edges.has(key(newCaps[a],newCaps[b])))return false
 for(const [a,b] of scope.boundary)for(const i of [a,b])if(!edges.has(key(originals[i],newCaps[i])))return false
 return true
}
