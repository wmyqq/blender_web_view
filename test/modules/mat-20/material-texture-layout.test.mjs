import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {materialTextureLayout,wantsMaterialTexturePreview,moveMaterialTextureVertex} from '../../../src/modules/mat-20/material-texture-layout.mjs'

const positions=new Float32Array([-1,-1,0, 1,-1,0, 1,1,0,-1,1,0, 3,-1,0,3,1,0])
const normals=new Float32Array(Array.from({length:6},()=>[0,0,1]).flat())
const triangles=[[0,1,2,0],[0,2,3,0],[1,4,5,1],[1,5,2,1]]
const raw=triangles.flatMap(t=>t.slice(0,3))
const indices=Uint16Array.from(raw)
const uv=[[[.1,.2],[.8,.2],[.8,.9]],[[.45,.15],[.14,.55],[.05,.8]],[[.2,.1],[.95,.1],[.95,.95]],[[.2,.1],[.95,.95],[.2,.95]]]
const solid={name:'other solid',kind:'solid',color:[.12,.28,.66],opacity:1,alphaMode:'OPAQUE',
  roughness:.5,metalness:0,texture:null,reason:null}
const texture={name:'texture',kind:'texture',color:[1,1,1],opacity:1,alphaMode:'OPAQUE',roughness:.5,
  metalness:0,texture:{id:'a'.repeat(64),mime:'image/png',dimensions:[2,2],colorSpace:'SRGB',
  interpolation:'Closest',extension:'REPEAT',uvMap:'Render UV'},reason:null}
const texture2={...texture,name:"texture two",texture:{...texture.texture,id:"b".repeat(64)}}
const metadata={block:null,faceCount:2,vertexCount:6,triangles:triangles.map((t,i)=>({vertices:t.slice(0,3),face:t[3],uv:uv[i],material:i<2?0:1})),materials:[texture,texture2]}
const near=(a,b)=>assert.ok(a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-6),[a,b])

test('MAT-20 exact triangle loop UVs retain seams at shared native vertices and material groups',()=>{
  const layout=materialTextureLayout(positions,normals,indices,triangles,[0,1,2,3],metadata)
  assert.equal(layout.kind,'ready',JSON.stringify(layout))
  assert.equal(layout.positions.length,4*3*3)
  for(let tri=0;tri<4;tri++){
    for(let corner=0;corner<3;corner++){
      const out=tri*3+corner,inVertex=raw[out]
      near([...layout.positions.slice(out*3,out*3+3)],[...positions.slice(inVertex*3,inVertex*3+3)])
      near([...layout.normals.slice(out*3,out*3+3)],[0,0,1])
      near([...layout.uv.slice(out*2,out*2+2)],uv[tri][corner])
    }
  }
  near([...layout.uv.slice(0,2)],[.1,.2])
  near([...layout.uv.slice(6,8)],[.45,.15])
  assert.deepEqual(layout.groups,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:1}])
  assert.deepEqual([...indices],raw)
})

test('MAT-20 visible triangle reorder still uses exact IDs and distinct per-corner UV/slot',()=>{
  const ids=[3,1,2]
  const visible=ids.map(i=>triangles[i])
  const ordered=Uint16Array.from(visible.flatMap(t=>t.slice(0,3)))
  const layout=materialTextureLayout(positions,normals,ordered,visible,ids,metadata)
  assert.equal(layout.kind,'ready')
  ids.forEach((id,tri)=>uv[id].forEach((corner,j)=>near([...layout.uv.slice((tri*3+j)*2,(tri*3+j)*2+2)],corner)))
  assert.deepEqual(layout.groups.map(g=>({start:g.start,count:g.count,name:layout.materials[g.materialIndex].name})),[{start:0,count:3,name:"texture two"},{start:3,count:3,name:"texture"},{start:6,count:3,name:"texture two"}])
})

test('MAT-20 mismatching or stale original triangle IDs/vertices/faces cannot map texture guesses',()=>{
  for(const [source,ids,meta] of [
    [triangles,[0,1,2,9],metadata],
    [[...triangles.slice(0,3),[1,5,0,1]],[0,1,2,3],metadata],
    [[...triangles.slice(0,3),[1,5,2,0]],[0,1,2,3],metadata],
    [triangles,[0,1,2,3],{...metadata,block:'unavailable native data'}],
    [triangles,[0,1,2,3],{...metadata,triangles:metadata.triangles.map((t,i)=>i? t:{...t,uv:[[0,0],[1,0],[NaN,1]]})}],
    [triangles,[0,1,2,3],{...metadata,triangles:metadata.triangles.map((t,i)=>i? t:{...t,material:9})}],
    [triangles,[0,1,2,3],{...metadata,materials:[{...texture,texture:{...texture.texture,id:'unsafe-path'}} ,texture2]}],
  ]){
    const result=materialTextureLayout(positions,normals,indices,source,ids,meta)
    assert.equal(result.kind,'unavailable',JSON.stringify(result))
  }
})

