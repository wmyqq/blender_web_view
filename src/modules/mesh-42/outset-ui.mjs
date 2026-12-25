const finite=v=>typeof v==='number'&&Number.isFinite(v)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const key=(a,b)=>[a,b].sort((x,y)=>x-y).join(':')
const cycle=f=>{let j=0;for(let k=1;k<f.length;k++)if(f[k]<f[j])j=k;return [...f.slice(j),...f.slice(0,j)].join(',')}
const count=m=>[m.vertices.length,m.edges.length,m.faces.length]
const validIds=(ids,n)=>Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const sorted=a=>[...a].sort((x,y)=>x-y)
function meshValid(m){
 return !!m&&[m.vertices,m.edges,m.faces].every(Array.isArray)&&
 m.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite))&&
 m.edges.every(e=>Array.isArray(e)&&e.length===2&&validIds(e,m.vertices.length))&&
 m.faces.every(f=>Array.isArray(f)&&f.length>=3&&validIds(f,m.vertices.length))
}
function protection(mesh,ids){
 const chosen=new Set(ids),sv=new Set(ids.flatMap(i=>mesh.faces[i])),refs=new Map()
 for(const [i,f] of mesh.faces.entries())for(let j=0;j<f.length;j++){
  const k=key(f[j],f[(j+1)%f.length]),flags=refs.get(k)??0
  refs.set(k,flags|(chosen.has(i)?1:2))
 }
 return {adjacent:[...refs.values()].includes(3),
  edges:mesh.edges.flatMap((e,i)=>e.some(v=>sv.has(v))?[]:[i]),
  faces:mesh.faces.flatMap((f,i)=>f.some(v=>sv.has(v))?[]:[i])}
}
export function outsetEligibility(state){
 const {enabled,mode,ids,mesh,object,revision,epoch,workspace}=state
 const max=mesh?.outsetThickness?.max
 if(!enabled||mode!=='f'||mesh?.name!==object||mesh?.outsetBlock!==null||!meshValid(mesh)||
   !validIds(ids,mesh.faces.length)||!finite(max)||max<=0)return null
 const keep=protection(mesh,ids)
 if(!keep.adjacent)return null
 return {mesh,object,revision,epoch,workspace,ids:[...ids],maxThickness:max,keep}
}
export function sameOutsetScope(a,b){return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&same(a.ids,b.ids)}
export const outsetDefaults=scope=>({thickness:String(Math.min(.2,scope.maxThickness)),even:true,selectOuter:false})
export function outsetParameters(scope,draft){
 if(!scope||!draft||typeof draft.thickness!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(draft.thickness.trim())||
   typeof draft.even!=='boolean'||typeof draft.selectOuter!=='boolean')return null
 const thickness=Number(draft.thickness)
 if(!finite(thickness)||thickness<=0||thickness>scope.maxThickness)return null
 return {mode:'f',ids:[...scope.ids],thickness,even:draft.even,selectOuter:draft.selectOuter}
}
export function outsetCommand(scope,state,draft){
 const data=outsetParameters(scope,draft)
 return data&&sameOutsetScope(scope,outsetEligibility(state))?{op:'outset_faces',object:scope.object,data}:null
}
export function validOutsetReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.outset
 if(!r||!m||!scope||reply.revision!==scope.revision+1||m.name!==scope.object||!same(r.sourceFaces,sorted(data.ids))||
   !['thickness','even','selectOuter'].every(k=>r[k]===data[k])||!meshValid(m)||!same(r.before,count(scope.mesh))||
   !same(r.after,count(m))||!r.after.every((n,i)=>n>r.before[i])||!same(m.count,r.after)||
   !validIds(r.faces,m.faces.length)||!same(reply.selected,r.faces)||!validIds(r.originalVertices,m.vertices.length)||
   r.originalVertices.length!==scope.mesh.vertices.length||
   !r.originalVertices.every((j,i)=>same(m.vertices[j],scope.mesh.vertices[i])))return false
 const vm=r.originalVertices,original=new Set(vm)
 if(!same(r.newVertices,m.vertices.flatMap((_,i)=>original.has(i)?[]:[i])))return false
 const matches=(pairs,expected,oldRows,newRows,canonical)=>{
  if(!Array.isArray(pairs)||pairs.length!==expected.length)return false
  const seen=new Set()
  return pairs.every((p,i)=>Array.isArray(p)&&p.length===2&&p[0]===expected[i]&&
   Number.isSafeInteger(p[1])&&p[1]>=0&&p[1]<newRows.length&&!seen.has(p[1])&&seen.add(p[1])&&
   canonical(oldRows[p[0]].map(v=>vm[v]))===canonical(newRows[p[1]]))
 }
 if(!matches(r.protectedEdges,scope.keep.edges,scope.mesh.edges,m.edges,e=>key(...e))||
   !matches(r.protectedFaces,scope.keep.faces,scope.mesh.faces,m.faces,cycle)||
   !matches(r.coreFaces,sorted(data.ids),scope.mesh.faces,m.faces,cycle))return false
 const core=r.coreFaces.map(p=>p[1]),protectedFaces=new Set([...core,...r.protectedFaces.map(p=>p[1])])
 if(data.selectOuter?r.faces.some(i=>protectedFaces.has(i)):!same(sorted(r.faces),sorted(core)))return false
 return !r.newVertices.some(i=>m.hidden?.v?.includes(i))&&!r.faces.some(i=>m.hidden?.f?.includes(i))
}
