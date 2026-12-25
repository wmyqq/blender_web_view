const bad=reason=>({scope:null,reason})
const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from(a).every((v,i)=>v===b[i])
const rowsEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&Array.from(a).every((v,i)=>equal(v,b[i]))
const point=p=>Array.isArray(p)&&p.length===3&&Array.from(p).every(Number.isFinite)
const uniqueIndices=(ids,size)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&
 Array.from(ids).every(id=>Number.isSafeInteger(id)&&id>=0&&id<size)

export function planarizeFacesEligibility(s){
 if(s?.enabled!==true||s.mode!=='f'||!Number.isSafeInteger(s.epoch)||!Number.isSafeInteger(s.revision)||!s.object||!s.workspace)
  return bad('请在单一可写网格的面选择编辑模式操作。')
 const m=s.mesh
 if(m?.planarizeFacesBlock!==null)return bad(typeof m?.planarizeFacesBlock==='string'?m.planarizeFacesBlock:'后端尚未确认支持面平面化。')
 if(m.name!==s.object||!Array.isArray(m.vertices)||!Array.isArray(m.edges)||!Array.isArray(m.faces)||
    !equal(m.count,[m.vertices.length,m.edges.length,m.faces.length])||
    !['v','e','f'].every((k,i)=>uniqueIndices(m.hidden?.[k],m.count[i]))||!s.ids?.length||
    !uniqueIndices(s.ids,m.faces.length))
  return bad('请选择有效的原始网格面。')
 const hiddenFaces=new Set(m.hidden.f),hiddenVertices=new Set(m.hidden.v)
 const edgeKey=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`
 const hiddenEdges=new Set(m.hidden.e.map(id=>{
  const edge=m.edges[id]
  return uniqueIndices(edge,m.vertices.length)&&edge.length===2?edgeKey(...edge):null
 }))
 if(hiddenEdges.has(null))return bad('面平面化无法读取原始隐藏边。')
 const vertices=new Set()
 for(const id of s.ids){
  const face=m.faces[id]
  if(hiddenFaces.has(id)||!uniqueIndices(face,m.vertices.length)||face.length<3||
     face.some((v,i)=>hiddenVertices.has(v)||!point(m.vertices[v])||hiddenEdges.has(edgeKey(v,face[(i+1)%face.length]))))
   return bad('面平面化的选区包含隐藏元素或无效面环。')
  for(const v of face)vertices.add(v)
 }
 return {scope:{mesh:m,object:s.object,workspace:s.workspace,epoch:s.epoch,revision:s.revision,
    ids:[...s.ids],vertices:[...vertices]},reason:null}
}

export function planarizeFacesCommand(s){
 const {scope}=planarizeFacesEligibility(s)
 return scope?{scope,op:'planarize_faces',object:scope.object,data:{mode:'f',ids:[...scope.ids]}}:null
}

export function validPlanarizeFacesReceipt(r,s,data){
 if(!s||data?.mode!=='f'||!equal(data.ids,s.ids))return false
 const x=r?.planarizeFaces,m=r?.mesh,original=s.mesh
 if(r?.revision!==s.revision+1||m?.name!==s.object||!equal(r.selected,s.ids)||!equal(x?.ids,s.ids)||
    !equal(m.count,original.count)||!rowsEqual(m.edges,original.edges)||!rowsEqual(m.faces,original.faces)||
    !['v','e','f'].every(k=>equal(m.hidden?.[k],original.hidden[k]))||
    !Array.isArray(m.vertices)||m.vertices.length!==original.vertices.length||
    !Number.isSafeInteger(x.movedCount)||x.movedCount<1)return false
 const touched=new Set(s.vertices)
 let moved=0
 for(let i=0;i<m.vertices.length;i++){
  const p=m.vertices[i]
  if(!point(p))return false
  if(!equal(p,original.vertices[i])){
   if(!touched.has(i))return false
   moved++
  }
 }
 return moved===x.movedCount
}
