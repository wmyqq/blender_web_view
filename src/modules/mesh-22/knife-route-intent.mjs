import {knifeChord} from '../mesh-21/knife-projection.mjs'
import {traceKnifePath} from './knife-path.mjs'
/** A same-face draft keeps the precise MESH21 command independent of capability. */
export function knifeRouteIntent(view,first,second,canPath){
  if(!first||!second||first.face===second.face){
    const one=knifeChord(view,first,second)
    return {value:one.value,reason:one.reason,crossings:[]}
  }
  if(!canPath)return {value:null,reason:'第二点必须位于同一个原始面。',crossings:[]}
  const path=traceKnifePath(view,first,second)
  if(path.reason)return {value:null,reason:path.reason,crossings:[]}
  const {faces,points,crossings}=path.result
  return {value:{faces,points},reason:null,crossings}
}
