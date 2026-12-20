// Local isolation is a browser viewport mask, not a Blender object hide operation.
export function localViewTarget({selected,active,objects,previewing,inCamera,busy,modal}){
  if(previewing||inCamera||busy||modal||!Array.isArray(selected)||selected.length!==1||selected[0]!==active||
     typeof active!=='string'||!Array.isArray(objects))return null
  const object=objects.find(o=>o.name===active)
  return object?.kind==='MESH'&&object.hidden!==true&&object.visible!==false&&object.selectable!==false?active:null
}
export function inLocalView(target,name){
  return target==null||target===name
}
