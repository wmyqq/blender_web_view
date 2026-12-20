import {Vector3} from 'three'

// Blender's view quaternion is world-to-view. Its roll postmultiplies by
// the rotation about -viewinv[2]; inversion makes camera-up turn about +back.
export function numpadRolledUp(quaternion,code){
  if(code!=='Numpad4'&&code!=='Numpad6')return null
  if(!quaternion.toArray().every(Number.isFinite)||quaternion.lengthSq()<1e-9)return null
  const q=quaternion.clone().normalize()
  const back=new Vector3(0,0,1).applyQuaternion(q)
  const up=new Vector3(0,1,0).applyQuaternion(q)
  return up.applyAxisAngle(back,(code==='Numpad4'?-1:1)*Math.PI/12)
}
