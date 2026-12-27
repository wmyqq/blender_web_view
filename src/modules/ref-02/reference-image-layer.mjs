// Visual layer for Blender IMAGE empties, independent of pick/edit geometry.
// Native reference behavior: Blender v4.3.2 object.cc and overlay_next_empty.hh.
import * as T from 'three'
import {referenceContentUrl} from '../ref-01/reference-image-ui.mjs'
import {referenceImageHeader,REFERENCE_IMAGE_MAX_DIMENSION,REFERENCE_IMAGE_MAX_PIXELS} from '../ref-01/reference-image-file.mjs'

const blendToThree=new T.Matrix4().set(1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,0,0,1)
const alphaModes=new Set(['STRAIGHT','PREMUL','CHANNEL_PACKED','NONE'])
const depthModes=new Set(['DEFAULT','FRONT','BACK'])
const sideModes=new Set(['FRONT','BACK','DOUBLE_SIDED'])
const MIME={PNG:'image/png',JPEG:'image/jpeg'}
const isFiniteArray=(a,size)=>Array.isArray(a)&&a.length===size&&a.every(Number.isFinite)
const finitePositive=x=>Number.isFinite(x)&&x>0
const nativeName=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/\p{Cc}/u.test(x)
const validDimensions=d=>isFiniteArray(d,2)&&d.every(x=>Number.isSafeInteger(x)&&x>0&&x<=REFERENCE_IMAGE_MAX_DIMENSION)&&d[0]*d[1]<=REFERENCE_IMAGE_MAX_PIXELS
const validRevision=r=>Number.isSafeInteger(r)&&r>=0

export function normalizeReferencePlane(value){
 if(!value||!nativeName(value.name)||!nativeName(value.imageName)||value.packed!==true||
  !Object.hasOwn(MIME,value.format)||value.mime!==MIME[value.format]||!validDimensions(value.dimensions)||
  !finitePositive(value.displaySize)||!isFiniteArray(value.displayAspect,2)||!value.displayAspect.every(finitePositive)||
  !isFiniteArray(value.offset,2)||!isFiniteArray(value.tint,3)||
  !Number.isFinite(value.opacity)||value.opacity<0||value.opacity>1||!alphaModes.has(value.alphaMode)||
  !depthModes.has(value.depth)||!sideModes.has(value.side)||
  !['useAlpha','inFront','visible','showPerspective','showOrthographic','onlyAxisAligned'].every(k=>typeof value[k]==='boolean')||
  !Array.isArray(value.matrixWorld)||value.matrixWorld.length!==4||!value.matrixWorld.every(r=>isFiniteArray(r,4))||
  !value.matrixWorld[3].every((x,i)=>x===(i===3?1:0)))return null
 const dimensions=[...value.dimensions],displayAspect=[...value.displayAspect],offset=[...value.offset],tint=[...value.tint]
 const matrixWorld=value.matrixWorld.map(r=>Object.freeze([...r]))
 const draft={name:value.name,imageName:value.imageName,packed:true,format:value.format,mime:value.mime,
  dimensions:Object.freeze(dimensions),displaySize:value.displaySize,displayAspect:Object.freeze(displayAspect),
  offset:Object.freeze(offset),tint:Object.freeze(tint),opacity:value.opacity,alphaMode:value.alphaMode,
  depth:value.depth,side:value.side,useAlpha:value.useAlpha,inFront:value.inFront,visible:value.visible,
  showPerspective:value.showPerspective,showOrthographic:value.showOrthographic,onlyAxisAligned:value.onlyAxisAligned,
  matrixWorld:Object.freeze(matrixWorld)}
 const m=referencePlaneMatrix(draft)
 return m?.elements.every(x=>Number.isFinite(Math.fround(x)))?Object.freeze(draft):null
}

// Dimensions are fitted to the largest pixel-aspect-adjusted axis; Blender's
// offset locates the image's bottom-left (not its center) in units of that extent.
export function referencePlaneExtents(reference){
 const [w,h]=reference.dimensions,[ax,ay]=reference.displayAspect
 const aspectBase=Math.max(ax,ay),pixelW=w*(ax/aspectBase),pixelH=h*(ay/aspectBase)
 const extent=Math.max(pixelW,pixelH)
 const width=(pixelW/extent)*reference.displaySize,height=(pixelH/extent)*reference.displaySize
 const centerX=(reference.offset[0]+.5)*width,centerY=(reference.offset[1]+.5)*height
 return finitePositive(width)&&finitePositive(height)&&Number.isFinite(centerX)&&Number.isFinite(centerY)?
  {width,height,centerX,centerY}:null
}

