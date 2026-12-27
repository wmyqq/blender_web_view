import {materialTextureLayout,moveMaterialTextureVertex,textureResourceKey} from './material-texture-layout.mjs'

const MAX_ASSET_BYTES=12*1024*1024
const MAX_TOTAL_ASSET_BYTES=48*1024*1024
const noRaycast=()=>{}
const inactive=reason=>({kind:'unavailable',reason,visual:null,apply(){},move(){},positionsChanged(){},dispose(){}})
const ensure=(condition,message)=>{if(!condition)throw new Error(message)}
const live=signal=>{if(signal?.aborted)throw new Error('材质预览请求已取消')}

function decodeBase64(encoded){
  ensure(typeof encoded==='string'&&encoded.length>0&&encoded.length<=4*Math.ceil(MAX_ASSET_BYTES/3)
    &&encoded.length%4===0,'打包图像字节无效或超出单图预算')
  let binary
  try{binary=atob(encoded)}catch{throw new Error('打包图像 Base64 无效')}
  ensure(binary.length>0&&binary.length<=MAX_ASSET_BYTES&&btoa(binary)===encoded,
    '打包图像 Base64 非规范或超出预算')
  const result=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)result[i]=binary.charCodeAt(i)
  return result
}

async function exactBitmap(spec,loadAsset,signal,budget){
  live(signal)
  let receipt
  try{receipt=await loadAsset(spec.id,{signal})}catch{live(signal);throw new Error('当前材质预览的打包图像无法读取')}
  live(signal)
  ensure(receipt?.mime===spec.mime,'原生打包图像 MIME 与当前材质描述不符')
  const bytes=decodeBase64(receipt.imageBase64)
  budget.used+=bytes.byteLength
  ensure(budget.used<=MAX_TOTAL_ASSET_BYTES,'本次材质预览打包图像超出安全传输预算')
  ensure(globalThis.crypto?.subtle&&typeof globalThis.createImageBitmap==='function',
    '当前浏览器不支持安全图像校验与原生位图解码')
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  live(signal)
  const id=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
  ensure(id===spec.id,'打包图像摘要与当前材质描述不符')
  let bitmap
  try{
    // ImageBitmap ignores Three.Texture.flipY. Flip exactly once here (native
    // Blender UV V=0 is bottom), and do not apply browser color conversion
    // or premultiplication before the explicit native color-space/alpha mode.
    bitmap=await createImageBitmap(new Blob([bytes],{type:spec.mime}),{
      imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'})
    live(signal)
    ensure(bitmap.width===spec.dimensions[0]&&bitmap.height===spec.dimensions[1],
      '原生图像尺寸与浏览器解码不一致')
    return bitmap
  }catch(error){bitmap?.close();throw error}
}

function sampler(T,spec,bitmap){
  const texture=new T.Texture(bitmap)
  texture.flipY=false
  texture.premultiplyAlpha=false
  texture.colorSpace=spec.colorSpace==='SRGB'?T.SRGBColorSpace:T.LinearSRGBColorSpace
  const wrap={REPEAT:T.RepeatWrapping,EXTEND:T.ClampToEdgeWrapping,MIRROR:T.MirroredRepeatWrapping}[spec.extension]
  texture.wrapS=wrap;texture.wrapT=wrap
  texture.magFilter=spec.interpolation==='Closest'?T.NearestFilter:T.LinearFilter
  texture.minFilter=texture.magFilter
  texture.generateMipmaps=false
  texture.unpackAlignment=1
  texture.needsUpdate=true
  return texture
}

function displayMaterial(T,source,spec,map){
  const opacity=spec.opacity,transparent=spec.alphaMode==='IMAGE'||opacity<1
  const mat=new T.MeshStandardMaterial({
    color:new T.Color().setRGB(...spec.color),map,roughness:spec.roughness,metalness:spec.metalness,
    side:source.side,flatShading:source.flatShading,transparent,opacity,depthWrite:!transparent,
    alphaTest:0,polygonOffset:source.polygonOffset,polygonOffsetFactor:source.polygonOffsetFactor,
    polygonOffsetUnits:source.polygonOffsetUnits})
  // Blender's Base Color Color wire is RGB only. A PNG alpha channel must
  // not become opacity unless the same Image Alpha is wired to Principled
  // Alpha. Keep constant shader opacity independent from sampled alpha.
  if(map&&spec.alphaMode!=='IMAGE'){
    const chunk=T.ShaderChunk?.map_fragment
    if(typeof chunk!=='string'||!chunk.includes('diffuseColor *= sampledDiffuseColor;')){
      mat.dispose()
      throw new Error('Three.js 贴图 Alpha 着色合同不兼容')
    }
    const rgbOnly=chunk.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor.rgb *= sampledDiffuseColor.rgb;')
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',rgbOnly)
    }
    mat.customProgramCacheKey=()=> 'mat20-map-rgb-only-v1'
  }
  return mat
}

/**
 * Construct an independent visual-only Material Preview surface on one draw
 * generation. Caller MUST abort/dispose stale generations and add the visual
 * as a sibling of source in the same local frame. The source geometry,
 * material identity, and raycasting caches are not replaced.
 *
 * Blender Principled Base Color/sRGB/UV and supported Alpha source semantics
 * are represented; the Three lighting and transparent blend are not Blender
 * HDRI, Cycles, Eevee Dithered or full node-network rendering parity.
 */
export async function createMaterialTextureSurface(T,source,visibleTriangles,triangleIds,meta,loadAsset,{signal}={}){
  if(!source?.geometry||!source.material||Array.isArray(source.material)||typeof loadAsset!=='function')
    return inactive('缺少独立材质预览所需的原始显示表面或图像读取接口')
  const geom=source.geometry,layout=materialTextureLayout(geom.getAttribute('position')?.array,
    geom.getAttribute('normal')?.array,geom.getIndex()?.array,visibleTriangles,triangleIds,meta,
    geom.userData?.cornerVertexCopies??null)
  if(layout.kind!=='ready')return inactive(layout.reason)
  const initialMaterial=source.material,initialIndices=geom.getIndex().array.slice()
  function sameSource(){
    if(source.geometry!==geom||source.material!==initialMaterial)return false
    const current=geom.getIndex()?.array,p=geom.getAttribute('position')?.array,n=geom.getAttribute('normal')?.array
    if(!current||!p||!n||current.length!==initialIndices.length)return false
    for(let i=0;i<initialIndices.length;i++){
      if(current[i]!==initialIndices[i])return false
      for(let j=0;j<3;j++)if(Math.fround(p[current[i]*3+j])!==layout.positions[i*3+j]||
        Math.fround(n[current[i]*3+j])!==layout.normals[i*3+j])return false
    }
    return true
  }
  let geometry=null,visual=null,disposed=false,applied=false,lastRenderable=true
  const bitmaps=new Map(),textures=new Map(),materials=[],budget={used:0}
  function cleanup(){
    if(disposed)return
    disposed=true
    signal?.removeEventListener('abort',onAbort)
    if(applied)initialMaterial.visible=lastRenderable
    if(visual){visual.visible=false;visual.removeFromParent()}
    if(geometry)geometry.dispose()
    for(const mat of materials)mat.dispose()
    for(const tex of textures.values())tex.dispose()
    for(const bitmap of bitmaps.values())bitmap.close()
    textures.clear();bitmaps.clear()
  }
  function onAbort(){cleanup()}
  try{
    live(signal)
    signal?.addEventListener('abort',onAbort,{once:true})
    live(signal)
    // The order is deliberately sequential: an aborted in-flight decode is
    // closed in exactBitmap; all registered resources are disposed below.
    for(const spec of layout.materials){
      live(signal)
      const tex=spec.texture
      let map=null
      if(tex){
        let bitmap=bitmaps.get(tex.id)
        if(!bitmap){
          bitmap=await exactBitmap(tex,loadAsset,signal,budget)
          if(signal?.aborted){bitmap.close();live(signal)}
          bitmaps.set(tex.id,bitmap)
        }
        // Separate GPU Texture for same bytes but distinct native sampler or
        // color-space settings; bitmap bytes alone do not define a material.
        const key=textureResourceKey(tex)
        map=textures.get(key)
        if(!map){map=sampler(T,tex,bitmap);textures.set(key,map)}
      }
      materials.push(displayMaterial(T,initialMaterial,spec,map))
    }
    live(signal)
    ensure(sameSource(),'材质加载期间原始显示表面已变更；拒绝旧预览')
    geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(layout.positions,3))
    geometry.setAttribute('normal',new T.BufferAttribute(layout.normals,3))
    geometry.setAttribute('uv',new T.BufferAttribute(layout.uv,2))
    for(const group of layout.groups)geometry.addGroup(group.start,group.count,group.materialIndex)
    visual=new T.Mesh(geometry,materials)
    visual.visible=false;visual.raycast=noRaycast;visual.frustumCulled=false
    visual.userData.materialTextureOnly=true
    visual.renderOrder=source.renderOrder
    visual.position.copy(source.position);visual.quaternion.copy(source.quaternion);visual.scale.copy(source.scale)
    visual.matrixAutoUpdate=source.matrixAutoUpdate
    if(!source.matrixAutoUpdate)visual.matrix.copy(source.matrix)
    if(signal?.aborted){cleanup();return inactive('材质预览请求已取消')}
    return {
      kind:'ready',reason:null,visual,
      apply(enabled,sourceIsRenderable){
        if(disposed)return
        if(source.geometry!==geom||source.material!==initialMaterial){cleanup();return}
        lastRenderable=!!sourceIsRenderable
        applied=true
        visual.visible=!!enabled&&lastRenderable
        initialMaterial.visible=lastRenderable&&!visual.visible
      },
      move(id,x,y,z){
        if(!disposed)moveMaterialTextureVertex(geometry.getAttribute('position'),layout,id,x,y,z)
      },
      positionsChanged(){
        if(disposed)return
        geometry.getAttribute('position').needsUpdate=true
        for(const mat of materials)if(mat.flatShading!==initialMaterial.flatShading){
          mat.flatShading=initialMaterial.flatShading;mat.needsUpdate=true
        }
      },
      dispose:cleanup
    }
  }catch(error){
    cleanup()
    return inactive(error instanceof Error?error.message:'原生图像材质预览无法创建')
  }
}
