import {captureKnifeScope} from '../mesh-21/knife-write.mjs'
import {KNIFE_MIN_FACTOR} from '../mesh-21/knife-projection.mjs'
import {KNIFE_PATH_MAX_FACES} from './knife-path.mjs'
const id=n=>Number.isSafeInteger(n)&&n>=0
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
const sameScope=(a,b)=>a&&b&&a.object===b.object&&a.epoch===b.epoch&&a.revision===b.revision&&a.mesh===b.mesh
const ids=(arr,len,limit)=>Array.isArray(arr)&&arr.length===len&&new Set(arr).size===len&&arr.every(i=>id(i)&&i<limit)
const usesEdge=(cycle,[a,b])=>Array.isArray(cycle)&&cycle.some((v,i)=>
  v===a&&cycle[(i+1)%cycle.length]===b||v===b&&cycle[(i+1)%cycle.length]===a)
function checkShape(data,scope){
  const n=data?.faces?.length
  return exact(data,['faces','points'])&&id(n)&&n>=2&&n<=KNIFE_PATH_MAX_FACES&&ids(data.faces,n,scope.count[2])&&
    Array.isArray(data.points)&&data.points.length===2
}
export function knifePathCommand(captured,state,data){
  const live=captureKnifeScope(state)
  if(!sameScope(captured,live)||live.mesh.knifePathBlock!==null||!checkShape(data,live))return null
  const {mesh,count}=live,n=data.faces.length
  if(data.faces.some(f=>mesh.hidden?.f?.includes(f)||!Array.isArray(mesh.faces[f])))return null
  for(let j=0;j<2;j++){
    const p=data.points[j],cycle=mesh.faces[data.faces[j?n-1:0]]
    if(exact(p,['v'])){
      if(!id(p.v)||p.v>=count[0]||!cycle.includes(p.v)||mesh.hidden?.v?.includes(p.v))return null
    }else if(exact(p,['e','from','t'])){
      const edge=mesh.edges[p.e]
      if(!id(p.e)||p.e>=count[1]||!ids(edge,2,count[0])||!edge.includes(p.from)||!usesEdge(cycle,edge)||
        !(typeof p.t==='number'&&p.t>=KNIFE_MIN_FACTOR&&p.t<=1-KNIFE_MIN_FACTOR)||
        mesh.hidden?.e?.includes(p.e)||edge.some(v=>mesh.hidden?.v?.includes(v)))return null
    }else return null
  }
  return {op:'knife_path',object:live.object,revision:live.revision,data}
}

export function validKnifePathReceipt(reply,scope,data){
  if(!scope||!checkShape(data,scope))return false
  const m=reply?.mesh,r=reply?.knifePathResult,n=data.faces.length
  if(!m||!r||m.name!==scope.object||reply.revision!==scope.revision+1||!Array.isArray(m.count)||m.count.length!==3||
    ![m.vertices,m.edges,m.faces].every((array,j)=>Array.isArray(array)&&array.length===m.count[j]))return false
  const splits=n-1+data.points.filter(p=>p?.e!==undefined).length
  const delta=[splits,splits+n,n]
  if(!Array.isArray(r.delta)||r.delta.length!==3||
    !delta.every((d,i)=>r.delta[i]===d&&m.count[i]===scope.count[i]+d))return false
  if(!ids(r.edges,n,m.count[1])||!ids(r.vertices,n+1,m.count[0])||
    !Array.isArray(r.faces)||r.faces.length!==n||!r.faces.every(p=>ids(p,2,m.count[2]))||
    new Set(r.faces.flat()).size!==2*n||!Array.isArray(reply.selected)||
    reply.selected.length!==n||!r.edges.every((e,i)=>reply.selected[i]===e))return false
  return r.edges.every((e,i)=>{
    const edge=m.edges[e]
    if(!ids(edge,2,m.count[0])||!edge.includes(r.vertices[i])||!edge.includes(r.vertices[i+1]))return false
    return r.faces[i].every(f=>usesEdge(m.faces[f],edge))
  })
}
