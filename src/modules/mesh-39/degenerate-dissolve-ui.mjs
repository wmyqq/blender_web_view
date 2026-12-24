const bad=reason=>({scope:null,reason})
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const id=i=>Number.isSafeInteger(i)&&i>=0
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)
const edgeKey=e=>[...e].sort((a,b)=>a-b).join(',')
const cycle=f=>f.map((_,i)=>f.slice(i).concat(f.slice(0,i)).join(',')).sort()[0]
const ascending=a=>[...a].sort((x,y)=>x-y)
export function degenerateDissolveEligibility(s){
 if(s?.enabled!==true||!['v','e'].includes(s.mode)||!id(s.epoch)||!id(s.revision)||!s.object||!s.workspace)
  return bad('请在单个可写网格的点或边选择编辑模式操作。')
 const m=s.mesh
 if(m?.degenerateDissolveBlock!==null)return bad(typeof m?.degenerateDissolveBlock==='string'?m.degenerateDissolveBlock:'后端尚未核验退化溶解。')
 if(m.name!==s.object||![m.vertices,m.edges,m.faces,m.degenerateDissolveCandidates].every(Array.isArray)||
    !eq(m.count,[m.vertices.length,m.edges.length,m.faces.length])||!m.vertices.every(point)||
    m.vertices.length<4||m.vertices.length>128||m.vertices.length!==m.edges.length||m.vertices.length!==4*m.faces.length||
    !m.edges.every(e=>Array.isArray(e)&&e.length===2&&new Set(e).size===2&&e.every(i=>id(i)&&i<m.vertices.length))||
    !m.faces.every(f=>Array.isArray(f)&&f.length===4&&new Set(f).size===4&&f.every(i=>id(i)&&i<m.vertices.length))||
    m.modifierInfo?.length||!['v','e','f'].every(k=>eq(m.hidden?.[k],[])))return bad('源网格无法核验。')
 const count=s.mode==='v'?m.vertices.length:m.edges.length,ids=s.ids
 if(!Array.isArray(ids)||ids.length!==(s.mode==='v'?2:1)||!ids.every(i=>id(i)&&i<count)||new Set(ids).size!==ids.length)
  return bad('选择一个短边或该边的两个端点。')
 const matches=s.mode==='e'?ids:m.edges.flatMap((e,i)=>Array.isArray(e)&&edgeKey(e)===edgeKey(ids)?[i]:[])
 if(matches.length!==1)return bad('选中的两个端点必须是同一原始短边。')
 const edge=matches[0],selected=m.degenerateDissolveCandidates.filter(c=>c?.edge===edge)
 if(selected.length!==1)return bad('该边不满足后端短边安全条件。')
 const {face,minExclusive,maxInclusive}=selected[0]
 if(!id(face)||face>=m.faces.length||!Array.isArray(m.faces[face])||m.faces[face].length!==4||
    !Array.isArray(m.edges[edge])||m.edges[edge].length!==2||!m.edges[edge].every(v=>id(v)&&v<m.vertices.length&&m.faces[face].includes(v))||
    !Number.isFinite(minExclusive)||!Number.isFinite(maxInclusive)||minExclusive<=0||minExclusive>=maxInclusive||maxInclusive>1000)
  return bad('短边条件不完整。')
 return {reason:null,scope:{mesh:m,object:s.object,workspace:s.workspace,epoch:s.epoch,revision:s.revision,
  mode:s.mode,ids:[...ids],edge,face,minExclusive,maxInclusive,count:[...m.count]}}
}
export function sameDegenerateDissolveScope(a,b){return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.workspace===b.workspace&&
 a.epoch===b.epoch&&a.revision===b.revision&&a.mode===b.mode&&a.edge===b.edge&&a.face===b.face&&
 a.minExclusive===b.minExclusive&&a.maxInclusive===b.maxInclusive&&eq(a.ids,b.ids)}
