import * as T from 'three'
import {createReferenceImageLayer} from '../../../../src/modules/ref-02/reference-image-layer.mjs'
import {createReferenceImagePicker} from '../../../../src/modules/ref-03/reference-image-pick.mjs'

async function run(){
 const asset=new OffscreenCanvas(2,2)
 const rgba=Uint8ClampedArray.from([0,255,0,0,0,255,0,12,0,255,0,13,0,255,0,255])
 asset.getContext('2d').putImageData(new ImageData(rgba,2,2),0,0)
 const imageBase64=btoa(String.fromCharCode(...new Uint8Array(await (await asset.convertToBlob({type:'image/png'})).arrayBuffer())))
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:false})
 renderer.setSize(96,96,false)
 const target=new T.WebGLRenderTarget(96,96)
 const camera=new T.OrthographicCamera(-2,2,2,-2,1,20)
 camera.position.z=10;camera.updateMatrixWorld(true)
 const mesh=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({color:0xff0000}))
 mesh.position.z=.25;mesh.userData.name='mesh';scene.add(mesh)
 const base={name:'image',imageName:'Packed',packed:true,format:'PNG',mime:'image/png',dimensions:[2,2],
  displayAspect:[1,1],displaySize:3.2,offset:[-.5,-.5],tint:[1,1,1],opacity:1,
  alphaMode:'STRAIGHT',useAlpha:false,depth:'FRONT',side:'FRONT',inFront:false,visible:true,
  showPerspective:true,showOrthographic:true,onlyAxisAligned:false,
  matrixWorld:[[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]]}
 const layer=createReferenceImageLayer({scene,loadImage:(r,revision)=>({object:r.name,revision,mime:r.mime,imageBase64})})
 const picker=createReferenceImagePicker(),raycaster=new T.Raycaster(),samples=[[26,69],[69,69],[26,26],[69,26]]
 let rev=0
 async function check(patch){
  const references=[{...base,...patch}]
  layer.sync(references,{revision:++rev,document:1})
  for(let i=0;!layer.group.children.some(mesh=>mesh.isMesh);i++){
   if(i===100)throw Error('No decoded PNG')
   await new Promise(resolve=>setTimeout(resolve,15))
  }
  layer.prepare(camera)
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  return samples.map(([x,y])=>{
   const px=new Uint8Array(4)
   renderer.readRenderTargetPixels(target,x,y,1,1,px)
   raycaster.setFromCamera(new T.Vector2((x+.5)/48-1,(y+.5)/48-1),camera)
   return {pixel:[...px.slice(0,3)],pick:picker.pick({layer,references,camera,raycaster,
    objectHits:raycaster.intersectObject(mesh,false)})}
  })
 }
 try{
  return {front:await check({}),back:await check({depth:'BACK'}),normal:await check({depth:'DEFAULT'}),
   blend:await check({useAlpha:true}),locked:await check({hideSelect:true})}
 }finally{
  layer.dispose();mesh.geometry.dispose();mesh.material.dispose();target.dispose();renderer.dispose()
 }
}

if(typeof document!=='undefined')globalThis.ref03PixelOracle=run().catch(error=>({error:String(error.stack??error)}))
