// Keys identify a Blender mesh material datablock, not its object slot.
export function similarFaceMaterials(mesh,selected){
  const keys=mesh?.faceMaterialKeys
  if(!Array.isArray(keys)||!Array.isArray(selected))return null
  const valid=k=>Number.isSafeInteger(k)&&k>=0
  const hidden=new Set(mesh.hidden?.f)
  const references=new Set(selected.filter(i=>Number.isInteger(i)&&!hidden.has(i)).map(i=>keys[i]).filter(valid))
  if(!references.size)return []
  const ids=[]
  keys.forEach((key,i)=>{if(!hidden.has(i)&&references.has(key))ids.push(i)})
  return ids
}
