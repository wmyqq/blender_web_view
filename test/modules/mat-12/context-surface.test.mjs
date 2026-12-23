import test from 'node:test'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {cageDepthAt,pickDepthReason,visibleDepthSurfaces}
  from '../../../src/edit-pick-depth.mjs'
import {contextDepthSurfaces,mountContextSurface,wantsContextColors} from '../../../src/modules/mat-12/context-surface.mjs'

function plane(z=0){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3]); geometry.computeVertexNormals()
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x888888,side:T.DoubleSide}))
  m.matrixAutoUpdate=false;m.matrix.makeRotationZ(.3).setPosition(0,0,z)
  return m
}
const entry={surfaceSource:'ORIGINAL',faces:[[0,1,2],[0,2,3]],tri:[[0,1,2,0],[0,2,3,1]],
  materialColors:{block:null,palette:[[.04,.09,.18],[.85,.145,.06]],faceColor:[0,1]}}
const hex0=0x888888
test('colored child keeps transformed source as only object, cursor and depth target',()=>{
  const g=new T.Group(), source=plane(2), rear=plane(0)
  source.userData.name='source';rear.userData.name='rear';g.add(source)
  const untouched={index:source.geometry.index,position:source.geometry.attributes.position,normal:source.geometry.attributes.normal,
    matrix:source.matrix.clone()}
  const display=mountContextSurface(T,source,entry)
  assert.equal(display.kind,'vertex')
  display.apply(true,true)
  g.updateMatrixWorld(true);rear.updateMatrixWorld(true)
  assert.equal(source.material.visible,false)
  assert.equal(display.visual.visible,true)
  assert.ok(display.visual.matrixWorld.equals(source.matrixWorld))
  assert.deepEqual(visibleDepthSurfaces(g),[],'baseline helper would lose colored context depth')
  assert.deepEqual(contextDepthSurfaces(g),[source])
  let camera=new T.OrthographicCamera(-2,2,2,-2,.1,10)
  camera.position.set(0,0,5);camera.updateMatrixWorld()
  const caster=new T.Raycaster();caster.setFromCamera(new T.Vector2(.10,.02),camera)
  const objectHits=caster.intersectObjects([...g.children,rear],false)
  assert.equal(objectHits[0].object,source)
  assert.equal(objectHits[0].faceIndex,0)
  assert.equal(objectHits[0].point.z,2)
  assert.deepEqual(caster.intersectObject(display.visual,true),[])
  const depthAt=cageDepthAt(camera,null,100,100,contextDepthSurfaces(g))
  assert.equal(pickDepthReason({x:55,y:50,z:new T.Vector3(0,0,0).project(camera).z},{depthAt,slack:1e-6}),'occluded')
  assert.equal(pickDepthReason({x:55,y:50,z:new T.Vector3(0,0,0).project(camera).z},{depthAt,slack:1e-6,xray:true}),'xray')
  const ca=display.visual.geometry.attributes.color
  for(let tri=0;tri<2;tri++)for(let i=0;i<3;i++){
    const index=display.visual.geometry.index.getX(tri*3+i)
    const rgb=entry.materialColors.palette[tri].map(Math.fround)
    assert.deepEqual([ca.getX(index),ca.getY(index),ca.getZ(index)],rgb)
  }
  for(const [mode,value] of [['wireframe',true],['orientationOn',true],['through',true],
    ['sceneView',{}],['previewing',true]]){
    const show=wantsContextColors({materialType:'MATERIAL',[mode]:value})
    assert.equal(show,false)
    display.apply(show,mode!=='wireframe')
    assert.equal(display.visual.visible,false)
    assert.deepEqual(contextDepthSurfaces(g),mode==='wireframe'?[]:[source])
  }
  assert.equal(wantsContextColors({materialType:'MATERIAL',useSolved:true}),true)
  display.apply(true,true)
  g.visible=false;assert.deepEqual(contextDepthSurfaces(g),[])
  g.visible=true;source.visible=false;assert.deepEqual(contextDepthSurfaces(g),[])
  source.visible=true
  assert.strictEqual(source.geometry.index,untouched.index)
  assert.strictEqual(source.geometry.attributes.position,untouched.position)
  assert.strictEqual(source.geometry.attributes.normal,untouched.normal)
  assert.ok(source.matrix.equals(untouched.matrix))
  assert.equal(source.material.color.getHex(),hex0)
  let disposeCount=0
  display.visual.geometry.addEventListener('dispose',()=>disposeCount++)
  display.visual.material.addEventListener('dispose',()=>disposeCount++)
  display.dispose()
  assert.equal(disposeCount,2)
  assert.equal(source.children.length,0)
  assert.ok(source.material.visible)
})

