import {switchMeshSelection} from './mesh-selection-domains.mjs'
import {projectEdgeMeasure,createMeasureTextOverlay} from './native-edge-measure-overlay.js'

const domains={v:'vertices',e:'edges',f:'faces'}
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const sameIds=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isInteger(v)&&v===b[i])
export function elementIndexAvailable(mesh,mode){
  const info=mesh?.elementIndexOverlay,domain=domains[mode]
  return !!info&&!mesh.objectHidden&&!info.block&&!!domain&&
    Object.values(domains).every(d=>Array.isArray(info[d])&&Array.isArray(mesh[d])&&info[d].length===mesh[d].length)&&
    info[domain].some(x=>x!==null)
}
function projectPoint(T,p,camera,width,height){
  const clip=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
  if(!clip.toArray().every(Number.isFinite)||clip.w<=0)return null
  const x=clip.x/clip.w,y=clip.y/clip.w,z=clip.z/clip.w
  return x< -1||x>1||y< -1||y>1||z< -1||z>1?null:{x:(x+1)*width/2,y:(1-y)*height/2}
}
export function elementIndexEntries(T,mesh,mode,selected,matrixWorld,camera,width,height,convert){
  if(!elementIndexAvailable(mesh,mode)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return []
  const info=mesh.elementIndexOverlay,hiddenV=new Set(mesh.hidden?.v||[])
  const validVertex=v=>Number.isInteger(v)&&v>=0&&v<mesh.vertices.length&&!hiddenV.has(v)&&validPoint(info.vertices[v])
  const world=p=>convert(p).applyMatrix4(matrixWorld)
  // Unlike edge/face measurements, native indices show ONLY the current
  // selected element domain. Don't display flushed lower-domain indices.
  const ids=[...new Set(switchMeshSelection(mesh,mode,mode,selected))]
  const result=[]
  for(const i of ids){
    let point
    if(mode==='v'){
      if(!validVertex(i))continue
      point=projectPoint(T,world(info.vertices[i]),camera,width,height)
    }else if(mode==='e'){
      const e=info.edges[i]
      if(!sameIds(e,mesh.edges[i])||e.length!==2||!e.every(validVertex))continue
      point=projectEdgeMeasure(T,world(info.vertices[e[0]]),world(info.vertices[e[1]]),camera,width,height)
    }else {
      const f=info.faces[i]
      if(!Array.isArray(f)||f.length!==2||!sameIds(f[0],mesh.faces[i])||!f[0].every(validVertex)||!validPoint(f[1]))continue
      point=projectPoint(T,world(f[1]),camera,width,height)
    }
    if(point)result.push({id:mode+':'+i,...point,label:String(i),index:i,space:'ORIGINAL'})
  }
  return result
}
export function createElementIndexOverlay(host){
  return createMeasureTextOverlay(host,'element','native-element-index-label','nativeIndex','index')
}
