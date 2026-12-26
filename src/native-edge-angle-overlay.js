import {switchMeshSelection} from './mesh-selection-domains.mjs'
import {projectEdgeMeasure,createMeasureTextOverlay} from './native-edge-measure-overlay.js'

const validAngle=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Math.fround(Math.PI)
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const validLabel=s=>typeof s==='string'&&s.length>0&&s.length<=31
const validFaceId=(v,mesh)=>Number.isInteger(v)&&v>=0&&v<mesh.faces.length
const validRecord=(r,mesh)=>Array.isArray(r)&&r.length===5&&validAngle(r[0])&&validAngle(r[1])&&
  validLabel(r[2])&&validLabel(r[3])&&Array.isArray(r[4])&&r[4].length===2&&r[4][0]!==r[4][1]&&r[4].every(i=>validFaceId(i,mesh))

export function edgeAngleAvailable(mesh){
  const info=mesh?.edgeAngleOverlay
  return !!info&&!mesh.objectHidden&&!info.block&&Array.isArray(info.edges)&&Array.isArray(mesh.edges)&&
    Array.isArray(mesh.faces)&&info.edges.length===mesh.edges.length&&info.edges.some(r=>validRecord(r,mesh))
}
function faceContainsEdge(face,a,b){
  return Array.isArray(face)&&face.some((v,i)=>(v===a&&face[(i+1)%face.length]===b)||(v===b&&face[(i+1)%face.length]===a))
}
export function edgeAngleEntries(T,mesh,mode,selected,space,matrixWorld,camera,width,height,convert){
  if(!edgeAngleAvailable(mesh)||!['LOCAL','GLOBAL'].includes(space))return []
  const hiddenEdges=new Set(mesh.hidden?.e||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  const ids=[...new Set(switchMeshSelection(mesh,mode,'e',selected))]
  const result=[]
  for(const id of ids){
    const edge=mesh.edges[id],row=mesh.edgeAngleOverlay.edges[id]
    if(hiddenEdges.has(id)||!validRecord(row,mesh)||!Array.isArray(edge)||edge.length!==2||
      edge.some(i=>hiddenVerts.has(i)||!validPoint(mesh.vertices[i]))||
      row[4].some(i=>!faceContainsEdge(mesh.faces[i],...edge)))continue
    // Native overlay uses both radial faces even if a neighboring face
    // is hidden, as long as the actual selected shared edge is visible.
    const a=convert(mesh.vertices[edge[0]]).applyMatrix4(matrixWorld)
    const b=convert(mesh.vertices[edge[1]]).applyMatrix4(matrixWorld)
    const p=projectEdgeMeasure(T,a,b,camera,width,height)
    if(p){const index=space==='LOCAL'?0:1;result.push({id,...p,angle:row[index],label:row[index+2],space})}
  }
  return result
}
export function edgeMeasureOffsets(lengthOn,angleOn,indexOn=false){
  // Native edge_tex_count includes index text only in edge domain; the
  // count yields 0, ±5, or ±10 logical px at 1x. Index text occupies the
  // opposite baseline when exactly two options are active, middle for 3.
  const count=Number(!!lengthOn)+Number(!!angleOn)+Number(!!indexOn)
  const sep=Math.max(0,count-1)*5
  return {length:lengthOn&&sep?-sep:0,angle:angleOn?sep:0,
    index:indexOn&&count===2?(lengthOn?sep:-sep):0}
}
export function createEdgeAngleOverlay(host){
  return createMeasureTextOverlay(host,'edge','native-edge-angle-label','nativeAngle','angle')
}
