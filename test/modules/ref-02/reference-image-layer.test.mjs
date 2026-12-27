import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createReferenceImageLayer,normalizeReferencePlane,referencePlaneExtents,referencePlaneMatrix,referencePlaneVisible} from '../../../src/modules/ref-02/reference-image-layer.mjs'

const axes={
 FRONT:[[1,0,0],[0,0,1],[0,-1,0]],BACK:[[-1,0,0],[0,0,1],[0,1,0]],
 RIGHT:[[0,1,0],[0,0,1],[1,0,0]],LEFT:[[0,-1,0],[0,0,1],[-1,0,0]],
 TOP:[[1,0,0],[0,1,0],[0,0,1]],BOTTOM:[[1,0,0],[0,-1,0],[0,0,-1]],
}
const blender=[0,0,0]
const matrix=(basis,loc=blender)=>[...Array.from({length:3},(_,i)=>[basis[0][i],basis[1][i],basis[2][i],loc[i]]),[0,0,0,1]]
const world=([x,y,z])=>new T.Vector3(x,z,-y)
function make(override={}){
 return {name:'蓝图',imageName:'packed',packed:true,format:'PNG',mime:'image/png',dimensions:[4,2],
  displaySize:4,displayAspect:[1,1],offset:[-.5,-.5],matrixWorld:matrix(axes.FRONT),tint:[1,1,1],
  opacity:1,alphaMode:'STRAIGHT',useAlpha:true,depth:'DEFAULT',side:'FRONT',inFront:false,visible:true,
  showPerspective:true,showOrthographic:true,onlyAxisAligned:false,...override}
}
function view(orientation,perspective=false){
 const c=perspective?new T.PerspectiveCamera(45,1,.01,20):new T.OrthographicCamera(-5,5,5,-5,.01,20)
 const [_,up,normal]=axes[orientation]
 c.position.copy(world(normal).multiplyScalar(8));c.up.copy(world(up));c.lookAt(0,0,0);c.updateMatrixWorld(true)
 return c
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`)

test('native aspect and bottom-left offset preserve signed axes and orientation in all six views',()=>{
 for(const [side,basis] of Object.entries(axes)){
  const reference=normalizeReferencePlane(make({matrixWorld:matrix(basis),displayAspect:[.5,2],offset:[-.25,-.75]}))
  assert.deepEqual(referencePlaneExtents(reference),{width:2,height:4,centerX:.5,centerY:-1})
  const camera=view(side), transform=referencePlaneMatrix(reference)
  const lowerLeft=new T.Vector3(-.5,-.5,0).applyMatrix4(transform).project(camera)
  const upperRight=new T.Vector3(.5,.5,0).applyMatrix4(transform).project(camera)
  near(lowerLeft.x,-.1);near(lowerLeft.y,-.6);near(upperRight.x,.3);near(upperRight.y,.2)
  assert.equal(referencePlaneVisible(reference,camera),true,side)
 }
 const normalized=normalizeReferencePlane(make({matrixWorld:matrix(axes.RIGHT,[2,-1,.75])}))
 const projectedZero=new T.Vector3().applyMatrix4(referencePlaneMatrix(normalized))
 assert.ok(projectedZero.distanceTo(world([2,-1,.75]))<1e-12)
})

test('native orthographic/perspective gates, signed local Z facing and alignment threshold',()=>{
 assert.equal(referencePlaneVisible(make(),view('FRONT')),true)
 assert.equal(referencePlaneVisible(make(),view('BACK')),false)
 assert.equal(referencePlaneVisible(make({side:'BACK'}),view('BACK')),true)
 assert.equal(referencePlaneVisible(make(),view('RIGHT')),false)
 assert.equal(referencePlaneVisible(make({showPerspective:false}),view('FRONT',true)),false)
 assert.equal(referencePlaneVisible(make({showOrthographic:false}),view('FRONT')),false)
 const c=view('FRONT',true)
 // Axis-only matches the camera +Z column, not off-center object eye ray.
 const displaced=make({onlyAxisAligned:true,matrixWorld:matrix(axes.FRONT,[4,0,0])})
 assert.equal(referencePlaneVisible(displaced,c),true)
 c.rotateY(.001)
 assert.equal(referencePlaneVisible(displaced,c),true)
 c.rotateY(.02)
 assert.equal(referencePlaneVisible(displaced,c),false)
 const flipped=matrix([axes.FRONT[0],axes.FRONT[1],[0,2,0]])
 assert.equal(referencePlaneVisible(make({matrixWorld:flipped}),view('FRONT')),false)
 assert.equal(referencePlaneVisible(make({matrixWorld:flipped}),view('BACK')),true)
 assert.equal(referencePlaneVisible(make({opacity:0,useAlpha:true}),view('FRONT')),false)
 assert.equal(referencePlaneVisible(make({opacity:0,useAlpha:false}),view('FRONT')),true)
})

test('untrusted metadata never yields a plane from external, nonaffine, oversized or malformed state',()=>{
 for(const patch of [{packed:false},{visible:'yes'},{inFront:1},{mime:'image/svg+xml'},{alphaMode:'INVALID'},
  {dimensions:[8192,8192]},{dimensions:[0,1]},{matrixWorld:[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,.2,1]]},
  {displayAspect:[0,1]},{opacity:2},{offset:[0,Infinity]},{tint:[1,1,NaN]},
  {displaySize:1e30,matrixWorld:[[1e30,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]}]){
  assert.equal(normalizeReferencePlane(make(patch)),null,JSON.stringify(patch))
 }
})

const wait=()=>new Promise(r=>setImmediate(r))
const gate=()=>{let open;return {promise:new Promise(r=>{open=r}),get open(){return open}}}
const reply=(reference,revision,overrides={})=>({object:reference.name,revision,mime:reference.mime,
 imageBase64:'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGNYxSwwgcngzH8AC80DS3ePjggAAAAASUVORK5CYII=',...overrides})

test('scope fences discard late fetch or decoder completions and dispose exactly once',async()=>{
 const scene=new T.Scene(),requests=[],decodes=[],releases=[]
 const layer=createReferenceImageLayer({scene,
  loadImage(reference,revision,signal){const source=gate();requests.push({reference,revision,signal,source});return source.promise},
  decodeTexture(){const decoded=gate();decodes.push(decoded);return decoded.promise}
 })
 assert.equal(scene.children[0],layer.group)
 const first=make()
 const sync=(revision,document='a',entry=first)=>layer.sync([entry],{revision,document})
 sync(10);sync(11);assert.equal(requests[0].signal.aborted,true)
 requests[0].source.open(reply(first,10));await wait();assert.equal(decodes.length,0)
 requests[1].source.open(reply(first,11));await wait();assert.equal(decodes.length,1)
 sync(11,'b');assert.equal(requests[1].signal.aborted,true)
 decodes[0].open({texture:new T.Texture(),release(){releases.push('stale')}})
 await wait();assert.deepEqual(releases,['stale'])
 assert.equal(layer.group.children.length,0)
 requests[2].source.open(reply(first,11));await wait()
 decodes[1].open({texture:new T.Texture(),release(){releases.push('current')}});await wait()
 const mesh=layer.group.children.find(x=>x.isMesh),frame=layer.group.children.find(x=>x.isLineLoop)
 assert.ok(mesh&&frame)
 layer.prepare(view('FRONT'),{selected:[first.name],active:first.name})
 assert.equal(mesh.visible,true);assert.equal(frame.visible,true)
 layer.prepare(view('BACK'),{selected:[first.name]})
 assert.equal(mesh.visible,false);assert.equal(frame.visible,true)
 layer.prepare(view('FRONT'),{enabled:false})
 assert.equal(layer.group.visible,false)
 layer.prepare(view('FRONT'))
 assert.equal(layer.group.visible,true);assert.equal(frame.visible,false)
 assert.deepEqual(mesh.raycast(),undefined)
 sync(11,'b',{...first,depth:'BACK',inFront:true,opacity:0})
 assert.equal(requests.length,3)
 assert.equal(mesh.material.depthTest,false)
 assert.equal(mesh.material.depthWrite,false)
 layer.prepare(view('FRONT'));assert.equal(mesh.visible,false)
 layer.dispose();layer.dispose()
 assert.deepEqual(releases,['stale','current']);assert.equal(scene.children.length,0)
})

test('invalid replies, duplicate/hidden objects and absent revision make no image requests or decode fallback',async()=>{
 const scene=new T.Scene(),calls=[]
 const layer=createReferenceImageLayer({scene,loadImage(r,n){calls.push(r.name);return reply(r,n,{object:'other'})},
  decodeTexture(){assert.fail('must not decode stale/cross-object transport')}})
 const a=make()
 layer.sync([a]);layer.sync([a,a],{revision:3,document:0});layer.sync([{...a,visible:false}],{revision:4,document:0})
 assert.deepEqual(calls,[])
 layer.sync([a],{revision:5,document:0});await wait()
 assert.deepEqual(calls,[a.name]);assert.equal(layer.group.children.length,0)
 layer.dispose()
})
