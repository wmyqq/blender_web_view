import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {formatNativeNoneLength,formatNativeMetricLength,nativeFloatLength,liveEdgeLengthEntries} from '../../../src/native-live-edge-length.js'
const cam=new T.OrthographicCamera(-3,3,3,-3,.1,100);cam.position.set(0,0,10);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
const I=new T.Matrix4(),cv=p=>new T.Vector3(...p)
const f=Math.fround,vertices=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],edges=[[0,1],[1,2],[2,3],[3,0]]
const mesh={editable:true,meshWriteBlock:null,modifiers:[],modifierInfo:[],vertices,edges,faces:[[0,1,2,3]],hidden:{v:[],e:[],f:[]},
 matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 edgeMeasureOverlay:{system:'NONE',grid:1,block:null,edges:edges.map(()=>[1,1,'1','1'])},
 elementIndexOverlay:{block:null,vertices,edges,faces:[[[0,1,2,3],[.5,.5,0]]]}}
const draft=[[0,0,0],[2,0,0],[1,1,0],[0,1,0]]
const run=(m=mesh,d=draft,space='LOCAL',sel=[1],mode='v',delta=[1,0,0])=>liveEdgeLengthEntries(T,m,mode,sel,space,delta,i=>d[i],I,cam,600,600,cv)
test('native NONE C general rounding, threshold, precision, ties even and exponents',()=>{
 const cases=[
  [0,1,'0'],[-0,1,'0'],[2,1,'2'],[f(Math.SQRT2),1,'1.414'],[f(Math.SQRT2),.1,'1.4142'],
  [1.125,10,'1.12'],[1.375,10,'1.38'],[.0625,11,'0.062'],[.1875,11,'0.19'],
  [10000,1,'1e+04'],[9999,1,'9999'],[9999.75,1,'1e+04'],[.0001,1,'0.0001'],[.00009999,1,'9.999e-05'],
  [f(1e-45),1,'1.401e-45'],[3.4028234663852886e38,1,'3.403e+38']]
 for(const [v,g,expected] of cases)assert.equal(formatNativeNoneLength(v,g),expected)
 assert.equal(formatNativeNoneLength(-1,1),null)
 assert.equal(formatNativeNoneLength(Infinity,1),null)
 assert.equal(nativeFloatLength([2,0,0],[1,1,0]),f(Math.SQRT2))
})
test('ordinary one-vertex G, verified drawn coordinates only, two incident edges even when unselected',()=>{
 for(const space of ['LOCAL','GLOBAL']){
  const entries=run(mesh,draft,space)
  assert.deepEqual(entries.map(r=>[r.id,r.length,r.label,r.draft]),[[0,2,'2',true],[1,f(Math.SQRT2),'1.414',true]])
  assert.deepEqual(entries.map(r=>[r.x,r.y]),[[400,300],[450,250]])
 }
 const zero=run(mesh,vertices,'LOCAL',[1],'v',[0,0,0]);assert.deepEqual(zero.map(r=>r.label),['1','1'])
 assert.deepEqual(run(mesh,vertices),[])
 assert.deepEqual(run({...mesh,hidden:{v:[],e:[0],f:[]}}).map(r=>r.id),[1])
 const bad=structuredClone(mesh);bad.edgeMeasureOverlay.edges[1][2]='wrong'
 assert.deepEqual(run(bad).map(r=>r.id),[0])
 const stale=structuredClone(draft);stale[2][0]=1.25;assert.deepEqual(run(mesh,stale).map(r=>r.id),[0])
})
test('unsupported units, modifiers, inconsistent multi-point, foreign domain, invalid render data and uncertain Global transform withheld',()=>{
 assert.deepEqual(run({...mesh,meshWriteBlock:'protected'}),[])
 assert.deepEqual(run({...mesh,modifiers:['MIRROR'],modifierInfo:[{}]}),[])
 assert.deepEqual(run({...mesh,edgeMeasureOverlay:{...mesh.edgeMeasureOverlay,system:'METRIC'}}),[])
 assert.deepEqual(run(mesh,draft,'LOCAL',[1,2]),[])
 assert.deepEqual(run(mesh,draft,'LOCAL',[0],'e'),[])
 const rotated=structuredClone(mesh);rotated.matrix[1]=.2
 assert.deepEqual(run(rotated,draft,'GLOBAL'),[])
 assert.deepEqual(run(rotated,draft,'LOCAL').map(r=>r.label),['2','1.414'])
 const scaled=structuredClone(mesh);scaled.matrix[0]=2;scaled.edgeMeasureOverlay.edges[0]=[1,2,'1','2']
 const entries=run(scaled,draft,'GLOBAL')
 assert.equal(entries[0].label,'4')
 // The other edge has 1 world length before G, then sqrt(5) after.
 assert.equal(entries[1].label,'2.236')
})

