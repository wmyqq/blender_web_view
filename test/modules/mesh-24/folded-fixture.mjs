import * as T from 'three'
import {prepareKnifeProjection} from '../../../src/modules/mesh-21/knife-projection.mjs'
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function strip(angles){
  let x=0,z=0
  const vertices=[[0,0,0],[0,2,0]]
  for(const angle of angles){
    x+=2*Math.cos(angle*Math.PI/180);z+=2*Math.sin(angle*Math.PI/180)
    vertices.push([x,0,z],[x,2,z])
  }
  const faces=angles.map((_,i)=>[2*i,2*i+2,2*i+3,2*i+1]),keys=new Map()
  for(const f of faces)for(let i=0;i<f.length;i++){
    const a=f[i],b=f[(i+1)%f.length],edge=[Math.min(a,b),Math.max(a,b)]
    keys.set(edge.join(':'),edge)
  }
  return {vertices,faces,edges:[...keys.values()],hidden:{v:[],e:[],f:[]}}
}
export function fixture(mesh,{perspective=true,position,near=.05,context=[],span,far=60}={}){
  const width=960,height=600
  const extent=mesh.vertices.at(-1)[0],zavg=mesh.vertices.at(-1)[2]/2
  const center=new T.Vector3(extent/2,zavg,-1),distance=Math.max(7,extent*1.3)
  const camera=perspective?new T.PerspectiveCamera(48,width/height,near,far):
    new T.OrthographicCamera(-extent/2-1,extent/2+1,3,-3,near,far)
  camera.position.copy(center).add(new T.Vector3(...(position??[1.6,distance,2.8])))
  camera.up.set(0,0,-1);camera.lookAt(center);camera.updateMatrixWorld(true)
  const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const clip=p=>new T.Vector4(p[0],p[2],-p[1],1).applyMatrix4(m).toArray()
  const px=p=>{const c=clip(p);return [(1+c[0]/c[3])*width/2,(1-c[1]/c[3])*height/2]}
  const tris=mesh.faces.flatMap((f,i)=>f.slice(1,-1).map((v,j)=>[f[0],v,f[j+2],i]))
  return {camera,...prepareKnifeProjection({mesh,clip:mesh.vertices.map(clip),sourceTriangles:tris,
    contextTriangles:context.map(t=>t.map(clip)),width,height}),clip,px}
}
export function edge(mesh,face,a,b,t){
  return {face,wire:{e:mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b)),from:a,t}}
}
export function endpoints(mesh,t0=.22,t1=.68){
  return [edge(mesh,0,0,1,t0),edge(mesh,mesh.faces.length-1,mesh.vertices.length-2,mesh.vertices.length-1,t1)]
}
