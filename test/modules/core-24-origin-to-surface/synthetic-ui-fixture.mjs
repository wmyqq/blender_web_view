import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../../../src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs'
import {float32Bits as fbits,float32FromBits as fvalue} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {createOriginToSurfaceProof} from '../../../server/modules/core-24-origin-to-surface/origin-to-surface-proof.mjs'
import {createOriginToSurfaceWorkflow} from '../../../server/modules/core-24-origin-to-surface/origin-to-surface-workflow.mjs'
const clone=structuredClone,bits=x=>x.map(fbits),decode=x=>x.map(fvalue),f=Math.fround
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const positions=[[2,0,0],[8,0,0],[2,6,0],[10,6,0],[28,6,0],[10,12,0],[20,12,8],[23,15,10]]
const edges=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[6,7]],faces=[[0,1,2],[3,5,4]]
const peerPositions=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],peerEdges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],peerFaces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const topology={edges,faces,hidden:{v:[2],e:[3],f:[1]}}
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
function transform(origin){
 const m=matrix(origin)
 return {matrix:m,matrixBits:bits(m),origin:[...origin],originBits:bits(origin),rotationMode:'XYZ',eulerBits:bits([0,0,0]),
  quaternionBits:bits([.5,.5,-0,.5]),axisAngleBits:bits([.75,1,0,-0]),scaleBits:bits([1,1,1])}
}
function cursor(){
 const p=[8,-3,7],m=matrix(p)
 return {mode:'XYZ',location:p,locationBits:bits(p),matrixBits:bits(m),eulerBits:bits([0,0,0]),
  quaternionBits:bits([1,0,-0,0]),axisAngleBits:bits([0,0,1,0])}
}
function plan({p=positions,centre=[13,6.5,0],t=[10,-5,2],top=topology,pivot='MEDIAN_POINT',version=[5,3,1]}={}){
 const u=t.map((x,i)=>f(x+centre[i])),q=p.map(row=>row.map((x,i)=>f(x-centre[i]))),w=p.map(row=>row.map((x,i)=>f(x+t[i])))
 const count=[p.length,top.edges.length,top.faces.length]
 return {kind:c.originToSurfaceKind,target:c.originToSurfaceTarget,object:'A',mesh:'AMesh',nativeVersion:version,
  buildHash:version[0]===5?'6dba84d904e6':null,pivot,flags:clone(flags),centerSource:'SURFACE_AREA',
  center:[...centre],centerBits:bits(centre),count,witnessCells:count.reduce((a,b)=>a+b,3*top.faces.length)+32,
  positionsBeforeBits:p.map(bits),positionsAfterBits:q.map(bits),worldBits:w.map(bits),topology:clone(top),
  transformBefore:transform(t),transformAfterExpected:transform(u),cursor:cursor(),scene:'Scene',frame:7,subframe:.25,
  archivedSelection:{active:'D',selected:['D']},protectedDigest:'a'.repeat(64),ownershipDigest:'b'.repeat(64)}
}
const command=p=>({target:p.target,object:p.object})
const request=(p,sequence=3,revision=7)=>({object:p.object,revision,sequence,selection:command(p)})
const confirm=(p,proof,sequence=3,revision=7)=>({op:c.originToSurfaceOp,object:p.object,revision,data:{...command(p),sequence,proof,confirm:true}})
const cancel=(p,proof,sequence=3,revision=7)=>({object:p.object,revision,sequence,proof})
const context=p=>({block:null,nativeVersion:clone(p.nativeVersion),buildHash:p.buildHash,pivot:p.pivot,flags:clone(p.flags),centerSource:p.centerSource,cursor:clone(p.cursor)})
function meta(p,after){
 return {block:null,actionBlock:after?'Geometry already centered; no change':null,mesh:p.mesh,count:clone(p.count),witnessCells:p.witnessCells,
  positionsBits:clone(after?p.positionsAfterBits:p.positionsBeforeBits),transform:clone(after?p.transformAfterExpected:p.transformBefore),
  protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:clone(p.worldBits)}
}
function receipt(p){
 return {native:{target:p.target,object:p.object,centerSource:p.centerSource,center:[...p.center],
  originBeforeBits:clone(p.transformBefore.originBits),originAfterBits:clone(p.transformAfterExpected.originBits),
  positionsBeforeBits:clone(p.positionsBeforeBits),positionsAfterBits:clone(p.positionsAfterBits),worldBits:clone(p.worldBits)},
  actualTransform:clone(p.transformAfterExpected),actualProtectedDigest:p.protectedDigest,actualOwnershipDigest:p.ownershipDigest,
  archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection)}
}
const row=(name,count)=>({name,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 renderHidden:false,renderVisibilityEditable:true,selectableInView:true,inspection:null,count,editable:true})
const r7=n=>n===1/256?.0039062:Number(n.toFixed(7))
function state(p,after=false,{raw=false}={}){
 const m=meta(p,after),t=m.transform
 const s={scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe,fps:24},version:p.nativeVersion.join('.'),buildHash:p.buildHash,
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),originToSurfaceContext:context(p),
  objects:[row('A',clone(p.count)),row('D',[4,6,4])],sceneCamera:null,layout:[{name:'Layout',screen:'Layout',areas:[],view:null}],
  mesh:{name:p.object,count:clone(p.count),editable:true,vertices:m.positionsBits.map(x=>decode(x).map(r7)),matrix:clone(t.matrix),position:clone(t.origin),
   edges:clone(p.topology.edges),faces:clone(p.topology.faces),hidden:clone(p.topology.hidden),tri:p.topology.faces.map((x,i)=>[...x,i]),triNormals:p.topology.faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]]),
   rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[4,4,2]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},
   objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[{name:'Group',weight:.5}]},
   uvInfo:{maps:[{name:'UV',pins:[-0,0]}]},uvRoleInfo:{render:'UV',clone:null},materialSlotInfo:{slots:[{material:'Mat'}]},
   materialColors:{color:[.5,.5,.5]},sharpEdges:[1],seamEdges:[2],faceMaterialKeys:[0,0],
   modifiers:[],modifierInfo:[],edgeFaceCounts:[],nonManifoldEdges:[],looseGeometry:{v:[],e:[],f:[]},evaluated:null,originToSurface:m},
  context:[{name:'D',kind:'MESH',matrix:matrix([-10,3,.5]),vertices:clone(peerPositions),edges:clone(peerEdges),faces:clone(peerFaces),surfaceSource:'ORIGINAL',
   materialColors:{color:[1,0,0]},hidden:{v:[],e:[],f:[]},tri:peerFaces.map((x,i)=>[...x,i])}]}
 if(!raw){s.revision=7+Number(after);s.originToSurfaceEnabled=true}
 if(after)s.objectOriginToSurface=receipt(p)
 return s
}
const scope=p=>({account:'a',workspace:'w',entry:'archive',revision:7,object:p.object,generation:{},focusGeneration:{},
 scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:p.object,selected:[p.object]}})
const token='f'.repeat(64)


export {plan,state,receipt,request,confirm,cancel,token}
