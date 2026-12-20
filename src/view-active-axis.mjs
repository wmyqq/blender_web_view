import {Vector3} from 'three'
import {convertPoint,presetAxes} from './view-camera.js'
const presetKeys=new Set(['front','back','top','bottom','left','side'])

// With Blender object mode/active pivot the native normal is the object's Z
// and the plane tangent is its Y. This first browser mode supports only a
// regular, positive-handed orthogonal object basis.
export function axesAlignedToActive(matrix,preset){
  if(!presetKeys.has(preset)||!Array.isArray(matrix)||matrix.length!==16||!matrix.every(Number.isFinite))return null
  const column=i=>new Vector3(matrix[i],matrix[4+i],matrix[8+i])
  const xs=column(0),ys=column(1),zs=column(2)
  if(Math.min(xs.lengthSq(),ys.lengthSq(),zs.lengthSq())<1e-12)return null
  xs.normalize();ys.normalize();zs.normalize()
  if(Math.max(Math.abs(xs.dot(ys)),Math.abs(xs.dot(zs)),Math.abs(ys.dot(zs)))>1e-5)return null
  const x=zs.clone().cross(ys.clone().negate()).normalize()
  if(x.dot(xs)<.99999)return null
  const y=zs.clone().cross(x).normalize(),z=zs
  const transform=v=>convertPoint(x.clone().multiplyScalar(v.x).addScaledVector(y,-v.z).addScaledVector(z,v.y).toArray())
  const original=presetAxes(preset)
  return {back:transform(original.back).normalize(),up:transform(original.up).normalize()}
}
