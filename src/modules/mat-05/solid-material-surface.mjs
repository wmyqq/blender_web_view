import {moveSolidColorVertex,solidMaterialLayout} from './solid-material-layout.mjs'

const noRaycast=()=>{}

/**
 * Lazily attach to one draw() generation. The source Mesh and its index,
 * geometry, userData and picking caches never change. Caller's clear() owns
 * disposal of the optional overlay just like its other meshGroup children.
 */
export function createSolidMaterialSurface(T,source,visibleTriangles,faceCount,meta){
  const {geometry,material}=source,baseColor=material.color.clone()
  const rgb=[baseColor.r,baseColor.g,baseColor.b]
  const layout=solidMaterialLayout(geometry.getAttribute('position')?.array,
    geometry.getAttribute('normal')?.array,geometry.getIndex()?.array,
    visibleTriangles,faceCount,meta,rgb)
  let visual=null
  const color=new T.Color()
  if(layout.kind==='uniform')color.setRGB(...layout.rgb)
  if(layout.kind==='vertex'){
    const out=new T.BufferGeometry()
    out.setAttribute('position',new T.BufferAttribute(layout.positions,3))
    out.setAttribute('normal',new T.BufferAttribute(layout.normals,3))
    out.setAttribute('color',new T.BufferAttribute(layout.colors,3))
    out.setIndex(new T.BufferAttribute(layout.index,1))
    // Do not clone application's face-orientation shader. This overlay is
    // only ever shown in ordinary solid, non-X-ray material-color mode.
    const display=material.clone()
    display.userData={}
    display.color.setRGB(1,1,1)
    display.vertexColors=true;display.visible=true
    display.transparent=false;display.opacity=1;display.depthWrite=true
    visual=new T.Mesh(out,display)
    visual.userData.materialColorOnly=true
    visual.visible=false
    visual.renderOrder=source.renderOrder
    visual.raycast=noRaycast
    // Installed as sibling of the original cage, which uses identity local
    // matrix within meshGroup. Do not attach to an arbitrary moving object.
    visual.frustumCulled=false
  }
  // Buffers are kept private except the explicit testable plan summary.
  return {
    kind:layout.kind,reason:layout.reason??null,visual,
    apply(enabled,sourceIsRenderable){
      const showing=!!enabled&&!!sourceIsRenderable&&layout.kind!=='unavailable'
      if(layout.kind==='uniform')material.color.copy(showing?color:baseColor)
      if(visual)visual.visible=showing
      material.visible=!!sourceIsRenderable&&!(showing&&visual)
    },
    move(id,x,y,z){
      if(visual)moveSolidColorVertex(visual.geometry.getAttribute('position'),layout,
        geometry.userData.cornerVertexCopies,id,x,y,z)
    },
    positionsChanged(){
      if(!visual)return
      visual.geometry.getAttribute('position').needsUpdate=true
      if(visual.material.flatShading!==material.flatShading){
        visual.material.flatShading=material.flatShading
        visual.material.needsUpdate=true
      }
    },
  }
}
