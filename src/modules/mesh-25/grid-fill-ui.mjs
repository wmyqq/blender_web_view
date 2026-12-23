const denied=reason=>({scope:null,reason})
const id=n=>Number.isSafeInteger(n)&&n>=0
const int=n=>Number.isSafeInteger(n)
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const key=(a,b)=>a<b?a+':'+b:b+':'+a
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
export function gridFillEligibility(s){
 if(!s||s.enabled!==true||s.mode!=='e'||!id(s.epoch)||!id(s.revision)||typeof s.object!=='string'||!s.object||
    typeof s.workspace!=='string'||!s.workspace)return denied('请在可写原始网格的边选择编辑模式选一条闭环。')
 const m=s.mesh
 if(m?.gridFillBlock!==null)return denied(typeof m?.gridFillBlock==='string'?m.gridFillBlock:'尚未确认后端支持网格填充。')
 const ids=s.ids,edges=m.edges,v=m.vertices,faces=m.faces
 if(m.name!==s.object||!Array.isArray(edges)||!Array.isArray(v)||!Array.isArray(faces)||!Array.isArray(ids)||
   ids.length<4||ids.length>128||ids.length%2||new Set(ids).size!==ids.length||!ids.every(i=>id(i)&&i<edges.length))
  return denied('需要4–128条真实边、偶数、无重复的单个边界环。')
 const seen=new Map(),pairs=new Set(),adj=new Map(),hiddenV=new Set(m.hidden?.v??[]),hiddenE=new Set(m.hidden?.e??[])
 for(const i of ids){
   const e=edges[i]
   if(!Array.isArray(e)||e.length!==2||e[0]===e[1]||!e.every(n=>id(n)&&n<v.length&&xyz(v[n])&&!hiddenV.has(n))||
      hiddenE.has(i)||pairs.has(key(...e)))return denied('边界有隐藏、退化或无法核验的边。')
   pairs.add(key(...e))
   for(const [a,b] of [e,[e[1],e[0]]]){
     if(!adj.has(a))adj.set(a,[])
     adj.get(a).push(b)
   }
 }
 if(adj.size!==ids.length||[...adj.values()].some(n=>n.length!==2))return denied('选区不是单条闭合环。')
 const start=Math.min(...adj.keys()),rim=[start]
 let previous=start,next=Math.min(...adj.get(start))
 while(next!==start&&rim.length<ids.length){
   if(seen.has(next))return denied('选区存在多个环或分支。')
   seen.set(next,true);rim.push(next);const after=adj.get(next).find(x=>x!==previous);previous=next;next=after
 }
 if(next!==start||rim.length!==ids.length)return denied('选区不是单条完整闭环。')
 // A selected wire ring can be wholly loose or wholly bound to one old
 // surface. Native validates exact loop.edge_index, incident fans and overlap.
 const incidence=new Map([...pairs].map(k=>[k,0]))
 for(const f of faces)if(Array.isArray(f))for(let i=0;i<f.length;i++){
   const k=key(f[i],f[(i+1)%f.length]);if(incidence.has(k))incidence.set(k,incidence.get(k)+1)
 }
 if(![0,1].some(n=>[...incidence.values()].every(c=>c===n)))return denied('环必须全为线边或全为单侧开孔边界。')
 // Local finite simple convex planar filter. Collinear subdivisions are
 // allowed; Blender independently checks exact overlaps and generated quads.
 const coords=rim.map(i=>sub(v[i],v[start])),radius=Math.max(...coords.map(p=>Math.hypot(...p)))
 if(!(radius>0))return denied('边界退化。')
 const n=coords.map((p,i)=>cross(p,coords[(i+1)%coords.length])).reduce((a,b)=>a.map((v,i)=>v+b[i]),[0,0,0]),length=Math.hypot(...n)
 const eps=radius*radius*2e-7,tol=Math.max(1e-6,radius*1e-5)
 if(!(length>eps))return denied('边界面积退化。')
 const unit=n.map(x=>x/length)
 if(coords.some(p=>Math.abs(dot(unit,p))>tol))return denied('仅支持原始共面边界。')
 for(let i=0;i<coords.length;i++){
   const a=coords[i],b=coords[(i+1)%coords.length],d=sub(b,a)
   if(dot(d,d)<=eps||coords.some((p,j)=>j!==i&&j!==(i+1)%coords.length&&dot(cross(d,sub(p,a)),unit)<-eps))
     return denied('仅支持无自交的凸边界。')
 }
 const count=[v.length,edges.length,faces.length]
 if(!same(count,m.count))return denied('原始网格计数不一致。')
 return {reason:null,scope:Object.freeze({object:s.object,epoch:s.epoch,revision:s.revision,workspace:s.workspace,
   mesh:m,ids:Object.freeze([...ids]),rim:Object.freeze(rim),count:Object.freeze(count),maxSpan:ids.length/2-1})}
}
export function sameGridScope(a,b){
 return !!a&&!!b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.workspace===b.workspace&&a.mesh===b.mesh&&same(a.ids,b.ids)&&same(a.rim,b.rim)
}
export function gridFillDefaults(s){return {anchorVertex:s.rim[0],span:String(Math.max(1,Math.floor(s.ids.length/4))),offset:'0',simple:false}}
function textInt(s){return typeof s==='string'&&/^[+-]?\d+$/.test(s)&&int(Number(s))?Number(s):null}
export function gridFillParameters(scope,d){
 const span=textInt(d?.span),offset=textInt(d?.offset),anchorVertex=d?.anchorVertex
 if(!scope||span===null||offset===null||!id(anchorVertex)||!scope.rim.includes(anchorVertex)||span<1||span>scope.maxSpan||
    offset < -1000||offset>1000||typeof d.simple!=='boolean')return null
 return {mode:'e',ids:[...scope.ids],anchorVertex,span,offset,simple:d.simple}
}
export function gridFillDelta(scope,data){
 const a=data.span,b=scope.ids.length/2-a
 return [(a-1)*(b-1),2*a*b-a-b,a*b]
}
export function gridFillCommand(scope,state,draft){
 const live=gridFillEligibility(state).scope
 if(!sameGridScope(scope,live))return null
 const data=gridFillParameters(scope,draft)
 if(!data||gridFillDelta(scope,data).some((n,i)=>scope.count[i]+n>30000))return null
 return {op:'grid_fill',object:scope.object,revision:scope.revision,data}
}
export function validGridFillReceipt(reply,scope,data){
 const m=reply?.mesh,r=reply?.gridFill
 if(!m||!r||!scope||!data||reply.revision!==scope.revision+1||m.name!==scope.object||
   r.anchorVertex!==data.anchorVertex||r.span!==data.span||r.simple!==data.simple||
   r.offset!==((data.offset%scope.ids.length)+scope.ids.length)%scope.ids.length)return false
 const delta=gridFillDelta(scope,data),arrays=[m.vertices,m.edges,m.faces],old=[scope.mesh.vertices,scope.mesh.edges,scope.mesh.faces]
 for(let i=0;i<3;i++){
   const expected=Array.from({length:delta[i]},(_,j)=>scope.count[i]+j),ids=[r.vertices,r.edges,r.faces][i]
   if(!Array.isArray(arrays[i])||arrays[i].length!==scope.count[i]+delta[i]||m.count?.[i]!==arrays[i].length||
      !same(ids,expected)||JSON.stringify(arrays[i].slice(0,scope.count[i]))!==JSON.stringify(old[i]))return false
 }
 return same(reply.selected,r.faces)&&r.faces.every(i=>Array.isArray(m.faces[i])&&m.faces[i].length===4&&new Set(m.faces[i]).size===4&&
   m.faces[i].every(v=>id(v)&&v<m.vertices.length))
}
