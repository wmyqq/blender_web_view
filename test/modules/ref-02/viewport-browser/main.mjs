// Isolated pixel oracle for the actual Three pipeline, not a mock renderer.
async function run(){
 const T=await import('three')
 const {createReferenceImageLayer}=await import('../../../../src/modules/ref-02/reference-image-layer.mjs')
 const axes={
  FRONT:[[1,0,0],[0,0,1],[0,-1,0]],BACK:[[-1,0,0],[0,0,1],[0,1,0]],
  RIGHT:[[0,1,0],[0,0,1],[1,0,0]],LEFT:[[0,-1,0],[0,0,1],[-1,0,0]],
  TOP:[[1,0,0],[0,1,0],[0,0,1]],BOTTOM:[[1,0,0],[0,-1,0],[0,0,-1]]
 }
 const world=([x,y,z])=>new T.Vector3(x,z,-y)
 const matrix=axis=>[...Array.from({length:3},(_,i)=>axes[axis].map(v=>v[i]).concat(0)),[0,0,0,1]]
 function camera(axis,perspective=false){
  const c=perspective?new T.PerspectiveCamera(25,1,.1,20):new T.OrthographicCamera(-1,1,1,-1,.1,20)
  const [_,up,normal]=axes[axis]
  c.position.copy(world(normal).multiplyScalar(4));c.up.copy(world(up));c.lookAt(0,0,0)
  return c
 }
 const make=(axis,patch={})=>({name:'Reference plane',imageName:'Packed source',packed:true,
  format:'PNG',mime:'image/png',dimensions:[2,2],displaySize:1.6,displayAspect:[1,1],offset:[-.5,-.5],
  matrixWorld:matrix(axis),tint:[1,1,1],opacity:1,alphaMode:'STRAIGHT',useAlpha:true,depth:'DEFAULT',
  side:'FRONT',inFront:false,visible:true,showPerspective:true,showOrthographic:true,onlyAxisAligned:false,...patch})
 async function png(width,height,bytes){
  const canvas=new OffscreenCanvas(width,height)
  canvas.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(bytes),width,height),0,0)
  const blob=await canvas.convertToBlob({type:'image/png'})
  return btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())))
 }
 const marked=await png(2,2,[255,0,0,255,0,255,0,255,0,0,255,255,255,255,0,255])
 const green=await png(1,1,[0,255,0,255])
 const alpha=await png(2,2,[255,255,255,8,0,255,0,128,255,0,0,255,255,0,0,255])
 const exif6='/9j/4AAQSkZJRgABAQAAAQABAAD/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAQb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCLAKgf/9k='
 const scene=new T.Scene();scene.background=new T.Color(0)
 const renderer=new T.WebGLRenderer({antialias:false})
 renderer.setSize(96,96,false)
 const target=new T.WebGLRenderTarget(96,96)
 const blocker=new T.Mesh(new T.PlaneGeometry(.7,.7),new T.MeshBasicMaterial({color:0xff00ff,side:T.DoubleSide}))
 blocker.rotation.x=-Math.PI/2;blocker.visible=false;scene.add(blocker)
 let binary,revision=0
 const layer=createReferenceImageLayer({scene,loadImage:(r,v)=>Promise.resolve({object:r.name,revision:v,mime:r.mime,imageBase64:binary})})
 async function stage(r,source){
  binary=source
  layer.sync([r],{revision:++revision,document:1})
  for(let i=0;i<100;i++){
   const mesh=layer.group.children.find(x=>x.isMesh)
   if(mesh)return mesh
   await new Promise(resolve=>setTimeout(resolve,15))
  }
  throw Error('No packed reference texture after decode')
 }
 function read(c,coords,opts){
  layer.prepare(c,opts)
  renderer.setRenderTarget(target)
  renderer.render(scene,c)
  return coords.map(([x,y])=>{
   const px=new Uint8Array(4);renderer.readRenderTargetPixels(target,x,y,1,1,px)
   return [...px.slice(0,3)]
  })
 }
 const corners=[[27,70],[69,70],[27,26],[69,26]]
 const result={orientation:{},depth:{},gates:{},alpha:{}}
 try{
  for(const side of Object.keys(axes)){
   await stage(make(side),marked)
   result.orientation[side]=read(camera(side),corners)
  }
  await stage(make('TOP',{side:'DOUBLE_SIDED'}),marked)
  result.orientation.backMirrored=read(camera('BOTTOM'),corners)
  await stage(make('TOP',{onlyAxisAligned:true,showPerspective:false}),marked)
  result.gates.perspective=read(camera('TOP',true),corners)
  result.gates.disabled=read(camera('TOP'),corners,{enabled:false})
  const tilted=camera('TOP');tilted.rotateX(.04)
  result.gates.tilted=read(tilted,corners)
  result.gates.exact=read(camera('TOP'),corners)
  const c=camera('TOP'),center=[[48,48],[77,77]]
  blocker.visible=true;blocker.position.y=-.4
  for(const depth of ['BACK','DEFAULT','FRONT']){
   await stage(make('TOP',{depth,dimensions:[1,1]}),green)
   result.depth[depth+'Below']=read(c,center)
  }
  blocker.position.y=.4
  await stage(make('TOP',{dimensions:[1,1],depth:'DEFAULT'}),green)
  result.depth.defaultAbove=read(c,center)
  await stage(make('TOP',{dimensions:[1,1],depth:'BACK',inFront:true}),green)
  result.depth.inFrontOverride=read(c,center)
  blocker.visible=false
  await stage(make('TOP',{useAlpha:false,opacity:0}),alpha)
  result.alpha.cutout=read(c,corners)
  await stage(make('TOP',{useAlpha:true,opacity:.5,dimensions:[1,1],tint:[1,.5,1]}),green)
  result.alpha.tintOpacity=read(c,[[48,48]])[0]
  const jpeg=await stage(make('TOP',{format:'JPEG',mime:'image/jpeg',dimensions:[3,2]}),exif6)
  result.jpegDimensions=[jpeg.material.map.image.width,jpeg.material.map.image.height]
  result.raycast=jpeg.raycast()
 }finally{
  layer.dispose()
  blocker.geometry.dispose();blocker.material.dispose();target.dispose();renderer.dispose()
 }
 return result
}
if(typeof document!=='undefined')globalThis.ref02PixelOracle=run().then(result=>({result}),error=>({error:String(error.stack??error)}))
