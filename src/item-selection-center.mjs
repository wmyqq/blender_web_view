// Native Item transform average: each selected edit-cage vertex counts once.
export function itemSelectionCenter(mesh,mode,ids){
  if(!mesh||!['v','e','f'].includes(mode)||!Array.isArray(ids)||!ids.length||!Array.isArray(mesh.vertices))return null
  const group=mode==='e'?mesh.edges:mode==='f'?mesh.faces:mesh.vertices
  if(!Array.isArray(group)||ids.some(i=>!Number.isInteger(i)||!group[i]))return null
  const mask=new Set(mesh.hidden?.[mode]??[]),hiddenVerts=new Set(mesh.hidden?.v??[])
  const selected=new Set()
  for(const i of ids){
    if(mask.has(i))continue
    for(const v of (mode==='v'?[i]:group[i]))if(!hiddenVerts.has(v))selected.add(v)
  }
  if(!selected.size)return null
  const local=[0,0,0]
  for(const id of selected){
    const p=mesh.vertices[id]
    if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return null
    for(let i=0;i<3;i++)local[i]+=p[i]/selected.size
  }
  const m=mesh.matrix
  const world=Array.isArray(m)&&m.length===16&&m.every(Number.isFinite)?
    [0,4,8].map(i=>m[i]*local[0]+m[i+1]*local[1]+m[i+2]*local[2]+m[i+3]):null
  return {count:selected.size,local,world}
}
