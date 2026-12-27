// Local independent real WebGL renderer. No external URL or application route.
// The leaf is imported directly; public CORE wiring is not implied.
import * as T from 'three'
import {createMaterialTextureSurface} from '../../../../src/modules/mat-20/material-texture-surface.mjs'
import {generatedPng,readPixel} from './pixel-fixture.mjs'

function check(ok,message){if(!ok)throw Error(message)}
async function run(){
  const binary=await generatedPng()
  const bytes=Uint8Array.from(atob(binary),s=>s.charCodeAt(0))
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const id=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')
  const triangle=[[0,1,2,0],[0,2,3,0]]
  const triangleIds=[0,1]
  const positions=new Float32Array([-.85,-.85,0,.85,-.85,0,.85,.85,0,-.85,.85,0])
  const normals=new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1])
  const index=new Uint16Array([0,1,2,0,2,3])
  const material={
    name:'Asymmetric generated texture',kind:'texture',color:[1,1,1],opacity:1,
    alphaMode:'OPAQUE',roughness:1,metalness:0,reason:null,
    texture:{id,mime:'image/png',dimensions:[2,2],colorSpace:'SRGB',
      interpolation:'Closest',extension:'EXTEND',uvMap:'Render UV'}
  }
  const meta={
    block:null,faceCount:1,vertexCount:4,
    triangles:[
      {vertices:[0,1,2],face:0,uv:[[0,0],[1,0],[1,1]],material:0},
      {vertices:[0,2,3],face:0,uv:[[0,0],[1,1],[0,1]],material:0},
    ],materials:[material]
  }
  const scene=new T.Scene()
  scene.background=new T.Color(0x000000)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  camera.position.set(0,0,4);camera.lookAt(0,0,0)
  const ambient=new T.AmbientLight(0xffffff,1.1);scene.add(ambient)
  const key=new T.DirectionalLight(0xffffff,1.3);key.position.set(0,0,4);scene.add(key)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions.slice(),3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals.slice(),3))
  geometry.setIndex(new T.BufferAttribute(index.slice(),1))
  const sourceMaterial=new T.MeshStandardMaterial({color:0x808080})
  const source=new T.Mesh(geometry,sourceMaterial)
  scene.add(source)
  const renderer=new T.WebGLRenderer({antialias:false})
  renderer.setSize(96,96,false)
  renderer.toneMapping=T.NoToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  const target=new T.WebGLRenderTarget(96,96)
  document.querySelector('#canvas').append(renderer.domElement)
  const samples=[[26,69],[70,69],[26,26],[70,26]]
  const sourceIndex=[...geometry.index.array]
  let surface=null
  const result={pixelSamples:{},guards:{},webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)}
  const loader=async(assetId)=>{check(assetId===id,'wrong requested asset');return {mime:'image/png',imageBase64:binary}}
  function withMaterial(patch){return {...meta,materials:[{...material,...patch,texture:{...material.texture,...patch.texture}}]}}
  async function stage(state,load=loader,options={},visible=triangle){
    if(surface){surface.dispose();if(surface.visual?.parent)surface.visual.parent.remove(surface.visual)}
    surface=await createMaterialTextureSurface(T,source,visible,triangleIds,state,load,options)
    check(surface.kind==='ready','surface became unavailable: '+JSON.stringify({kind:surface.kind,reason:surface.reason}))
    check(surface.visual?.isMesh,'no visual mesh')
    if(!surface.visual.parent)scene.add(surface.visual)
    surface.apply(true,true)
    check(source.visible===true,'source object incorrectly hidden')
    check(source.geometry===geometry&&JSON.stringify([...source.geometry.index.array])===JSON.stringify(sourceIndex),'source index geometry mutated')
    check(surface.visual.visible===true,'visual mesh not visible')
    check(surface.visual.raycast()===undefined&&surface.visual.userData.materialTextureOnly===true,
      'visual-only texture unexpectedly participates in ordinary picking')
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    const pixels=samples.map(([x,y])=>readPixel(renderer,target,x,y))
    renderer.setRenderTarget(null);renderer.render(scene,camera)
    return pixels
  }
  try{
    const srgb=await stage(meta)
    result.pixelSamples.srgbOpaque=srgb
    // Four asymmetric marker colors. No tolerant equality to exact shading
    // intensity: the MeshStandardMaterial lights intentionally remain native.
    check(srgb[0][2]>srgb[0][1]&&srgb[0][1]>srgb[0][0],'top-left blue-toned marker transposed')
    check(srgb[1][0]>srgb[1][2]&&srgb[1][2]>srgb[1][1],'top-right red-toned marker transposed')
    check(srgb[2][1]>srgb[2][2]&&srgb[2][2]>srgb[2][0],'bottom-left green-toned marker transposed')
    check(srgb[3][2]>srgb[3][0]&&srgb[3][0]>srgb[3][1],'bottom-right purple-toned marker transposed')
    check(new Set(srgb.map(p=>p.slice(0,3).join(','))).size===4,'four expected distinct sampled corners absent')

    const linear=await stage(withMaterial({texture:{colorSpace:'LINEAR'}}))
    result.pixelSamples.linearOpaque=linear
    check(linear[0][0]>srgb[0][0]+10&&linear[0][1]>srgb[0][1]+10,
      'native WebGL did not distinguish sRGB transfer from linear sample')

    const imageAlpha=await stage(withMaterial({alphaMode:'IMAGE'}))
    result.pixelSamples.imageAlpha=imageAlpha
    check(imageAlpha[3][2]<srgb[3][2]*.8&&imageAlpha[3][2]>srgb[3][2]*.25,
      'semi-transparent Image Alpha did not blend over black')
    check(imageAlpha[0].slice(0,3).every((v,i)=>Math.abs(v-srgb[0][i])<8),
      'opaque image corner was also incorrectly faded')

    const constant=await stage(withMaterial({alphaMode:'CONSTANT',opacity:.5}))
    result.pixelSamples.constantAlpha=constant
    check(constant[0][2]<srgb[0][2]*.8&&constant[0][2]>srgb[0][2]*.25,
      'constant alpha did not fade opaque image corner')
    check(Math.abs(constant[3][2]-imageAlpha[3][2])<12,
      'constant alpha incorrectly multiplied map alpha again')

    const distinct=[[0,1,2,0],[0,2,3,1]]
    const grouped={...meta,faceCount:2,triangles:[meta.triangles[0],{...meta.triangles[1],face:1,material:1,uv:null}],
      materials:[material,{name:'Independent solid fallback',kind:'solid',color:[0,1,0],opacity:1,alphaMode:'OPAQUE',
        roughness:1,metalness:0,texture:null,reason:'fixture fallback'}]}
    const groupedPixels=await stage(grouped,loader,{},distinct)
    result.pixelSamples.materialGroups=groupedPixels
    check(groupedPixels[0][1]>groupedPixels[0][0]+100&&groupedPixels[0][1]>groupedPixels[0][2]+100,
      'solid second-face material did not occupy its own triangle')
    check(groupedPixels[3][2]>groupedPixels[3][0]&&groupedPixels[3][0]>groupedPixels[3][1],
      'first-face texture was replaced or crossed material group')

    const visualPosition=surface.visual.geometry.getAttribute('position')
    const visualUV=[...surface.visual.geometry.getAttribute('uv').array]
    const originalSourcePosition=[...geometry.getAttribute('position').array]
    surface.move(0,-.7,-.75,.025)
    check(visualPosition.getX(0)<-.69&&visualPosition.getX(3)<-.69,
      'moving one native vertex did not propagate to both visual corner copies')
    check(JSON.stringify([...geometry.getAttribute('position').array])===JSON.stringify(originalSourcePosition),
      'visual-only move changed source cage positions')
    check(JSON.stringify([...surface.visual.geometry.getAttribute('uv').array])===JSON.stringify(visualUV),
      'visual-only move changed UV correspondence')
    sourceMaterial.flatShading=true
    surface.positionsChanged()
    check(surface.visual.material.every(m=>m.flatShading===true),'live flatShading not synchronized')
    sourceMaterial.flatShading=false
    result.guards.visualMove=true
    surface.apply(false,true)
    check(surface.visual.visible===false,'disable did not hide visual layer')
    check(sourceMaterial.visible===true,'disable did not restore ordinary material')
    surface.apply(true,false)
    check(surface.visual.visible===false&&sourceMaterial.visible===false,'hidden source incorrectly rendered as texture or ordinary material')
    // The source becomes renderable again before the replacement generation.
    surface.apply(false,true)
    surface.dispose();surface=null

    const wrong=await createMaterialTextureSurface(T,source,triangle,triangleIds,meta,
      async()=>({mime:'image/png',imageBase64:'not-valid-base64'}))
    check(wrong.kind==='unavailable'&&!wrong.visual,'malformed source created visual texture')
    wrong.dispose?.()
    check(sourceMaterial.visible===true,'missing source turned off ordinary material')
    result.guards.invalid=true

    const badAssetCases=[
      ['digest mismatch',meta,async()=>({mime:'image/png',imageBase64:await generatedPng(1,1,[14,25,36,255])})],
      ['MIME mismatch',meta,async()=>({mime:'image/jpeg',imageBase64:binary})],
      ['native dimensions mismatch',withMaterial({texture:{dimensions:[1,4]}}),loader],
      ['missing fetch',meta,async()=>{throw Error('simulated local asset missing')}],
    ]
    for(const [label,state,fetchAsset] of badAssetCases){
      const denied=await createMaterialTextureSurface(T,source,triangle,triangleIds,state,fetchAsset)
      check(denied.kind==='unavailable'&&!denied.visual,label+' created a visual surface')
      denied.dispose?.()
      check(sourceMaterial.visible===true,label+' altered source material visibility')
    }
    result.guards.assetMismatch=true

    const controller=new AbortController()
    let finish,started=false
    const pending=createMaterialTextureSurface(T,source,triangle,triangleIds,meta,
      async()=>{started=true;return new Promise(resolve=>{finish=resolve})},{signal:controller.signal})
    for(let i=0;i<100&&!started;i++)await new Promise(resolve=>setTimeout(resolve,5))
    check(started,'load did not start for abort case')
    controller.abort()
    finish({mime:'image/png',imageBase64:binary})
    const stale=await pending
    check(stale.kind==='unavailable'&&!stale.visual,'aborted candidate attached after scope cancellation')
    stale.dispose?.()
    check(sourceMaterial.visible===true,'aborted load altered source visibility')
    result.guards.aborted=true

    let finishStale,staleStarted=false
    const staleScope=createMaterialTextureSurface(T,source,triangle,triangleIds,meta,async()=>{
      staleStarted=true;return new Promise(resolve=>{finishStale=resolve})
    })
    for(let i=0;i<100&&!staleStarted;i++)await new Promise(resolve=>setTimeout(resolve,5))
    check(staleStarted,'load not started for source geometry staleness')
    const sourcePos=geometry.getAttribute('position')
    const oldX=sourcePos.getX(0)
    sourcePos.setX(0,oldX+.125)
    finishStale({mime:'image/png',imageBase64:binary})
    const changed=await staleScope
    check(changed.kind==='unavailable'&&!changed.visual,'stale geometry during asset fetch produced visual')
    changed.dispose?.()
    check(sourcePos.getX(0)!==oldX&&sourceMaterial.visible===true,'stale cleanup touched current source')
    sourcePos.setX(0,oldX)
    result.guards.staleSource=true

    const oldGeneration=await createMaterialTextureSurface(T,source,triangle,triangleIds,meta,loader)
    check(oldGeneration.kind==='ready','could not construct replacement generation fixture')
    scene.add(oldGeneration.visual)
    oldGeneration.apply(true,true)
    check(sourceMaterial.visible===false,'old texture did not hide original material')
    const replacement=new T.MeshBasicMaterial({color:0x0099ff})
    source.material=replacement
    oldGeneration.apply(true,true)
    check(oldGeneration.visual.visible===false&&oldGeneration.visual.parent===null,
      'old controller did not self-dispose after source material replacement')
    check(replacement.visible===true&&sourceMaterial.visible===true,
      'old controller modified new material or failed to restore prior material')
    oldGeneration.dispose()
    source.material=sourceMaterial
    replacement.dispose()
    result.guards.replacedSource=true

    // Prove active resource cancellation, not merely pre-allocation abort.
    // The second requested asset never settles until after we inspect cleanup.
    const secondBinary=await generatedPng(1,1,[25,180,90,255])
    const secondBytes=Uint8Array.from(atob(secondBinary),s=>s.charCodeAt(0))
    const secondDigest=await crypto.subtle.digest('SHA-256',secondBytes)
    const secondId=[...new Uint8Array(secondDigest)].map(v=>v.toString(16).padStart(2,'0')).join('')
    const twoAssets={...grouped,triangles:[...grouped.triangles.slice(0,1),
      {...grouped.triangles[1],uv:meta.triangles[1].uv}],
      materials:[material,{...material,name:'Second texture',texture:{...material.texture,id:secondId,dimensions:[1,1]}}]}
    const laterController=new AbortController()
    const originalTextureDispose=T.Texture.prototype.dispose
    const originalMaterialDispose=T.Material.prototype.dispose
    const originalBitmapClose=ImageBitmap.prototype.close
    const released={texture:0,material:0,bitmap:0}
    T.Texture.prototype.dispose=function(){released.texture++;return originalTextureDispose.call(this)}
    T.Material.prototype.dispose=function(){released.material++;return originalMaterialDispose.call(this)}
    ImageBitmap.prototype.close=function(){released.bitmap++;return originalBitmapClose.call(this)}
    let finishSecond,secondStarted=false
    try{
      const later=createMaterialTextureSurface(T,source,distinct,triangleIds,twoAssets,async(requested)=>{
        if(requested===id)return {mime:'image/png',imageBase64:binary}
        check(requested===secondId,'unexpected second asset')
        secondStarted=true
        return new Promise(resolve=>{finishSecond=resolve})
      },{signal:laterController.signal})
      for(let i=0;i<200&&!secondStarted;i++)await new Promise(resolve=>setTimeout(resolve,5))
      check(secondStarted,'second asset not requested after first allocation')
      check(Object.values(released).every(n=>n===0),'resources prematurely disposed')
      laterController.abort()
      check(released.texture>=1&&released.material>=1&&released.bitmap>=1,
        'first asset resources not promptly disposed on abort while later fetch pending')
      const atAbort={...released}
      finishSecond({mime:'image/png',imageBase64:secondBinary})
      const canceled=await later
      check(canceled.kind==='unavailable'&&!canceled.visual,'late second asset unexpectedly published canceled surface')
      canceled.dispose?.()
      check(JSON.stringify(released)===JSON.stringify(atAbort),'resources disposed twice on late completion')
      check(sourceMaterial.visible===true,'late in-flight asset disturbed original source visibility')
      result.guards.promptRelease=atAbort
    }finally{
      T.Texture.prototype.dispose=originalTextureDispose
      T.Material.prototype.dispose=originalMaterialDispose
      ImageBitmap.prototype.close=originalBitmapClose
    }
    return result
  }finally{
    surface?.dispose();sourceMaterial.dispose();geometry.dispose();target.dispose();renderer.dispose()
  }
}
window.mat20Result=run().then(result=>{
  document.querySelector('#status').textContent='MAT20_WEBGL_PASS'
  document.querySelector('#report').textContent=JSON.stringify({result},null,2)
  return {result}
},error=>{
  document.querySelector('#status').textContent='MAT20_WEBGL_FAIL'
  document.querySelector('#report').textContent=String(error.stack||error)
  return {error:String(error.stack||error)}
})
