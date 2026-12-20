import {normalTree,hasNearby} from './direction-tree.mjs'
// For a nonsingular transform the world Newell vector is det(M)*M^-T*n.
export function similarFaceNormals(mesh,selected,degrees){
  const {vertices,faces,matrix}=mesh??{}
  if(!Array.isArray(vertices)||!Array.isArray(faces)||!Array.isArray(matrix)||
    matrix.length!==16||!matrix.every(Number.isFinite)||!Array.isArray(selected)||
    !Number.isFinite(degrees)||degrees<0||degrees>180)return null
  const [a,b,c,,d,e,f,,g,h,i]=matrix
  const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)
  if(!Number.isFinite(det)||det===0)return null
  const sign=Math.sign(det)
  const points=vertices.map(([x,y,z])=>[a*x+b*y+c*z,d*x+e*y+f*z,g*x+h*y+i*z])
  const hidden=new Set(mesh.hidden?.f)
  const normals=faces.map((face,id)=>{
    if(hidden.has(id))return null
    let a=0,b=0,c=0
    for(let j=0;j<face.length;j++){
      const [x,y,z]=points[face[j]], [u,v,w]=points[face[(j+1)%face.length]]
      a+=(y-v)*(z+w);b+=(z-w)*(x+u);c+=(x-u)*(y+v)
    }
    const len=Math.hypot(a,b,c)
    return len>0&&Number.isFinite(len)?[sign*a/len,sign*b/len,sign*c/len]:null
  })
  const references=[...new Set(selected)].filter(Number.isInteger).map(i=>normals[i]).filter(Boolean)
  if(!references.length)return null
  const root=normalTree(references)
  const chord=2*Math.sin(degrees*Math.PI/360)
  const ids=[]
  normals.forEach((n,id)=>{if(n&&hasNearby(root,n,(chord+1e-12)**2))ids.push(id)})
  return ids
}
