import {validNativeNormalRecord,nativeNormalMatrixAvailable,nativeNormalSegments,createNativeNormalLine} from './native-face-normal-overlay.js'

// Blender 4.3.2 Theme.split_normal (loop normal overlay), not vertex normal.
export const SPLIT_NORMAL_COLOR=0xdd23dd

// Native Mesh loops are in polygon boundary order. Validate the explicit
// polygon and vertex identity at each loop, rather than assigning a triangle
// normal or collapsing multiple corners that occupy the same vertex.
export function splitNormalRecords(mesh){
  const data=mesh?.splitNormalVectors
  if(!Array.isArray(data)||!Array.isArray(mesh?.faces)||!Array.isArray(mesh?.vertices)||
    !nativeNormalMatrixAvailable(mesh.matrix))return null
  const hiddenFaces=new Set(mesh.hidden?.f||[]),hiddenVertices=new Set(mesh.hidden?.v||[])
  const result=[]
  for(let face=0;face<mesh.faces.length;face++){
    const vertices=mesh.faces[face]
    if(!Array.isArray(vertices)||vertices.length<3)return null
    for(const vertex of vertices){
      if(!Number.isInteger(vertex)||vertex<0||vertex>=mesh.vertices.length||result.length>=data.length)return null
      const record=data[result.length]
      if(record===null){result.push(null);continue}
      if(!Array.isArray(record)||record.length!==4||record[0]!==face||record[1]!==vertex||
        !validNativeNormalRecord(record.slice(2)))return null
      result.push(hiddenFaces.has(face)||hiddenVertices.has(vertex)?null:record.slice(2))
    }
  }
  return result.length===data.length?result:null
}

export function splitNormalsAvailable(mesh){return !!splitNormalRecords(mesh)?.some(Boolean)}

export function splitNormalSegments(T,mesh,matrixWorld,length,convert){
  const data=splitNormalRecords(mesh)
  return data?nativeNormalSegments(T,data,matrixWorld,length,convert,()=>true):[]
}

export function createSplitNormalOverlay(T,mesh,matrixWorld,length,convert){
  const line=createNativeNormalLine(T,splitNormalSegments(T,mesh,matrixWorld,length,convert),SPLIT_NORMAL_COLOR)
  // Native draw order: vertex normals, loop normals, face normals.
  if(line)line.renderOrder=3.24
  return line
}
