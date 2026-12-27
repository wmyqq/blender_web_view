const point=p=>Array.isArray(p)&&p.length===3&&p.every(v=>v===null||Number.isFinite(v))
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
export function rawShapeKeySnapshot(raw,scope,key){
  return raw?.object===scope.object&&raw.revision===scope.revision&&raw.key===key&&typeof raw.isBasis==='boolean'&&
    (raw.relativeKey===null||typeof raw.relativeKey==='string')&&typeof raw.editable==='boolean'&&(raw.block===null||typeof raw.block==='string')&&
    Array.isArray(raw.positions)&&raw.positions.every(point)&&Array.isArray(raw.edges)&&Array.isArray(raw.faces)
}
export function vertexPatch(raw,index,values){
  if(!raw?.editable||raw.isBasis||!Number.isInteger(index)||index<0||index>=raw.positions?.length||
    !Array.isArray(values)||values.length!==3||values.some(v=>!['number','string'].includes(typeof v)||String(v).trim()===''))return null
  const position=values.map(v=>Math.fround(Number(v)))
  if(!position.every(Number.isFinite)||same(position,raw.positions[index]))return null
  return {key:raw.key,vertices:[{index,position}]}
}
export function vertexReceiptMatches(reply,scope,data){
  const raw=reply?.shapeKeyVertices
  const rows=data?.vertices
  return reply?.revision===scope.revision+1&&reply?.mesh?.name===scope.object&&raw?.key===data?.key&&!raw.isBasis&&
    Array.isArray(raw.positions)&&Array.isArray(rows)&&rows.length>0&&rows.every(r=>Number.isInteger(r.index)&&Array.isArray(raw.positions[r.index])&&
      Array.isArray(r.position)&&same(raw.positions[r.index],r.position.map(Math.fround)))
}
export function pickProjectedVertex(projected,x,y,radius=8){
  const hits=projected.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.z>=-1&&p.z<=1)
    .map(p=>({...p,distance:Math.hypot(p.x-x,p.y-y)})).filter(p=>p.distance<=radius)
  if(!hits.length)return null
  // Prefer nearer projected points; ties at the same screen position prefer
  // the closer depth. Indistinguishable depth/coords are not guessed.
  const nearest=Math.min(...hits.map(h=>h.distance))
  const tied=hits.filter(h=>h.distance<=nearest+.25).sort((a,b)=>a.z-b.z)
  if(tied.length>1&&Math.abs(tied[0].z-tied[1].z)<1e-5)return null
  return tied[0].index
}
