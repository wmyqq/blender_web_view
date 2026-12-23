import {test} from 'node:test'
import assert from 'node:assert/strict'
import {strip,fixture,endpoints,edge,mix} from './folded-fixture.mjs'
import {traceFoldedPath,foldedKnifeAt} from '../../../src/modules/mesh-24/folded-path.mjs'
import {knifeAnchorAt,knifeAnchorVisible} from '../../../src/modules/mesh-21/knife-projection.mjs'
import {knifePathOutsideVisible} from '../../../src/modules/mesh-22/knife-path-proof.mjs'
const run=(fixture,ends)=>traceFoldedPath(fixture.value,...ends)
const xy=p=>p.slice(0,2).map(v=>v/p[3])
const error=(a,b,p)=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))
test('real Three perspective two 35° faces and three 14/-16/32° faces: canonical perspective-correct local crossings',()=>{
  for(const angles of [[0,35],[14,-16,32]]){
    const m=strip(angles),f=fixture(m),out=run(f,endpoints(m))
    assert.equal(out.reason,null,out.reason)
    const r=out.result, [a,b]=[r.local[0],r.local.at(-1)].map(p=>xy(f.clip(p)))
    assert.deepEqual(r.faces,angles.map((_,i)=>i))
    assert.equal(r.points.length,angles.length+1)
    for(const c of r.crossings){
      assert.ok(error(a,b,xy(f.clip(c.local)))<1e-8)
      assert.ok(Math.abs(c.point.t-c.screenEdgeFactor)>1e-4)
    }
    const reverse=run(f,endpoints(m).reverse())
    assert.equal(reverse.reason,null,reverse.reason)
    assert.deepEqual(reverse.result.faces,[...r.faces].reverse())
    for(let i=0;i<r.crossings.length;i++)assert.ok(Math.abs(r.crossings[i].point.t-reverse.result.crossings.at(-i-1).point.t)<1e-8)
  }
})
test('two actual pointer anchors pick the folded chain on visible original faces',()=>{
  const m=strip([0,35]),f=fixture(m,{perspective:false,position:[0,9,0]})
  const a=f.px(mix(mix(m.vertices[0],m.vertices[1],.3),mix(m.vertices[2],m.vertices[3],.3),.003))
  const b=f.px(mix(mix(m.vertices.at(-2),m.vertices.at(-1),.6),mix(m.vertices.at(-4),m.vertices.at(-3),.6),.003))
  const r=foldedKnifeAt(f.value,a,b)
  assert.equal(r.reason,null,r.reason);assert.deepEqual(r.result.faces,[0,1])
})
test('thin occluder along folded section rejects even with visible endpoints; behind and clipped-off triangles safe',()=>{
  const m=strip([0,35]),opts={perspective:false,position:[0,9,0]},f=fixture(m,opts)
  const [a,b]=endpoints(m,.5,.5)
  assert.equal(run(f,[a,b]).reason,null)
  const thin=z=>[[[.9,.995,z],[1.1,.995,z],[1.1,1.005,z]],[[.9,.995,z],[1.1,1.005,z],[.9,1.005,z]]]
  for(const [z,blocked] of [[.4,true],[-.4,false],[0,true]]){
    const g=fixture(m,{...opts,context:thin(z)})
    assert.equal(!!run(g,[a,b]).reason,blocked)
  }
  const clipped=[[[30,20,0],[31,20,0],[31,21,0]]]
  assert.equal(run(fixture(m,{...opts,context:clipped}),[a,b]).reason,null)
  const nearCross=[[[.9,.99,.5],[1.1,.99,.5],[1,1.03,10]]]
  assert.match(run(fixture(m,{...opts,context:nearCross}),[a,b]).reason,/遮挡|深度/u)

})
test('reject steep, hidden, internal vertex, clipped and overbudget paths',()=>{
  const steep=strip([0,70])
  assert.match(run(fixture(steep,{perspective:false,position:[0,10,0]}),endpoints(steep)).reason,/60/u)
  const hidden=strip([0,25,10]);hidden.hidden.f=[1]
  assert.ok(run(fixture(hidden),endpoints(hidden)).reason)
  const m=strip([0,35])
  const top=[{face:0,wire:{v:0}},{face:1,wire:{v:4}}]
  assert.match(run(fixture(m,{perspective:false,position:[0,9,0]}),top).reason,/重合|顶点/u)
  assert.ok(run(fixture(m,{near:8.5}),endpoints(m)).reason)
  const many=strip(Array(9).fill(0))
  assert.match(run(fixture(many),endpoints(many)).reason,/超过8/u)
  const over=fixture(m,{context:Array.from({length:8192},()=>[[0,0,-1],[1,0,-1],[1,1,-1]])})
  assert.match(over.reason,/8192/u)
})
test('actual perspective self-occlusion: both endpoints visible but visited face blocks middle; global exclusion falsely passes',()=>{
  const m=strip([0,35]),f=fixture(m,{perspective:true,position:[8,4,0]})
  assert.equal(f.reason,null,f.reason)
  const edgePoint=(va,vb,t)=>{
    const wire=edge(m,0,va,vb,t).wire,local=mix(m.vertices[va],m.vertices[vb],t)
    return {face:0,wire,local,clip:f.clip(local),ends:[va,vb]}
  }
  const a=edgePoint(0,2,.15),b=edgePoint(2,3,.15)
  assert.equal(knifeAnchorVisible(f.value,0,a),true)
  assert.equal(knifeAnchorVisible(f.value,0,b),true)
  assert.equal(knifePathOutsideVisible(f.value,a,b,new Set([0])),false)
  assert.equal(knifePathOutsideVisible(f.value,a,b,new Set([0,1])),true)
})
