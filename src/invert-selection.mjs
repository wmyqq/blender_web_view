const channels={v:'vertices',e:'edges',f:'faces'}

export function invertMeshSelection(mesh,mode,selected){
  const items=Object.hasOwn(channels,mode)?mesh?.[channels[mode]]:null
  if(!Array.isArray(items)||!Array.isArray(selected))return null
  const skip=new Set([...(mesh.hidden?.[mode]??[]),...selected])
  const inverted=[]
  for(let i=0;i<items.length;i++)if(!skip.has(i))inverted.push(i)
  return inverted
}
