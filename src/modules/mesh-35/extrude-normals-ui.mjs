const finite=v=>typeof v==='number'&&Number.isFinite(v)
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const sorted=ids=>[...ids].sort((a,b)=>a-b)
const fail=reason=>({scope:null,reason})
const pair=e=>sorted(e).join(':')
const cycle=f=>{let k=0;for(let i=1;i<f.length;i++)if(f[i]<f[k])k=i;return [...f.slice(k),...f.slice(0,k)].join(',')}
const validIds=(ids,n)=>Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)
const count=m=>[m.vertices.length,m.edges.length,m.faces.length]
function meshValid(m){
 return !!m&&[m.vertices,m.edges,m.faces].every(Array.isArray)&&
 m.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(finite))&&
 m.edges.every(e=>Array.isArray(e)&&e.length===2&&validIds(e,m.vertices.length))&&
 m.faces.every(f=>Array.isArray(f)&&f.length>=3&&validIds(f,m.vertices.length))
}
function protection(m,ids){
 const chosen=new Set(ids),sv=new Set(ids.flatMap(i=>m.faces[i])),refs=new Map()
 for(const [i,f]of m.faces.entries())for(let j=0;j<f.length;j++){
  const k=pair([f[j],f[(j+1)%f.length]])
  refs.set(k,(refs.get(k)??0)|(chosen.has(i)?1:2))
 }
 const faces=m.faces.flatMap((_,i)=>chosen.has(i)?[]:[i])
 const edges=m.edges.flatMap((e,i)=>refs.get(pair(e))===1?[]:[i])
 const keep=new Set(m.vertices.flatMap((_,i)=>sv.has(i)?[]:[i]))
 for(const i of edges)for(const v of m.edges[i])keep.add(v)
 for(const i of faces)for(const v of m.faces[i])keep.add(v)
 return {capVertices:sorted(sv),vertices:sorted(keep),edges,faces}
}
export function extrudeNormalsEligibility(s){
 if(!s?.enabled||s.mode!=='f'||!s.object||!s.workspace||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision))
  return fail('请在单一网格的选面模式操作。')
 const m=s.mesh,ids=s.ids,range=m?.extrudeNormalsDistance
 if(m?.extrudeNormalsBlock!==null)return fail(m?.extrudeNormalsBlock||'后端未确认沿法线挤出支持。')
 if(m.name!==s.object||!meshValid(m)||!eq(m.count,count(m))||!validIds(ids,m.faces.length)||
  !finite(range?.min)||!finite(range?.max)||range.min>=0||range.max<=0)return fail('需要有效原始网格、选面和 Blender 原生参数范围。')
 return {reason:null,scope:Object.freeze({...s,ids:Object.freeze([...ids]),sourceFaces:Object.freeze(sorted(ids)),
  minDistance:range.min,maxDistance:range.max,count:Object.freeze([...m.count]),keep:protection(m,ids)})}
}
export function sameExtrudeNormalsScope(a,b){return !!a&&!!b&&['object','revision','epoch','workspace','mesh'].every(k=>a[k]===b[k])&&eq(a.ids,b.ids)}
export function extrudeNormalsDefaults(s){return {distance:String(Math.min(.2,s.maxDistance)),even:false}}
export function extrudeNormalsReason(s,d){
 if(!s||typeof d?.distance!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(d.distance)||
  (d.even!==undefined&&typeof d.even!=='boolean'))return '输入有限非零原生距离及有效均匀厚度选项。'
 const n=Number(d.distance)
 if(!Number.isFinite(n)||n===0||n<s.minDistance||n>s.maxDistance)return '超出 Blender 原生非零距离范围。'
 return null
}
export const extrudeNormalsParameters=(s,d)=>extrudeNormalsReason(s,d)?null:{mode:'f',ids:[...s.sourceFaces],distance:Number(d.distance),even:d.even??false}
export function extrudeNormalsCommand(s,live,d){if(!sameExtrudeNormalsScope(s,extrudeNormalsEligibility(live).scope))return null;const data=extrudeNormalsParameters(s,d);return data?{op:'extrude_along_normals',object:s.object,data}:null}
export function validExtrudeNormalsReceipt(reply,s,data){
 const r=reply?.extrudeNormals,m=reply?.mesh
 if(!s||!data||!r||reply?.revision!==s.revision+1||m?.name!==s.object||!meshValid(m)||
  !eq(r.sourceFaces,s.sourceFaces)||r.distance!==data.distance||r.even!==(data.even??false)||
  !eq(r.before,s.count)||!eq(r.after,count(m))||!eq(m.count,r.after)||!r.after.every((n,i)=>n>r.before[i])||
  !validIds(r.faces,m.faces.length)||!validIds(r.edges,m.edges.length)||!validIds(r.vertices,m.vertices.length)||
  !eq(reply.selected,r.faces)||!Array.isArray(r.sideFaces))return false
 const old=s.mesh,selected=new Set(r.vertices),selEdges=new Set(r.edges),selFaces=new Set(r.faces)
 const map=(rows,srcCount,dstCount,expected=null)=>{
  if(!Array.isArray(rows)||rows.some(p=>!Array.isArray(p)||p.length!==2||!Number.isSafeInteger(p[0])||!Number.isSafeInteger(p[1])||
    p[0]<0||p[0]>=srcCount||p[1]<0||p[1]>=dstCount)||new Set(rows.map(p=>p[0])).size!==rows.length||
    new Set(rows.map(p=>p[1])).size!==rows.length||expected&&!eq(rows.map(p=>p[0]),expected))return null
  return new Map(rows)
 }
 const cap=map(r.capVertices,old.vertices.length,m.vertices.length,s.keep.capVertices)
 const orig=map(r.originalVertices,old.vertices.length,m.vertices.length)
 const ef=map(r.protectedEdges,old.edges.length,m.edges.length,s.keep.edges)
 const ff=map(r.protectedFaces,old.faces.length,m.faces.length,s.keep.faces)
 const cf=map(r.capFaces,old.faces.length,m.faces.length,s.sourceFaces)
 if(!cap||!orig||!ef||!ff||!cf||!eq(sorted(cap.values()),r.vertices)||!eq(sorted(cf.values()),r.faces)||
  !s.keep.vertices.every(i=>orig.has(i))||[...orig].some(([i,j])=>selected.has(j)||!eq(old.vertices[i],m.vertices[j])))return false
 for(const [i,j] of ef)if(selEdges.has(j)||!old.edges[i].every(v=>orig.has(v))||pair(old.edges[i].map(v=>orig.get(v)))!==pair(m.edges[j]))return false
 for(const [i,j] of ff)if(selFaces.has(j)||!old.faces[i].every(v=>orig.has(v))||cycle(old.faces[i].map(v=>orig.get(v)))!==cycle(m.faces[j]))return false
 for(const [i,j] of cf)if(!old.faces[i].every(v=>cap.has(v))||cycle(old.faces[i].map(v=>cap.get(v)))!==cycle(m.faces[j]))return false
 const sv=new Set(r.faces.flatMap(i=>m.faces[i])),edgeKeys=new Set(r.faces.flatMap(i=>m.faces[i].map((v,k)=>pair([v,m.faces[i][(k+1)%m.faces[i].length]]))))
 if(!eq(sorted(sv),r.vertices)||!eq(m.edges.flatMap((e,i)=>edgeKeys.has(pair(e))?[i]:[]),r.edges))return false
 return eq(m.faces.flatMap((f,i)=>f.some(v=>selected.has(v))&&!f.every(v=>selected.has(v))?[i]:[]),r.sideFaces)
}
