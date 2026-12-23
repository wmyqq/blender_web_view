import {test} from 'node:test'
import assert from 'node:assert/strict'
import {knifeAnchorAt,knifeEdgeFactor} from '../../../src/modules/mesh-21/knife-projection.mjs'
import {traceKnifePath,knifePathAt} from '../../../src/modules/mesh-22/knife-path.mjs'

import {grid,meshFrom,fixture,vert,edge,ends} from './knife-path-fixture.mjs'

const checked=(view,a,b)=>{
  const out=traceKnifePath(view,a,b);assert.equal(out.reason,null,out.reason);return out.result
}
const almost=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,a+' ≠ '+b)
test('actual Three top viewport: two pointer edge snaps span a true coplanar source strip; payload needs only terminals',()=>{
  const m=grid(3),{view,pixels}=fixture(m)
  const out=knifePathAt(view,pixels([.003,.31,0]),pixels([2.997,.49,0]))
  assert.equal(out.reason,null,out.reason)
  const {faces,points,crossings,pieces}=out.result
  assert.deepEqual(faces,[0,1,2])
  assert.equal(points.length,2);assert.equal(crossings.length,2);assert.equal(pieces.length,3)
  for(const [i,c] of crossings.entries()){
    assert.deepEqual([c.fromFace,c.toFace],[i,i+1])
    assert.ok(m.edges[c.point.e].includes(c.point.from))
    almost(c.local[0],i+1);almost(c.local[1],.31+.18*(i+1)/3)
    assert.equal(pieces[i].to,pieces[i+1].from) // Same geometry on both sides.
  }
  assert.deepEqual(Object.keys({faces,points}),['faces','points'])
})
test('actual Three perspective and nonuniform model transform preserve one screen line and exact local edge t',()=>{
  const m=grid(3),{view,clip,pixels}=fixture(m,{perspective:true,transform:true})
  const [a,b]=ends(m,.22,.68),out=checked(view,a,b)
  const one=pixels([0,.22,0]),two=pixels([3,.68,0])
  for(const [i,c] of out.crossings.entries()){
    const expected=.22+(.68-.22)*(i+1)/3
    almost(c.point.t,expected)
    const p=pixels(c.local)
    const signed=(p[0]-one[0])*(two[1]-one[1])-(p[1]-one[1])*(two[0]-one[0])
    almost(signed,0,1e-8)
    const [a,b]=m.edges[c.point.e],p0=pixels(m.vertices[a]),p1=pixels(m.vertices[b])
    const scr=Math.hypot(p[0]-p0[0],p[1]-p0[1])/Math.hypot(p1[0]-p0[0],p1[1]-p0[1])
    assert.ok(Math.abs(scr-c.point.t)>1e-4,'perspective screen u must not be sent as native t')
    almost(knifeEdgeFactor(scr,clip(m.vertices[a])[3],clip(m.vertices[b])[3]),c.point.t)
  }
  assert.ok(out.crossings[0].screenProgress<out.crossings[1].screenProgress)
})
test('reverse direction keeps the same canonical crossings in reverse order; outer terminal vertices are allowed',()=>{
  const m=grid(3),{view}=fixture(m)
  const a=vert(m,0,0,0),b=vert(m,2,3,1)
  const forward=checked(view,a,b),back=checked(view,b,a)
  assert.deepEqual(back.faces,[2,1,0])
  assert.deepEqual(back.points,[b.wire,a.wire])
  for(const [i,x] of forward.crossings.entries()){
    const y=back.crossings.at(-i-1)
    assert.equal(y.point.e,x.point.e);assert.equal(y.point.from,x.point.from)
    almost(y.point.t,x.point.t);almost(y.progress+x.progress,1)
  }
})
test('reject shared-vertex crossing, along-edge cut, near-end crossing, folds and repeated adjacency',()=>{
  const m=grid(2,2),{view}=fixture(m)
  const a=edge(m,0,m.id(0,0),m.id(0,1),.5),b=edge(m,3,m.id(2,1),m.id(2,2),.5)
  assert.match(traceKnifePath(view,a,b).reason,/顶点/u)
  const strip=grid(2),along=fixture(strip).view
  assert.match(traceKnifePath(along,vert(strip,0,0,0),vert(strip,1,2,0)).reason,/重合/u)
  // Outer endpoints are vertices, but the shared cut is almost a vertex:
  // a mixed near-end edge point is allowed as a terminal only past 1.5%.
  const big=grid(2,1,(x,y)=>[x,x===1?y*40:y,0])
  const near=fixture(big,{ny:40}).view
  const [c,d]=ends(big,.27,.39)
  assert.match(traceKnifePath(near,c,d).reason,/靠近/u)
  const folded=grid(2,1,(x,y)=>[x,y,x===2?.2:0])
  assert.match(traceKnifePath(fixture(folded).view,...ends(folded)).reason,/同一个原始平面/u)
  // Same geometric side, but no shared raw identity.
  const gap=meshFrom([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[1,0,0],[2,0,0],[2,1,0],[1,1,0]],
    [[0,1,2,3],[4,5,6,7]])
  assert.match(traceKnifePath(fixture(gap).view,edge(gap,0,0,3,.3),edge(gap,1,5,6,.7)).reason,/开放|共享边/u)
})
test('whole chord tests intermediate occlusion and equal-depth cover, although both anchors remain visible',()=>{
  const m=grid(3),from=[.003,.48,0],to=[2.997,.48,0]
  const thin=z=>[[[1.4,.476,z],[1.47,.476,z],[1.47,.484,z]],
    [[1.4,.476,z],[1.47,.484,z],[1.4,.484,z]]]
  for(const [z,blocked] of [[.2,true],[-.2,false],[0,true]]){
    const {view,pixels}=fixture(m,{context:thin(z)})
    const p=pixels(from),q=pixels(to)
    assert.equal(knifeAnchorAt(view,p).reason,null)
    assert.equal(knifeAnchorAt(view,q).reason,null)
    const out=knifePathAt(view,p,q)
    if(blocked)assert.match(out.reason,/遮挡|深度/u)
    else assert.equal(out.reason,null,out.reason)
  }
})
test('simultaneous unique shared edge, cap of eight; hidden path is rejected even when both terminals are visible',()=>{
  const eight=grid(8),nine=grid(9)
  assert.equal(checked(fixture(eight).view,...ends(eight)).faces.length,8)
  assert.match(traceKnifePath(fixture(nine).view,...ends(nine)).reason,/超过 8/u)
  const hidden=grid(3);hidden.hidden.f=[1]
  assert.match(traceKnifePath(fixture(hidden).view,...ends(hidden)).reason,/隐藏/u)
  const m=grid(2),extra=m.vertices.length
  m.vertices.push([2,0.15,0],[2,.85,0])
  m.faces.push([m.id(1,0),extra,extra+1,m.id(1,1)])
  Object.assign(m,meshFrom(m.vertices,m.faces))
  assert.match(traceKnifePath(fixture(m).view,...ends(m)).reason,/非流形|唯一/u)
})

