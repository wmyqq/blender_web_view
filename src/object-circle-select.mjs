import {Vector4} from 'three'

// Blender 4.3.2 object_circle_select projects the object's true world origin
// (not its bounds, surface, or visible pixels) with CLIP_DEFAULT. Thus even a
// completely occluded origin participates. Reject incomplete source matrices
// rather than guessing an origin from the browser's rendered geometry.
export function objectCircleOrigins(state){
  const {objects,mesh,context}=state??{}
  if(!Array.isArray(objects)||!mesh||!Array.isArray(context))return null
  const rows=objects.filter(o=>o?.hidden===false&&o.selectableInView===true)
  if(!rows.length||!rows.every(o=>typeof o.name==='string'&&o.name&&o.kind==='MESH'&&o.objectBoxEligible===true)||
    new Set(rows.map(o=>o.name)).size!==rows.length)return null
  const sources=new Map([[mesh.name,mesh],...context.map(o=>[o.name,o])])
  if(sources.size!==context.length+1)return null
  const result=[]
  for(const row of rows){
    const m=sources.get(row.name)?.matrix
    if(!Array.isArray(m)||m.length!==16||!m.every(Number.isFinite))return null
    result.push(Object.freeze({name:row.name,world:Object.freeze([m[3],m[7],m[11]])}))
  }
  return Object.freeze(result)
}

// Mirrors ED_view3d_project_float_global: CLIP_WIN | CLIP_NEAR (local
// clipping planes aren't exposed by this viewport). The native default does
// not test CLIP_FAR; w is absolute in view3d_project.cc.
export function projectObjectOrigins(origins,camera,width,height){
  if(!Array.isArray(origins)||![width,height].every(n=>Number.isFinite(n)&&n>0))return null
  camera.updateMatrixWorld(true)
  const points=[]
  for(const {name,world:[x,y,z]} of origins){
    const p=new Vector4(x,z,-y,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    if(!p.toArray().every(Number.isFinite))return null
    const w=Math.abs(p.w)
    if(p.z<=-w)continue
    const scalar=w?1/w:0
    const sx=width/2*(1+p.x*scalar),sy=height/2*(1-p.y*scalar)
    if(sx<=0||sx>=width||sy<=0||sy>=height)continue
    points.push({name,x:sx,y:sy})
  }
  return points
}
export function createObjectCirclePicker(origins,camera,width,height){
  const points=projectObjectOrigins(origins,camera,width,height)
  if(!points)return null
  return {pick(c,radius,eligible=()=>true){
    return points.filter(p=>eligible(p.name)&&(p.x-c.x)**2+(p.y-c.y)**2<=radius**2).map(p=>p.name)
  }}
}
