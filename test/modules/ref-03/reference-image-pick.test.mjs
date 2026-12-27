import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createReferenceImageLayer,normalizeReferencePlane,referencePlaneMatrix} from '../../../src/modules/ref-02/reference-image-layer.mjs'
import {createReferenceImagePicker,createReferenceTextureAlphaSampler} from '../../../src/modules/ref-03/reference-image-pick.mjs'
import {cursorPlacement} from '../../../src/object-pick.js'

const pack='iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGNYxSwwgcngzH8AC80DS3ePjggAAAAASUVORK5CYII='
const ref=(patch={})=>({name:'蓝图',imageName:'Packed PNG',packed:true,format:'PNG',mime:'image/png',
 dimensions:[2,2],displayAspect:[1,1],displaySize:4,offset:[-.5,-.5],tint:[1,1,1],opacity:1,
 alphaMode:'STRAIGHT',useAlpha:true,depth:'DEFAULT',side:'DOUBLE_SIDED',inFront:false,visible:true,
 showPerspective:true,showOrthographic:true,onlyAxisAligned:false,
 matrixWorld:[[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]],...patch})
const translated=(z,patch={})=>ref({matrixWorld:[[1,0,0,0],[0,0,-1,-z],[0,1,0,0],[0,0,0,1]],...patch})
const wait=()=>new Promise(resolve=>setImmediate(resolve))
function camera({z=10,perspective=false,far=20}={}){
 const c=perspective?new T.PerspectiveCamera(45,1,1,far):new T.OrthographicCamera(-5,5,5,-5,1,far)
 c.position.z=z;c.lookAt(0,0,0);c.updateMatrixWorld(true)
 return c
}
function textureFor(alphas,w=2,h=2){
 return new T.DataTexture(Uint8Array.from(alphas.flatMap(alpha=>[255,255,255,alpha])),w,h)
}
function solid(name,z,opts={}){
 const mesh=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({side:T.DoubleSide,...opts}))
 mesh.userData.name=name;mesh.position.z=z;mesh.updateMatrixWorld(true);return mesh
}
function fixture(t,{alphas=[255,255,255,255],loadImage}={}){
 const scene=new T.Scene(),picker=createReferenceImagePicker(),raycaster=new T.Raycaster(),objects=[]
 let cameraNow=camera(),references=[],rev=0
 const layer=createReferenceImageLayer({scene,
  loadImage:loadImage??((r,v)=>({object:r.name,revision:v,mime:r.mime,imageBase64:pack})),
  decodeTexture:(_,r)=>{
   const texture=textureFor(alphas,...r.dimensions)
   return {texture,release(){texture.dispose()}}
  }
 })
 t.after(()=>{layer.dispose();objects.forEach(mesh=>{mesh.material.dispose();mesh.geometry.dispose()})})
 return {scene,layer,
  addSolid(name,z,opts){const mesh=solid(name,z,opts);objects.push(mesh);scene.add(mesh);return mesh},
  async sync(next){references=next;layer.sync(next,{revision:++rev,document:1});await wait();layer.prepare(cameraNow)},
  setCamera(next){cameraNow=next},
  pick(x=0,y=0,options={}){
   raycaster.setFromCamera(new T.Vector2(x,y),cameraNow)
   return picker.pick({layer,references,raycaster,camera:cameraNow,
    objectHits:raycaster.intersectObjects(objects,false),...options})
  },
  pickUV(r,u,v,options){
   const p=new T.Vector3(u-.5,v-.5,0).applyMatrix4(referencePlaneMatrix(normalizeReferencePlane(r))).project(cameraNow)
   return this.pick(p.x,p.y,options)
  },
  raycaster,camera:()=>cameraNow
 }
}

