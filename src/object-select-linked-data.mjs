// These are anonymous, snapshot-local equivalence classes derived from
// native Mesh ID pointers. Never compare names, topology, counts or tokens
// retained from another snapshot.
const meshIdentity=value=>typeof value==='string'&&/^mesh-[1-9][0-9]*$/.test(value)
export function selectLinkedMeshData(current,objects,extend=false){
  if(!current||!Array.isArray(current.selected)||typeof current.active!=='string'||
     !Array.isArray(objects)||typeof extend!=='boolean')return null
  if(objects.some(o=>!o||typeof o.name!=='string'||!o.name||
      typeof o.hidden!=='boolean'||typeof o.selectableInView!=='boolean')||
    new Set(objects.map(o=>o.name)).size!==objects.length)return null
  const byName=new Map(objects.map(o=>[o.name,o]))
  const seed=byName.get(current.active)
  if(seed?.kind!=='MESH'||!meshIdentity(seed.meshDataIdentity)||
    current.selected.some(n=>!byName.has(n)))return null
  const eligible=objects.filter(o=>o.kind==='MESH'&&o.hidden===false&&o.selectableInView===true)
  if(eligible.some(o=>!meshIdentity(o.meshDataIdentity)))return null
  const matches=eligible.filter(o=>o.meshDataIdentity===seed.meshDataIdentity).map(o=>o.name)
  // Native uses active even when it is not selected, and never activates a peer.
  // On replace, only hidden selections are preserved. An invalid/no-visible-
  // match seed is outside the first Mesh Data card, not a fake selection.
  if(!matches.length)return null
  const preserved=extend?current.selected:current.selected.filter(n=>byName.get(n).hidden)
  return {active:current.active,selected:[...new Set([...preserved,...matches])]}
}
