import {Vector3} from 'three'

// Points are relative to a stable world anchor and expressed [right, up, toward viewer].
export function fitProjectedExtents(points,{aspect,fill=.83,tanHalfY,near=.01}={}){
  if(!Array.isArray(points)||!points.length||!Number.isFinite(aspect)||aspect<=0||
    !Number.isFinite(fill)||fill<=0||fill>=1||!Number.isFinite(tanHalfY)||tanHalfY<=0||
    !Number.isFinite(near)||near<=0)return null
  let maxX=0,maxY=0,distance=Math.max(near*2,.01)
  for(const p of points){
    if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return null
    const [x,y,z]=p
    maxX=Math.max(maxX,Math.abs(x));maxY=Math.max(maxY,Math.abs(y))
    distance=Math.max(distance,z+Math.abs(x)/(aspect*tanHalfY*fill),z+Math.abs(y)/(tanHalfY*fill),z+near*1.2)
  }
  const height=Math.max(.02,2*Math.max(maxY,maxX/aspect)/fill)
  return Number.isFinite(distance)&&Number.isFinite(height)?{distance,orthoHeight:height}:null
}

// Blender 4.3.2 view3d_from_minmax: an effectively zero-size ortho
// selection may change the center, but it does not change zoom.
export function preserveOrthoFrameScale(extent,orthographic){
  return orthographic===true&&Array.isArray(extent)&&extent.length===3&&
    extent.every(x=>Number.isFinite(x)&&x>=0)&&Math.max(...extent)<.0001
}

// Project the transformed local corners directly; a second bounding box in
// world axes invents corners, especially for rotated long, thin meshes.
export function worldBoundsCorners(box,matrix){
  if(!box||box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(Number.isFinite))return []
  const corners=[]
  const {min,max}=box
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
    const p=new Vector3(x,y,z)
    if(matrix)p.applyMatrix4(matrix)
    if(![p.x,p.y,p.z].every(Number.isFinite))return []
    corners.push(p)
  }
  return corners
}
