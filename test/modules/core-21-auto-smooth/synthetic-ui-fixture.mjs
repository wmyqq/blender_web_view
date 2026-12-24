import * as c from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
// Synthetic schema/witness fixtures, not actual Blender operation, graph or
// normal generation. Independent observed stock constants are pinned in the
// contract; all actual native proof belongs to native leaf/HTTP tests.
const clone=structuredClone,bits=v=>v.map(float32Bits)
const matrix=p=>[1,0,0,p[0],0,1,0,p[1],0,0,1,p[2],0,0,0,1]
const mod={name:'Smooth by Angle',kind:'NODES',nodeGroup:'Smooth by Angle',pinLast:true,showViewport:true,showRender:true}
const input={angleInputType:'float',ignoreInputType:'bool',angleHasUseAttribute:false,ignoreHasUseAttribute:false,angleAttributeDriven:false,ignoreAttributeDriven:false}
const relation={libraryCount:2,nodeGroupCount:1,groupUsers:1,parentUsers:1,childUsers:1,
 groupLinkedPacked:true,groupMissing:false,groupEditable:false,groupOverride:false,groupRuntime:false,groupEvaluated:false,groupEmbedded:false,groupWeakReference:false,
 childArchive:true,parentArchive:false,childArchiveParentIsParent:true,parentHasArchiveParent:false,parentChildCount:1,childChildren:0,parentHasParent:false,childHasParent:false,
 parentPackedFile:false,childPackedFile:false,parentMissing:false,childMissing:false,parentOverride:false,childOverride:false,verifiedStockSource:true}
function pose(){
 const origin=[4,5,6],m=matrix(origin)
 return {matrix:m,matrixBits:bits(m),origin,originBits:bits(origin),rotationMode:'XYZ',
  eulerBits:bits([0,0,0]),quaternionBits:bits([1,0,0,-0]),axisAngleBits:bits([0,0,1,0]),scaleBits:bits([1,1,1])}
}
function cursor(){
 const location=[8,-3,4],m=matrix(location)
 return {mode:'XYZ',location,locationBits:bits(location),matrixBits:bits(m),eulerBits:bits([0,0,-0]),
  quaternionBits:bits([1,0,0,0]),axisAngleBits:bits([0,0,1,0])}
}
const flags={use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false}
export function fixture(angleDegrees=30,smoothBefore=2){
 const a=c.autoSmoothAngleWitness(angleDegrees)
 return {kind:c.autoSmoothKind,object:'A',mesh:'AMesh',mode:'OBJECT',selected:['A'],...a,
  nativeVersion:[...c.autoSmoothVersion],buildHash:c.autoSmoothBuildHash,stockExpected:{...c.autoSmoothStockExpected},
  count:[4,6,4],loopCount:12,faceCount:4,smoothBefore,smoothAfter:4,sharpEdgesBefore:[0],
  topologyDigest:'d'.repeat(64),sourceDigest:'a'.repeat(64),sourceDigestAfterExpected:(smoothBefore===4?'a':'b').repeat(64),protectedDigest:'c'.repeat(64),
  modifierStackBefore:[],scene:'Scene',frame:4,subframe:.25,pivot:'MEDIAN_POINT',flags:{...flags},
  archivedSelection:{active:'D',selected:['D']},transform:pose(),cursor:cursor()}
}
const command=p=>({mode:p.mode,selected:p.selected,angleDegrees:p.angleDegrees})
const request=(p,sequence=1,revision=5)=>({object:p.object,revision,sequence,selection:command(p)})
const edit=(r,proof)=>({op:c.autoSmoothOp,object:r.object,revision:r.revision,data:{...r.selection,sequence:r.sequence,proof,confirm:true}})
const cancel=(r,proof)=>({object:r.object,revision:r.revision,sequence:r.sequence,proof})
const capability=()=>{
 const {encoding,...stock}=c.autoSmoothStockExpected
 return {block:null,nativeVersion:[...c.autoSmoothVersion],buildHash:c.autoSmoothBuildHash,...stock}
}
const context=p=>({block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:clone(p.flags),cursor:clone(p.cursor),archivedSelection:clone(p.archivedSelection)})
const source=p=>({block:null,canAdd:true,mesh:p.mesh,count:[...p.count],loopCount:p.loopCount,faceCount:p.faceCount,smoothBefore:p.smoothBefore,
 modifierStack:[],sharpEdgesBefore:[...p.sharpEdgesBefore],topologyDigest:p.topologyDigest,sourceDigest:p.sourceDigest,protectedDigest:p.protectedDigest})