test('native fixed unsplit meter/centimeter/millimeter with non-unit scene scale and binary64 ties-even',()=>{
 const cases=[
  ['METERS',1,.125,'0.125 m'],['METERS',2,.125,'0.25 m'],['METERS',Math.SQRT2,.125,'0.177 m'],
  ['CENTIMETERS',1,.125,'12.5 cm'],['CENTIMETERS',2,.125,'25 cm'],['CENTIMETERS',Math.SQRT2,.125,'17.7 cm'],
  ['MILLIMETERS',1,.125,'125 mm'],['MILLIMETERS',2,.125,'250 mm'],['MILLIMETERS',Math.SQRT2,.125,'177 mm'],
  ['METERS',1.125,1,'1.12 m'],['METERS',1.375,1,'1.38 m'],['METERS',0,1,'0 m'],
  ['CENTIMETERS',0,.125,'0 cm'],['MILLIMETERS',0,.125,'0 mm'],
 ]
 for(const [unit,value,scale,expected] of cases)assert.equal(formatNativeMetricLength(value,unit,scale,false),expected)
 for(const unit of ['ADAPTIVE','KILOMETERS','INCHES','MICROMETERS'])assert.equal(formatNativeMetricLength(1,unit,.125,false),null)
 assert.equal(formatNativeMetricLength(1,'METERS',.125,true),null)
 assert.equal(formatNativeMetricLength(1,'METERS',0,false),null)
 assert.equal(formatNativeMetricLength(1,'METERS',NaN,false),null)
 assert.equal(formatNativeMetricLength(3.4028234663852886e38,'METERS',1,false),null)
})
test('live METRIC keeps original source verification and rejects adaptive/split/unsupported data',()=>{
 for(const [unit,initial,after] of [
  ['METERS','0.125 m',['0.25 m','0.177 m']],
  ['CENTIMETERS','12.5 cm',['25 cm','17.7 cm']],
  ['MILLIMETERS','125 mm',['250 mm','177 mm']],
 ]){
  const m={...mesh,edgeMeasureOverlay:{system:'METRIC',lengthUnit:unit,scaleLength:.125,separate:false,block:null,edges:edges.map(()=>[1,1,initial,initial])}}
  for(const space of ['LOCAL','GLOBAL'])assert.deepEqual(run(m,draft,space).map(r=>r.label),after)
  assert.deepEqual(run({...m,edgeMeasureOverlay:{...m.edgeMeasureOverlay,separate:true}}),[])
  assert.deepEqual(run({...m,edgeMeasureOverlay:{...m.edgeMeasureOverlay,lengthUnit:'ADAPTIVE'}}),[])
  assert.deepEqual(run({...m,edgeMeasureOverlay:{...m.edgeMeasureOverlay,system:'IMPERIAL'}}),[])
  const bad=structuredClone(m);bad.edgeMeasureOverlay.edges[1][2]='unverified'
  assert.deepEqual(run(bad).map(r=>r.id),[0])
 }
})

test('adjacent selected vertices G: translated selected edge stays length1, both incident sides change, distant edge absent',()=>{
 const selected=[0,1],delta=[1,0,0],positions=[[1,0,0],[2,0,0],[1,1,0],[0,1,0]]
 for(const space of ['LOCAL','GLOBAL']){
   const result=run(mesh,positions,space,selected,'v',delta)
   assert.deepEqual(result.map(r=>[r.id,r.label,r.draft]),[[0,'1',true],[1,'1.414',true],[3,'1.414',true]])
   assert.equal(result[0].length,1)
 }
 // Real groups must match every selected draft point. A stale second
 // moved point extinguishes all live labels, not a falsely complete set.
 assert.deepEqual(run(mesh,[[1,0,0],[1,0,0],[1,1,0],[0,1,0]],'LOCAL',selected,'v',delta),[])
 assert.deepEqual(run(mesh,positions,'LOCAL',[0,0],'v',delta),[])
 assert.deepEqual(run({...mesh,hidden:{...mesh.hidden,v:[0]}},positions,'LOCAL',selected,'v',delta),[])
 assert.deepEqual(run({...mesh,hidden:{...mesh.hidden,e:[3]}},positions,'LOCAL',selected,'v',delta).map(r=>r.id),[0,1])
})
test('non-adjacent selected vertices G: unique incident union across both points, original exact unit labels',()=>{
 const selected=[0,2],delta=[.5,0,0],positions=[[.5,0,0],[1,0,0],[1.5,1,0],[0,1,0]]
 const expected=[
  ['NONE',null,'1',['0.5','1.118','1.5','1.118']],
  ['METRIC','METERS','0.125 m',['0.0625 m','0.14 m','0.188 m','0.14 m']],
  ['METRIC','CENTIMETERS','12.5 cm',['6.25 cm','14 cm','18.8 cm','14 cm']],
  ['METRIC','MILLIMETERS','125 mm',['62.5 mm','140 mm','187 mm','140 mm']],
 ]
 // Millimeter .1875 / float32(.001) is slightly below 187.5, hence 187.
 for(const [system,lengthUnit,original,labels] of expected){
  const m={...mesh,edgeMeasureOverlay:{system,lengthUnit,grid:1,scaleLength:.125,separate:false,block:null,edges:edges.map(()=>[1,1,original,original])}}
  for(const space of ['LOCAL','GLOBAL']){
   const result=run(m,positions,space,selected,'v',delta)
   assert.deepEqual(result.map(r=>r.id),[0,1,2,3]);assert.deepEqual(result.map(r=>r.label),labels)
  }
 }
})
