import assert from 'node:assert/strict'
import {test} from 'node:test'
import {solidMaterialLayout,moveSolidColorVertex,wantsSolidMaterialPreview} from '../../../src/modules/mat-05/solid-material-layout.mjs'
import {createSolidMaterialSurface} from '../../../src/modules/mat-05/solid-material-surface.mjs'
import {nativeCornerSurface,moveCornerVertex} from '../../../src/native-corner-normals.mjs'
import {nearestLoopSurface} from '../../../src/loop-depth-pick.mjs'
import {cageDepthAt,visibleDepthSurfaces} from '../../../src/edit-pick-depth.mjs'
import {visibleObjectHit,cursorPlacement} from '../../../src/object-pick.js'
import * as T from 'three'

const rgb=[[.15,.32,.7],[.71,.25,.02],[.8,.8,.8]]
const fallback=[.21,.21,.21]
const material=(faceColor,palette=rgb)=>({faceColor,palette,block:null})
const vec=(a,i)=>Array.from(a.slice(i*3,i*3+3))
const close=(a,b)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-6),[a,b])
function built(native, list, faceCount, colors){
  return solidMaterialLayout(Float32Array.from(native.positions),Float32Array.from(native.normals),
    Uint16Array.from(native.indices),list,faceCount,colors,fallback)
}
function renderMesh(s, flatShading=false){
  const geometry=new T.BufferGeometry()
   .setAttribute('position',new T.Float32BufferAttribute(s.positions,3))
   .setAttribute('normal',new T.Float32BufferAttribute(s.normals,3))
  geometry.setIndex(Array.from(s.indices))
  if(s.copies)geometry.userData.cornerVertexCopies=s.copies
  return new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xa1a1a1,side:T.DoubleSide,flatShading}))
}
const verts=[[0,0,0],[2,0,0],[2,2,0],[0,2,0],[4,2,0],[4,0,0]]
const tris=[[0,1,2,5],[0,2,3,1],[1,5,4,4],[1,4,2,4]]
const up=[0,0,1],nu=[.242535625,0,.9701425]
const normals=[Array(3).fill(up),Array(3).fill(nu),Array(3).fill(up),Array(3).fill(up)]
const seen=[3,0,2] // no original face 1 here; 4 -> 5 -> 4 is deliberate

test('native corner-normal split, exact triangle order/face winding, hidden skip and per-corner colors',()=>{
  const native=nativeCornerSurface(verts,tris,normals,seen)
  const faces=[0,2,0,0,1,0], local=seen.map(i=>tris[i])
  const layout=built(native,local,6,material(faces))
  assert.equal(layout.kind,'vertex')
  for(let i=0;i<layout.index.length;i++){
    const old=native.indices[i],target=layout.index[i]
    close(vec(layout.positions,target),vec(native.positions,old))
    close(vec(layout.normals,target),vec(native.normals,old))
    close(vec(layout.colors,target),rgb[faces[local[Math.floor(i/3)][3]]])
  }
  // One exact color split for original render vertex 1, and enough reuse for
  // triangles with face 4 (the n-gon-equivalent mapping).
  assert.equal(layout.starts[2]-layout.starts[1],2)
  assert.equal(layout.index[0],layout.index[6])
  // With both native split normals present, color split never averages them.
  const all=nativeCornerSurface(verts,tris,normals,[0,1,2,3])
  assert.ok(all.copies.get(0).length>0)
  const al=built(all,tris,6,material(faces))
  close(vec(al.normals,al.index[0]),vec(all.normals,all.indices[0]))
  close(vec(al.normals,al.index[3]),vec(all.normals,all.indices[3]))
  assert.notDeepEqual(vec(al.normals,al.index[0]),vec(al.normals,al.index[3]))
})

