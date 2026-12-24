import * as c from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
// Synthetic finite binary32 certificates for validation, not native execution
// or an independent archive oracle. Fixed arithmetic discriminators reflect
// native-source recurrence; actual native fixture/proof belongs to later tests.
const f=Math.fround,clone=structuredClone,bits=a=>a.map(c.float32Bits)
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const transform=()=>{
 const origin=[10,-5,2],m=[0,-3,0,10,2,0,0,-5,0,0,4,2,0,0,0,1]
 return {matrix:m,matrixBits:bits(m),origin,originBits:bits(origin),rotationMode:'XYZ',eulerBits:bits([0,0,f(Math.PI/2)]),
  quaternionBits:bits([1,0,0,0]),axisAngleBits:bits([0,0,1,0]),scaleBits:bits([2,3,4])}
}
const cursor=()=>{
 const location=[8,-3,4],m=[0,0,1,8,1,0,0,-3,0,1,0,4,0,0,0,1]
 return {mode:'QUATERNION',location,locationBits:bits(location),matrixBits:bits(m),eulerBits:bits([0,0,0]),
  quaternionBits:bits([.5,.5,.5,.5]),axisAngleBits:bits([0,0,1,0])}
}
const tetra=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],edges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const pivots=['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']
function certificate(positions,center,{pivot='MEDIAN_POINT',version=[4,3,2],topology={edges:[],faces:[],hidden:{v:[],e:[],f:[]}}}={}){
 positions=positions.map(p=>p.map(f));center=center.map(f)
 const after=positions.map(p=>p.map((x,i)=>f(x-center[i])))
 const count=[positions.length,topology.edges.length,topology.faces.length]
 return {kind:c.geometryOriginKind,target:c.geometryOriginTarget,object:'A',mesh:'Mesh A',nativeVersion:version,pivot,flags:{...flags},
  centerMode:pivot==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN',center,centerBits:bits(center),count,
  witnessCells:count.reduce((n,x)=>n+x,topology.faces.reduce((n,p)=>n+p.length,0))+20,
  positionsBeforeBits:positions.map(bits),positionsAfterBits:after.map(bits),topology:clone(topology),transform:transform(),cursor:cursor(),
  scene:'Scene',frame:7,subframe:f(.25),archivedSelection:{active:'D',selected:['D']},protectedDigest:'c'.repeat(64)}
}
export const fixture=(pivot='MEDIAN_POINT',version=[4,3,2])=>certificate(tetra,pivot==='BOUNDING_BOX_CENTER'?[4,2,1]:[3,1,.5],
 {pivot,version,topology:{edges,faces,hidden:{v:[2],e:[3],f:[1]}}})
const command=p=>({target:p.target,object:p.object}),request=(p,sequence=1,revision=5)=>({object:p.object,revision,sequence,selection:command(p)})
const edit=(r,proof)=>({op:c.geometryOriginOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const contextMeta=p=>({block:null,nativeVersion:[...p.nativeVersion],pivot:p.pivot,flags:{...p.flags},centerMode:p.centerMode,cursor:clone(p.cursor)})
const meshMeta=(p,post=true)=>({block:null,actionBlock:post?'Geometry already centered; no change':null,mesh:p.mesh,count:[...p.count],
 witnessCells:p.witnessCells,positionsBits:clone(post?p.positionsAfterBits:p.positionsBeforeBits),transform:clone(p.transform),protectedDigest:p.protectedDigest})
function response(p,revision){
 const vertices=c.decodeGeometryOriginPositions(p.positionsAfterBits,p.count[0]).map(row=>row.map(n=>Number(n.toFixed(7))))
 return {version:p.nativeVersion.join('.'),scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),
  geometryOriginContext:contextMeta(p),mesh:{name:p.object,count:[...p.count],position:[...p.transform.origin],matrix:[...p.transform.matrix],
   geometryOrigin:meshMeta(p),vertices,edges:clone(p.topology.edges),faces:clone(p.topology.faces),hidden:clone(p.topology.hidden)},
  objects:[{name:p.object,kind:'MESH',count:[...p.count]},{name:'D',kind:'MESH'}],context:[],
  objectGeometryOrigin:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)},
  ...(revision===undefined?{}:{revision})}
}

const token='a'.repeat(64),rev=5,seq=3
const row=(name,kind,count)=>({name,kind,count,editable:kind==='MESH',hidden:false,viewportHidden:false,
 viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection']})
export function fixtureState(p,post=false){
 const s=response(p,rev+Number(post))
 s.geometryOriginEnabled=true
 s.objects=[row('A','MESH',[...p.count]),row('D','MESH',[4,6,4])]
 s.mesh.editable=true;s.mesh.objectHidden=false
 if(!post){
  delete s.objectGeometryOrigin
  s.mesh.geometryOrigin=meshMeta(p,false)
  s.mesh.vertices=c.decodeGeometryOriginPositions(p.positionsBeforeBits,p.count[0]).map(x=>x.map(n=>Number(n.toFixed(7))))
 }
 return s
}
