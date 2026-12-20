import {Plane,Vector3} from 'three'
// Raycaster results are sorted nearest-first. Some hits are beyond the visible clip planes.
export function visibleSurfaceHit(hits,camera,ignoredNames){
  for(const hit of hits){
    const name=hit.object.userData.name
    if(!name||!hit.object.visible||ignoredNames?.has(name))continue
    const z=hit.point.clone().project(camera).z
    if(z>=-1-1e-7&&z<=1+1e-7)return hit
  }
  return null
}

export function visibleObjectHit(hits,camera,ignoredNames){
  return visibleSurfaceHit(hits,camera,ignoredNames)?.object.userData.name??null
}

export function cursorPlacement(ray,hits,camera,oldCursor){
  const surface=visibleSurfaceHit(hits,camera)
  if(surface)return {point:surface.point, name:surface.object.userData.name}
  if(!oldCursor)return null
  const normal=camera.getWorldDirection(new Vector3())
  const point=ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(normal,oldCursor),new Vector3())
  if(!point)return null
  const clip=point.clone().project(camera).z
  return Number.isFinite(clip)&&clip>=-1&&clip<=1?{point,name:null}:null
}
