// Compare original polygons, not the tessellated render triangles.
const comparisons={LESS:(a,b)=>a<b,EQUAL:(a,b)=>a===b,GREATER:(a,b)=>a>b,NOTEQUAL:(a,b)=>a!==b}
export function facesBySides(mesh,n,comparison){
  if(!Number.isSafeInteger(n)||n<3||n>2147483647||!Object.hasOwn(comparisons,comparison)||!Array.isArray(mesh?.faces))return null
  const hidden=new Set(mesh.hidden?.f)
  const matches=[]
  for(const [id,face] of mesh.faces.entries()){
    if(!hidden.has(id)&&comparisons[comparison](face.length,n))matches.push(id)
  }
  return matches
}
