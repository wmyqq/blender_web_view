import {Vector3} from 'three'
import {presetAxes} from './view-camera.js'

const opposite={front:'back',back:'front',left:'side',side:'left',top:'bottom',bottom:'top'}

// Mirrors Blender v4.3.2 view_orbit with the NUMPAD_9 angle of pi:
// exact axis presets use the paired axis quaternion, while user views spin
// both screen axes 180° around world Z (Three.js Y).
export function numpadOppositeView(key,quaternion){
  if(Object.hasOwn(opposite,key)){
    const next=opposite[key]
    return {key:next,...presetAxes(next)}
  }
  if(!quaternion.toArray().every(Number.isFinite)||quaternion.lengthSq()<1e-9)return null
  const q=quaternion.clone().normalize()
  const turn=v=>v.applyQuaternion(q).multiply(new Vector3(-1,1,-1))
  return {key:'iso',back:turn(new Vector3(0,0,1)),up:turn(new Vector3(0,1,0))}
}
