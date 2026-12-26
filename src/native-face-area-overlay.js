import {switchMeshSelection} from './mesh-selection-domains.mjs'
import {createMeasureTextOverlay} from './native-edge-measure-overlay.js'

const validNumber=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const validLabel=s=>typeof s==='string'&&s.length>0&&s.length<=31
const validRecord=r=>Array.isArray(r)&&r.length===5&&validNumber(r[0])&&validNumber(r[1])&&
  validLabel(r[2])&&validLabel(r[3])&&validPoint(r[4])
export function faceAreaAvailable(mesh){
  const data=mesh?.faceAreaOverlay
  return !!data&&!mesh.objectHidden&&!data.block&&Array.isArray(data.faces)&&Array.isArray(mesh.faces)&&
    data.faces.length===mesh.faces.length&&data.faces.some(validRecord)
}

export function faceAreaEntries(T,mesh,mode,selected,space,matrixWorld,camera,width,height,convert){
  if(!faceAreaAvailable(mesh)||!['LOCAL','GLOBAL'].includes(space)||!Number.isFinite(width)||
    !Number.isFinite(height)||width<=0||height<=0)return []
  const hiddenFaces=new Set(mesh.hidden?.f||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  const ids=[...new Set(switchMeshSelection(mesh,mode,'f',selected))]
  const result=[]
  for(const id of ids){
    const row=mesh.faceAreaOverlay.faces[id],face=mesh.faces[id]
    if(hiddenFaces.has(id)||!validRecord(row)||!Array.isArray(face)||face.some(v=>hiddenVerts.has(v)))continue
    // Native area text uses actual tessellation vertex-average center from
    // the original BMesh snapshot, not polygon center or a screen centroid.
    const world=convert(row[4]).applyMatrix4(matrixWorld)
    const clip=new T.Vector4(world.x,world.y,world.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    if(!clip.toArray().every(Number.isFinite)||clip.w<=0)continue
    const x=clip.x/clip.w,y=clip.y/clip.w,z=clip.z/clip.w
    if(x< -1||x>1||y< -1||y>1||z< -1||z>1)continue
    const index=space==='LOCAL'?0:1
    // Projection only, like native text: a selected non-visible face's
    // in-frustum text doesn't become a mesh depth picker.
    result.push({id,x:(x+1)*width/2,y:(1-y)*height/2,area:row[index],label:row[index+2],space})
  }
  return result
}

export function createFaceAreaOverlay(host){
  return createMeasureTextOverlay(host,'face','native-face-area-label','nativeArea','area')
}
