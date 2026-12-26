// Snapshot-local anonymous Material ID groups from the original Object RNA.
// The active effective seed and every candidate's effective slot are read
// with the same native BKE material getter (not names or diffuse colors).
const identity=value=>typeof value==='string'&&/^material-[1-9][0-9]*$/.test(value)
const checked=info=>info&&Array.isArray(info.slots)&&
  info.slots.every(id=>id===null||identity(id))&&
  (info.active===null?(info.slots.length===0||info.slots.includes(null)):
    identity(info.active)&&info.slots.includes(info.active))
const supported=new Set(['MESH','CAMERA','LIGHT','EMPTY'])
export function selectLinkedMaterial(current,objects,extend=false){
  if(!current||!Array.isArray(current.selected)||typeof current.active!=='string'||
     !Array.isArray(objects)||typeof extend!=='boolean')return null
  if(objects.some(o=>!o||typeof o.name!=='string'||!o.name||
      typeof o.hidden!=='boolean'||typeof o.selectableInView!=='boolean')||
    new Set(objects.map(o=>o.name)).size!==objects.length)return null
  const byName=new Map(objects.map(o=>[o.name,o])),seed=byName.get(current.active)
  if(!supported.has(seed?.kind)||!checked(seed.linkedMaterialIdentity)||
    current.selected.some(n=>!byName.has(n)))return null
  const eligible=objects.filter(o=>o.hidden===false&&o.selectableInView===true)
  if(eligible.some(o=>!checked(o.linkedMaterialIdentity)))return null
  const mat=seed.linkedMaterialIdentity.active
  const preserved=extend?current.selected:current.selected.filter(n=>byName.get(n).hidden)
  // The native exec pre-deselects before checking null seed. Empty is a known
  // no-match, not a material ID shared with other empty slots.
  if(mat===null)return {selection:{active:current.active,selected:[...preserved]},emptySeed:true}
  const matches=eligible.filter(o=>o.linkedMaterialIdentity.slots.includes(mat))
  // The native operator can also select e.g. Curve/SURFACE with that material.
  // Do not perform a partial selection when our object domain cannot show it.
  if(matches.some(o=>!supported.has(o.kind)))return null
  return {selection:{active:current.active,selected:[...new Set([...preserved,...matches.map(o=>o.name)])]},emptySeed:false}
}
