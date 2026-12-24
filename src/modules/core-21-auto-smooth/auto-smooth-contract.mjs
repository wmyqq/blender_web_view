// CORE21 strict read-only certificate/receipt validation. Native Blender alone
// executes stock Shade Auto Smooth. No graph creation, smoothing or asset path
// authority here. Exact official runtime/digests from independent native
// diagnostics; source candidate native confirmation remains a separate gate.
import {float32Bits,float32FromBits,decodeKeepOffsetVector} from '../snap-keep-offset/keep-offset-contract.mjs'
export const autoSmoothOp='object_auto_smooth'
export const autoSmoothKind='OBJECT_AUTO_SMOOTH'
export const autoSmoothVersion=Object.freeze([5,3,1])
export const autoSmoothBuildHash='6dba84d904e6'
export const autoSmoothStockExpected=Object.freeze({
 assetSha256:'4271f315f5703d26ab412888a4212303ce3fb667b87c48538c1c0960e391611c',assetSize:705336,
 structureSha256:'3bf6edb6a9b3acddac9f5c1e8fb97bfcf1c7624bc0ab336c069a862ad3284497',
 graphSha256:'2fccdeb8e6103213253638e334250a5887274c808f47d4f89ff934954e911916',
 encoding:'NATIVE_ARCHIVE_LINKED_ID'
})
const modifierExpected=Object.freeze({name:'Smooth by Angle',kind:'NODES',nodeGroup:'Smooth by Angle',pinLast:true,showViewport:true,showRender:true})
// Actual adapter must read each native flag. These are expected semantic
// relations, not PackedFile bytes, path aliases or cross-process pointers.
const relationExpected=Object.freeze({
 libraryCount:2,nodeGroupCount:1,groupUsers:1,parentUsers:1,childUsers:1,
 groupLinkedPacked:true,groupMissing:false,groupEditable:false,groupOverride:false,
 groupRuntime:false,groupEvaluated:false,groupEmbedded:false,groupWeakReference:false,
 childArchive:true,parentArchive:false,childArchiveParentIsParent:true,parentHasArchiveParent:false,
 parentChildCount:1,childChildren:0,parentHasParent:false,childHasParent:false,
 parentPackedFile:false,childPackedFile:false,parentMissing:false,childMissing:false,
 parentOverride:false,childOverride:false,verifiedStockSource:true
})
const inputExpected=Object.freeze({angleInputType:'float',ignoreInputType:'bool',angleHasUseAttribute:false,ignoreHasUseAttribute:false,
 angleAttributeDriven:false,ignoreAttributeDriven:false})
const commandKeys=['mode','selected','angleDegrees']
const planKeys=['kind','object','mesh','mode','selected','angleDegrees','angleRadians','angleBits','nativeVersion','buildHash','stockExpected',
 'count','loopCount','faceCount','smoothBefore','smoothAfter','sharpEdgesBefore','topologyDigest','sourceDigest','sourceDigestAfterExpected','protectedDigest',
 'modifierStackBefore','scene','frame','subframe','pivot','flags','archivedSelection','transform','cursor']
const actualKeys=['archivedSelectionBefore','archivedSelectionAfter','actualSourceDigestAfter','actualProtectedDigest',
 'modifier','modifierStackAfter','ignoreSharpness',...Object.keys(inputExpected),'stock','evaluated']
