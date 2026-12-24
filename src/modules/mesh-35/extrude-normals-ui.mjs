const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sorted=a=>[...a].sort((x,y)=>x-y)
const valid=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>Number.isSafeInteger(v)&&v>=0&&v<max&&(i===0||a[i-1]<v))
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>Math.hypot(...a)
const unit=a=>a.map(v=>v/norm(a))
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)
const fail=reason=>({scope:null,reason})
const cycle=f=>f.map((_,i)=>f.slice(i).concat(f.slice(0,i)).join(',')).sort()[0]
const pair=(a,b)=>sorted([a,b]).join(',')
export function extrudeNormalsEligibility(s){
 if(!s?.enabled||s.mode!=='f'||!s.object||!s.workspace||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision))
 return fail('请在单一网格的选面模式操作。')
 const m=s.mesh,ids=s.ids
 if(m?.extrudeNormalsBlock!==null)return fail(m?.extrudeNormalsBlock||'后端未确认沿法线挤出支持。')
 if(!eq(m.count,[8,12,6])||m.name!==s.object||!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1]||
 !ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<6)||m.faces?.length!==6||m.edges?.length!==12||m.vertices?.length!==8||
 !m.vertices.every(vector)||!m.faces.every(f=>Array.isArray(f)&&f.length===4&&new Set(f).size===4&&f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<8))||
 !m.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(i=>Number.isSafeInteger(i)&&i>=0&&i<8)))return fail('仅支持闭合凸长方体的两个相邻面。')
 const faces=sorted(ids).map(i=>m.faces[i]),v=m.vertices
 if(faces[0].filter(i=>faces[1].includes(i)).length!==2||
    !m.edges.some(e=>faces.every(f=>e.every(i=>f.includes(i)))))return fail('仅支持共享一条边的相邻面。')
 const eps=Math.max(1e-7,Math.max(...v.map(p=>norm(sub(p,v[0]))))*2e-6,Math.max(...v.flatMap(p=>p.map(Math.abs)))*3e-7)
 const normals=faces.map(f=>unit(cross(sub(v[f[1]],v[f[0]]),sub(v[f[2]],v[f[0]]))))
 if(normals.some(n=>!n.every(Number.isFinite))||Math.abs(dot(...normals))>1e-5)return fail('所选面不属于相邻正交面。')
 const used=sorted(new Set(faces.flat()))
 const directions=used.map(i=>[i,unit(normals.reduce((a,n,j)=>faces[j].includes(i)?a.map((x,k)=>x+n[k]):a,[0,0,0]))])
 const maxDistance=Math.min(1000,...m.edges.map(([a,b])=>norm(sub(v[a],v[b]))/4))
 if(!(maxDistance>eps*16))return fail('局部距离范围太小。')
 return {reason:null,scope:Object.freeze({...s,ids:Object.freeze([...ids]),sourceFaces:Object.freeze(sorted(ids)),directions:Object.freeze(directions),
 eps,minDistance:eps*16,maxDistance,count:Object.freeze([...m.count])})}
}
export function sameExtrudeNormalsScope(a,b){return !!a&&!!b&&['object','revision','epoch','workspace','mesh'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)}
export function extrudeNormalsDefaults(s){return {distance:String(Math.min(.2,(s.maxDistance+s.minDistance)/2))}}
export function extrudeNormalsReason(s,d){
 if(!s||typeof d?.distance!=='string'||!/^(?:\+)?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(d.distance))return '输入有限正局部距离。'
 const n=Number(d.distance)
 if(!Number.isFinite(n)||n<=s.minDistance||n>s.maxDistance)return '超出安全正距离范围。'
 return null
}
export const extrudeNormalsParameters=(s,d)=>extrudeNormalsReason(s,d)?null:{mode:'f',ids:[...s.sourceFaces],distance:Number(d.distance)}
export function extrudeNormalsCommand(s,live,d){if(!sameExtrudeNormalsScope(s,extrudeNormalsEligibility(live).scope))return null;const data=extrudeNormalsParameters(s,d);return data?{op:'extrude_along_normals',object:s.object,data}:null}
export function validExtrudeNormalsReceipt(reply,s,data){
 const r=reply?.extrudeNormals,m=reply?.mesh
 if(!s||!data||reply?.revision!==s.revision+1||m?.name!==s.object||!eq(m?.count,[14,24,12])||
 !eq(r?.sourceFaces,s.sourceFaces)||r.distance!==data.distance||!eq(reply.selected,r.faces)||
 !valid(r.vertices,6,14)||!valid(r.edges,7,24)||!valid(r.faces,2,12)||!valid(r.sideFaces,6,12)||
 m.vertices?.length!==14||m.edges?.length!==24||m.faces?.length!==12||!m.vertices.every(vector))return false
 const original=s.mesh,v=m.vertices
 const old=new Map(original.vertices.map((p,i)=>[i,v.findIndex(q=>eq(p,q))]))
 const cap=new Map(s.directions.map(([i,n])=>[i,v.findIndex(q=>norm(sub(q,original.vertices[i].map((x,j)=>x+n[j]*data.distance)))<=s.eps)]))
 if(new Set([...old.values(),...cap.values()]).size!==14||[...old.values(),...cap.values()].includes(-1)||!eq(sorted(cap.values()),r.vertices))return false
 const fkey=new Map(m.faces.map((f,i)=>[cycle(f),i])),ekey=new Map(m.edges.map((e,i)=>[pair(...e),i]))
 const caps=[],sides=[],edges=new Set(),expectFaces=new Set(),expectEdges=new Set()
 for(let i=0;i<6;i++){
  const f=original.faces[i],sel=s.sourceFaces.includes(i),map=sel?cap:old
  const fid=fkey.get(cycle(f.map(x=>map.get(x))));if(fid===undefined)return false
  expectFaces.add(fid)
  if(!sel)continue
  caps.push(fid)
  for(let k=0;k<4;k++){
   const a=f[k],b=f[(k+1)%4],e=ekey.get(pair(cap.get(a),cap.get(b)))
   if(e===undefined)return false
   edges.add(e)
   const other=original.faces[s.sourceFaces.find(x=>x!==i)]
   if(other.includes(a)&&other.includes(b))continue
   const side=fkey.get(cycle([old.get(a),old.get(b),cap.get(b),cap.get(a)]))
   if(side===undefined)return false
   sides.push(side);expectFaces.add(side)
   for(const [u,w] of [[old.get(a),cap.get(a)],[old.get(b),cap.get(b)]])expectEdges.add(ekey.get(pair(u,w)))
  }
 }
 for(const [a,b] of original.edges){
  const isShared=s.sourceFaces.every(i=>original.faces[i].includes(a)&&original.faces[i].includes(b))
  const map=isShared?cap:old;expectEdges.add(ekey.get(pair(map.get(a),map.get(b))))
 }
 for(const e of edges)expectEdges.add(e)
 return expectFaces.size===12&&expectEdges.size===24&&!expectEdges.has(undefined)&&eq(sorted(caps),r.faces)&&eq(sorted(sides),r.sideFaces)&&eq(sorted(edges),r.edges)
}