test('actual signed parent shear, aspect and bottom-left offset define the clickable rectangle',async t=>{
 const f=fixture(t)
 const r=ref({displayAspect:[1,2],offset:[.5,-.75],
  matrixWorld:[[-1.2,.27,0,1],[0,0,-2,0],[.16,.78,0,-.25],[0,0,0,1]]})
 await f.sync([r])
 assert.equal(f.pickUV(r,.045,.92),'蓝图')
 assert.equal(f.pickUV(r,.91,.1),'蓝图')
 assert.equal(f.pickUV(r,.5,1.035),null)
 assert.equal(f.pickUV(r,.5,-.035),null)
 assert.equal(f.pick(),null,'offset shape not centered on the origin')
 const zCollapsed=ref({matrixWorld:[[-1,0,0,0],[0,0,0,0],[0,1,0,0],[0,0,0,1]]})
 await f.sync([zCollapsed])
 assert.equal(f.pick(),'蓝图','a flat draw matrix can still have a visible XY plane')
 const xCollapsed=ref({matrixWorld:[[0,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]]})
 await f.sync([xCollapsed])
 assert.equal(f.pick(),null,'zero-area plane is not selectable')
})

test('active ortho/perspective, facing, signed Z and axis-only gate selection',async t=>{
 const f=fixture(t)
 const normal=ref({side:'FRONT'})
 await f.sync([normal])
 assert.equal(f.pick(),normal.name)
 f.setCamera(camera({z:-10}))
 assert.equal(f.pick(),null,'do not reuse stale layer visibility from other camera')
 const flipped=ref({side:'FRONT',
  matrixWorld:[[1,0,0,0],[0,0,1,0],[0,1,0,0],[0,0,0,1]]})
 await f.sync([flipped])
 assert.equal(f.pick(),flipped.name)
 await f.sync([ref({side:'BACK',showOrthographic:false})])
 assert.equal(f.pick(),null)
 f.setCamera(camera({z:-10,perspective:true}))
 assert.equal(f.pick(),normal.name)
 await f.sync([ref({showPerspective:false})])
 assert.equal(f.pick(),null)
 await f.sync([ref({onlyAxisAligned:true})])
 assert.equal(f.pick(),normal.name)
 const offset=camera({z:-10,perspective:true})
 offset.position.x=2;offset.lookAt(0,0,0);offset.updateMatrixWorld(true)
 f.setCamera(offset)
 assert.equal(f.pick(),null)
})

test('front, ordinary and back images respect mesh depth, with the native In Front override',async t=>{
 const f=fixture(t)
 const mesh=f.addSolid('Cube',.5)
 for(const [r,wanted] of [
  [ref(),'Cube'],[translated(1),'蓝图'],[translated(1,{depth:'BACK'}),'Cube'],
  [translated(-1,{depth:'FRONT'}),'蓝图'],[translated(-1,{depth:'BACK',inFront:true}),'蓝图']
 ]){
  await f.sync([r])
  assert.equal(f.pick(),wanted,r.depth)
 }
 await f.sync([ref({depth:'BACK'})])
 assert.equal(f.pick(0,0,{ignoredNames:new Set(['Cube'])}),null,'locked regular mesh still hides the rear reference')
 mesh.visible=false
 assert.equal(f.pick(),'蓝图')
 mesh.visible=true;mesh.material.depthWrite=false
 assert.equal(f.pick(),'蓝图','non-depth-writing mesh cannot hide a BACK image')
 await f.sync([ref({depth:'FRONT',hideSelect:true})])
 assert.equal(f.pick(),'Cube','locked overpaint allows editing through the reference')
})

test('blended transparency, opaque 5% cutout, NONE alpha, image visibility and pick restrictions',async t=>{
 // Row order matches the resident, previously flipped REF-02 texture.
 const f=fixture(t,{alphas:[0,12,13,255]})
 f.addSolid('Below',-.5)
 await f.sync([ref({depth:'FRONT'})])
 assert.equal(f.pick(-.24,-.24),'Below','fully transparent source passes through')
 assert.equal(f.pick(.24,-.24),'蓝图','nonzero blend is selectable')
 await f.sync([ref({useAlpha:false,opacity:0})])
 assert.deepEqual([f.pick(-.24,-.24),f.pick(.24,-.24),f.pick(-.24,.24),f.pick(.24,.24)],
  ['Below','Below','蓝图','蓝图'])
 await f.sync([ref({useAlpha:false,alphaMode:'NONE'})])
 assert.equal(f.pick(-.24,-.24),'蓝图')
 for(const flags of [{selectable:false},{hidden:true},{visible:false},{hideSelect:true},{opacity:0},
  {management:{hideSelect:true}},{management:{hidden:true}}]){
  await f.sync([ref(flags)])
  assert.equal(f.pick(.24,.24),'Below',JSON.stringify(flags))
 }
 await f.sync([ref()])
 assert.equal(f.pick(.24,.24,{ignoredNames:new Set(['蓝图'])}),'Below')
 assert.equal(f.pick(.24,.24,{enabled:false}),'Below')
 f.layer.prepare(f.camera(),{enabled:false})
 assert.equal(f.pick(.24,.24),'Below')
})