const stock=()=>{const {encoding,...s}=c.autoSmoothStockExpected;return {kind:encoding,linkedPacked:true,...s,relation:clone(relation)}}
const evaluated=p=>({count:[...p.count],loopCount:p.loopCount,sharpEdgeCount:2,sharpEdges:[0,3],cornerNormalsSha256:'f'.repeat(64)})
const stockMeta=p=>({block:null,mesh:p.mesh,count:[...p.count],loopCount:p.loopCount,faceCount:p.faceCount,smoothAfter:p.faceCount,
 sharpEdges:[...p.sharpEdgesBefore],topologyDigest:p.topologyDigest,sourceDigest:p.sourceDigestAfterExpected,protectedDigest:p.protectedDigest,
 transform:clone(p.transform),modifier:{...mod},modifierStack:[{...mod}],angleRadians:p.angleRadians,angleBits:p.angleBits,ignoreSharpness:false,
 ...input,stock:stock(),evaluated:evaluated(p)})
function response(p,revision){
 const vertices=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],edges=[[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]],
  faces=[[0,2,1],[0,1,3],[1,2,3],[2,0,3]],hidden={v:[],e:[],f:[]}
 const e=evaluated(p)
 return {version:'5.3.1',buildHash:c.autoSmoothBuildHash,scene:p.scene,frame:p.frame,timeline:{frame:p.frame,subframe:p.subframe},
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor.location]},objectSelection:clone(p.archivedSelection),
  objectAutoSmoothCapability:capability(),objectAutoSmoothContext:context(p),
  objects:[{name:'A',kind:'MESH',count:[...p.count]},{name:'D',kind:'MESH'}],
  mesh:{name:p.object,count:[...p.count],position:[...p.transform.origin],matrix:[...p.transform.matrix],vertices,edges,faces,hidden,
   sharpEdges:[...p.sharpEdgesBefore],modifiers:['NODES'],modifierInfo:[{name:mod.name,kind:'NODES',showViewport:true,showRender:true}],
   objectAutoSmooth:{block:'Existing stack',canAdd:false},objectAutoSmoothStock:stockMeta(p),
   evaluated:{surfaceSource:'EVALUATED',vertices:clone(vertices),edges:clone(edges),faces:clone(faces),hidden:clone(hidden),
    sharpEdges:[...e.sharpEdges],nativeNormalDigest:e.cornerNormalsSha256,tri:faces.map((row,i)=>[...row,i]),
    triNormals:faces.map(()=>[[0,0,1],[0,0,1],[0,0,1]])}},
  objectAutoSmooth:{...clone(p),archivedSelectionBefore:clone(p.archivedSelection),archivedSelectionAfter:clone(p.archivedSelection),
   actualSourceDigestAfter:p.sourceDigestAfterExpected,actualProtectedDigest:p.protectedDigest,modifier:{...mod},modifierStackAfter:[{...mod}],
   ignoreSharpness:false,...input,stock:stock(),evaluated:evaluated(p)},
  ...(revision===undefined?{}:{revision})}
}

const rev=5,seq=3,token='e'.repeat(64)
const row=(name,kind,count)=>({name,kind,count,editable:kind==='MESH',hidden:false,viewportHidden:false,
 viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection']})
export function fixtureState(p,post=false){
 const s=response(p,rev+Number(post))
 s.objectAutoSmoothEnabled=true
 s.objects=[row('A','MESH',[...p.count]),row('D','MESH',[4,6,4])]
 s.mesh.editable=true;s.mesh.objectHidden=false
 s.mesh.tri=clone(s.mesh.evaluated.tri)
 if(!post){
  delete s.objectAutoSmooth
  s.mesh.objectAutoSmooth=source(p)
  delete s.mesh.objectAutoSmoothStock;delete s.mesh.evaluated
  s.mesh.modifiers=[];s.mesh.modifierInfo=[]
 }
 return s
}
