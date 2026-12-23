import assert from "node:assert/strict"
import * as T from 'three'
import {prepareKnifeProjection} from '../../../src/modules/mesh-21/knife-projection.mjs'

const width=960,height=600
function grid(nx,ny=1,position=(x,y)=>[x,y,0]){
  const id=(x,y)=>y*(nx+1)+x
  const vertices=Array.from({length:(nx+1)*(ny+1)},(_,i)=>position(i%(nx+1),Math.floor(i/(nx+1))))
  const faces=Array.from({length:nx*ny},(_,f)=>{
    const x=f%nx,y=Math.floor(f/nx)
    return [id(x,y),id(x+1,y),id(x+1,y+1),id(x,y+1)]
  })
  return {...meshFrom(vertices,faces),id,nx,ny}
}
function meshFrom(vertices,faces){
  const pairs=new Map()
  for(const f of faces)for(let i=0;i<f.length;i++){
    const a=f[i],b=f[(i+1)%f.length],e=a<b?[a,b]:[b,a]
    pairs.set(e.join(':'),e)
  }
  return {vertices,faces,edges:[...pairs.values()],hidden:{v:[],e:[],f:[]}}
}
function fixture(mesh,{
  nx=mesh.nx??2,ny=mesh.ny??1,perspective=false,transform=false,context=[],
}={}){
  const obj=new T.Object3D()
  if(transform){
    obj.position.set(.2,.08,-.1);obj.rotation.set(.09,.31,-.2);obj.scale.set(1.18,.87,.94)
  }
  obj.updateMatrixWorld()
  const world=p=>new T.Vector3(p[0],p[2],-p[1]).applyMatrix4(obj.matrixWorld)
  const center=world([nx/2,ny/2,0])
  const camera=perspective?new T.PerspectiveCamera(51,width/height,.05,40):
    new T.OrthographicCamera(-nx/2-.42,nx/2+.42,ny/2+.45,-ny/2-.45,.05,40)
  camera.position.copy(center).add(perspective?new T.Vector3(1.65,4.4,2.2):new T.Vector3(0,6,0))
  camera.up.set(0,0,-1);camera.lookAt(center);camera.updateMatrixWorld(true)
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const clip=p=>{
    const w=world(p)
    return new T.Vector4(w.x,w.y,w.z,1).applyMatrix4(vp).toArray()
  }
  const pixels=p=>{
    const c=clip(p)
    return [(1+c[0]/c[3])*width/2,(1-c[1]/c[3])*height/2]
  }
  const tri=mesh.faces.flatMap((cycle,face)=>cycle.slice(1,-1).map((id,i)=>[cycle[0],id,cycle[i+2],face]))
  const scene=prepareKnifeProjection({mesh,clip:mesh.vertices.map(clip),sourceTriangles:tri,
    contextTriangles:context.map(t=>t.map(clip)),width,height})
  assert.equal(scene.reason,null,scene.reason)
  return {view:scene.value,clip,pixels}
}
const vert=(m,f,x,y)=>({face:f,wire:{v:m.id(x,y)}})
function edge(m,f,a,b,t){
  const e=m.edges.findIndex(edge=>edge.includes(a)&&edge.includes(b))
  assert.ok(e>=0)
  return {face:f,wire:{e,from:a,t}}
}
const ends=(m,y0=.3,y1=.37)=>[
  edge(m,0,m.id(0,0),m.id(0,1),y0),edge(m,m.nx-1,m.id(m.nx,0),m.id(m.nx,1),y1),
]

export {grid,meshFrom,fixture,vert,edge,ends}