test('overlap and clipping follow painted image order without exposing planes to existing geometry picking',async t=>{
 const f=fixture(t)
 const near=translated(1,{name:'Near'}),far=translated(-1,{name:'Far'})
 await f.sync([near,far])
 assert.equal(f.pick(),'Near')
 await f.sync([{...near,depth:'BACK'},{...far,depth:'FRONT'}])
 assert.equal(f.pick(),'Far')
 await f.sync([{...near,depth:'FRONT'},{...far,depth:'FRONT'}])
 assert.equal(f.pick(),'Near','transparent FRONT overlays sort by projected plane center')
 await f.sync([translated(9.5)])
 assert.equal(f.pick(),null,'ordinary depth outside physical near plane')
 await f.sync([translated(-15)])
 assert.equal(f.pick(),null,'ordinary depth outside physical far plane')
 await f.sync([translated(-15,{depth:'FRONT'})])
 assert.equal(f.pick(),'蓝图','front depth follows rewritten shader clip Z')
 f.setCamera(camera({perspective:true}))
 await f.sync([translated(11,{depth:'FRONT'})])
 assert.equal(f.pick(),null,'perspective plane behind eye is not painted')
 assert.deepEqual(f.raycaster.intersectObjects(f.layer.group.children,false),[])
 assert.equal(cursorPlacement(f.raycaster.ray,[],f.camera(),new T.Vector3()).name,null)
})

test('unloaded, outdated or duplicate planes do not provide a bounding-box selection fallback',async t=>{
 let unlock
 const loading=new Promise(resolve=>{unlock=resolve})
 t.after(()=>unlock())
 const f=fixture(t,{loadImage:async(r,v)=>{await loading;return {object:r.name,revision:v,mime:r.mime,imageBase64:pack}}})
 f.addSolid('Cube',0)
 const reference=translated(1)
 await f.sync([reference])
 assert.equal(f.pick(),'Cube')
 await f.sync([])
 unlock();await wait()
 assert.equal(f.pick(),'Cube')
 assert.equal(f.layer.group.children.length,0)
 await f.sync([reference,reference])
 assert.equal(f.pick(),'Cube')
})

test('pixel coverage uses a 2×2 clamp-to-edge read and handles unavailable alpha safely',()=>{
 const cpu=createReferenceTextureAlphaSampler()
 const tx=textureFor([0,64,128,255])
 assert.equal(cpu(tx,0,0),0)
 assert.equal(cpu(tx,1,1),1)
 assert.equal(cpu(tx,.5,.5),(0+64+128+255)/4/255)
 tx.flipY=true
 assert.equal(cpu(tx,0,0),128/255)
 tx.dispose()
 const calls=[]
 const context={
  clearRect(...args){calls.push(['clear',...args])},
  drawImage(...args){calls.push(['draw',...args])},
  getImageData(...args){calls.push(['get',...args]);return {data:[0,0,0,17,0,0,0,27,0,0,0,37,0,0,0,47]}}
 }
 const canvas=createReferenceTextureAlphaSampler({makeCanvas:()=>({getContext:()=>context})})
 const fake=new T.Texture({width:4096,height:2048});fake.flipY=false
 assert.equal(canvas(fake,.5,.5),32/255)
 assert.deepEqual(calls,[['clear',0,0,2,2],['draw',fake.image,2047,1023,2,2,0,0,2,2],['get',0,0,2,2]])
 fake.wrapS=T.RepeatWrapping
 assert.equal(canvas(fake,.5,.5),null)
 fake.wrapS=T.ClampToEdgeWrapping
 context.drawImage=()=>{throw Error('unreadable')}
 assert.equal(canvas(fake,.5,.5),null)
 fake.dispose()
})
