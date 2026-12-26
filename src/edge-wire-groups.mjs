// Base edges share one position buffer. Existing ordinary/sharp/seam/both
// diagnostics are retained; a plain edge can additionally carry a native
// crease or bevel weight color. Picking still uses the original mesh IDs.
export const EDGE_WIRE_MARKER_COLORS=Object.freeze([null,0x58d4f4,0xff4a59,0xe38af2])
// Blender 4.3.2 default theme RGB for crease and bevel weight.
export const EDGE_WEIGHT_MARKER_COLORS=Object.freeze({4:0xcc0099,5:0x00a5ff})

function markerStrengths(values,edgeCount,steps,pack){
  const result=new Map()
  if(!Array.isArray(values))return result
  for(const entry of values){
    if(!Array.isArray(entry)||entry.length!==2||!Number.isInteger(entry[0])||
      entry[0]<0||entry[0]>=edgeCount||result.has(entry[0])||
      !Number.isFinite(entry[1])||entry[1]<0||entry[1]>1)return new Map()
    // Blender packs native float edge crease with ceil(*15), bevel weight
    // with truncation (*255), then decodes their respective integer bins.
    result.set(entry[0],pack(Math.fround(entry[1]*steps))/steps)
  }
  return result
}

export function edgeWireGroups(edges,edit,hidden,sharpIds,seamIds,creaseValues,bevelValues){
  const ordinary=edges=>({edges,groups:edges.length?[{start:0,count:edges.length*2,kind:0}]:[]})
  if(!edit)return ordinary(edges)
  const sharp=new Set(sharpIds),seams=new Set(seamIds)
  const crease=markerStrengths(creaseValues,edges.length,15,Math.ceil)
  const bevel=markerStrengths(bevelValues,edges.length,255,Math.trunc)
  const buckets=[[],[],[],[]]
  const weighted=new Map()
  edges.forEach((edge,i)=>{
    if(hidden.e.has(i)||edge.some(v=>hidden.v.has(v)))return
    const kind=Number(sharp.has(i))|(Number(seams.has(i))<<1)
    // Preserve the existing sharp/seam/both diagnostic on their edges.
    // On plain edges, native bevel weight takes priority over crease.
    const weight=bevel.get(i)||0,fold=crease.get(i)||0
    if(kind===0&&(weight>0||fold>0)){
      const attrKind=weight>0?5:4,opacity=weight||fold,key=attrKind+':'+opacity
      let bucket=weighted.get(key)
      if(!bucket){bucket={kind:attrKind,opacity,edges:[]};weighted.set(key,bucket)}
      bucket.edges.push(edge)
    }else buckets[kind].push(edge)
  })
  const groups=[]
  let start=0
  const add=(bucket,kind,opacity)=>{
    if(!bucket.length)return
    const count=bucket.length*2
    groups.push({start,count,kind,...(opacity===undefined?{}:{opacity})})
    start+=count
  }
  buckets.forEach((bucket,kind)=>add(bucket,kind))
  for(const bucket of weighted.values())add(bucket.edges,bucket.kind,bucket.opacity)
  return {edges:[...buckets.flat(),...[...weighted.values()].flatMap(bucket=>bucket.edges)],groups}
}
