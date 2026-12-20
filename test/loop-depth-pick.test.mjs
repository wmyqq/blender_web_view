import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {DoubleSide, InterleavedBuffer, InterleavedBufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Vector3} from 'three'
import {nearestLoopSurface} from '../src/loop-depth-pick.mjs'

test('Loop depth BVH matches stock mesh rays, including rotated scaled layers, clipping, edit buffer versions and misses',()=>{
  const g=new PlaneGeometry(10,10,35,25)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++)a.setZ(i,.3*Math.sin(a.getX(i)*2)*Math.cos(a.getY(i)))
  a.needsUpdate=true
  const m=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
  m.position.set(2,-3,5);m.scale.set(-1.4,.7,2.2);m.rotation.set(.27,-.19,.17);m.updateMatrixWorld(true)
  function compare(x,y,sign,near=0,far=Infinity){
    const o=new Vector3(x,y,sign*18).applyMatrix4(m.matrixWorld)
    const d=new Vector3(.1,-.13,-sign).transformDirection(m.matrixWorld)
    const ray=new Raycaster(o,d,near,far)
    const ref=ray.intersectObject(m,false)[0]?.point??null
    const actual=nearestLoopSurface(ray,m)
    assert.equal(Boolean(actual),Boolean(ref))
    if(ref)assert.ok(ref.distanceTo(actual)<1e-11)
    return actual
  }
  for(let i=0;i<180;i++)compare((i*79%131-65)/8,(i*53%97-48)/8,i%2?1:-1)
  assert.ok(compare(0,0,1));assert.equal(compare(0,0,1,0,2),null)
  const before=compare(0,0,1)
  for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+.12)
  a.needsUpdate=true;g.computeBoundingSphere()
  assert.ok(compare(0,0,1).distanceTo(before)>.2)
  // A replacement edit mask removes the middle strip from the depth surface.
  g.setIndex(Array.from(g.index.array).filter((_,i)=>{
    const k=i-i%3
    return [0,1,2].every(j=>Math.abs(a.getX(g.index.array[k+j])-1.8)>.7)
  }))
  assert.equal(compare(0,0,1),null)
})

test('Median depth index preserves nearest hits for reversed triangles and interleaved positions',()=>{
  const g=new PlaneGeometry(20,20,33,27)
  const src=g.attributes.position, packed=new Float32Array(src.count*5)
  for(let i=0;i<src.count;i++)packed.set([42,src.getX(i),src.getY(i),.25*Math.sin(i),42],i*5)
  const original=Array.from(g.index.array), inverted=[]
  for(let i=original.length-3;i>=0;i-=3)inverted.push(...original.slice(i,i+3))
  const mesh=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
  mesh.updateMatrixWorld()
  for (const indices of [original,inverted]){
    g.setIndex(indices)
    const baseline=new Float32Array(src.array)
    for(let i=0;i<src.count;i++)src.setXYZ(i,packed[i*5+1],packed[i*5+2],packed[i*5+3])
    for(const attribute of [src,new InterleavedBufferAttribute(new InterleavedBuffer(packed,5),3,1)]){
      g.setAttribute('position',attribute)
      g.computeBoundingSphere()
      for(let i=0;i<160;i++){
        const ray=new Raycaster(new Vector3((29*i%233)/10-11,(43*i%191)/9-10,i%2?-10:10),new Vector3(0,0,i%2?1:-1))
        const expected=ray.intersectObject(mesh,false)[0]?.point??null
        const actual=nearestLoopSurface(ray,mesh)
        assert.equal(Boolean(actual),Boolean(expected))
        if(expected)assert.ok(expected.distanceTo(actual)<1e-10)
      }
    }
    src.array.set(baseline)
  }
})
