// Synthetic prospective adapter fixtures ONLY: no bpy/native/HTTP/browser.
import * as c from '../../../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
import {float32Bits as fbits,float32FromBits as fvalue} from '../../../src/modules/geometry-origin/geometry-origin-contract.mjs'
import {autoSmoothStockExpected} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {createOriginToVolumeProof,originToVolumeProofTTLms} from '../../../server/modules/core-25-origin-to-volume/origin-to-volume-proof.mjs'
import {createOriginToVolumeWorkflow} from '../../../server/modules/core-25-origin-to-volume/origin-to-volume-workflow.mjs'
const clone=structuredClone,bit=a=>a.map(fbits),decode=a=>a.map(fvalue),f=Math.fround,flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
const tetra=[[2,0,0],[6,0,0],[2,4,0],[2,0,4]],tetraFaces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]]
const pyramid=[[8,8,4],[32,8,4],[32,32,4],[8,32,4],[20,20,13]],pyramidFaces=[[0,2,1],[0,3,2],[0,1,4],[1,2,4],[2,3,4],[3,0,4]]
const edges=faces=>[...new Set(faces.flatMap(row=>row.map((x,i)=>[x,row[(i+1)%3]].sort((a,b)=>a-b).join(':'))))].map(x=>x.split(':').map(Number))
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const transform=p=>({matrix:matrix(p),matrixBits:bit(matrix(p)),origin:[...p],originBits:bit(p),rotationMode:'XYZ',eulerBits:bit([0,0,0]),quaternionBits:bit([1,0,-0,0]),axisAngleBits:bit([0,0,1,-0]),scaleBits:bit([1,1,1])})
const cursor=()=>({mode:'XYZ',location:[1,2,3],locationBits:bit([1,2,3]),matrixBits:bit(matrix([1,2,3])),eulerBits:bit([0,0,0]),quaternionBits:bit([1,0,-0,0]),axisAngleBits:bit([0,0,1,0])})
function plan({shape='pyramid',positions=null,faces=null,center=null,version=[5,3,1],reverse=false,pivot='MEDIAN_POINT',origin=[10,-5,2],stockTopology=null}={}){
 const t=shape==='tetra',p=positions??(t?tetra:pyramid),ff=(faces??(t?tetraFaces:pyramidFaces)).map(row=>reverse?[row[0],row[2],row[1]]:[...row]),e=edges(ff),z=center??(t?[3,1,1]:[20,20,6.25]),count=[p.length,e.length,ff.length],next=origin.map((x,i)=>f(x+z[i]))
 return {kind:c.originToVolumeKind,target:c.originToVolumeTarget,object:'A',mesh:'AMesh',nativeVersion:[...version],buildHash:version[0]===5?'6dba84d904e6':null,pivot,flags:clone(flags),centerSource:c.originToVolumeCenterSource,center:[...z],centerBits:bit(z),count,witnessCells:80,positionsBeforeBits:p.map(bit),positionsAfterBits:p.map(row=>bit(row.map((x,j)=>f(x-z[j])))),topology:{edges:e,faces:ff,hidden:{v:[],e:[],f:[]}},cursor:cursor(),scene:'Scene',frame:4,subframe:.5,archivedSelection:{active:'D',selected:['D']},protectedDigest:'a'.repeat(64),transformBefore:transform(origin),transformAfterExpected:transform(next),worldBits:p.map(row=>bit(row.map((x,j)=>f(x+origin[j])))),ownershipDigest:'b'.repeat(64),shellFamily:t?'TETRAHEDRON':'SQUARE_PYRAMID',stockTopology:clone(stockTopology)}
}
const selection=p=>({target:p.target,object:p.object}),request=(p,sequence=3,revision=7)=>({object:p.object,revision,sequence,selection:selection(p)}),confirm=(p,proof,sequence=3,revision=7)=>({op:c.originToVolumeOp,object:p.object,revision,data:{...selection(p),proof,sequence,confirm:true}}),cancel=(p,proof,sequence=3,revision=7)=>({object:p.object,revision,sequence,proof})
const cert=p=>[{version:p.nativeVersion,buildHash:p.buildHash}]
const scope=p=>({account:'account',workspace:'workspace',session:'session',entry:'archive',revision:7,object:'A',generation:{},focusGeneration:{},epoch:2,scene:p.scene,frame:p.frame,subframe:p.subframe,selection:{active:'A',selected:['A']}})
const row=(name,count)=>({name,kind:'MESH',collections:['Collection'],parent:null,hidden:false,viewportHidden:false,viewportGloballyHidden:false,renderHidden:false,renderVisibilityEditable:true,selectableInView:true,inspection:null,count,editable:true,unknownStable:{value:[1,-0]}})
const ppos=[[2,0,0],[6,0,0],[2,4,0],[2,0,2]],pf=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]],pe=edges(pf)
function state(p,after=false,{raw=false}={}){
 const t=after?p.transformAfterExpected:p.transformBefore,pos=after?p.positionsAfterBits:p.positionsBeforeBits
 const m={block:null,actionBlock:after?'Native no-op':null,mesh:p.mesh,count:p.count,witnessCells:p.witnessCells,positionsBits:pos,transform:t,protectedDigest:p.protectedDigest,ownershipDigest:p.ownershipDigest,worldBits:p.worldBits,shellFamily:p.shellFamily}
 const s={version:p.nativeVersion.join('.'),buildHash:p.buildHash,scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},objectSelection:p.archivedSelection,transformPivot:{mode:p.pivot,cursorWorld:p.cursor.location},sceneCamera:null,layout:[{name:'Layout',areas:[]}],objects:[row('A',p.count),row('D',[4,6,4])],context:[{name:'D',kind:'MESH',matrix:matrix([-10,3,.5]),vertices:ppos,edges:pe,faces:pf,hidden:{v:[],e:[],f:[]},tri:pf.map((r,i)=>[...r,i]),surfaceSource:'ORIGINAL',materialColors:{color:[.25,.5,.75]}}],originToVolumeContext:{block:null,nativeVersion:p.nativeVersion,buildHash:p.buildHash,pivot:p.pivot,flags:p.flags,centerSource:p.centerSource,cursor:p.cursor},mesh:{name:'A',count:p.count,editable:true,vertices:pos.map(decode),position:t.origin,matrix:t.matrix,edges:p.topology.edges,faces:p.topology.faces,hidden:p.topology.hidden,tri:p.topology.faces.map((r,i)=>[...r,i]),triNormals:p.topology.faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]]),rotation:[0,0,0],scale:[1,1,1],dimensions:{raw:[24,24,9]},transformLocks:{position:[false,false,false],rotation:[false,false,false],scale:[false,false,false]},objectHidden:false,meshUsers:1,sharedObjectTransform:false,mirror:false,vertexGroupInfo:{groups:[]},uvInfo:{maps:[{name:'UV',pins:[-0,0]}]},uvRoleInfo:{render:null,clone:null},materialSlotInfo:{slots:[{material:'Stable'}]},materialColors:{},sharpEdges:[],seamEdges:[],faceMaterialKeys:[],modifiers:[],modifierInfo:[],edgeFaceCounts:p.topology.edges.map((e,i)=>p.topology.hidden.e.includes(i)||e.some(v=>p.topology.hidden.v.includes(v))?null:2),nonManifoldEdges:[],looseGeometry:{v:[],e:[],f:[]},evaluated:null,originToVolume:m}}
 if(after)s.objectOriginToVolume={native:{target:p.target,object:p.object,centerSource:p.centerSource,center:p.center,originBeforeBits:p.transformBefore.originBits,originAfterBits:p.transformAfterExpected.originBits,positionsBeforeBits:p.positionsBeforeBits,positionsAfterBits:p.positionsAfterBits,worldBits:p.worldBits},actualTransform:t,actualProtectedDigest:p.protectedDigest,actualOwnershipDigest:p.ownershipDigest,archivedSelectionBefore:p.archivedSelection,archivedSelectionAfter:p.archivedSelection}
 if(!raw)Object.assign(s,{revision:7+Number(after),originToVolumeEnabled:true,undo:after,redo:false,cursor:Number(after),history:after?['initial','volume']:['initial'],lastAdd:null,collapseWireEnabled:true,deleteEdgeLoopEnabled:true})
 if(p.stockTopology!==null){
  const {encoding,...stock}=autoSmoothStockExpected
  if(!raw)s.objectAutoSmoothEnabled=true
  s.objectAutoSmoothCapability={block:null,nativeVersion:p.nativeVersion,buildHash:p.buildHash,...stock}
  s.objectAutoSmoothContext={block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:p.flags,cursor:p.cursor,archivedSelection:p.archivedSelection}
  s.mesh.objectAutoSmooth={block:null,canAdd:true,mesh:p.mesh,count:p.count,loopCount:p.count[2]*3,faceCount:p.count[2],smoothBefore:1,modifierStack:[],sharpEdgesBefore:[],topologyDigest:after?p.stockTopology.afterExpected:p.stockTopology.before,sourceDigest:(after?'3':'2').repeat(64),protectedDigest:(after?'5':'4').repeat(64)}
 }
 return clone(s)
}
const peerFields=[['keepOffset','objectKeepOffsetEnabled','objectKeepOffsetContext'],['individualSnap','objectIndividualSnapEnabled','objectIndividualSnapContext'],['activeSnap','objectActiveSnapEnabled','objectActiveSnapContext']]
const hint=(t,cells=64)=>({block:null,origin:clone(t.origin),originBits:clone(t.originBits),matrix:clone(t.matrix),matrixBits:clone(t.matrixBits),witnessCells:cells})
const blocked=(why='Unsupported native member')=>({block:why,origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null})
function peers(s,p,after=false,{raw=false,targetBlocked=false,peerBlocked=false}={}){for(const [field,gate,ctx]of peerFields){if(!raw)s[gate]=true;s[ctx]={block:null,pivot:p.pivot,flags:clone(p.flags),cursor:clone(p.cursor.location),cursorBits:clone(p.cursor.locationBits)};s.objects[0][field]=targetBlocked?blocked():hint(after?p.transformAfterExpected:p.transformBefore);s.objects[1][field]=peerBlocked?blocked():hint(transform([4,-2,.5]),33)}return s}
const parse=p=>c.validateOriginToVolumePlan(p,selection(p))
const issue=(wf,p,ctx=scope(p),raw=state(p,false,{raw:true}),pub=state(p))=>wf.issue(ctx,request(p),p,raw,pub)
const wfFor=p=>createOriginToVolumeWorkflow({enabled:true,certifiedRuntimes:cert(p)})

export {plan,state,peers,scope,request,confirm,cancel,cert}