test('MAT-20 solid fallback with missing UV has explicit material group, not wrong texture',()=>{
  const native={...metadata,materials:[texture,solid],triangles:metadata.triangles.map((row,i)=>i<2?row:{...row,uv:null})}
  const result=materialTextureLayout(positions,normals,indices,triangles,[0,1,2,3],native)
  assert.equal(result.kind,'ready')
  assert.equal(result.materials[1].kind,'solid')
  assert.equal(result.materials[1].texture,null)
  assert.deepEqual(result.groups,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:1}])
})

test('MAT-20 source render indices require exact native vertex provenance, including explicit split-corner map',()=>{
  // Valid nativeCornerSurface split at point 2: coordinate matches original,
  // normal differs, and render slot 6 is explicitly attributed to vertex 2.
  const splitPositions=Float32Array.from([...positions,...positions.slice(6,9)])
  const splitNormals=Float32Array.from([...normals,.242535625,0,.9701425])
  const split=Uint16Array.from(indices)
  split[2]=6
  const valid=materialTextureLayout(splitPositions,splitNormals,split,triangles,[0,1,2,3],metadata,new Map([[2,[6]]]))
  assert.equal(valid.kind,'ready')
  near([...valid.normals.slice(6,9)],[.242535625,0,.9701425])
  near([...valid.uv.slice(4,6)],uv[0][2])
  assert.equal(materialTextureLayout(splitPositions,splitNormals,split,triangles,[0,1,2,3],metadata).kind,'unavailable')
  assert.equal(materialTextureLayout(splitPositions,splitNormals,split,triangles,[0,1,2,3],metadata,new Map([[1,[6]]])).kind,'unavailable')
  const shuffled=Uint16Array.from(indices)
  ;[shuffled[0],shuffled[1]]=[shuffled[1],shuffled[0]]
  assert.equal(materialTextureLayout(positions,normals,shuffled,triangles,[0,1,2,3],metadata).kind,'unavailable')
  // A coincident but distinct original vertex is still not a valid index
  // replacement. Position matching alone is deliberately insufficient.
  const coincident=positions.slice()
  coincident.set(coincident.slice(3,6),0)
  assert.equal(materialTextureLayout(coincident,normals,shuffled,triangles,[0,1,2,3],metadata).kind,'unavailable')
})

test('MAT-20 display mode gate only enables Material Preview for ordinary current renderable surface',()=>{
  const normal={shading:'MATERIAL',wireframe:false,orientationOn:false,through:false,sceneView:false,previewing:false,hiddenObject:false}
  assert.equal(wantsMaterialTexturePreview(normal),true)
  for(const flag of ['wireframe','orientationOn','through','sceneView','previewing','hiddenObject'])
    assert.equal(wantsMaterialTexturePreview({...normal,[flag]:true}),false,flag)
  for(const mode of ['SOLID','WIREFRAME','RENDERED',undefined])
    assert.equal(wantsMaterialTexturePreview({...normal,shading:mode}),false,mode)
})

test('MAT-20 live visual vertex move updates all triangle corner copies without changing source UV, topology or cage',()=>{
  const source=positions.slice()
  const layout=materialTextureLayout(source,normals,indices,triangles,[0,1,2,3],metadata)
  assert.equal(layout.kind,'ready')
  const originalUV=layout.uv.slice()
  const originalPositions=layout.positions.slice()
  const attr=new T.BufferAttribute(layout.positions,3)
  moveMaterialTextureVertex(attr,layout,2,.125,2.75,-.625)
  let seen=0
  for(let i=0;i<raw.length;i++){
    const updated=[...attr.array.slice(i*3,i*3+3)]
    if(raw[i]===2){near(updated,[.125,2.75,-.625]);seen++}
    else near(updated,[...originalPositions.slice(i*3,i*3+3)])
  }
  assert.ok(seen>2,'shared native vertex must have multiple display copies')
  assert.deepEqual(source,positions)
  assert.deepEqual(layout.uv,originalUV)
  assert.deepEqual([...indices],raw)
})