const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
export function degenerateDissolveDefaults(s){
 if(!s)return null
 const fallback=s.minExclusive+(s.maxInclusive-s.minExclusive)/2
 const v=s.minExclusive<.09&&.09<=s.maxInclusive ? .09 : fallback
 return {threshold:s.minExclusive<v&&v<=s.maxInclusive?String(v):''}
}
export function degenerateDissolveReason(s,d){
 if(!s)return '没有可核验的短边。'
 const v=typeof d?.threshold==='string'?d.threshold.trim():''
 if(v.length>40||!number.test(v)||!Number.isFinite(Number(v)))return '请输入有限十进制阈值（支持科学计数法）。'
 if(!(Number(v)>s.minExclusive&&Number(v)<=s.maxInclusive))return '阈值必须严格大于下限且不超过上限。'
 return null
}
export function degenerateDissolveCommand(s,live,d){
 if(!sameDegenerateDissolveScope(s,degenerateDissolveEligibility(live).scope)||degenerateDissolveReason(s,d))return null
 return {op:'dissolve_degenerate',object:s.object,data:{mode:s.mode,ids:[...s.ids],threshold:Number(d.threshold)}}
}
export function validDegenerateDissolveReceipt(r,s,data){
 if(!s||data?.mode!==s.mode||!eq(data.ids,s.ids)||degenerateDissolveReason(s,{threshold:String(data.threshold)}))return false
 const x=r?.degenerateDissolve,m=r?.mesh,old=s.mesh
 if(r?.revision!==s.revision+1||m?.name!==s.object||!eq(m.count,[s.count[0]-1,s.count[1]-1,s.count[2]])||
    x?.mode!==s.mode||!eq(x.sourceIds,ascending(s.ids))||x.sourceEdge!==s.edge||x.threshold!==data.threshold||
    !id(x.vertex)||x.vertex>=m.count[0]||!id(x.face)||x.face>=m.count[2]||
    !eq(x.selected,s.mode==='v'?[x.vertex]:[])||!eq(r.selected,x.selected)||
    ![m.vertices,m.edges,m.faces].every(Array.isArray)||!eq(m.count,[m.vertices.length,m.edges.length,m.faces.length])||
    !m.vertices.every(point)||!m.edges.every(e=>Array.isArray(e)&&e.length===2&&new Set(e).size===2&&e.every(i=>id(i)&&i<m.vertices.length))||
    !m.faces.every(f=>Array.isArray(f)&&[3,4].includes(f.length)&&new Set(f).size===f.length&&f.every(i=>id(i)&&i<m.vertices.length))||
    !['v','e','f'].every(k=>eq(m.hidden?.[k],[])))return false
 const ends=old.edges[s.edge],p=old.vertices[ends[0]],q=old.vertices[ends[1]],
  middle=p.map((v,j)=>(v+q[j])/2),eps=Math.max(5e-7,3e-7*Math.max(...old.vertices.flatMap(p=>p.map(Math.abs))),
  2e-6*Math.max(...old.vertices.map(p=>Math.hypot(...p.map((v,j)=>v-old.vertices[0][j])))))
 if(Math.hypot(...m.vertices[x.vertex].map((v,j)=>v-middle[j]))>eps)return false
 const mapping=new Map(ends.map(i=>[i,x.vertex]))
 for(const [i,p]of old.vertices.entries()){
  if(mapping.has(i))continue
  const matches=m.vertices.flatMap((v,j)=>eq(v,p)?[j]:[])
  if(matches.length!==1)return false
  mapping.set(i,matches[0])
 }
 if(new Set(mapping.values()).size!==m.vertices.length)return false
 const mappedEdges=old.edges.flatMap((e,i)=>i===s.edge?[]:[edgeKey(e.map(v=>mapping.get(v)))])
 const mappedFaces=old.faces.map(f=>cycle([...new Set(f.map(v=>mapping.get(v)))]))
 return eq([...mappedEdges].sort(),m.edges.map(edgeKey).sort())&&eq([...mappedFaces].sort(),m.faces.map(cycle).sort())&&
  cycle(m.faces[x.face])===mappedFaces[s.face]&&m.faces[x.face].length===3
}
