const bad=reason=>({scope:null,reason})
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from(a).every((v,i)=>v===b[i])
const rowsEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from(a).every((v,i)=>eq(v,b[i]))
const id=i=>Number.isSafeInteger(i)&&i>=0
const point=p=>Array.isArray(p)&&p.length===3&&Array.from(p).every(Number.isFinite)
const validIds=(ids,count)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&Array.from(ids).every(i=>id(i)&&i<count)
const edgeKey=([a,b])=>a<b?a+':'+b:b+':'+a
const cycle=f=>{let j=0;for(let i=1;i<f.length;i++)if(f[i]<f[j])j=i;return f.slice(j).concat(f.slice(0,j)).join(',')}
const ascending=a=>[...a].sort((x,y)=>x-y)
function topology(m){
 if(![m?.vertices,m?.edges,m?.faces].every(Array.isArray)||!eq(m.count,[m.vertices.length,m.edges.length,m.faces.length])||
    !Array.from(m.vertices).every(point)||Math.max(...m.count)>30000||
    !m.edges.every(e=>validIds(e,m.vertices.length)&&e.length===2)||
    !m.faces.every(f=>validIds(f,m.vertices.length)&&f.length>=3))return false
 const edges=new Set(m.edges.map(edgeKey)),faces=new Set()
 if(edges.size!==m.edges.length)return false
 let loops=0
 for(const f of m.faces){
  loops+=f.length;if(loops>120000||f.some((v,i)=>!edges.has(edgeKey([v,f[(i+1)%f.length]]))))return false
  const key=ascending(f).join(',');if(faces.has(key))return false;faces.add(key)
 }
 return true
}
function protectedScope(m,mode,ids){
 const chosen=new Set(ids)
 const selectedEdges=mode==='e'?[...ids]:m.edges.flatMap((e,i)=>e.every(v=>chosen.has(v))?[i]:[])
 if(!selectedEdges.length)return null
 const touched=mode==='v'?chosen:new Set(selectedEdges.flatMap(i=>m.edges[i]))
 return {edges:ascending(selectedEdges),protected:{
  vertices:m.vertices.flatMap((_,i)=>!touched.has(i)?[i]:[]),
  edges:m.edges.flatMap((e,i)=>!e.some(v=>touched.has(v))?[i]:[]),
  faces:m.faces.flatMap((f,i)=>!f.some(v=>touched.has(v))?[i]:[])}}
}
export function degenerateDissolveEligibility(s){
 if(s?.enabled!==true||!['v','e'].includes(s.mode)||!id(s.epoch)||!id(s.revision)||!s.object||!s.workspace)
  return bad('请在单个可写网格的点或边选择编辑模式操作。')
 const m=s.mesh
 if(m?.degenerateDissolveBlock!==null)return bad(typeof m?.degenerateDissolveBlock==='string'?m.degenerateDissolveBlock:'后端尚未核验退化溶解。')
 if(m.name!==s.object||!topology(m)||m.modifierInfo?.length||!['v','e','f'].every(k=>eq(m.hidden?.[k],[])))
  return bad('源网格无法核验。')
 const range=m.degenerateDissolveThreshold
 if(!range||![range.min,range.max,range.default].every(Number.isFinite)||range.min<0||range.max<=range.min||
    range.default<range.min||range.default>range.max)return bad('原生阈值范围无法核验。')
 const count=s.mode==='v'?m.vertices.length:m.edges.length
 if(!validIds(s.ids,count)||!s.ids.length)return bad('请选择原始边或相应端点。')
 const region=protectedScope(m,s.mode,s.ids)
 if(!region)return bad('请选择至少一条边或相应的两个端点。')
 return {reason:null,scope:{mesh:m,object:s.object,workspace:s.workspace,epoch:s.epoch,revision:s.revision,mode:s.mode,
   ids:[...s.ids],count:[...m.count],min:range.min,max:range.max,default:range.default,...region}}
}
export function sameDegenerateDissolveScope(a,b){return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.workspace===b.workspace&&
 a.epoch===b.epoch&&a.revision===b.revision&&a.mode===b.mode&&a.min===b.min&&a.max===b.max&&a.default===b.default&&
 eq(a.ids,b.ids)&&eq(a.edges,b.edges)}
const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
export function degenerateDissolveDefaults(s){
 if(!s)return null
 const v=Number(s.default.toPrecision(7))
 return {threshold:String(v>=s.min&&v<=s.max?v:s.default)}
}
export function degenerateDissolveReason(s,d){
 if(!s)return '没有可核验的边选择。'
 const v=typeof d?.threshold==='string'?d.threshold.trim():''
 if(v.length>40||!number.test(v)||!Number.isFinite(Number(v)))return '请输入有限十进制阈值（支持科学计数法）。'
 if(!(Number(v)>=s.min&&Number(v)<=s.max))return '阈值必须位于 Blender 原生允许范围。'
 return null
}
export function degenerateDissolveCommand(s,live,d){
 if(!sameDegenerateDissolveScope(s,degenerateDissolveEligibility(live).scope)||degenerateDissolveReason(s,d))return null
 return {op:'dissolve_degenerate',object:s.object,data:{mode:s.mode,ids:[...s.ids],threshold:Number(d.threshold)}}
}
export function validDegenerateDissolveReceipt(r,s,data){
 if(!s||data?.mode!==s.mode||!eq(data.ids,s.ids)||typeof data.threshold!=='number'||
    degenerateDissolveReason(s,{threshold:String(data.threshold)}))return false
 const x=r?.degenerateDissolve,m=r?.mesh,old=s.mesh
 if(r?.revision!==s.revision+1||m?.name!==s.object||!topology(m)||x?.mode!==s.mode||
    !eq(x.sourceIds,ascending(s.ids))||x.threshold!==data.threshold||!eq(x.before,s.count)||!eq(x.after,m.count)||
    !eq(r.selected,x.selected)||!validIds(r.selected,m.count['ve'.indexOf(s.mode)])||
    !['v','e','f'].every(k=>eq(m.hidden?.[k],[])))return false
 const keys=['vertices','edges','faces'],maps={}
 for(const key of keys){
  const pairs=x.protected?.[key],expected=s.protected[key]
  if(!Array.isArray(pairs)||pairs.length!==expected.length||!Array.from(pairs).every(p=>Array.isArray(p)&&p.length===2&&
      id(p[0])&&p[0]<old[key].length&&id(p[1])&&p[1]<m[key].length)||
     !eq(ascending(pairs.map(p=>p[0])),expected)||new Set(pairs.map(p=>p[1])).size!==pairs.length)return false
  maps[key]=new Map(pairs)
 }
 const vm=maps.vertices
 if(![...vm].every(([i,j])=>eq(old.vertices[i],m.vertices[j]))||
    ![...maps.edges].every(([i,j])=>edgeKey(old.edges[i].map(v=>vm.get(v)))===edgeKey(m.edges[j]))||
    ![...maps.faces].every(([i,j])=>cycle(old.faces[i].map(v=>vm.get(v)))===cycle(m.faces[j])))return false
 // Source and receipt may differ by raw index order; backend checks semantic
 // no-op. An exactly unchanged public geometry is never an accepted write.
 return !(rowsEqual(old.vertices,m.vertices)&&rowsEqual(old.edges,m.edges)&&rowsEqual(old.faces,m.faces))
}
