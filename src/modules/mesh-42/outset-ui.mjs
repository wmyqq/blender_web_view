const finite=v=>typeof v==='number'&&Number.isFinite(v)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const key=(a,b)=>[a,b].sort((x,y)=>x-y).join(':')
const norm=v=>Math.hypot(...v)
const diff=(a,b)=>a.map((x,i)=>x-b[i])
const unit=v=>{const n=norm(v);return v.map(x=>x/n)}
const cycle=f=>f.map((_,i)=>[...f.slice(i),...f.slice(0,i)].join(',')).sort()[0]
export function outsetEligibility(state){
 const {enabled,mode,ids,mesh,object,revision,epoch,workspace}=state
 if(!enabled||mode!=='f'||mesh?.name!==object||mesh?.outsetBlock!==null||!same([mesh?.vertices?.length,mesh?.edges?.length,mesh?.faces?.length],[16,24,9])||
   !Array.isArray(ids)||ids.length!==1||!Number.isSafeInteger(ids[0])||!mesh.faces[ids[0]]||
   !mesh.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite)))return null
 const face=mesh.faces[ids[0]],counts=new Map()
 for(const f of mesh.faces)for(let i=0;i<f.length;i++){const k=key(f[i],f[(i+1)%f.length]);counts.set(k,(counts.get(k)??0)+1)}
 if(face.length!==4||!face.every((a,i)=>counts.get(key(a,face[(i+1)%4]))===2&&mesh.edges.filter(e=>e.includes(a)).length===4))return null
 const maxThickness=Math.min(...mesh.edges.map(([a,b])=>norm(diff(mesh.vertices[a],mesh.vertices[b]))))/4
 const eps=Math.max(1e-7,Math.max(...mesh.vertices.flat().map(Math.abs))*3e-7,
   Math.max(...mesh.vertices.map(p=>norm(diff(p,mesh.vertices[0]))))*2e-6)
 if(!(maxThickness>eps*16))return null
 return {mesh,object,revision,epoch,workspace,ids:[...ids],face:[...face],eps,maxThickness}
}
export function sameOutsetScope(a,b){return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&same(a.ids,b.ids)}
export const outsetDefaults=scope=>({thickness:String(scope.eps*16<.2 && scope.maxThickness>=.2 ? .2 : (scope.maxThickness+scope.eps*16)/2),even:true,selectOuter:false})
export function outsetParameters(scope,draft){
 if(!scope||!draft||typeof draft.thickness!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(draft.thickness.trim())||
   typeof draft.even!=='boolean'||typeof draft.selectOuter!=='boolean')return null
 const thickness=Number(draft.thickness)
 if(!finite(thickness)||thickness<=scope.eps*16||thickness>scope.maxThickness)return null
 return {mode:'f',ids:[...scope.ids],thickness,even:draft.even,selectOuter:draft.selectOuter}
}
export function outsetCommand(scope,state,draft){
 const data=outsetParameters(scope,draft)
 return data&&sameOutsetScope(scope,outsetEligibility(state))?{op:'outset_faces',object:scope.object,data}:null
}
export function validOutsetReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.outset
 if(!r||!m||!scope||reply.revision!==scope.revision+1||m.name!==scope.object||r.sourceFace!==data.ids[0]||
   !['thickness','even','selectOuter'].every(k=>r[k]===data[k])||!same(m.count,[20,32,13])||
   ![m.vertices,m.edges,m.faces,r.vertices,r.edges,r.ringFaces].every(Array.isArray)||!same([m.vertices.length,m.edges.length,m.faces.length],[20,32,13])||
   r.vertices.length!==4||r.edges.length!==4||r.ringFaces.length!==4||!same(reply.selected,r.faces)||!same(r.faces,data.selectOuter?r.ringFaces:[r.center]))return false
 if(!m.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite)))return false
 const src=scope.mesh,c=scope.face,p=src.vertices[c[0]],u=unit(diff(src.vertices[c[1]],p)),v=unit(diff(src.vertices[c[3]],p)),d=data.thickness/(data.even?1:Math.SQRT2)
 const want=c.map((a,i)=>{const [sx,sy]=[[-1,-1],[1,-1],[1,1],[-1,1]][i];return src.vertices[a].map((x,j)=>x+d*(sx*u[j]+sy*v[j]))})
 const original=src.vertices.map(p=>m.vertices.findIndex(q=>same(p,q)))
 if(original.some(i=>i<0)||new Set(original).size!==16)return false
 const newIds=want.map(p=>m.vertices.findIndex(q=>norm(diff(p,q))<=scope.eps))
 if(newIds.some(i=>i<0||original.includes(i))||new Set(newIds).size!==4||!same(r.vertices,[...newIds].sort((x,y)=>x-y)))return false
 const expectedEdges=new Set(newIds.map((a,i)=>key(a,newIds[(i+1)%4])))
 if(r.edges.some(i=>!Array.isArray(m.edges[i])||m.edges[i].length!==2||!expectedEdges.delete(key(...m.edges[i])))||expectedEdges.size)return false
 if(!Array.isArray(m.faces[r.center])||cycle(m.faces[r.center])!==cycle(c.map(a=>original[a])))return false
 const strip=new Set(newIds.map((a,i)=>cycle([a,newIds[(i+1)%4],original[c[(i+1)%4]],original[c[i]]])))
 if(r.ringFaces.some(i=>!Array.isArray(m.faces[i])||!strip.delete(cycle(m.faces[i])))||strip.size)return false
 return !r.vertices.some(i=>m.hidden?.v?.includes(i))&&!r.edges.some(i=>m.hidden?.e?.includes(i))&&!r.faces.some(i=>m.hidden?.f?.includes(i))
}