const pivots=new Set(['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'])
const flagKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
const nativeFlags=v=>keys(v,flagKeys)&&flagKeys.every(k=>typeof v[k]==='boolean')?Object.fromEntries(flagKeys.map(k=>[k,v[k]])):null
const poseModes=new Set(['XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE'])
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const keys=(o,k)=>obj(o)&&Object.keys(o).length===k.length&&k.every(n=>Object.hasOwn(o,n))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&dense(a,b.length)&&dense(b,b.length)&&a.every((x,i)=>x===b[i])
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const immutable=o=>{if(obj(o)||Array.isArray(o)){for(const v of Object.values(o))immutable(v);Object.freeze(o)}return o}
const sameExact=(o,reference)=>keys(o,Object.keys(reference))&&Object.entries(reference).every(([k,v])=>o[k]===v)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const rev=n=>Number.isSafeInteger(n)&&n>=0
const seq=n=>Number.isSafeInteger(n)&&n>0
const sha=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const id=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<n
const ids=(a,n)=>Array.isArray(a)&&a.length<=n&&dense(a,a.length)&&a.every((x,i)=>id(x,n)&&(!i||x>a[i-1]))
const degree=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=180&&!Object.is(x,-0)
const count=c=>dense(c,3)&&c.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=30000)&&c[0]>=3&&c[1]>=3&&c[2]>0
const loops=(n,c)=>Number.isSafeInteger(n)&&n>=3*c[2]&&n<=120000
const smooth=(n,c)=>Number.isSafeInteger(n)&&n>=0&&n<=c
const version=v=>eq(v,autoSmoothVersion)
const stack=v=>dense(v,0)
function archive(s){
 if(!keys(s,['active','selected'])||(s.active!==null&&!name(s.active))||!Array.isArray(s.selected)||s.selected.length>4096||
  !dense(s.selected,s.selected.length)||!s.selected.every(name)||new Set(s.selected).size!==s.selected.length)return null
 return {active:s.active,selected:[...s.selected]}
}
function sameArchive(a,b){const x=archive(a),y=archive(b);return !!x&&!!y&&same(x,y)}
export function autoSmoothAngleWitness(angleDegrees){
 if(!degree(angleDegrees))return null
 // Native math.radians is double deg * (pi/180), then exact float32.
 const angleRadians=Math.fround(angleDegrees*(Math.PI/180))
 return immutable({angleDegrees,angleRadians,angleBits:float32Bits(angleRadians)})
}
function exactAngle(deg,rad,bits){
 const w=autoSmoothAngleWitness(deg)
 return w&&w.angleRadians===rad&&w.angleBits===bits&&!Object.is(rad,-0)?w:null
}
export function parseAutoSmoothCommand(object,d){
 if(!name(object)||!keys(d,commandKeys)||d.mode!=='OBJECT'||!eq(d.selected,[object])||!degree(d.angleDegrees))return null
 return immutable({mode:'OBJECT',selected:[object],angleDegrees:d.angleDegrees})
}
export function parseAutoSmoothPreflight(r){
 if(!keys(r,['object','revision','sequence','selection'])||!rev(r.revision)||!seq(r.sequence))return null
 const c=parseAutoSmoothCommand(r.object,r.selection)
 return c?immutable({object:r.object,revision:r.revision,sequence:r.sequence,selection:c}):null
}
export function parseAutoSmoothConfirm(r){
 if(!keys(r,['op','object','revision','data'])||r.op!==autoSmoothOp||!rev(r.revision)||
  !keys(r.data,[...commandKeys,'sequence','proof','confirm'])||!seq(r.data.sequence)||!sha(r.data.proof)||r.data.confirm!==true)return null
 const c=parseAutoSmoothCommand(r.object,Object.fromEntries(commandKeys.map(k=>[k,r.data[k]])))
 return c?immutable({op:autoSmoothOp,object:r.object,revision:r.revision,data:{...c,sequence:r.data.sequence,proof:r.data.proof,confirm:true}}):null
}
export function parseAutoSmoothCancel(r){
 return keys(r,['object','revision','sequence','proof'])&&name(r.object)&&rev(r.revision)&&seq(r.sequence)&&sha(r.proof)?
  immutable({object:r.object,revision:r.revision,sequence:r.sequence,proof:r.proof}):null
}
function rawBits(bits,n,bound){
 if(!dense(bits,n))return null
 const a=bits.map(float32FromBits)
 return a.some(x=>x===null||Math.abs(x)>bound)?null:a
}
function transform(t){
 if(!keys(t,['matrix','matrixBits','origin','originBits','rotationMode','eulerBits','quaternionBits','axisAngleBits','scaleBits'])||!poseModes.has(t.rotationMode))return null
 const m=decodeKeepOffsetVector(t.matrix,t.matrixBits,16,1000000),p=decodeKeepOffsetVector(t.origin,t.originBits,3,1000000),
  e=rawBits(t.eulerBits,3,1000000),q=rawBits(t.quaternionBits,4,1000000),a=rawBits(t.axisAngleBits,4,1000000),s=rawBits(t.scaleBits,3,1000000)
 if(!m||!p||!e||!q||!a||!s||s.some(x=>x===0)||!eq(m.slice(12),[0,0,0,1])||!eq([3,7,11].map(i=>t.matrixBits[i]),t.originBits))return null
 const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
 if(!Number.isFinite(det)||Math.abs(det)<=1e-12)return null
 return {matrix:[...t.matrix],matrixBits:[...t.matrixBits],origin:[...t.origin],originBits:[...t.originBits],rotationMode:t.rotationMode,
  eulerBits:[...t.eulerBits],quaternionBits:[...t.quaternionBits],axisAngleBits:[...t.axisAngleBits],scaleBits:[...t.scaleBits]}
}
function cursor(t){
 if(!keys(t,['mode','location','locationBits','matrixBits','eulerBits','quaternionBits','axisAngleBits'])||!poseModes.has(t.mode))return null
 const p=decodeKeepOffsetVector(t.location,t.locationBits,3,1000000),m=rawBits(t.matrixBits,16,1000000),
  e=rawBits(t.eulerBits,3,1000000),q=rawBits(t.quaternionBits,4,1000000),a=rawBits(t.axisAngleBits,4,1000000)
 if(!p||!m||!e||!q||!a||!eq(m.slice(12),[0,0,0,1])||!eq([3,7,11].map(i=>m[i]),p))return null
 return {mode:t.mode,location:[...t.location],locationBits:[...t.locationBits],matrixBits:[...t.matrixBits],eulerBits:[...t.eulerBits],quaternionBits:[...t.quaternionBits],axisAngleBits:[...t.axisAngleBits]}
}
function stockPlan(s){return sameExact(s,autoSmoothStockExpected)?{...autoSmoothStockExpected}:null}
export function validateAutoSmoothPlan(v,object,request){
 const d=parseAutoSmoothCommand(object,request)
 if(!d||!keys(v,planKeys)||v.kind!==autoSmoothKind||v.object!==object||!name(v.mesh)||v.mode!==d.mode||!eq(v.selected,d.selected)||
  v.angleDegrees!==d.angleDegrees||!exactAngle(v.angleDegrees,v.angleRadians,v.angleBits)||!version(v.nativeVersion)||v.buildHash!==autoSmoothBuildHash||
  !count(v.count)||!loops(v.loopCount,v.count)||v.faceCount!==v.count[2]||!smooth(v.smoothBefore,v.faceCount)||v.smoothAfter!==v.faceCount||
  !ids(v.sharpEdgesBefore,v.count[1])||!sha(v.topologyDigest)||!sha(v.sourceDigest)||!sha(v.sourceDigestAfterExpected)||!sha(v.protectedDigest)||
  !stack(v.modifierStackBefore)||!pivots.has(v.pivot)||!name(v.scene)||!Number.isSafeInteger(v.frame)||Math.abs(v.frame)>2147483647||
  typeof v.subframe!=='number'||!Number.isFinite(v.subframe)||v.subframe<0||v.subframe>1||Math.fround(v.subframe)!==v.subframe)return null
 const saved=archive(v.archivedSelection),t=transform(v.transform),cur=cursor(v.cursor),s=stockPlan(v.stockExpected),f=nativeFlags(v.flags)
 if(!saved||!t||!cur||!s||!f)return null
 // Already smoothly shaded source can have same before/after source digest;
 // the first stock modifier/packed native IDs still are a real operation.
 if(v.smoothBefore<v.faceCount&&v.sourceDigest===v.sourceDigestAfterExpected)return null
 return immutable({kind:autoSmoothKind,object,mesh:v.mesh,...d,angleRadians:v.angleRadians,angleBits:v.angleBits,nativeVersion:[...v.nativeVersion],buildHash:v.buildHash,
  stockExpected:s,count:[...v.count],loopCount:v.loopCount,faceCount:v.faceCount,smoothBefore:v.smoothBefore,smoothAfter:v.smoothAfter,
  sharpEdgesBefore:[...v.sharpEdgesBefore],topologyDigest:v.topologyDigest,sourceDigest:v.sourceDigest,sourceDigestAfterExpected:v.sourceDigestAfterExpected,
  protectedDigest:v.protectedDigest,modifierStackBefore:[],scene:v.scene,frame:v.frame,subframe:v.subframe,pivot:v.pivot,flags:f,archivedSelection:saved,transform:t,cursor:cur})
}
export function validateAutoSmoothPreflight(v,raw){
 const r=parseAutoSmoothPreflight(raw)
 if(!r||!keys(v,[...planKeys,'revision','sequence','proof'])||v.revision!==r.revision||v.sequence!==r.sequence||!sha(v.proof))return null
 const plan=validateAutoSmoothPlan(Object.fromEntries(planKeys.map(k=>[k,v[k]])),r.object,r.selection)
 return plan?immutable({plan,revision:r.revision,sequence:r.sequence,proof:v.proof}):null
}
export function validateAutoSmoothCapability(meta){
 if(!keys(meta,['block','nativeVersion','buildHash','assetSha256','assetSize','structureSha256','graphSha256'])||meta.block!==null||
  !version(meta.nativeVersion)||meta.buildHash!==autoSmoothBuildHash||
  !sameExact(Object.fromEntries(['assetSha256','assetSize','structureSha256','graphSha256'].map(k=>[k,meta[k]])),
   Object.fromEntries(['assetSha256','assetSize','structureSha256','graphSha256'].map(k=>[k,autoSmoothStockExpected[k]]))))return null
 return immutable({block:null,nativeVersion:[...meta.nativeVersion],buildHash:meta.buildHash,assetSha256:meta.assetSha256,assetSize:meta.assetSize,
  structureSha256:meta.structureSha256,graphSha256:meta.graphSha256})
}
export function validateAutoSmoothContextMetadata(m){
 if(!keys(m,['block','scene','frame','subframe','pivot','flags','cursor','archivedSelection'])||m.block!==null||!name(m.scene)||
  !Number.isSafeInteger(m.frame)||Math.abs(m.frame)>2147483647||typeof m.subframe!=='number'||!Number.isFinite(m.subframe)||
  m.subframe<0||m.subframe>1||Math.fround(m.subframe)!==m.subframe||!pivots.has(m.pivot))return null
 const f=nativeFlags(m.flags),cur=cursor(m.cursor),saved=archive(m.archivedSelection)
 return f&&cur&&saved?immutable({block:null,scene:m.scene,frame:m.frame,subframe:m.subframe,pivot:m.pivot,flags:f,cursor:cur,archivedSelection:saved}):null
}
export function validateAutoSmoothSourceMetadata(m){
 if(!keys(m,['block','canAdd','mesh','count','loopCount','faceCount','smoothBefore','modifierStack','sharpEdgesBefore','topologyDigest','sourceDigest','protectedDigest'])||
  m.block!==null||m.canAdd!==true||!name(m.mesh)||!count(m.count)||!loops(m.loopCount,m.count)||m.faceCount!==m.count[2]||
  !smooth(m.smoothBefore,m.faceCount)||!stack(m.modifierStack)||!ids(m.sharpEdgesBefore,m.count[1])||
  !sha(m.topologyDigest)||!sha(m.sourceDigest)||!sha(m.protectedDigest))return null
 return immutable({block:null,canAdd:true,mesh:m.mesh,count:[...m.count],loopCount:m.loopCount,faceCount:m.faceCount,smoothBefore:m.smoothBefore,
  modifierStack:[],sharpEdgesBefore:[...m.sharpEdgesBefore],topologyDigest:m.topologyDigest,sourceDigest:m.sourceDigest,protectedDigest:m.protectedDigest})
}
function actualStock(s){
 if(!keys(s,['kind','linkedPacked','assetSha256','assetSize','structureSha256','graphSha256','relation'])||
  s.kind!==autoSmoothStockExpected.encoding||s.linkedPacked!==true||s.assetSha256!==autoSmoothStockExpected.assetSha256||
  s.assetSize!==autoSmoothStockExpected.assetSize||s.structureSha256!==autoSmoothStockExpected.structureSha256||
  s.graphSha256!==autoSmoothStockExpected.graphSha256||!sameExact(s.relation,relationExpected))return null
 return {kind:s.kind,linkedPacked:true,assetSha256:s.assetSha256,assetSize:s.assetSize,structureSha256:s.structureSha256,
  graphSha256:s.graphSha256,relation:{...relationExpected}}
}
function evaluated(e,baseCount,loopCount,authored){
 if(!keys(e,['count','loopCount','sharpEdgeCount','sharpEdges','cornerNormalsSha256'])||!eq(e.count,baseCount)||e.loopCount!==loopCount||
  !ids(e.sharpEdges,baseCount[1])||e.sharpEdgeCount!==e.sharpEdges.length||!sha(e.cornerNormalsSha256))return null
 const found=new Set(e.sharpEdges)
 if(authored.some(i=>!found.has(i)))return null
 return {count:[...e.count],loopCount:e.loopCount,sharpEdgeCount:e.sharpEdgeCount,sharpEdges:[...e.sharpEdges],cornerNormalsSha256:e.cornerNormalsSha256}
}
export function validateAutoSmoothStockMetadata(m){
 const ks=['block','mesh','count','loopCount','faceCount','smoothAfter','sharpEdges','topologyDigest','sourceDigest','protectedDigest','transform',
  'modifier','modifierStack','angleRadians','angleBits','ignoreSharpness',...Object.keys(inputExpected),'stock','evaluated']
 if(!keys(m,ks)||m.block!==null||!name(m.mesh)||!count(m.count)||!loops(m.loopCount,m.count)||m.faceCount!==m.count[2]||m.smoothAfter!==m.faceCount||
  !ids(m.sharpEdges,m.count[1])||!sha(m.topologyDigest)||!sha(m.sourceDigest)||!sha(m.protectedDigest)||!sameExact(m.modifier,modifierExpected)||
  !dense(m.modifierStack,1)||!sameExact(m.modifierStack[0],modifierExpected)||m.ignoreSharpness!==false||
  !sameExact(Object.fromEntries(Object.keys(inputExpected).map(k=>[k,m[k]])),inputExpected)||
  typeof m.angleRadians!=='number'||!Number.isFinite(m.angleRadians)||typeof m.angleBits!=='string'||!/^[0-9a-f]{8}$/.test(m.angleBits)||m.angleRadians<0||Object.is(m.angleRadians,-0)||m.angleRadians>Math.fround(Math.PI)||
  float32Bits(m.angleRadians)!==m.angleBits)return null
 const t=transform(m.transform),s=actualStock(m.stock),e=evaluated(m.evaluated,m.count,m.loopCount,m.sharpEdges)
 if(!t||!s||!e)return null
 return immutable({block:null,mesh:m.mesh,count:[...m.count],loopCount:m.loopCount,faceCount:m.faceCount,smoothAfter:m.smoothAfter,
  sharpEdges:[...m.sharpEdges],topologyDigest:m.topologyDigest,sourceDigest:m.sourceDigest,protectedDigest:m.protectedDigest,transform:t,
  modifier:{...modifierExpected},modifierStack:[{...modifierExpected}],angleRadians:m.angleRadians,angleBits:m.angleBits,
  ignoreSharpness:false,...inputExpected,stock:s,evaluated:e})
}
// Display only: actual worker native raw normal SHA is independently verified by
// worker before this check. JS never reconstructs raw normal hash from round7.
function displayWitness(mesh,p,e){
 const v=mesh.vertices,edges=mesh.edges,faces=mesh.faces,draw=mesh.evaluated
 if(!dense(v,p.count[0])||!v.every(row=>dense(row,3)&&row.every(x=>typeof x==='number'&&Number.isFinite(x)))||
  !dense(edges,p.count[1])||!edges.every(row=>dense(row,2)&&row.every(i=>id(i,p.count[0]))&&row[0]!==row[1])||
  !dense(faces,p.count[2])||!faces.every(row=>Array.isArray(row)&&row.length>=3&&row.length<=p.count[0]&&dense(row,row.length)&&
   row.every(i=>id(i,p.count[0]))&&new Set(row).size===row.length)||faces.reduce((n,row)=>n+row.length,0)!==p.loopCount||
  !keys(mesh.hidden,['v','e','f'])||!Object.values(mesh.hidden).every(stack)||
  !obj(draw)||draw.surfaceSource!=='EVALUATED'||!same(draw.vertices,v)||!same(draw.edges,edges)||!same(draw.faces,faces)||
  !keys(draw.hidden,['v','e','f'])||!Object.values(draw.hidden).every(stack)||
  !eq(draw.sharpEdges,e.sharpEdges)||draw.nativeNormalDigest!==e.cornerNormalsSha256)return false
 const triCount=p.loopCount-2*p.count[2]
 if(!dense(draw.tri,triCount)||!dense(draw.triNormals,triCount))return false
 const faceSets=faces.map(row=>new Set(row)),faceTri=faces.map(()=>new Set())
 for(let i=0;i<triCount;i++){
  const row=draw.tri[i],norms=draw.triNormals[i]
  if(!dense(row,4)||!id(row[3],p.count[2])||!row.slice(0,3).every(x=>id(x,p.count[0])&&faceSets[row[3]].has(x))||
   new Set(row.slice(0,3)).size!==3||!dense(norms,3)||!norms.every(n=>dense(n,3)&&
   n.every(x=>typeof x==='number'&&Number.isFinite(x)&&Number(x.toFixed(7))===x)&&
   Math.abs(n.reduce((s,x)=>s+x*x,0)-1)<=2.1e-5))return false
  const key=row.slice(0,3).sort((a,b)=>a-b).join(',')
  if(faceTri[row[3]].has(key))return false
  faceTri[row[3]].add(key)
 }
 return faceTri.every((s,i)=>s.size===faces[i].length-2)
}
export function validateAutoSmoothCommit(result,expected,oldRevision){
 const request=expected&&{mode:expected.mode,selected:expected.selected,angleDegrees:expected.angleDegrees}
 const p=validateAutoSmoothPlan(expected,expected?.object,request),r=result?.objectAutoSmooth
 if(!p||!obj(result)||!keys(r,[...planKeys,...actualKeys])||
  (oldRevision===undefined?Object.hasOwn(result,'revision'):!rev(oldRevision)||oldRevision===Number.MAX_SAFE_INTEGER||result.revision!==oldRevision+1)||
  !sameArchive(r.archivedSelectionBefore,p.archivedSelection)||!sameArchive(r.archivedSelectionAfter,p.archivedSelection)||
  !sameArchive(result.objectSelection,p.archivedSelection)||result.version!=='5.3.1'||result.buildHash!==autoSmoothBuildHash||
  result.scene!==p.scene||result.frame!==p.frame||result.timeline?.frame!==p.frame||result.timeline?.subframe!==p.subframe||
  result.transformPivot?.mode!==p.pivot||!eq(result.transformPivot?.cursorWorld,p.cursor.location)||!validateAutoSmoothCapability(result.objectAutoSmoothCapability)||
  r.actualSourceDigestAfter!==p.sourceDigestAfterExpected||r.actualProtectedDigest!==p.protectedDigest||
  !sameExact(r.modifier,modifierExpected)||!dense(r.modifierStackAfter,1)||!sameExact(r.modifierStackAfter[0],modifierExpected)||r.ignoreSharpness!==false||
  !sameExact(Object.fromEntries(Object.keys(inputExpected).map(k=>[k,r[k]])),inputExpected))return false
 const ctx=validateAutoSmoothContextMetadata(result.objectAutoSmoothContext)
 if(!ctx||!same(ctx,{block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:p.flags,cursor:p.cursor,archivedSelection:p.archivedSelection}))return false
 const actual=validateAutoSmoothPlan(Object.fromEntries(planKeys.map(k=>[k,r[k]])),p.object,request)
 if(!actual||!same(actual,p))return false
 const s=actualStock(r.stock),e=evaluated(r.evaluated,p.count,p.loopCount,p.sharpEdgesBefore)
 const mesh=result.mesh,meta=validateAutoSmoothStockMetadata(mesh?.objectAutoSmoothStock)
 if(!s||!e||!mesh||mesh.name!==p.object||!meta||meta.mesh!==p.mesh||!eq(meta.count,p.count)||meta.loopCount!==p.loopCount||
  meta.faceCount!==p.faceCount||meta.smoothAfter!==p.faceCount||!eq(meta.sharpEdges,p.sharpEdgesBefore)||
  meta.topologyDigest!==p.topologyDigest||meta.sourceDigest!==p.sourceDigestAfterExpected||meta.protectedDigest!==p.protectedDigest||
  !same(meta.transform,p.transform)||meta.angleRadians!==p.angleRadians||meta.angleBits!==p.angleBits||!same(meta.stock,s)||!same(meta.evaluated,e)||
  !eq(mesh.count,p.count)||!eq(mesh.position,p.transform.origin)||!eq(mesh.matrix,p.transform.matrix)||!eq(mesh.sharpEdges,p.sharpEdgesBefore)||
  !eq(mesh.modifiers,['NODES'])||!dense(mesh.modifierInfo,1)||mesh.modifierInfo[0]?.name!==modifierExpected.name||mesh.modifierInfo[0]?.kind!=='NODES'||
  !displayWitness(mesh,p,e))return false
 // First-add authority must be retired in the actual post state; no second
 // editable action, even if overall runtime/asset capability is still true.
 if(!keys(mesh.objectAutoSmooth,['block','canAdd'])||mesh.objectAutoSmooth.canAdd!==false||typeof mesh.objectAutoSmooth.block!=='string'||!mesh.objectAutoSmooth.block||mesh.objectAutoSmooth.block.length>4096)return false
 if(!Array.isArray(result.objects)||result.objects.length>4096||!dense(result.objects,result.objects.length))return false
 const names=new Set()
 for(const row of result.objects){
  if(!obj(row)||!name(row.name)||names.has(row.name))return false
  names.add(row.name)
  if(row.name===p.object&&(row.kind!=='MESH'||!eq(row.count,p.count)))return false
 }
 return names.has(p.object)
}
