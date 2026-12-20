import {Quaternion,Vector3} from 'three'
const tToB=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2)
export function exportViewPose(cameraQuaternion,target,span,lens,clipStart,clipEnd,isOrtho){
  if(![...cameraQuaternion,...target,span,lens,clipStart,clipEnd].every(Number.isFinite)||
     span<=0||lens<=0||clipStart<=0||clipEnd<=clipStart||Math.hypot(...cameraQuaternion)<1e-8)return null
  const q=tToB.clone().multiply(new Quaternion(...cameraQuaternion)).normalize()
  return {rotation:[q.w,q.x,q.y,q.z],target:[target[0],-target[2],target[1]],
          distance:span*lens/72,lens,clipStart,clipEnd,projection:isOrtho?'ORTHO':'PERSP'}
}
