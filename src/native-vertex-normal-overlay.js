import {validNativeNormalRecord,nativeNormalMatrixAvailable,nativeNormalSegments,createNativeNormalLine} from './native-face-normal-overlay.js'

// Blender 4.3.2 Theme.vertex_normal; different from face and split normals.
export const VERTEX_NORMAL_COLOR=0x2361dd
export function vertexNormalsAvailable(mesh){
  const data=mesh?.vertexNormalVectors
  if(!Array.isArray(data)||!Array.isArray(mesh?.vertices)||data.length!==mesh.vertices.length||
    !nativeNormalMatrixAvailable(mesh.matrix))return false
  const hidden=new Set(mesh.hidden?.v||[])
  return data.some((record,id)=>validNativeNormalRecord(record)&&!hidden.has(id))
}

export function vertexNormalSegments(T,mesh,matrixWorld,length,convert){
  if(!vertexNormalsAvailable(mesh))return []
  const hidden=new Set(mesh.hidden?.v||[])
  return nativeNormalSegments(T,mesh.vertexNormalVectors,matrixWorld,length,convert,id=>!hidden.has(id))
}

export function createVertexNormalOverlay(T,mesh,matrixWorld,length,convert){
  const line=createNativeNormalLine(T,vertexNormalSegments(T,mesh,matrixWorld,length,convert),VERTEX_NORMAL_COLOR)
  if(line)line.renderOrder=3.23
  return line
}
