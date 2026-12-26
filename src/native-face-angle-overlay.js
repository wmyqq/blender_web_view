import {switchMeshSelection} from './mesh-selection-domains.mjs'
import {createMeasureTextOverlay} from './native-edge-measure-overlay.js'

const validAngle=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Math.fround(Math.PI)
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const validLabel=s=>typeof s==='string'&&s.length>0&&s.length<=31
const validRecord=r=>Array.isArray(r)&&r.length===7&&validAngle(r[0])&&validAngle(r[1])&&
  validLabel(r[2])&&validLabel(r[3])&&validPoint(r[4])&&Number.isInteger(r[5])&&r[5]>=0&&Number.isInteger(r[6])&&r[6]>=0
export function faceAngleAvailable(mesh){
  const info=mesh?.faceAngleOverlay
  return !!info&&!mesh.objectHidden&&!info.block&&Array.isArray(info.faces)&&Array.isArray(mesh.faces)&&
    info.faces.length===mesh.faces.length&&info.faces.some(row=>Array.isArray(row)&&row.some(validRecord))
}
export function faceAngleEntries(T,mesh,mode,selected,space,matrixWorld,camera,width,height,convert){
  if(!faceAngleAvailable(mesh)||!['LOCAL','GLOBAL'].includes(space)||!Number.isFinite(width)||
    !Number.isFinite(height)||width<=0||height<=0)return []
  const hiddenFaces=new Set(mesh.hidden?.f||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  const ids=[...new Set(switchMeshSelection(mesh,mode,'f',selected))]
  const result=[]
  for(const id of ids){
    const row=mesh.faceAngleOverlay.faces[id],face=mesh.faces[id]
    if(hiddenFaces.has(id)||!Array.isArray(row)||!Array.isArray(face)||row.length!==face.length||face.some(v=>hiddenVerts.has(v)))continue
    for(let j=0;j<row.length;j++){
      const r=row[j]
      if(!validRecord(r)||r[6]!==face[j]||!validPoint(mesh.vertices[r[6]]))continue
      // Native center-bounds-to-corner interpolation is supplied by the
      // private original BMesh. Don't substitute screen or face-area center.
      const world=convert(r[4]).applyMatrix4(matrixWorld)
      const clip=new T.Vector4(world.x,world.y,world.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
      if(!clip.toArray().every(Number.isFinite)||clip.w<=0)continue
      const x=clip.x/clip.w,y=clip.y/clip.w,z=clip.z/clip.w
      if(x< -1||x>1||y< -1||y>1||z< -1||z>1)continue
      const index=space==='LOCAL'?0:1
      result.push({id:`${id}:${j}`,face:id,corner:j,loop:r[5],x:(x+1)*width/2,y:(1-y)*height/2,angle:r[index],label:r[index+2],space})
    }
  }
  return result
}
export function createFaceAngleOverlay(host){
  return createMeasureTextOverlay(host,'faceCorner','native-face-angle-label','nativeAngle','angle')
}