test('uniform and explicit fallback do not allocate visual geometry; bad IDs or payload need no guessed surface',()=>{
  const s=nativeCornerSurface(verts,tris,normals,seen), local=seen.map(i=>tris[i])
  const colored=built(s,local,6,material(Array(6).fill(0)))
  assert.equal(colored.kind,'uniform');close(colored.rgb,rgb[0])
  // Same visual RGB can be represented by two native palette entries; this
  // is only visual coalescing, not a change to source material slot identity.
  const duplicate=built(s,local,6,material([0,0,0,0,1,0],[rgb[0],rgb[0]]))
  assert.equal(duplicate.kind,'uniform');close(duplicate.rgb,rgb[0])
  const base=built(s,local,6,material(Array(6).fill(-1)))
  assert.equal(base.kind,'uniform');close(base.rgb,fallback)
  const hdr=built(s,local,6,material(Array(6).fill(0),[[2,-.1,.4]]))
  close(hdr.rgb,[1,0,.4])
  for(const invalid of [
    undefined, {...material([0,0,0,0,0,0]),block:'评估表面未读取'},
    material([0]), material([0,0,0,0,0,-2]), material([0,0,0,0,0,3]),
    material(Array(6).fill(0),[[0,Infinity,0]]),
    material(Array(6).fill(0),[[0,,0]]),
    material(Array(6).fill(0),Array(1)),
    material(Array(6).fill(0),Array(130).fill(rgb[0])),
  ]) assert.equal(built(s,local,6,invalid).kind,'unavailable')
  assert.match(built(s,local,6,{block:'评估表面未读取'}).reason,/评估/)
  assert.equal(built(s,[...local.slice(0,2),[1,2,3,6]],6,material(Array(6).fill(0))).kind,'unavailable')
  assert.equal(built({...s,indices:s.indices.map((n,i)=>i? n:999)},local,6,material(Array(6).fill(0))).kind,'unavailable')
  const unindexed=solidMaterialLayout(new Float32Array(9),new Float32Array(9),null,[[0,1,2,0]],1,material([0]),fallback)
  assert.equal(unindexed.kind,'unavailable','only indexed source surfaces, not the existing non-indexed overlays')
})

test('all material splits of a moved raw vertex follow existing native normal copies, including multiple moves',()=>{
  const s=nativeCornerSurface(verts,tris,normals,[0,1,2,3])
  const l=built(s,tris,6,material([0,2,0,0,1,0]))
  assert.ok(s.copies.get(0).length)
  const original=new T.Float32BufferAttribute(s.positions,3), visual=new T.BufferAttribute(l.positions,3)
  for(const [id,p] of [[0,[3,6,9]],[1,[5,-.25,4]],[0,[7,.125,1]]]){
    moveCornerVertex(original,s.copies,id,...p);moveSolidColorVertex(visual,l,s.copies,id,...p)
    for(let i=0;i<s.indices.length;i++)close(vec(visual.array,l.index[i]),vec(original.array,s.indices[i]))
  }
})

function grid(w,h){
  const positions=[],normals=[],ind=[],tri=[]
  for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
    positions.push(x,y,0);normals.push(0,0,1)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=y*(w+1)+x,b=a+1,d=a+w+1,c=d+1,f=y*w+x
    ind.push(a,b,c,a,c,d);tri.push([a,b,c,f],[a,c,d,f])
  }
  return {positions,normals,indices:ind,tri}
}
test('bounded dense lookup and sparse fallback give the same slot/index/color buffers exactly',()=>{
  const g=grid(55,166),nf=55*166
  const triColors=Array.from({length:nf},(_,i)=>i%2)
  const p=Float32Array.from(g.positions),n=Float32Array.from(g.normals),idx=Uint32Array.from(g.indices)
  const sparse=[rgb[0],rgb[1],...Array.from({length:125},(_,i)=>[(i+1)/128,.57,.61])]
  assert.ok((p.length/3)*(sparse.length+1)>1_048_576)
  const densePlan=solidMaterialLayout(p,n,idx,g.tri,nf,material(triColors,rgb.slice(0,2)),fallback)
  const sparsePlan=solidMaterialLayout(p,n,idx,g.tri,nf,material(triColors,sparse),fallback)
  assert.equal(densePlan.kind,'vertex')
  assert.deepEqual(sparsePlan,densePlan)
})

