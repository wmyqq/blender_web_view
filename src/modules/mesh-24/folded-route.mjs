import {knifeRouteIntent} from '../mesh-22/knife-route-intent.mjs'
import {knifeFoldedFaceShape} from '../mesh-21/knife-projection.mjs'
import {traceFoldedPath} from './folded-path.mjs'
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
export function foldedRouteIntent(view,a,b,canPath,canFold){
  const original=knifeRouteIntent(view,a,b,canPath)
  if(original.value||!canFold||!a||!b||a.face===b.face)return original
  const folded=traceFoldedPath(view,a,b)
  if(folded.reason)return {...original,reason:folded.reason}
  const {faces,points,crossings}=folded.result
  const shapes=faces.map(f=>knifeFoldedFaceShape(view,f)),base=shapes[0]
  // Certify a clearly different plane rather than bypassing a refused
  // coplanar command. Native repeats the independent non-coplanar guard.
  if(!shapes.some(s=>dot(base.unit,s.unit)<1-2e-7))return original
  return {value:{faces,points},reason:null,crossings,folded:true}
}