test('terminal external edge may have one untouched neighbor, but not a hidden third-party owner',()=>{
  const whole=grid(4),a=edge(whole,1,whole.id(1,0),whole.id(1,1),.35)
  const b=edge(whole,2,whole.id(3,0),whole.id(3,1),.42)
  assert.deepEqual(checked(fixture(whole).view,a,b).faces,[1,2])
  whole.hidden.f=[0]
  assert.match(traceKnifePath(fixture(whole).view,a,b).reason,/外边界锚点相邻面隐藏/u)
  assert.match(traceKnifePath(null,a,b).reason,/尚未取得/u)
})
test('outside proof includes exact shared joints, clipped foreground, unrelated coplanar overlap and opaque upper budget',()=>{
  const m=grid(3),[a,b]=ends(m,.45,.45)
  const joint=z=>[[[.999,.445,z],[1.001,.445,z],[1.001,.454,z]],
    [[.999,.445,z],[1.001,.454,z],[.999,.454,z]]]
  assert.match(traceKnifePath(fixture(m,{context:joint(.18)}).view,a,b).reason,/遮挡/u)
  assert.equal(traceKnifePath(fixture(m,{context:joint(-.18)}).view,a,b).reason,null)
  const clipped=z=>[[[-5,.446,z],[9,.446,z],[9,.455,z]],[[-5,.446,z],[9,.455,z],[-5,.455,z]]]
  assert.match(traceKnifePath(fixture(m,{context:clipped(.18)}).view,a,b).reason,/遮挡/u)
  assert.equal(traceKnifePath(fixture(m,{context:clipped(-.18)}).view,a,b).reason,null)
  const n=m.vertices.length
  m.vertices.push([1.2,.38,0],[1.6,.38,0],[1.6,.6,0],[1.2,.6,0])
  m.faces.push([n,n+1,n+2,n+3])
  Object.assign(m,meshFrom(m.vertices,m.faces))
  assert.match(traceKnifePath(fixture(m).view,...ends(m,.45,.45)).reason,/深度|遮挡/u)
})
test('real Three convex pentagon→quad uses actual face loops, and >8192 projected triangles fail closed',()=>{
  const m=meshFrom([[0,.5,0],[1,0,0],[2,0,0],[2,1,0],[1,1,0],[3,0,0],[3,1,0]],[[0,1,2,3,4],[2,5,6,3]])
  const a=edge(m,0,0,4,.4),b=edge(m,1,5,6,.45)
  assert.deepEqual(checked(fixture(m,{nx:3}).view,a,b).faces,[0,1])
  const context=Array.from({length:8192},()=>[[-.1,-.2,-.3],[.2,-.2,-.3],[.1,.2,-.3]])
  assert.throws(()=>fixture(grid(2),{context}),/8192/u)
})
