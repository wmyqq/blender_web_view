// Native result certificate; no client geometry mutation.
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sorted=a=>[...a].sort((a,b)=>a-b)
const ids=(a,n,len=null)=>Array.isArray(a)&&(len===null||a.length===len)&&new Set(a).size===a.length&&a.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const seq=n=>Number.isSafeInteger(n)&&n>0
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=10000)
const samePoint=(raw,snapshot)=>point(raw)&&point(snapshot)&&raw.every((x,i)=>Math.abs(x-snapshot[i])<=5.1e-8)
const key=a=>sorted(a).join(':')
const sameSet=(a,b)=>eq([...a].sort(),[...b].sort())
export function deleteLoopEligibility(live){
 const {enabled,mesh,object,revision,epoch,workspace,generation,mode,ids:selection}=live??{}
 if(enabled!==true||mode!=='e'||mesh?.name!==object||mesh.deleteEdgeLoopBlock!==null||
  !Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(epoch)||epoch<0||!Number.isSafeInteger(generation)||generation<0||
  !eq(mesh.count,[12,20,10])||!Array.isArray(mesh.vertices)||mesh.vertices.length!==12||!mesh.vertices.every(point)||
  !Array.isArray(mesh.edges)||mesh.edges.length!==20||mesh.edges.some(e=>!ids(e,12,2))||new Set(mesh.edges.map(key)).size!==20||
  !Array.isArray(mesh.faces)||mesh.faces.length!==10||mesh.faces.some(f=>!ids(f,12,4))||
  !ids(selection,20,4)||!ids(mesh.deleteEdgeLoopCandidates,20,4)||!eq(sorted(selection),sorted(mesh.deleteEdgeLoopCandidates))||
  ['v','e','f'].some(k=>mesh.hidden?.[k]?.length))return null
 const chosen=selection.map(i=>mesh.edges[i]),mid=sorted(new Set(chosen.flat()))
 if(mid.length!==4||mid.some(i=>chosen.filter(e=>e.includes(i)).length!==2))return null
 const protectedIds=Array.from({length:12},(_,i)=>i).filter(i=>!mid.includes(i))
 const expectedEdges=mesh.edges.filter(e=>e.every(i=>!mid.includes(i))).map(key)
 for(const v of mid){
  const adjacent=mesh.edges.filter(e=>e.includes(v)).flatMap(e=>e.filter(i=>i!==v&&!mid.includes(i)))
  if(!ids(adjacent,12,2))return null
  expectedEdges.push(key(adjacent))
 }
 const expectedFaces=[],used=new Set()
 for(const f of mesh.faces)if(f.every(i=>!mid.includes(i)))expectedFaces.push(key(f))
 for(const e of chosen){
  const fs=mesh.faces.map((f,i)=>({f,i})).filter(({f})=>e.every(v=>f.includes(v)))
  if(fs.length!==2||fs.some(({i})=>used.has(i)))return null
  for(const {i} of fs)used.add(i)
  const outer=[...new Set(fs.flatMap(({f})=>f.filter(v=>!mid.includes(v))))]
  if(!ids(outer,12,4))return null
  expectedFaces.push(key(outer))
 }
 if(expectedEdges.length!==12||new Set(expectedEdges).size!==12||expectedFaces.length!==6||new Set(expectedFaces).size!==6)return null
 return {mesh,object,revision,epoch,workspace,generation,ids:[...selection],mid,protectedIds,expectedEdges,expectedFaces}
}
export const sameDeleteLoopScope=(a,b)=>!!a&&!!b&&['mesh','object','revision','epoch','workspace','generation'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)
export function deleteLoopPreviewCommand(scope,live,sequence){
 return sameDeleteLoopScope(scope,deleteLoopEligibility(live))&&seq(sequence)?{object:scope.object,revision:scope.revision,sequence,
  edgeLoop:{mode:'e',ids:sorted(scope.ids),faceSplit:true}}:null
}
function core(r,scope){
 if(!scope||!r||r.kind!=='DELETE_EDGE_LOOP'||r.faceSplit!==true||!eq(r.sourceIds,sorted(scope.ids))||
  !eq(r.removedVertices,scope.mid)||!eq(r.before,[12,20,10])||!eq(r.after,[8,12,6])||
  !Array.isArray(r.vertices)||r.vertices.length!==8||!r.vertices.every(point)||
  !Array.isArray(r.edges)||r.edges.length!==12||r.edges.some(e=>!ids(e,8,2))||
  !Array.isArray(r.faces)||r.faces.length!==6||r.faces.some(f=>!ids(f,8,4))||
  !Array.isArray(r.outerMap)||r.outerMap.length!==8||r.outerMap.some(m=>!Array.isArray(m)||m.length!==2)||
  !ids(r.outerMap.map(m=>m[0]),12,8)||!ids(r.outerMap.map(m=>m[1]),8,8)||!eq(sorted(r.outerMap.map(m=>m[0])),scope.protectedIds)||
  !r.selectedDomains||!ids(r.selectedDomains.v,8)||!ids(r.selectedDomains.e,12)||!ids(r.selectedDomains.f,6)||!eq(r.selected,r.selectedDomains.e)||
  typeof r.volume!=='number'||!Number.isFinite(r.volume)||r.volume<=0)return false
 const mapped=new Map(r.outerMap.map(([old,next])=>[next,old]))
 if(r.outerMap.some(([old,next])=>!samePoint(r.vertices[next],scope.mesh.vertices[old])))return false
 return sameSet(r.edges.map(e=>key(e.map(i=>mapped.get(i)))),scope.expectedEdges)&&
  sameSet(r.faces.map(f=>key(f.map(i=>mapped.get(i)))),scope.expectedFaces)
}
export function validDeleteLoopPreview(reply,scope,sequence){
 return !!reply&&!!scope&&reply.object===scope.object&&reply.revision===scope.revision&&seq(sequence)&&reply.sequence===sequence&&token(reply.proof)&&core(reply,scope)
}
export function deleteLoopCommand(scope,live,preview,sequence,confirmed){
 return confirmed===true&&sameDeleteLoopScope(scope,deleteLoopEligibility(live))&&validDeleteLoopPreview(preview,scope,sequence)?
  {op:'delete_edge_loop',object:scope.object,data:{mode:'e',ids:sorted(scope.ids),faceSplit:true,confirm:true,sequence,proof:preview.proof}}:null
}
export function cancelDeleteLoopCommand(scope,preview,sequence){
 return validDeleteLoopPreview(preview,scope,sequence)?{object:scope.object,revision:scope.revision,sequence,proof:preview.proof}:null
}
export function validDeleteLoopReceipt(reply,scope,preview,sequence){
 const r=reply?.deleteEdgeLoop,m=reply?.mesh
 if(!validDeleteLoopPreview(preview,scope,sequence)||!core(r,scope)||reply.revision!==scope.revision+1||m?.name!==scope.object||
  !eq(m.count,[8,12,6])||!eq(reply.selected,r.selected)||
  !Array.isArray(m.vertices)||m.vertices.length!==8||!m.vertices.every((p,i)=>samePoint(r.vertices[i],p))||
  !Array.isArray(m.edges)||m.edges.length!==12||m.edges.some((e,i)=>!ids(e,8,2)||key(e)!==key(r.edges[i]))||
  !eq(m.faces,r.faces)||['v','e','f'].some(k=>m.hidden?.[k]?.length))return false
 return ['kind','sourceIds','removedVertices','faceSplit','before','after','vertices','edges','faces','outerMap','selected','selectedDomains','volume']
   .every(k=>eq(r[k],preview[k]))
}
