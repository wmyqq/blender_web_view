// Blender 4.3.2 factory Edit Mesh > Normals defaults to world size 0.1,
// with constant screen size disabled. Native face normals use Theme.normal.
export const FACE_NORMAL_LENGTH_DEFAULT=0.1
export const FACE_NORMAL_LENGTH_MIN=0.00001
export const FACE_NORMAL_LENGTH_MAX=100000
export const FACE_NORMAL_COLOR=0x22dddd
const finiteVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export const validNativeNormalRecord=record=>Array.isArray(record)&&record.length===2&&
  finiteVec(record[0])&&finiteVec(record[1])&&
  Math.abs(record[1].reduce((sum,x)=>sum+x*x,0)-1)<1e-5
export const validFaceNormalLength=length=>Number.isFinite(length)&&length>=FACE_NORMAL_LENGTH_MIN&&length<=FACE_NORMAL_LENGTH_MAX

// Shared world-size and original native normal validity for both overlays.
export function nativeNormalMatrixAvailable(m){
  if(!Array.isArray(m)||m.length!==16||!m.every(Number.isFinite))return false
  const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
  return Number.isFinite(det)&&Math.abs(det)>1e-12
}

export function faceNormalsAvailable(mesh){
  const data=mesh?.faceNormalVectors
  if(!Array.isArray(data)||!Array.isArray(mesh?.faces)||data.length!==mesh.faces.length||
    !nativeNormalMatrixAvailable(mesh.matrix))return false
  const hidden=new Set(mesh.hidden?.f||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  return data.some((record,id)=>validNativeNormalRecord(record)&&
    !hidden.has(id)&&Array.isArray(mesh.faces[id])&&mesh.faces[id].every(v=>!hiddenVerts.has(v)))
}

// Native GLSL: point_object_to_world(center), normalize(normal_object_to_world
// (normal)) * normalSize. Build in converted local space; inverse-transform
// the world-sized delta, so the parent matrix cannot stretch the arrow.
// Native input records are original polygon or vertex data, never tessellation normals.
export function nativeNormalSegments(T,records,matrixWorld,length,convert,visible){
  const det=matrixWorld.determinant()
  if(!validFaceNormalLength(length)||
    !matrixWorld.elements.every(Number.isFinite)||!Number.isFinite(det)||Math.abs(det)<=1e-12)return []
  const normalMatrix=new T.Matrix3().getNormalMatrix(matrixWorld)
  const inverseLinear=new T.Matrix3().setFromMatrix4(matrixWorld.clone().invert())
  const positions=[]
  records.forEach((record,id)=>{
    if(!validNativeNormalRecord(record)||!visible(id))return
    const start=convert(record[0])
    const direction=convert(record[1]).applyMatrix3(normalMatrix)
    if(!direction.toArray().every(Number.isFinite)||direction.lengthSq()===0)return
    const delta=direction.normalize().multiplyScalar(length).applyMatrix3(inverseLinear)
    const end=start.clone().add(delta)
    if(end.toArray().every(Number.isFinite))positions.push(...start.toArray(),...end.toArray())
  })
  return positions
}

export function faceNormalSegments(T,mesh,matrixWorld,length,convert){
  if(!faceNormalsAvailable(mesh))return []
  const hidden=new Set(mesh.hidden?.f||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  return nativeNormalSegments(T,mesh.faceNormalVectors,matrixWorld,length,convert,id=>
    !hidden.has(id)&&Array.isArray(mesh.faces[id])&&!mesh.faces[id].some(v=>hiddenVerts.has(v)))
}

export function createNativeNormalLine(T,positions,color){
  if(!positions.length)return null
  const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const line=new T.LineSegments(geometry,new T.LineBasicMaterial({color,toneMapped:false,
    transparent:true,depthWrite:false,depthTest:true}))
  line.renderOrder=3.25
  line.raycast=()=>{}
  return line
}

export function createFaceNormalOverlay(T,mesh,matrixWorld,length,convert){
  return createNativeNormalLine(T,faceNormalSegments(T,mesh,matrixWorld,length,convert),FACE_NORMAL_COLOR)
}