function nativeObjectInThree(reference){
 // PlaneGeometry is built in native local XY, not preconverted mesh space.
 // Only the world basis needs converting; a right-hand inverse would tilt the image.
 return blendToThree.clone().multiply(new T.Matrix4().set(...reference.matrixWorld.flat()))
}
export function referencePlaneMatrix(reference){
 const box=referencePlaneExtents(reference)
 if(!box)return null
 return nativeObjectInThree(reference).multiply(new T.Matrix4().makeTranslation(box.centerX,box.centerY,0))
  .multiply(new T.Matrix4().makeScale(box.width,box.height,1))
}

function frameVisible(reference,camera){
 const perspective=camera?.isPerspectiveCamera===true,ortho=camera?.isOrthographicCamera===true
 return reference.visible&&perspective!==ortho&&(perspective?reference.showPerspective:reference.showOrthographic)
}
function visibleInCamera(reference,objectWorld,camera){
 if(!frameVisible(reference,camera)||reference.useAlpha&&reference.opacity===0)return false
 const perspective=camera.isPerspectiveCamera===true
 if(reference.side==='DOUBLE_SIDED'&&!reference.onlyAxisAligned)return true
 const cameraBack=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,2).normalize()
 const zAxis=new T.Vector3().setFromMatrixColumn(objectWorld,2)
 if(!cameraBack.lengthSq()||!zAxis.lengthSq())return false
 if(reference.side!=='DOUBLE_SIDED'){
  const direction=perspective?new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
   .sub(new T.Vector3().setFromMatrixPosition(objectWorld)):cameraBack
  const dot=zAxis.dot(direction),epsilon=perspective?0:1e-5
  if(reference.side==='FRONT'?dot<epsilon:dot> -epsilon)return false
 }
 if(reference.onlyAxisAligned){
  // Match the native test against the camera orientation even in perspective,
  // and the original matrix's +Z column even under nonuniform/sheared parents.
  zAxis.normalize().addScaledVector(cameraBack,-zAxis.dot(cameraBack))
  if(zAxis.lengthSq()>1e-5)return false
 }
 return true
}
export function referencePlaneVisible(reference,camera){
 camera?.updateWorldMatrix?.(true,false)
 return visibleInCamera(reference,nativeObjectInThree(reference),camera)
}

// Browsers may apply JPEG EXIF orientation automatically; Blender's native
// baseline uses the raw raster when its resident dimensions match the SOF.
// Strip EXIF packets only from the throwaway browser decode, not the packed
// upload, and use decoder-oriented bytes for a native swapped image size.
function jpegWithoutExif(bytes){
 let i=2,kept=0
 const spans=[]
 while(i+4<bytes.length&&bytes[i]===255){
  const start=i
  while(bytes[i]===255)i++
  const marker=bytes[i++]
  if(marker===0xda||marker===0xd9)break
  if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue
  const length=(bytes[i]<<8)|bytes[i+1],end=i+length
  if(length<2||end>bytes.length)break
  if(marker===0xe1&&length>=8&&[69,120,105,102,0,0].every((b,j)=>bytes[i+2+j]===b)){
   spans.push(bytes.subarray(kept,start));kept=end
  }
  i=end
 }
 if(!spans.length)return [bytes]
 spans.push(bytes.subarray(kept))
 return spans
}
export async function decodePackedReferenceTexture(dataUrl,reference){
 const raw=atob(dataUrl.slice(dataUrl.indexOf(',')+1))
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
 const header=referenceImageHeader(bytes,reference.mime)
 const [w,h]=reference.dimensions
 const nativeRaw=w===header.width&&h===header.height
 const nativeRotated=reference.format==='JPEG'&&w===header.height&&h===header.width
 if(!nativeRaw&&!nativeRotated)throw new TypeError('Reference image metadata differs from packed source')
 const parts=reference.format==='JPEG'&&nativeRaw?jpegWithoutExif(bytes):[bytes]
 // ImageBitmap ignores Texture.flipY; flip exactly once at decode so plane UV
 // v=0 corresponds to the native image bottom-left.
 const bitmap=await createImageBitmap(new Blob(parts,{type:reference.mime}),{
  imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'default'
 })
 if(bitmap.width!==w||bitmap.height!==h){
  bitmap.close()
  throw new TypeError('Decoded packed image dimensions differ from native')
 }
 const texture=new T.Texture(bitmap)
 texture.flipY=false
 texture.colorSpace=T.SRGBColorSpace
 texture.needsUpdate=true
 let released=false
 return {texture,release(){if(released)return;released=true;texture.dispose();bitmap.close()}}
}

