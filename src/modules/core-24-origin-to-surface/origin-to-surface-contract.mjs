// CORE24 draft contract for the isolated identity-basis Surface native leaf v2.
// Validation only: actual bpy.ops.object.origin_set and the native before/
// after witnesses own the mutation. The future adapter must independently
// capture its stable protected/ownership digests and actual post-save state.
// No server/worker/UI integration, production capability or native claim.
import {float32Bits,float32FromBits,validateGeometryOriginMeshMetadata} from '../geometry-origin/geometry-origin-contract.mjs'

export const originToSurfaceOp='origin_to_surface'
export const originToSurfaceTarget='ORIGIN_CENTER_OF_MASS'
export const originToSurfaceKind='ORIGIN_SURFACE_MOVE'
export const originToSurfaceCenterSource='SURFACE_AREA'
export const originToSurfaceFeatureEnabled=(env={})=>env?.MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE==='1'&&env?.MODELER_DISABLE_ORIGIN_TO_SURFACE!=='1'
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const keys=(o,ks)=>object(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,b.length)&&a.every((x,i)=>Object.is(x,b[i]))
const wireEq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,b.length)&&a.every((x,i)=>x===b[i])
const same=(a,b)=>{
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,b.length)&&a.every((x,i)=>same(x,b[i]))
 if(object(a)||object(b))return object(a)&&object(b)&&keys(a,Object.keys(b))&&Object.keys(a).every(k=>same(a[k],b[k]))
 return Object.is(a,b)
}
const pick=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]))
const freeze=o=>{if(object(o)||Array.isArray(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&[...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const rev=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER
const seq=n=>Number.isSafeInteger(n)&&n>0
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const versionBuild=(v,b)=>eq(v,[4,3,2])&&b===null||eq(v,[5,3,1])&&b==='6dba84d904e6'
const frame=n=>Number.isSafeInteger(n)&&Math.abs(n)<=2147483647
const subframe=n=>typeof n==='number'&&Number.isFinite(n)&&0<=n&&n<=1&&Math.fround(n)===n
const f32=n=>typeof n==='number'&&Number.isFinite(n)&&Math.fround(n)===n
const rawNormal=n=>f32(n)&&!Object.is(n,-0)&&(n===0||Math.abs(n)>=2**-126)
const contextKeys=['nativeVersion','buildHash','pivot','flags','centerSource','cursor']
const sharedKeys=['mesh','nativeVersion','pivot','flags','centerSource','center','centerBits','count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','cursor','scene','frame','subframe','archivedSelection','protectedDigest']
const planKeys=['kind','target','object',...sharedKeys,'buildHash','transformBefore','transformAfterExpected','worldBits','ownershipDigest']
const metadataKeys=['block','actionBlock','mesh','count','witnessCells','positionsBits','transform','protectedDigest','ownershipDigest','worldBits']
const leafKeys=['target','object','centerSource','center','originBeforeBits','originAfterBits','positionsBeforeBits','positionsAfterBits','worldBits']
const receiptKeys=['native','actualTransform','actualProtectedDigest','actualOwnershipDigest','archivedSelectionBefore','archivedSelectionAfter']
const translation=[3,7,11]
const basisIndices=[0,1,2,4,5,6,8,9,10,12,13,14,15]
const basisBits=[1,0,0,0,1,0,0,0,1,0,0,0,1].map(float32Bits)
const zeroBits=[0,0,0].map(float32Bits),unitBits=[1,1,1].map(float32Bits)
const archive=s=>keys(s,['active','selected'])&&(s.active===null||name(s.active))&&Array.isArray(s.selected)&&s.selected.length<=4096&&dense(s.selected,s.selected.length)&&s.selected.every(name)&&new Set(s.selected).size===s.selected.length?{active:s.active,selected:[...s.selected]}:null

export function parseOriginToSurfaceCommand(d){
 return keys(d,['target','object'])&&d.target===originToSurfaceTarget&&name(d.object)?freeze({target:originToSurfaceTarget,object:d.object}):null
}
export function parseOriginToSurfacePreflight(r){
 if(!keys(r,['object','revision','sequence','selection'])||!rev(r.revision)||!seq(r.sequence))return null
 const d=parseOriginToSurfaceCommand(r.selection)
 return d&&r.object===d.object?freeze({object:d.object,revision:r.revision,sequence:r.sequence,selection:d}):null
}
export function parseOriginToSurfaceConfirm(r){
 if(!keys(r,['op','object','revision','data'])||r.op!==originToSurfaceOp||!rev(r.revision)||
  !keys(r.data,['target','object','sequence','proof','confirm'])||!seq(r.data.sequence)||!sha(r.data.proof)||r.data.confirm!==true)return null
 const d=parseOriginToSurfaceCommand(pick(r.data,['target','object']))
 return d&&r.object===d.object?freeze({op:originToSurfaceOp,object:d.object,revision:r.revision,data:{...d,sequence:r.data.sequence,proof:r.data.proof,confirm:true}}):null
}
export function parseOriginToSurfaceCancel(r){
 return keys(r,['object','revision','sequence','proof'])&&name(r.object)&&rev(r.revision)&&seq(r.sequence)&&sha(r.proof)?freeze({...r}):null
}

// Every finite binary32 is an exact signed integer multiple of 2^-149.
// BigInt permits a true dyadic equality test even when a double sum would
// erase a small delta at a large location. This is certificate arithmetic,
// not a browser-side origin/mesh operation.
function units(bits){
 const value=float32FromBits(bits)
 if(value===null)throw Error('invalid native f32')
 const u=parseInt(bits.slice(6,8)+bits.slice(4,6)+bits.slice(2,4)+bits.slice(0,2),16)
 const sign=u>>>31,exponent=(u>>>23)&255,fraction=u&0x7fffff
 const mag=exponent===0?BigInt(fraction):BigInt(0x800000|fraction)<<BigInt(exponent-1)
 return sign?-mag:mag
}
function rawVector(bits,n,bound,{normal=true}={}){
 if(!dense(bits,n))return null
 const v=bits.map(float32FromBits)
 return v.some(x=>x===null||Math.abs(x)>bound||(normal&&!rawNormal(x)))?null:v
}
function rowsBits(bits,n,bound,opts){
 if(!Number.isSafeInteger(n)||n<1||n>1024||!dense(bits,n))return null
 const rows=bits.map(p=>rawVector(p,3,bound,opts))
 return rows.some(p=>!p)?null:rows
}
function identity(t){
 return t&&t.rotationMode==='XYZ'&&eq(t.eulerBits,zeroBits)&&eq(t.scaleBits,unitBits)&&
  eq(basisIndices.map(i=>t.matrixBits[i]),basisBits)&&eq(translation.map(i=>t.matrixBits[i]),t.originBits)&&
  !!rawVector(t.originBits,3,1000)&&wireEq(t.origin,t.originBits.map(float32FromBits))
}
function expectedTransform(a,b){
 const m=[...a.matrixBits]
 translation.forEach((i,j)=>{m[i]=b[j]})
 return {...a,originBits:[...b],origin:b.map(float32FromBits),matrixBits:m,matrix:m.map(float32FromBits)}
}
function worldOf(positionBits,originBits){
 return positionBits.map(row=>row.map((p,i)=>float32Bits(Math.fround(float32FromBits(p)+float32FromBits(originBits[i])))))
}
function exactCompensation(p,q,c,t,u,w){
 if(!rawVector(c,3,1000)||!rawVector(t,3,1000)||!rawVector(u,3,1000)||
  !rowsBits(p,p.length,1000)||!rowsBits(q,p.length,1000)||!rowsBits(w,p.length,2000)||
  eq(t,u)||!c.some(x=>x!=='00000000'))return false
 try{
  for(let i=0;i<3;i++)if(units(t[i])+units(c[i])!==units(u[i]))return false
  const seen=new Map()
  for(let k=0;k<p.length;k++){
   const before=p[k].join(':'),after=q[k].join(':')
   if(seen.has(after)&&seen.get(after)!==before)return false
   seen.set(after,before)
   for(let i=0;i<3;i++)if(units(p[k][i])-units(c[i])!==units(q[k][i])||
    units(p[k][i])+units(t[i])!==units(q[k][i])+units(u[i]))return false
  }
  return same(w,worldOf(p,t))&&same(w,worldOf(q,u))
 }catch{return false}
}
// Exact *mathematical* surface certificate, independent of native two-stage
// FLOAT32 face/global source rounding. Native leaf owns that extra admission
// and the mutation; this never emits a substitute center or writes geometry.
function surfaceCenterMatches(topology,positionBits,centerBits){
 try{
  const p=positionBits.map(row=>row.map(units)),c=centerBits.map(units)
  let total=0n,weighted=[0n,0n,0n]
  for(const face of topology.faces){
   const [a,b,d]=face.map(i=>p[i]),u=a.map((x,i)=>x-b[i]),v=b.map((x,i)=>x-d[i])
   const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   const axes=cross.map((x,i)=>x!==0n?i:-1).filter(i=>i>=0)
   if(axes.length!==1)return false
   const axis=axes[0];if(a[axis]!==b[axis]||a[axis]!==d[axis])return false
   const area=cross[axis]<0n?-cross[axis]:cross[axis] // common twice-area units
   total+=area
   for(let i=0;i<3;i++)weighted[i]+=area*(a[i]+b[i]+d[i])
  }
  return total>0n&&weighted.every((x,i)=>x===3n*total*c[i])
 }catch{return false}
}
const pivots=new Set(['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'])
const rotationModes=new Set(['XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE'])
const flagsKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
function nativeCursor(o){
 if(!keys(o,['mode','location','locationBits','matrixBits','eulerBits','quaternionBits','axisAngleBits'])||!rotationModes.has(o.mode))return null
 const p=rawVector(o.locationBits,3,1000,{normal:false}),m=rawVector(o.matrixBits,16,1000000,{normal:false})
 if(!p||!m||!wireEq(o.location,p)||!wireEq(m.slice(12),[0,0,0,1])||!wireEq(translation.map(i=>m[i]),p)||
  !rawVector(o.eulerBits,3,1000000,{normal:false})||!rawVector(o.quaternionBits,4,1000000,{normal:false})||
  !rawVector(o.axisAngleBits,4,1000000,{normal:false}))return null
 return {mode:o.mode,location:[...o.location],locationBits:[...o.locationBits],matrixBits:[...o.matrixBits],
  eulerBits:[...o.eulerBits],quaternionBits:[...o.quaternionBits],axisAngleBits:[...o.axisAngleBits]}
}
function surfaceTopology(t,count,cells){
 if(!keys(t,['edges','faces','hidden'])||!dense(count,3)||count[2]<1||count[2]>4096||
  !dense(t.edges,count[1])||!dense(t.faces,count[2])||!keys(t.hidden,['v','e','f'])||
  cells<count.reduce((n,x)=>n+x,3*count[2]))return null
 const id=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<n
 const ordered=(a,n)=>Array.isArray(a)&&a.length<=n&&dense(a,a.length)&&a.every((v,i)=>id(v,n)&&(!i||v>a[i-1]))
 if(!t.edges.every(e=>dense(e,2)&&e.every(i=>id(i,count[0]))&&e[0]!==e[1])||
  !t.faces.every(f=>dense(f,3)&&f.every(i=>id(i,count[0]))&&new Set(f).size===3)||
  !['v','e','f'].every((k,i)=>ordered(t.hidden[k],count[i])))return null
 return {edges:t.edges.map(e=>[...e]),faces:t.faces.map(f=>[...f]),hidden:{v:[...t.hidden.v],e:[...t.hidden.e],f:[...t.hidden.f]}}
}
function nativeMetadata(v){
 if(!keys(v,metadataKeys)||!sha(v.ownershipDigest)||
  v.actionBlock!==null&&(typeof v.actionBlock!=='string'||!v.actionBlock.trim()))return null
 const shared=validateGeometryOriginMeshMetadata(pick(v,metadataKeys.filter(k=>!['ownershipDigest','worldBits'].includes(k))))
 if(!shared||shared.count[2]<1||shared.count[2]>4096||!identity(shared.transform)||!rowsBits(shared.positionsBits,shared.count[0],1000)||
  !rowsBits(v.worldBits,shared.count[0],2000)||!same(v.worldBits,worldOf(shared.positionsBits,shared.transform.originBits)))return null
 return freeze({...shared,ownershipDigest:v.ownershipDigest,worldBits:v.worldBits.map(p=>[...p])})
}
export const validateOriginToSurfaceMeshMetadata=nativeMetadata
export function validateOriginToSurfaceContextMetadata(v){
 if(!keys(v,['block',...contextKeys])||v.block!==null||!versionBuild(v.nativeVersion,v.buildHash)||
  !pivots.has(v.pivot)||v.centerSource!==originToSurfaceCenterSource||!keys(v.flags,flagsKeys)||
  !flagsKeys.every(k=>v.flags[k]===false))return null
 const cursor=nativeCursor(v.cursor)
 return cursor?freeze({block:null,nativeVersion:[...v.nativeVersion],buildHash:v.buildHash,pivot:v.pivot,
  flags:Object.fromEntries(flagsKeys.map(k=>[k,false])),centerSource:originToSurfaceCenterSource,cursor}):null
}
export function validateOriginToSurfacePlan(v,command){
 const d=parseOriginToSurfaceCommand(command)
 if(!d||!keys(v,planKeys)||v.kind!==originToSurfaceKind||v.target!==d.target||v.object!==d.object||
  !name(v.scene)||!frame(v.frame)||!subframe(v.subframe)||!sha(v.protectedDigest)||!sha(v.ownershipDigest))return null
 const ctx=validateOriginToSurfaceContextMetadata({block:null,...pick(v,contextKeys)}),saved=archive(v.archivedSelection)
 const common={block:null,actionBlock:null,mesh:v.mesh,count:v.count,witnessCells:v.witnessCells,
  protectedDigest:v.protectedDigest,ownershipDigest:v.ownershipDigest,worldBits:v.worldBits}
 const before=nativeMetadata({...common,positionsBits:v.positionsBeforeBits,transform:v.transformBefore})
 const after=nativeMetadata({...common,positionsBits:v.positionsAfterBits,transform:v.transformAfterExpected})
 if(!ctx||!saved||!before||!after)return null
 const topology=surfaceTopology(v.topology,before.count,before.witnessCells)
 const center=rawVector(v.centerBits,3,1000)
 if(!topology||!center||!wireEq(v.center,center)||
  !surfaceCenterMatches(topology,before.positionsBits,v.centerBits)||
  !same(after.transform,expectedTransform(before.transform,after.transform.originBits))||
  !exactCompensation(before.positionsBits,after.positionsBits,v.centerBits,before.transform.originBits,after.transform.originBits,before.worldBits))return null
 return freeze({kind:originToSurfaceKind,...d,mesh:before.mesh,...pick(ctx,contextKeys),
  center:[...center],centerBits:[...v.centerBits],count:[...before.count],witnessCells:before.witnessCells,
  positionsBeforeBits:before.positionsBits,positionsAfterBits:after.positionsBits,topology,
  scene:v.scene,frame:v.frame,subframe:v.subframe,archivedSelection:saved,protectedDigest:before.protectedDigest,
  transformBefore:before.transform,transformAfterExpected:after.transform,worldBits:before.worldBits,ownershipDigest:before.ownershipDigest})
}
export function validateOriginToSurfacePreflight(v,rawRequest){
 const r=parseOriginToSurfacePreflight(rawRequest)
 if(!r||!keys(v,[...planKeys,'revision','sequence','proof'])||v.revision!==r.revision||v.sequence!==r.sequence||!sha(v.proof))return null
 const plan=validateOriginToSurfacePlan(pick(v,planKeys),r.selection)
 return plan?freeze({plan,revision:r.revision,sequence:r.sequence,proof:v.proof}):null
}
function nativeReceipt(v,p){
 if(!keys(v,leafKeys)||v.object!==p.object||v.target!==p.target||v.centerSource!==p.centerSource||
  !wireEq(v.center,p.center)||!eq(v.originBeforeBits,p.transformBefore.originBits)||!eq(v.originAfterBits,p.transformAfterExpected.originBits)||
  !same(v.positionsBeforeBits,p.positionsBeforeBits)||!same(v.positionsAfterBits,p.positionsAfterBits)||!same(v.worldBits,p.worldBits))return null
 return freeze({target:p.target,object:p.object,centerSource:p.centerSource,center:[...v.center],
  originBeforeBits:[...v.originBeforeBits],originAfterBits:[...v.originAfterBits],positionsBeforeBits:v.positionsBeforeBits.map(x=>[...x]),
  positionsAfterBits:v.positionsAfterBits.map(x=>[...x]),worldBits:v.worldBits.map(x=>[...x])})
}
export function validateOriginToSurfaceNativeReceipt(v,expected){
 const p=validateOriginToSurfacePlan(expected,expected&&pick(expected,['target','object']))
 if(!p||!keys(v,receiptKeys)||v.actualProtectedDigest!==p.protectedDigest||v.actualOwnershipDigest!==p.ownershipDigest||
  !same(archive(v.archivedSelectionBefore),p.archivedSelection)||!same(archive(v.archivedSelectionAfter),p.archivedSelection))return null
 const native=nativeReceipt(v.native,p)
 const actual=nativeMetadata({block:null,actionBlock:null,mesh:p.mesh,count:p.count,witnessCells:p.witnessCells,positionsBits:p.positionsAfterBits,
  transform:v.actualTransform,protectedDigest:v.actualProtectedDigest,ownershipDigest:v.actualOwnershipDigest,worldBits:native?.worldBits})
 return native&&actual&&same(actual.transform,p.transformAfterExpected)?freeze({native,actualTransform:actual.transform,
  actualProtectedDigest:v.actualProtectedDigest,actualOwnershipDigest:v.actualOwnershipDigest,
  archivedSelectionBefore:archive(v.archivedSelectionBefore),archivedSelectionAfter:archive(v.archivedSelectionAfter)}):null
}

// Native snapshots round display coordinates with Python round(f32,7).
// Exact dyadic -> decimal rounding, nearest ties even; avoid a permissive
// epsilon or trusting a correlated pre/post display. Raw bits still authority.
function roundedDisplay(bits){
 const n=units(bits)*10000000n,d=1n<<149n,neg=n<0n,a=neg?-n:n
 let q=a/d;const r=a%d
 if(2n*r>d||2n*r===d&&(q&1n)!==0n)q++
 return Number(neg?-q:q)/1e7
}
function displayPositions(rows,bits){
 return dense(rows,bits.length)&&rows.every((p,i)=>dense(p,3)&&p.every((x,j)=>typeof x==='number'&&Number.isFinite(x)&&x===roundedDisplay(bits[i][j])))
}
function geometryDisplay(r,count){
 const validCount=dense(count,3)&&count.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=120000)
 if(!validCount||!dense(r.vertices,count[0])||!dense(r.edges,count[1])||!dense(r.faces,count[2])||
  !keys(r.hidden,['v','e','f'])||!r.vertices.every(x=>dense(x,3)&&x.every(n=>typeof n==='number'&&Number.isFinite(n))))return false
 const id=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<n
 const indexed=(a,n)=>Array.isArray(a)&&a.length<=n&&dense(a,a.length)&&a.every((v,i)=>id(v,n)&&(!i||v>a[i-1]))
 if(!r.edges.every(e=>dense(e,2)&&e.every(i=>id(i,count[0]))&&e[0]!==e[1])||
  !['v','e','f'].every((k,i)=>indexed(r.hidden[k],count[i])))return false
 let triangles=0
 for(const face of r.faces){
  if(!Array.isArray(face)||face.length<3||face.length>count[0]||!dense(face,face.length)||!face.every(i=>id(i,count[0]))||new Set(face).size!==face.length)return false
  triangles+=face.length-2;if(triangles>120000)return false
 }
 if(!dense(r.tri,triangles))return false
 // Both scoped native sources emit a 3-corner face in its exact loop
 // order (0,1,2), at the deterministic face triangle offset. RNA returns
 // those vertex indices in order. Reject reverse, cyclic rotation, or
 // changed face-group order, even if both public snapshots echo them.
 // Peer n-gons retain their actual published triangulation and membership;
 // this validator does not reproduce native polyfill or quad flipping.
 let offset=0
 for(let i=0;i<r.faces.length;i++){
  const face=r.faces[i],members=new Set(face)
  for(let j=0;j<face.length-2;j++){
   const tri=r.tri[offset++]
   if(!dense(tri,4)||tri[3]!==i||new Set(tri.slice(0,3)).size!==3||
    !tri.slice(0,3).every(v=>members.has(v))||
    face.length===3&&!eq(tri.slice(0,3),face))return false
  }
 }
 if(Object.hasOwn(r,'triNormals')&&(!dense(r.triNormals,triangles)||!r.triNormals.every(t=>dense(t,3)&&
  t.every(n=>dense(n,3)&&n.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1)))))return false
 return true
}
const publicRows=['name','kind','collections','parent','hidden','viewportHidden','viewportGloballyHidden','renderHidden','renderVisibilityEditable','selectableInView','inspection','count','editable']
const sourceKeys=['name','count','editable','edges','faces','hidden','tri','rotation','scale','dimensions','transformLocks','objectHidden',
 'meshUsers','sharedObjectTransform','mirror','vertexGroupInfo','uvInfo','uvRoleInfo','materialSlotInfo','materialColors',
 'sharpEdges','seamEdges','faceMaterialKeys','modifiers','modifierInfo','edgeFaceCounts','nonManifoldEdges','looseGeometry','evaluated']
const stableTop=['timeline','objectSelection','transformPivot','sceneCamera','layout']
function has(o,ks){return object(o)&&ks.every(k=>Object.hasOwn(o,k))}
function safeCopy(v){
 // Bounded, JSON-compatible deep local capture, including local signed zero.
 // No alias to mutable live state; no arbitrary prototypes/functions.
 let cells=0
 const clone=(x,depth)=>{
  if(++cells>2000000||depth>32)throw Error('public witness budget')
  if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return x
  if(Array.isArray(x)){
   if(x.length>120000||!dense(x,x.length))throw Error('invalid public array')
   return x.map(y=>clone(y,depth+1))
  }
  if(object(x))return Object.fromEntries(Object.entries(x).map(([k,y])=>[k,clone(y,depth+1)]))
  throw Error('non-JSON public witness')
 }
 return clone(v,0)
}
function readback(state,p,{after=false,rawWorker=false}={}){
 try{
  if(!has(state,[...stableTop,'scene','frame','version','buildHash','mesh','objects','context','originToSurfaceContext',
   ...(!rawWorker?['originToSurfaceEnabled']:[])])||!has(state.timeline,['frame','subframe'])||!Array.isArray(state.layout)||state.layout.length>4096||!dense(state.layout,state.layout.length)||
   !(state.sceneCamera===null||object(state.sceneCamera))||(!rawWorker&&state.originToSurfaceEnabled!==true)||state.scene!==p.scene||state.frame!==p.frame||
   state.timeline?.frame!==p.frame||state.timeline?.subframe!==p.subframe||state.version!==p.nativeVersion.join('.')||state.buildHash!==p.buildHash||
   !same(archive(state.objectSelection),p.archivedSelection)||!keys(state.transformPivot,['mode','cursorWorld'])||
   state.transformPivot.mode!==p.pivot||!wireEq(state.transformPivot.cursorWorld,p.cursor.location))return null
  const context=validateOriginToSurfaceContextMetadata(state.originToSurfaceContext)
  if(!context||!same(context,{block:null,...pick(p,contextKeys)}))return null
  const m=state.mesh,meta=validateOriginToSurfaceMeshMetadata(m?.originToSurface)
  const t=after?p.transformAfterExpected:p.transformBefore,bits=after?p.positionsAfterBits:p.positionsBeforeBits
  if(!meta||(after?meta.actionBlock===null:meta.actionBlock!==null)||meta.mesh!==p.mesh||!eq(meta.count,p.count)||meta.witnessCells!==p.witnessCells||
   meta.protectedDigest!==p.protectedDigest||meta.ownershipDigest!==p.ownershipDigest||!same(meta.positionsBits,bits)||!same(meta.worldBits,p.worldBits)||!same(meta.transform,t))return null
  if(!has(m,[...sourceKeys,'vertices','position','matrix','originToSurface'])||m.name!==p.object||m.editable!==true||m.objectHidden!==false||m.meshUsers!==1||
   m.mirror!==false||m.sharedObjectTransform!==false||!dense(m.modifiers,0)||!dense(m.modifierInfo,0)||m.evaluated!==null||
   !eq(m.count,p.count)||!wireEq(m.matrix,t.matrix)||!wireEq(m.position,t.origin)||
   !wireEq(m.rotation,[0,0,0])||!wireEq(m.scale,[1,1,1])||
   !keys(m.transformLocks,['position','rotation','scale'])||!Object.values(m.transformLocks).every(x=>eq(x,[false,false,false]))||
   !displayPositions(m.vertices,bits)||!geometryDisplay(m,p.count)||!same(m.edges,p.topology.edges)||!same(m.faces,p.topology.faces)||!same(m.hidden,p.topology.hidden))return null
  const all=state.objects
  if(!Array.isArray(all)||all.length>4096||!dense(all,all.length)||!all.every(r=>has(r,publicRows)&&name(r.name))||new Set(all.map(r=>r.name)).size!==all.length)return null
  const map=new Map(all.map(r=>[r.name,r])),row=map.get(p.object)
  if(!row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||row.viewportGloballyHidden!==false||
   row.selectableInView!==true||row.parent!==null||row.inspection!==null||!dense(row.collections,1)||!name(row.collections[0])||!eq(row.count,p.count)||
   (p.archivedSelection.active!==null&&!map.has(p.archivedSelection.active))||p.archivedSelection.selected.some(n=>!map.has(n)))return null
  // Context can omit peers under its established render budget. Preserve its
  // actual presence/order/whole payload, never fabricate unseen geometry.
  const peers=state.context
  if(!Array.isArray(peers)||peers.length>24||!dense(peers,peers.length)||new Set(peers.map(r=>r?.name)).size!==peers.length)return null
  for(const r of peers){
   if(!object(r)||r.name===p.object||!map.has(r.name)||map.get(r.name).kind!==r.kind||
    !dense(r.matrix,16)||!r.matrix.every(f32)||!wireEq(r.matrix.slice(12),[0,0,0,1]))return null
   if(r.kind==='MESH'&&(r.surfaceSource!=='ORIGINAL'||!geometryDisplay(r,map.get(r.name).count)))return null
  }
  // Freeze all stable presentation fields. Only three top-level source fields
  // (local vertices, location and matrix) were separately checked against
  // native expected values above. Target eval must remain null in v2 scope.
  return safeCopy({source:{...pick(m,sourceKeys),...(Object.hasOwn(m,'triNormals')?{triNormals:m.triNormals}:{})},
   objects:all.map(r=>pick(r,publicRows)),peers,context,top:pick(state,stableTop)})
 }catch{return null}
}
export function matchOriginToSurfacePlanReadback(expected,state,{rawWorker=false}={}){
 const p=validateOriginToSurfacePlan(expected,expected&&pick(expected,['target','object']))
 return !!p&&!!readback(state,p,{rawWorker})
}
const issued=new WeakSet()
export function captureOriginToSurfacePublicBefore(state,expected,{rawWorker=false}={}){
 const p=validateOriginToSurfacePlan(expected,expected&&pick(expected,['target','object']))
 if(!p||(rawWorker?Object.hasOwn(state??{},'revision'):!Object.hasOwn(state??{},'revision')||!rev(state?.revision)))return null
 const display=readback(state,p,{rawWorker})
 if(!display)return null
 const before=freeze({plan:p,revision:rawWorker?null:state.revision,rawWorker,display})
 issued.add(before);return before
}
export function isOriginToSurfacePublicBefore(before,expected,revision){
 const p=validateOriginToSurfacePlan(expected,expected&&pick(expected,['target','object']))
 return !!p&&issued.has(before)&&before.rawWorker===(revision===undefined)&&before.revision===(revision===undefined?null:revision)&&same(before.plan,p)
}
// Server raw and shaped states are the same native snapshot (shape() is a
// shallow top-level projection); no independent public display authority.
export function matchOriginToSurfaceBeforePair(raw,before){
 return issued.has(raw)&&issued.has(before)&&raw.rawWorker===true&&raw.revision===null&&
  before.rawWorker===false&&rev(before.revision)&&same(raw.plan,before.plan)&&same(raw.display,before.display)
}
export function validateOriginToSurfaceCommit(result,expected,oldRevision,before){
 const rawWorker=oldRevision===undefined
 if(!object(result)||Object.hasOwn(result,'objectGeometryOrigin')||Object.hasOwn(result,'objectOriginToGeometry')||
  (rawWorker?Object.hasOwn(result,'revision'):!Object.hasOwn(result,'revision')||!rev(oldRevision)||result.revision!==oldRevision+1)||
  !isOriginToSurfacePublicBefore(before,expected,oldRevision))return false
 const p=before.plan,native=validateOriginToSurfaceNativeReceipt(result.objectOriginToSurface,p)
 const display=native&&readback(result,p,{after:true,rawWorker})
 return !!display&&same(display,before.display)
}