test('explicit display-only Three Mesh: object raycast, original face index, cursor, occlusion and accelerated loop depth are unchanged',()=>{
  const g=grid(18,17),colors=material(Array.from({length:18*17},(_,i)=>i%2))
  const base=renderMesh(g),geo=base.geometry,tag=base.userData
  base.userData.name='source cage'
  const scene=new T.Group()
  scene.add(base);scene.updateMatrixWorld(true)
  const canvasCamera=new T.OrthographicCamera(-9,9,9,-9,.01,100)
  canvasCamera.position.set(9,8,10);canvasCamera.lookAt(9,8,0);canvasCamera.updateMatrixWorld(true)
  const ray=new T.Raycaster()
  ray.set(new T.Vector3(3.64,4.32,10),new T.Vector3(0,0,-1))
  const original=ray.intersectObject(base,false)[0]
  assert.ok(original&&geo.index.count>=512*3)
  const depthBefore=nearestLoopSurface(ray,base)
  assert.ok(depthBefore)
  const depthAtBefore=cageDepthAt(canvasCamera,base,1280,720)(640,360)
  // This is the same reason the original cage is explicitly passed to
  // cageDepthAt rather than searched in surroundings.
  assert.deepEqual(visibleDepthSurfaces(scene),[base])
  const color=createSolidMaterialSurface(T,base,g.tri,18*17,colors)
  assert.equal(color.kind,'vertex')
  scene.add(color.visual);scene.updateMatrixWorld(true)
  color.apply(true,true)
  assert.equal(base.material.visible,false)
  assert.equal(base.visible,true,'object visibility is not the color toggle')
  assert.equal(color.visual.visible,true)
  assert.equal(base.geometry,geo)
  assert.equal(base.userData,tag)
  assert.equal(ray.intersectObject(color.visual,false).length,0)
  const after=ray.intersectObject(base,false)[0]
  assert.equal(after.faceIndex,original.faceIndex)
  assert.equal(g.tri[after.faceIndex][3],g.tri[original.faceIndex][3])
  assert.deepEqual(after.point.toArray(),original.point.toArray())
  assert.equal(visibleObjectHit(ray.intersectObjects([base,color.visual]),canvasCamera),'source cage')
  assert.equal(cursorPlacement(ray.ray,ray.intersectObjects([base,color.visual]),canvasCamera).name,'source cage')
  assert.deepEqual(nearestLoopSurface(ray,base).toArray(),depthBefore.toArray())
  assert.equal(cageDepthAt(canvasCamera,base,1280,720)(640,360),depthAtBefore)
  // The proposed overlay is a child of meshGroup only, not surroundings.
  // Original context occluders must never be replaced by colored display meshes.
  assert.deepEqual(visibleDepthSurfaces(new T.Group()),[])
  color.apply(false,true)
  assert.equal(color.visual.visible,false);assert.equal(base.material.visible,true)
  color.apply(true,false)
  assert.equal(color.visual.visible,false);assert.equal(base.material.visible,false)
})

test('numeric fallback already-computed normals, gizmo/Grab flatShading and restoration stay original when RGB changes',()=>{
  const s=nativeCornerSurface(verts,tris,normals,[0,1,2,3])
  const c=material([0,2,0,0,1,0])
  const native=renderMesh(s), overlay=createSolidMaterialSurface(T,native,tris,6,c)
  const attr=native.geometry.getAttribute('position')
  const cp=native.geometry.userData.cornerVertexCopies
  const visual=overlay.visual.geometry.getAttribute('position'), initial=visual.version
  moveCornerVertex(attr,cp,0,0,3,6);overlay.move(0,0,3,6)
  native.material.flatShading=true
  overlay.positionsChanged()
  assert.equal(overlay.visual.material.flatShading,true)
  assert.equal(visual.version,initial+1)
  for(let i=0;i<s.indices.length;i++)close(vec(visual.array,overlay.visual.geometry.index.array[i]),vec(attr.array,s.indices[i]))

  // Existing linearPreview makes an ordinary indexed geometry without the
  // native corner-normal map, after which computeVertexNormals runs.
  const linear=renderMesh({positions:verts.flatMap(([x,y,z],i)=>[x,z+(i===0?.25:0),-y]),
    indices:tris.flatMap(t=>t.slice(0,3)),normals:verts.flatMap(()=>up)},true)
  linear.geometry.computeVertexNormals()
  const flat=createSolidMaterialSurface(T,linear,tris,6,c)
  assert.equal(flat.kind,'vertex')
  assert.equal(flat.visual.material.flatShading,true)
  for(let i=0;i<linear.geometry.index.count;i++)close(
    vec(flat.visual.geometry.getAttribute('normal').array,flat.visual.geometry.index.array[i]),
    vec(linear.geometry.getAttribute('normal').array,linear.geometry.index.array[i]))
})

test('uniform mode restores original gray; priority disables color under orientation, wireframe, X-ray and unsupported surfaces',()=>{
  const s=nativeCornerSurface(verts,tris,normals,[0,1,2,3]), base=renderMesh(s)
  const original=base.material.color.toArray()
  const color=createSolidMaterialSurface(T,base,tris,6,material(Array(6).fill(0)))
  assert.equal(color.kind,'uniform');assert.equal(color.visual,null)
  color.apply(true,true);close(base.material.color.toArray(),rgb[0])
  color.apply(false,true);assert.deepEqual(base.material.color.toArray(),original)
  const picked={materialType:'MATERIAL'}
  assert.ok(wantsSolidMaterialPreview(picked))
  for(const reason of ['wireframe','orientationOn','through','sceneView','previewing','useSolved','hiddenObject'])
    assert.equal(wantsSolidMaterialPreview({...picked,[reason]:true}),false,reason)
  assert.equal(wantsSolidMaterialPreview({materialType:'SINGLE'}),false)
})
