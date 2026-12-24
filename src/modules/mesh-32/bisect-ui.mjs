const finite=x=>typeof x==='number'&&Number.isFinite(x)
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sorted=a=>[...a].sort((x,y)=>x-y)
export function bisectEligibility(state){
 const {enabled,mode,ids,mesh,object,revision,epoch,workspace}=state
 if(!enabled||mode!=='f'||mesh?.name!==object||mesh?.bisectBlock!==null||!Array.isArray(mesh?.vertices)||
   !Array.isArray(mesh?.edges)||!Array.isArray(mesh?.faces)||!Array.isArray(ids)||ids.length!==mesh.faces.length||
   !same(sorted(ids),mesh.faces.map((_,i)=>i))||mesh.vertices.length<4||
   !mesh.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite)))return null
 const span=Math.max(...mesh.vertices.map(v=>Math.hypot(...v.map((x,j)=>x-mesh.vertices[0][j]))))
 const eps=Math.max(1e-7,Math.max(...mesh.vertices.flat().map(Math.abs))*3e-7,span*2e-6)
 return {mesh,object,revision,epoch,workspace,ids:[...ids],eps}
}
export function sameBisectScope(a,b){
 return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&same(a.ids,b.ids)
}
export function bisectDefaultOffset(scope,axis){
 const j='XYZ'.indexOf(axis);if(!scope||j<0)return ''
 const xs=sorted([...new Set(scope.mesh.vertices.map(v=>v[j]))])
 let gap=0,center=''
 for(let i=1;i<xs.length;i++)if(xs[i]-xs[i-1]>gap){gap=xs[i]-xs[i-1];center=String((xs[i]+xs[i-1])/2)}
 return center
}
export const bisectDefaults=scope=>({axis:'X',offset:bisectDefaultOffset(scope,'X'),keep:'BOTH',fill:false})
export function bisectParameters(scope,draft){
 if(!scope||!draft||!['X','Y','Z'].includes(draft.axis)||!['BOTH','NEGATIVE','POSITIVE'].includes(draft.keep)||
    typeof draft.fill!=='boolean'||draft.keep==='BOTH'&&draft.fill||typeof draft.offset!=='string'||
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(draft.offset.trim()))return null
 const offset=Number(draft.offset),j='XYZ'.indexOf(draft.axis)
 const signs=scope.mesh.vertices.map(v=>v[j]-offset)
 if(!finite(offset)||Math.min(...signs)>=-scope.eps*16||Math.max(...signs)<=scope.eps*16||signs.some(s=>Math.abs(s)<=scope.eps*16))return null
 return {mode:'f',ids:sorted(scope.ids),axis:draft.axis,offset,keep:draft.keep,fill:draft.fill}
}
export function bisectCommand(scope,state,draft){
 const data=bisectParameters(scope,draft)
 return data&&sameBisectScope(scope,bisectEligibility(state))?{op:'bisect_mesh',object:scope.object,data}:null
}
export function validBisectReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.bisect,src=scope?.mesh
 if(!m||!r||!src||m.name!==scope.object||reply.revision!==scope.revision+1||
   !['axis','offset','keep','fill'].every(k=>r[k]===data[k])||
   ![m.vertices,m.edges,m.faces,r.vertices,r.edges,r.capFaces].every(Array.isArray)||
   !same(reply.selected,r.edges)||!same(r.edges,sorted(r.edges))||!same(r.vertices,sorted(r.vertices))||
   !m.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite))||!same(m.count,[m.vertices.length,m.edges.length,m.faces.length]))return false
 const j='XYZ'.indexOf(data.axis),sign=v=>v[j]-data.offset
 const expected=src.edges.flatMap(([a,b])=>{
  const p=src.vertices[a],q=src.vertices[b],s=sign(p),t=sign(q)
  return s*t<0?[p.map((x,k)=>x+(q[k]-x)*(-s/(t-s)))]:[]
 })
 if(expected.length<3||r.vertices.length!==expected.length||r.edges.length!==expected.length||
   new Set(r.vertices).size!==expected.length||new Set(r.edges).size!==expected.length||
   r.capFaces.length!==Number(data.fill))return false
 const matches=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<=scope.eps)
 const cut=r.vertices.map(i=>m.vertices[i])
 const rest=src.vertices.filter(v=>data.keep==='BOTH'||(data.keep==='POSITIVE'?sign(v)>0:sign(v)<0))
 if(m.vertices.length!==cut.length+rest.length||cut.some(v=>!Array.isArray(v)||!v.every(finite))||
   expected.some(p=>cut.filter(v=>matches(p,v)).length!==1)||rest.some(p=>m.vertices.filter(v=>same(p,v)).length!==1))return false
 const ring=new Set(r.vertices),degree=new Map(r.vertices.map(i=>[i,[]]))
 for(const e of r.edges){const edge=m.edges[e]
  if(!Array.isArray(edge)||edge.length!==2||edge[0]===edge[1]||!edge.every(i=>ring.has(i)))return false
  degree.get(edge[0]).push(edge[1]);degree.get(edge[1]).push(edge[0])
 }
 if([...degree.values()].some(n=>n.length!==2||n[0]===n[1]))return false
 const seen=new Set(),todo=[r.vertices[0]]
 while(todo.length){const id=todo.pop();if(!seen.has(id)){seen.add(id);todo.push(...degree.get(id))}}
 if(seen.size!==ring.size)return false
 if(r.capFaces.some(i=>!Array.isArray(m.faces[i])||m.faces[i].length!==ring.size||new Set(m.faces[i]).size!==ring.size||!m.faces[i].every(v=>ring.has(v))))return false
 if(r.vertices.some(i=>m.hidden?.v?.includes(i))||r.edges.some(i=>m.hidden?.e?.includes(i)))return false
 return true
}
