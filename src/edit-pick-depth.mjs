import {Raycaster, Vector2} from 'three'
import {nearestLoopSurface} from './loop-depth-pick.mjs'

// Visibility for nearby source-cage vertices/edges is sampled at the
// candidate pixel, not at the click pixel (which can straddle a silhouette).
export function cageDepthAt(camera, cage, width, height) {
  const ray = new Raycaster()
  const ndc = new Vector2()
  return (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return Infinity
    ndc.set(2*x/width-1, 1-2*y/height)
    ray.setFromCamera(ndc, camera)
    return nearestLoopSurface(ray,cage)?.project(camera).z ?? Infinity
  }
}

// Keep depth and source ID separate; a surface hit is never a selection ID.
export function pickDepthReason(p, {hidden=false,xray=false,depthAt,slack=0} = {}) {
  if (hidden) return 'hidden'
  if (!Number.isFinite(p.z) || p.z < -1 || p.z > 1) return 'clipped'
  if (xray) return 'xray'
  return p.z > depthAt(p.x,p.y)+slack ? 'occluded' : 'visible'
}
