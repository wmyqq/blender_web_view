import {createSolidMaterialSurface} from '../mat-05/solid-material-surface.mjs'
import {wantsSolidMaterialPreview} from '../mat-05/solid-material-layout.mjs'

export function wantsContextColors(state) {
  // Domain is determined for each context entry; active useSolved is irrelevant.
  return wantsSolidMaterialPreview({...state,useSolved:false,hiddenObject:false})
}
export function acceptsDisplayedColor(entry) {
  const domain=entry.surfaceSource, colors=entry.materialColors
  return colors?.block===null && ((domain==='ORIGINAL' && colors.surfaceSource===undefined) ||
    (domain==='EVALUATED' && colors.surfaceSource==='EVALUATED'))
}
export function mountContextSurface(T,source,entry) {
  if(!entry||!acceptsDisplayedColor(entry)||!Array.isArray(entry.faces)||!Array.isArray(entry.tri))return null
  const surface=createSolidMaterialSurface(T,source,entry.tri,entry.faces.length,entry.materialColors)
  if(surface.kind==='unavailable')return null
  if(surface.visual) {
    surface.visual.frustumCulled=true
    // Child inherits fixed source-local matrix and object visibility. Existing
    // non-recursive raycasts and frame bounds see only the source geometry.
    source.add(surface.visual)
  }
  return {
    kind:surface.kind,visual:surface.visual,
    apply(enabled,renderSource){
      surface.apply(enabled,renderSource)
    },
    dispose(){
      surface.apply(false,true)
      if(surface.visual) {
        source.remove(surface.visual)
        surface.visual.geometry.dispose()
        surface.visual.material.dispose()
      }
    },
  }
}

const opaque=m=>m?.visible&&m.depthWrite&&!m.transparent&&m.opacity===1
export function contextDepthSurfaces(group) {
  // Pass only source meshes into existing loop BVH. A display-only child is
  // intentionally never passed to raycasters (including BVH's fast path).
  return group.visible ? group.children.filter(o=>o.isMesh&&o.visible&&
    (opaque(o.material)||o.children.some(v=>v.isMesh&&v.visible&&
      v.userData.materialColorOnly===true&&opaque(v.material)))) : []
}
