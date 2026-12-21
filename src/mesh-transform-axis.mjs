import { Vector3 } from 'three'

// The workbench starts in Global: first press locks Global, second
// switches to Local, third removes the constraint.
export function cycleTransformAxis(axis,space,key){
  if(key!==axis)return {axis:key,space:'GLOBAL'}
  return space==='GLOBAL'?{axis,space:'LOCAL'}:{axis:null,space:'GLOBAL'}
}

// Directions use the signed columns, not quaternion decomposition
// (which can redistribute the sign of a negative scale).
export function localAxisDirection(matrix,axis){
  if(!matrix?.elements?.every(Number.isFinite)||Math.abs(matrix.determinant())<1e-10)return null
  const directions=[0,1,2].map(i=>new Vector3().setFromMatrixColumn(matrix,i).normalize())
  if(directions.some((d,i)=>directions.some((v,j)=>i<j&&Math.abs(d.dot(v))>1e-6)))return null
  if(!axis||axis.lengthSq()<1e-12)return null
  return axis.clone().transformDirection(matrix)
}
