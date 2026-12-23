import {captureKnifeScope} from '../mesh-21/knife-write.mjs'
import {knifePathCommand,validKnifePathReceipt} from '../mesh-22/knife-path-write.mjs'
const id=x=>Number.isSafeInteger(x)&&x>=0
const inner=p=>p&&Object.keys(p).length===3&&id(p.e)&&id(p.from)&&typeof p.t==='number'&&p.t>=.015&&p.t<=.985
const cycleUses=(f,e)=>Array.isArray(f)&&f.some((v,i)=>e.includes(v)&&e.includes(f[(i+1)%f.length])&&v!==f[(i+1)%f.length])
export function knifeFoldedCommand(scope,state,data){
  const live=captureKnifeScope(state),f=data?.faces,p=data?.points
  if(!live||!scope||scope.mesh!==live.mesh||scope.revision!==live.revision||scope.object!==live.object||scope.epoch!==live.epoch||
      live.mesh.knifeFoldedPathBlock!==null||!data||Object.keys(data).length!==2||!Array.isArray(f)||f.length<2||f.length>8||
      new Set(f).size!==f.length||!f.every(i=>id(i)&&i<live.count[2])||!Array.isArray(p)||p.length!==f.length+1)return null
  const {mesh}=live
  for(let i=1;i<p.length-1;i++){
    const t=p[i],e=mesh.edges[t?.e]
    if(!inner(t)||!Array.isArray(e)||!e.includes(t.from)||!cycleUses(mesh.faces[f[i-1]],e)||!cycleUses(mesh.faces[f[i]],e)||
      mesh.hidden?.e?.includes(t.e)||e.some(v=>mesh.hidden?.v?.includes(v)))return null
  }
  // Exact original terminal membership + ordinary multi-face session guard.
  // Give the helper a detached capability view only; never mutate mesh state.
  const shim={...mesh,knifePathBlock:null}
  const s={...scope,mesh:shim},l={...state,mesh:shim}
  const validated=knifePathCommand(s,l,{faces:f,points:[p[0],p.at(-1)]})
  if(!validated)return null
  return {...validated,op:'knife_folded_path',data}
}
export function validKnifeFoldedReceipt(reply,scope,data){
  if(!Array.isArray(data?.faces)||!Array.isArray(data?.points)||data.points.length!==data.faces.length+1||
    !data.points.slice(1,-1).every(inner))return false
  return validKnifePathReceipt({...reply,knifePathResult:reply?.knifeFoldedPathResult},scope,
    {faces:data.faces,points:[data.points[0],data.points.at(-1)]})
}
