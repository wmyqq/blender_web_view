// Base edges share one position buffer. An edge occupies exactly one range:
// ordinary, marked sharp, marked seam, or both. Picking still uses mesh IDs.
export const EDGE_WIRE_MARKER_COLORS=Object.freeze([null,0x58d4f4,0xff4a59,0xe38af2])

export function edgeWireGroups(edges,edit,hidden,sharpIds,seamIds){
  const ordinary=edges=>({edges,groups:edges.length?[{start:0,count:edges.length*2,kind:0}]:[]})
  if(!edit)return ordinary(edges)
  const sharp=new Set(sharpIds),seams=new Set(seamIds)
  const buckets=[[],[],[],[]]
  edges.forEach((edge,i)=>{
    if(hidden.e.has(i)||edge.some(v=>hidden.v.has(v)))return
    const kind=Number(sharp.has(i))|(Number(seams.has(i))<<1)
    buckets[kind].push(edge)
  })
  const groups=[]
  let start=0
  buckets.forEach((bucket,kind)=>{
    if(!bucket.length)return
    const count=bucket.length*2
    groups.push({start,count,kind})
    start+=count
  })
  return {edges:buckets.flat(),groups}
}