function effectiveDepth(reference){return reference.inFront?'FRONT':reference.depth}
function materialVariant(reference){
 return [effectiveDepth(reference),reference.useAlpha,reference.alphaMode].join(':')
}
function newReferenceMaterial(reference,map){
 const depth=effectiveDepth(reference),useAlpha=reference.useAlpha,mode=reference.alphaMode
 const material=new T.MeshBasicMaterial({map,color:new T.Color().setRGB(...reference.tint),opacity:useAlpha?reference.opacity:1,
  toneMapped:false,transparent:useAlpha||depth!=='DEFAULT',side:T.DoubleSide,forceSinglePass:true,
  depthTest:depth!=='FRONT',depthWrite:depth==='DEFAULT'&&!useAlpha,depthFunc:!useAlpha&&depth==='DEFAULT'?T.LessDepth:T.LessEqualDepth})
 material.customProgramCacheKey=()=>['ref02',depth,useAlpha,mode].join(':')
 material.onBeforeCompile=shader=>{
  if(depth!=='DEFAULT'){
   // Keep projected X/Y and move only depth. BACK then passes exclusively
   // where the existing depth buffer is untouched; FRONT bypasses that test.
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n  gl_Position.z = gl_Position.w;')
  }
  const alpha=mode==='NONE'?'referencePixel.a = 1.0;':''
  const premul=mode==='PREMUL'?'if(referencePixel.a>0.0 && referencePixel.a<1.0) referencePixel.rgb /= referencePixel.a;':''
  const opaque=!useAlpha?'if(referencePixel.a < 0.05) discard; referencePixel.a = 1.0;':''
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
vec4 referencePixel = texture2D( map, vMapUv );
${alpha}
${premul}
${opaque}
diffuseColor *= referencePixel;
`)
 }
 return material
}
function updateVisual(record){
 const {reference,mesh,texture}=record
 if(!mesh)return
 const variant=materialVariant(reference),depth=effectiveDepth(reference)
 if(record.variant!==variant){
  const old=mesh.material
  mesh.material=newReferenceMaterial(reference,texture)
  if(old)old.dispose()
  record.variant=variant
 }
 mesh.material.color.setRGB(...reference.tint)
 mesh.material.opacity=reference.useAlpha?reference.opacity:1
 mesh.frustumCulled=depth==='DEFAULT'
 mesh.renderOrder=depth==='BACK'?-100:depth==='FRONT'?100:0
 mesh.matrix.copy(referencePlaneMatrix(reference))
 mesh.matrixWorldNeedsUpdate=true
 if(record.outline){
  record.outline.matrix.copy(mesh.matrix)
  record.outline.matrixWorldNeedsUpdate=true
  record.outline.material.depthTest=depth!=='FRONT'
 }
}
function sameImage(a,b){
 return a.imageName===b.imageName&&a.format===b.format&&a.dimensions.every((n,i)=>n===b.dimensions[i])
}

/**
 * Mount a visual-only scene group. The loader receives existing REF-01 GET
 * arguments (reference name, revision, AbortSignal) and returns its JSON.
 * Revision/document invalidation removes old pixels immediately and drops
 * late source or decode results even when a loader ignores cancellation.
 */
export function createReferenceImageLayer({scene,loadImage,onChange=()=>{},decodeTexture=decodePackedReferenceTexture}){
 const group=new T.Group()
 group.name='Native packed image references'
 scene.add(group)
 let records=new Map(),rev=null,doc=null,closed=false
 function remove(record){
  record.abort.abort()
  if(record.mesh){
   group.remove(record.mesh)
   record.mesh.material.dispose()
   record.mesh.geometry.dispose()
  }
  if(record.outline){
   group.remove(record.outline)
   record.outline.material.dispose()
   record.outline.geometry.dispose()
  }
  record.release?.()
 }
 function reset(){
  for(const record of records.values())remove(record)
  records=new Map()
 }
 async function load(record,requestedRev){
  const current=()=>!closed&&!record.abort.signal.aborted&&records.get(record.reference.name)===record&&rev===requestedRev
  let resource=null
  try{
   const reply=await loadImage(record.reference,requestedRev,record.abort.signal)
   if(!current())return
   const url=referenceContentUrl(reply,record.reference,requestedRev)
   if(!url)return
   resource=await decodeTexture(url,record.reference)
   if(!current())return
   if(!resource?.texture?.isTexture||typeof resource.release!=='function')return
   record.texture=resource.texture
   // Primitive local XY UVs give +X right and +Y up; definition is stable
   // under host scene conversion and never exposed to picking/mesh edits.
   const mesh=new T.Mesh(new T.PlaneGeometry(1,1),newReferenceMaterial(record.reference,record.texture))
   mesh.name=record.reference.name
   mesh.visible=false
   mesh.matrixAutoUpdate=false
   mesh.raycast=()=>{}
   record.mesh=mesh
   const rectangle=new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.5,-.5,0),new T.Vector3(.5,-.5,0),new T.Vector3(.5,.5,0),new T.Vector3(-.5,.5,0)
   ])
   const outline=new T.LineLoop(rectangle,new T.LineBasicMaterial({color:0xff9831,toneMapped:false,transparent:true,depthWrite:false}))
   outline.visible=false;outline.matrixAutoUpdate=false;outline.raycast=()=>{};outline.renderOrder=101
   record.outline=outline
   record.variant=materialVariant(record.reference)
   updateVisual(record)
   group.add(mesh,outline)
   record.release=resource.release.bind(resource)
   resource=null
   onChange()
  }catch{
   // A failed/malformed packed image never attempts a URL or filesystem fallback.
  }finally{
   resource?.release?.()
  }
 }
 function sync(entries,{revision=null,document=null}={}){
  if(closed)return
  let changed=false
  if(rev!==revision||doc!==document||!validRevision(revision)){
   changed=records.size>0
   reset();rev=revision;doc=document
  }
  const next=new Map(),seen=new Set()
  if(validRevision(revision)&&Array.isArray(entries))for(const entry of entries){
   const r=normalizeReferencePlane(entry)
   if(!r)continue
   if(seen.has(r.name)){next.delete(r.name);continue}
   seen.add(r.name)
   if(r.visible)next.set(r.name,r)
  }
  for(const [name,record] of records){
   const newer=next.get(name)
   if(!newer||!sameImage(newer,record.reference)){
    remove(record);records.delete(name);changed=true
   }
  }
  for(const [name,reference] of next){
   const record=records.get(name)
   if(record){
    record.reference=reference
    record.objectWorld=nativeObjectInThree(reference)
    updateVisual(record)
    changed=true
   }else{
    const created={reference,objectWorld:nativeObjectInThree(reference),abort:new AbortController(),mesh:null}
    records.set(name,created)
    void load(created,revision)
   }
  }
  if(changed)onChange()
 }
 function prepare(camera,{enabled=true,selected=[],active=null}={}){
  if(closed)return
  group.visible=enabled
  if(!enabled)return
  camera?.updateWorldMatrix?.(true,false)
  const names=new Set(Array.isArray(selected)?selected:[])
  for(const record of records.values())if(record.mesh){
   const reference=record.reference
   record.mesh.visible=visibleInCamera(reference,record.objectWorld,camera)
   record.outline.visible=names.has(reference.name)&&frameVisible(reference,camera)
   if(record.outline.visible)record.outline.material.color.set(reference.name===active?0xff9831:0xc98232)
  }
 }
 function dispose(){
  if(closed)return
  closed=true;reset();scene.remove(group)
 }
 return {group,sync,prepare,dispose}
}
