// Object-mode ray picking for the REF-02 *visual-only* Image Empty layer.
// Do not add these planes to the mesh, edit-mode, or cursor raycast paths.
import {ClampToEdgeWrapping,RGBAFormat,UnsignedByteType,Vector3,Vector4} from 'three'
import {normalizeReferencePlane,referencePlaneVisible} from '../ref-02/reference-image-layer.mjs'
import {visibleObjectHit} from '../../object-pick.js'

const OPAQUE_ALPHA_CUTOFF=.05
const CLIP_EPSILON=1e-7
const GEOMETRY_EPSILON=1e-12
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value))

function tinyCanvas() {
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(2,2)
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2
 return canvas
}

/** A bounded source-level bilinear alpha read, matching REF-02's texture
 * orientation and clamp-to-edge. The tiny canvas reads at most four texels,
 * not a copy of an entire packed image. Mipmap LOD is not reproduced. */
export function createReferenceTextureAlphaSampler({makeCanvas=tinyCanvas}={}) {
 let context
 return (texture,u,v)=>{
  const image=texture?.image
  const width=image?.width,height=image?.height
  if(!Number.isSafeInteger(width)||width<1||!Number.isSafeInteger(height)||height<1||
   !Number.isFinite(u)||!Number.isFinite(v)||texture.wrapS!==ClampToEdgeWrapping||texture.wrapT!==ClampToEdgeWrapping)return null
  // REF-02 creates an already flipped ImageBitmap with Texture.flipY=false.
  const x=clamp(u*width-.5,0,width-1),y=clamp((texture.flipY?1-v:v)*height-.5,0,height-1)
  const ix=Math.floor(x),iy=Math.floor(y),jx=Math.min(ix+1,width-1),jy=Math.min(iy+1,height-1)
  let a,b,c,d
  if(texture.isDataTexture) {
   if(texture.format!==RGBAFormat||texture.type!==UnsignedByteType||!image.data||
    image.data.length!==width*height*4)return null
   const at=(sx,sy)=>image.data[(sy*width+sx)*4+3]
   a=at(ix,iy);b=at(jx,iy);c=at(ix,jy);d=at(jx,jy)
  }else try{
   const w=jx-ix+1,h=jy-iy+1
   context??=makeCanvas()?.getContext('2d',{willReadFrequently:true})
   if(!context)return null
   context.clearRect(0,0,w,h)
   context.drawImage(image,ix,iy,w,h,0,0,w,h)
   const bytes=context.getImageData(0,0,w,h).data
   a=bytes[3];b=bytes[(w-1)*4+3];c=bytes[(h-1)*w*4+3];d=bytes[(w*h-1)*4+3]
  }catch{
   // A failed pixel read is not evidence that this texel is pickable.
   return null
  }
  const fx=x-ix,fy=y-iy
  return ((a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy)/255
 }
}

/** Intersect the unprojected pointer with an affine XY rectangle. Solve in
 * its two real world-space axes, not a decomposed TRS, so signed scale and
 * parent shear are preserved; even a collapsed Z still has a drawn plane. */
function intersectImage(mesh,ray,camera,depth) {
 mesh.updateWorldMatrix(true,false)
 const matrix=mesh.matrixWorld
 const center=new Vector3().setFromMatrixPosition(matrix)
 const xAxis=new Vector3().setFromMatrixColumn(matrix,0),yAxis=new Vector3().setFromMatrixColumn(matrix,1)
 const sx=xAxis.length(),sy=yAxis.length()
 if(!(Number.isFinite(sx)&&sx>0&&Number.isFinite(sy)&&sy>0))return null
 xAxis.divideScalar(sx);yAxis.divideScalar(sy)
 const normal=new Vector3().crossVectors(xAxis,yAxis)
 const area=normal.length()
 if(!(area>GEOMETRY_EPSILON))return null
 normal.divideScalar(area)
 const denom=normal.dot(ray.direction)
 if(Math.abs(denom)<=GEOMETRY_EPSILON)return null
 const pointDelta=center.clone().sub(ray.origin)
 const t=normal.dot(pointDelta)/denom
 // Projected front/back quads use z=w and thus ignore the ordinary near/far
 // planes. Orthographic projection can even draw one behind the ray origin.
 if(!Number.isFinite(t)||(t<0&&(depth==='DEFAULT'||camera.isPerspectiveCamera)))return null
 const point=ray.at(t,new Vector3())
 pointDelta.copy(point).sub(center)
 const u=.5+pointDelta.dot(new Vector3().crossVectors(yAxis,normal))/(sx*area)
 const v=.5+pointDelta.dot(new Vector3().crossVectors(normal,xAxis))/(sy*area)
 if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return null
 const clip=new Vector4(point.x,point.y,point.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
 if(!(clip.w>0))return null
 const z=clip.z/clip.w
 if(!Number.isFinite(z)||Math.abs(clip.x/clip.w)>1+CLIP_EPSILON||Math.abs(clip.y/clip.w)>1+CLIP_EPSILON||
  (depth==='DEFAULT'&&Math.abs(z)>1+CLIP_EPSILON))return null
 const sortZ=center.project(camera).z
 return {u,v,z,sortZ:Number.isFinite(sortZ)?sortZ:z}
}

function writesSceneDepth(hit) {
 const object=hit.object
 if(!object?.userData.name||!object.visible)return false
 const m=Array.isArray(object.material)?object.material[hit.face?.materialIndex]:object.material
 if(!m||m.visible===false||m.depthWrite===false||m.wireframe)return false
 for(let parent=object.parent;parent;parent=parent.parent)if(!parent.visible)return false
 return true
}

function painterWinner(a,b) {
 if(!a)return b
 const order=b.mesh.renderOrder-a.mesh.renderOrder
 return (order>0||
  order===0&&(b.hit.sortZ<a.hit.sortZ||b.hit.sortZ===a.hit.sortZ&&b.mesh.id>a.mesh.id))?b:a
}

/** Use ONLY when clicking in the normal object-mode viewport. Existing
 * mesh selection is the fallback, unchanged when no painted reference
 * wins. The caller supplies current document metadata and the very same
 * camera/ray and ordinary scene hits as its current object picker. */
export function createReferenceImagePicker({sampleAlpha=createReferenceTextureAlphaSampler()}={}) {
 return {
  pick({layer,references,raycaster,camera,objectHits=[],ignoredNames,enabled=true}) {
   const normal=()=>visibleObjectHit(objectHits,camera,ignoredNames)
   if(!enabled||!layer?.group?.visible||!raycaster?.ray||
    !(camera?.isPerspectiveCamera||camera?.isOrthographicCamera)||!Array.isArray(references)||!references.length)return normal()
   camera.updateWorldMatrix(true,false)
   const sourceByName=new Map()
   for(const raw of references)if(typeof raw?.name==='string')
    sourceByName.set(raw.name,sourceByName.has(raw.name)?null:raw)
   const candidates=[]
   for(const mesh of layer.group.children) {
    if(!mesh.isMesh||!mesh.material?.map||ignoredNames?.has(mesh.name))continue
    const raw=sourceByName.get(mesh.name)
    if(!raw||raw.selectable===false||raw.hideSelect===true||raw.hidden===true||
     raw.management?.hideSelect===true||raw.management?.hidden===true)continue
    const reference=normalizeReferencePlane(raw)
    if(!reference||!referencePlaneVisible(reference,camera))continue
    const depth=reference.inFront?'FRONT':reference.depth
    const hit=intersectImage(mesh,raycaster.ray,camera,depth)
    if(!hit)continue
    const alpha=reference.alphaMode==='NONE'||reference.format==='JPEG'?1:
     sampleAlpha(mesh.material.map,hit.u,hit.v)
    // On the web, select visible pixels: fully transparent blended pixels
    // pass through even where Blender's native select-ID pass can tag them.
    if(!Number.isFinite(alpha)||(reference.useAlpha?alpha<=0:alpha<OPAQUE_ALPHA_CUTOFF))continue
    candidates.push({mesh,reference,depth,hit})
   }
   if(!candidates.length)return normal()

   // Opposite display-depth modes are resolved exactly in visual order.
   const front=candidates.filter(c=>c.depth==='FRONT').reduce(painterWinner,null)
   if(front)return front.reference.name
   let sceneDepth=Infinity
   for(const hit of objectHits)if(writesSceneDepth(hit)){
    const z=hit.point.clone().project(camera).z
    if(z>=-1-CLIP_EPSILON&&z<=1+CLIP_EPSILON)sceneDepth=Math.min(sceneDepth,z)
   }
   // Keep visible, unselectable scene meshes as depth occluders; do not
   // transform that hit into a selected object in the normal fallback.
   // Locked reference images themselves are click-through, including when
   // traced over a regular mesh in front-display mode.
   const opaque=candidates.filter(c=>c.depth==='DEFAULT'&&!c.reference.useAlpha&&c.hit.z<sceneDepth)
    .sort((a,b)=>a.hit.z-b.hit.z||a.mesh.material.id-b.mesh.material.id||a.mesh.id-b.mesh.id)[0]
   const blendDepth=Math.min(sceneDepth,opaque?.hit.z??Infinity)
   const blend=candidates.filter(c=>c.depth==='DEFAULT'&&c.reference.useAlpha&&c.hit.z<=blendDepth)
    .reduce(painterWinner,null)
   if(blend||opaque)return (blend||opaque).reference.name
   const back=sceneDepth>=1?candidates.filter(c=>c.depth==='BACK').reduce(painterWinner,null):null
   return back?.reference.name??normal()
  }
 }
}