test('evaluated gray and uniform original preserve strict source domain and no overlay draw',()=>{
  const item=plane()
  assert.equal(mountContextSurface(T,item,{...entry,surfaceSource:'EVALUATED'}),null)
  const color=mountContextSurface(T,item,{...entry,materialColors:{...entry.materialColors,faceColor:[1,1]}})
  assert.equal(color.kind,'uniform')
  assert.equal(color.visual,null)
  color.apply(true,true)
  assert.ok(item.material.visible)
  assert.deepEqual(item.material.color.toArray(),entry.materialColors.palette[1].map(Math.fround))
  color.apply(false,true)
  assert.equal(item.material.color.getHex(),hex0)
})

function tile(n){
  let p=[],i=[],tri=[],faces=[],f=0
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)p.push(x/n*2-1,y/n*2-1,0)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=x+y*(n+1),b=a+1,c=b+n+1,d=c-1
    i.push(a,b,c,a,c,d);faces.push([a,b,c,d]);tri.push([a,b,c,f],[a,c,d,f++])
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(i);g.computeVertexNormals()
  return [new T.Mesh(g,new T.MeshStandardMaterial({color:'#888',side:T.DoubleSide})),
    {surfaceSource:'ORIGINAL',faces,tri,materialColors:{block:null,
      palette:[[.04,.09,.18],[.85,.145,.06],[.67,.36,.12]],faceColor:faces.map((_,id)=>id%3)}}]
}

test('large colored mesh preserves accelerated depth path through original geometry',()=>{
  const [source,meta]=tile(18)
  const group=new T.Group();group.add(source)
  const color=mountContextSurface(T,source,meta); color.apply(true,true)
  source.position.z=2; group.updateMatrixWorld(true)
  const camera=new T.OrthographicCamera(-2,2,2,-2,.1,10);camera.position.z=5;camera.updateMatrixWorld()
  const d=cageDepthAt(camera,null,100,100,contextDepthSurfaces(group))
  assert.equal(contextDepthSurfaces(group)[0],source)
  assert.ok(Number.isFinite(d(53,47)))
  assert.ok(Math.abs(d(53,47)-new T.Vector3(0,0,2).project(camera).z)<1e-7)
  color.dispose()
})

test('CPU-only grid layout microbench; excludes GPU, canvas and snapshots',()=>{
  const tiles=Array.from({length:24},(_,i)=>tile(13+i%2)), ms=[]
  let retained=0
  for(let iter=0;iter<85;iter++){
    const t0=performance.now()
    const results=tiles.map(([m,data])=>mountContextSurface(T,m,data))
    if(iter>=5)ms.push(performance.now()-t0)
    if(iter===0){for(const r of results){
      const g=r.visual.geometry
      retained+=g.index.array.byteLength+Object.values(g.attributes).reduce((a,x)=>a+x.array.byteLength,0)
    }}
    for(const r of results)r.dispose()
  }
  const faces=tiles.reduce((a,[,t])=>a+t.faces.length,0)
  const tris=tiles.reduce((a,[,t])=>a+t.tri.length,0)
  ms.sort((a,b)=>a-b)
  console.log('MAT12_THREE_CONTEXT_LAYOUT_MS',{tiles:tiles.length,faces,tris,retainedBufferBytes:retained,
    median:+ms[Math.floor(ms.length/2)].toFixed(3),p95:+ms[Math.ceil(ms.length*.95)-1].toFixed(3)})
})

test('evaluated colors require matching domain stamp; no same-count original fallback',()=>{
  const source=plane()
  const reversed={...entry, surfaceSource:'EVALUATED',tri:[entry.tri[1],entry.tri[0]]}
  source.geometry.setIndex([0,2,3,0,1,2])
  assert.equal(mountContextSurface(T,source,reversed),null)
  const data={...entry.materialColors,surfaceSource:'EVALUATED',faceColor:[1,0]}
  const surface=mountContextSurface(T,source,{...reversed,materialColors:data})
  assert.equal(surface.kind,'vertex')
  surface.apply(true,true)
  const index=surface.visual.geometry.index.getX(0)
  const rgb=surface.visual.geometry.attributes.color
  assert.deepEqual([rgb.getX(index),rgb.getY(index),rgb.getZ(index)],
    entry.materialColors.palette[0].map(Math.fround))
  assert.equal(mountContextSurface(T,source,{...entry,materialColors:data}),null)
  assert.equal(source.geometry.index.getX(1),2)
  surface.dispose()
})
