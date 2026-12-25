// CORE25 draft contract for the isolated identity-basis Volume native leaf v2 (guarded native not yet executed).
// Validation only: actual bpy.ops.object.origin_set and the native before/
// after witnesses own the mutation. The future adapter must independently
// capture its stable protected/ownership digests and actual post-save state.
// No server/worker/UI integration, production capability or native claim.
import {float32Bits,float32FromBits,validateGeometryOriginMeshMetadata,validateGeometryOriginContextMetadata} from '../geometry-origin/geometry-origin-contract.mjs'
import {validateOriginToGeometryMeshMetadata,validateOriginToGeometryContextMetadata} from '../core-23-origin-to-geometry/origin-to-geometry-contract.mjs'
import {validateOriginToSurfaceMeshMetadata,validateOriginToSurfaceContextMetadata} from '../core-24-origin-to-surface/origin-to-surface-contract.mjs'
import {validateAutoSmoothSourceMetadata,validateAutoSmoothCapability,validateAutoSmoothContextMetadata} from '../core-21-auto-smooth/auto-smooth-contract.mjs'

export const originToVolumeOp='origin_to_volume'
export const originToVolumeTarget='ORIGIN_CENTER_OF_VOLUME'
export const originToVolumeKind='ORIGIN_VOLUME_MOVE'
export const originToVolumeCenterSource='VOLUME'
export const originToVolumeFeatureEnabled=(env={})=>env?.MODELER_ENABLE_DRAFT_ORIGIN_TO_VOLUME==='1'&&env?.MODELER_DISABLE_ORIGIN_TO_VOLUME!=='1'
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
const planKeys=['kind','target','object',...sharedKeys,'buildHash','transformBefore','transformAfterExpected','worldBits','ownershipDigest','shellFamily','stockTopology']
const metadataKeys=['block','actionBlock','mesh','count','witnessCells','positionsBits','transform','protectedDigest','ownershipDigest','worldBits','shellFamily']
const leafKeys=['target','object','centerSource','center','originBeforeBits','originAfterBits','positionsBeforeBits','positionsAfterBits','worldBits']
const receiptKeys=['native','actualTransform','actualProtectedDigest','actualOwnershipDigest','archivedSelectionBefore','archivedSelectionAfter']
const translation=[3,7,11]
const basisIndices=[0,1,2,4,5,6,8,9,10,12,13,14,15]
const basisBits=[1,0,0,0,1,0,0,0,1,0,0,0,1].map(float32Bits)
const zeroBits=[0,0,0].map(float32Bits),unitBits=[1,1,1].map(float32Bits)
const archive=s=>keys(s,['active','selected'])&&(s.active===null||name(s.active))&&Array.isArray(s.selected)&&s.selected.length<=4096&&dense(s.selected,s.selected.length)&&s.selected.every(name)&&new Set(s.selected).size===s.selected.length?{active:s.active,selected:[...s.selected]}:null

export function parseOriginToVolumeCommand(d){
 return keys(d,['target','object'])&&d.target===originToVolumeTarget&&name(d.object)?freeze({target:originToVolumeTarget,object:d.object}):null
}
export function parseOriginToVolumePreflight(r){
 if(!keys(r,['object','revision','sequence','selection'])||!rev(r.revision)||!seq(r.sequence))return null
 const d=parseOriginToVolumeCommand(r.selection)
 return d&&r.object===d.object?freeze({object:d.object,revision:r.revision,sequence:r.sequence,selection:d}):null
}
export function parseOriginToVolumeConfirm(r){
 if(!keys(r,['op','object','revision','data'])||r.op!==originToVolumeOp||!rev(r.revision)||
  !keys(r.data,['target','object','sequence','proof','confirm'])||!seq(r.data.sequence)||!sha(r.data.proof)||r.data.confirm!==true)return null
 const d=parseOriginToVolumeCommand(pick(r.data,['target','object']))
 return d&&r.object===d.object?freeze({op:originToVolumeOp,object:d.object,revision:r.revision,data:{...d,sequence:r.data.sequence,proof:r.data.proof,confirm:true}}):null
}
export function parseOriginToVolumeCancel(r){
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
// Independent exact mathematical *volume* certificate in common 2^-149
// coordinate units. Only exact closed tetra or square pyramid. Native leaf
// exclusively owns the additional ordered-f32 simulation and actual operator.
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0n)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const det=(a,b,c)=>dot(cross(a,b),c)
const undirected=(u,v)=>u<v?`${u}:${v}`:`${v}:${u}`
const faceKey=f=>[...f].sort((a,b)=>a-b).join(':')
const directedFaces=f=>f.map((u,i)=>[u,f[(i+1)%f.length]])
function cardinality(count,family){return eq(count,[4,6,4])&&family==='TETRAHEDRON'||eq(count,[5,9,6])&&family==='SQUARE_PYRAMID'}
function connected(graph){const keys=[...graph.keys()];if(!keys.length)return false;const seen=new Set(),stack=[keys[0]];while(stack.length){const n=stack.pop();if(seen.has(n))continue;seen.add(n);for(const k of graph.get(n))stack.push(k)}return seen.size===keys.length}
function closeShell(n,edges,faces){
 const nativeEdges=new Set(edges.map(e=>undirected(...e))),triangles=new Set(faces.map(faceKey));if(nativeEdges.size!==edges.length||triangles.size!==faces.length||new Set(faces.flat()).size!==n)return false
 const use=new Map(),adj=new Map(faces.map((_,i)=>[i,new Set()]))
 faces.forEach((f,i)=>directedFaces(f).forEach(([u,v])=>{const k=undirected(u,v),rows=use.get(k)??[];rows.push([i,u,v]);use.set(k,rows)}))
 if(use.size!==nativeEdges.size||[...use.keys()].some(k=>!nativeEdges.has(k)))return false
 for(const rows of use.values()){if(rows.length!==2)return false;const [[i,u,v],[j,x,y]]=rows;if(i===j||u!==y||v!==x)return false;adj.get(i).add(j);adj.get(j).add(i)}
 if(!connected(adj))return false
 for(let i=0;i<n;i++){const graph=new Map(),linkKeys=new Set();for(const f of faces.filter(row=>row.includes(i))){const [a,b]=f.filter(v=>v!==i),k=undirected(a,b);if(linkKeys.has(k))return false;linkKeys.add(k);for(const [u,v]of [[a,b],[b,a]]){const neighbors=graph.get(u)??new Set();neighbors.add(v);graph.set(u,neighbors)}}if(linkKeys.size<3||[...graph.values()].some(x=>x.size!==2)||!connected(graph))return false}
 return true
}
function squareBase(P,faces,apex){
 // Recover the square from two existing oriented base triangles, never
 // infer an arbitrary proxy from the convex hull or distinct vertex mean.
 const base=faces.filter(f=>!f.includes(apex)),sides=faces.filter(f=>f.includes(apex));if(base.length!==2||sides.length!==4||new Set(base.flat()).size!==4)return null
 const incidence=new Map();for(const f of base)for(const [u,v]of directedFaces(f)){const k=undirected(u,v),a=incidence.get(k)??[];a.push([u,v]);incidence.set(k,a)}
 const diag=[...incidence.values()].filter(x=>x.length===2),boundary=[...incidence.values()].filter(x=>x.length===1).map(x=>x[0]);if(incidence.size!==5||diag.length!==1||diag[0][0][0]!==diag[0][1][1]||diag[0][0][1]!==diag[0][1][0]||boundary.length!==4)return null
 const next=new Map(boundary);if(next.size!==4||new Set(next.values()).size!==4||next.has(apex)||[...next.values()].includes(apex))return null
 const start=Math.min(...next.keys()),cycle=[start];for(let i=0;i<3;i++){const u=next.get(cycle.at(-1));if(u===undefined)return null;cycle.push(u)}if(new Set(cycle).size!==4||next.get(cycle[3])!==start)return null
 const required=new Set(directedFaces(cycle).map(([u,v])=>faceKey([apex,u,v])));if(sides.some(f=>!required.has(faceKey(f))))return null
 const [a,b,c]=base[0].map(i=>P[i]),normal=cross(sub(b,a),sub(c,a));if(!normal.some(x=>x!==0n)||cycle.some(i=>dot(normal,sub(P[i],a))!==0n)||dot(normal,sub(P[apex],a))===0n)return null
 const edges=directedFaces(cycle).map(([u,v])=>sub(P[v],P[u])),lengths=edges.map(e=>dot(e,e));if(lengths[0]===0n||lengths.some(l=>l!==lengths[0])||edges.some((e,i)=>dot(e,edges[(i+1)%4])!==0n))return null
 for(const [i,[u,v]]of directedFaces(cycle).entries())if(cycle.some(j=>j!==u&&j!==v&&dot(normal,cross(edges[i],sub(P[j],P[u])))<=0n))return null
 return cycle
}
function volumeCenterMatches(topology,positionBits,centerBits,family){try{
 const P=positionBits.map(r=>r.map(units)),C=centerBits.map(units),n=P.length,faces=topology.faces
 if(!cardinality([n,topology.edges.length,faces.length],family)||new Set(P.map(r=>r.join(':'))).size!==n||!closeShell(n,topology.edges,faces))return false
 let orientation=0
 for(const f of faces){const [a,b,c]=f.map(i=>P[i]),normal=cross(sub(b,a),sub(c,a));if(!normal.some(x=>x!==0n))return false;const strict=new Set(P.flatMap((v,i)=>f.includes(i)?[]:(()=>{const d=dot(normal,sub(v,a));return d===0n?[]:[d>0n?1:-1]})()));if(strict.size!==1)return false;const s=-[...strict][0];if(orientation&&orientation!==s)return false;orientation=s}
 if(family==='TETRAHEDRON'){
  const expected=new Set(P.map((_,i)=>faceKey(P.map((_,j)=>j).filter(j=>j!==i))));if(faces.some(f=>!expected.has(faceKey(f)))||C.some((x,j)=>4n*x!==P.reduce((t,r)=>t+r[j],0n)))return false
 }else{
  const bases=P.map((_,i)=>[i,squareBase(P,faces,i)]).filter(x=>x[1]!==null);if(bases.length!==1)return false;const [[apex,cycle]]=bases
  // Independent analytic centroid: (3*mean(square)+apex)/4.
  if(C.some((x,j)=>16n*x!==3n*cycle.reduce((t,i)=>t+P[i][j],0n)+4n*P[apex][j]))return false
 }
 const weights=faces.map(f=>det(...f.map(i=>P[i]))),total=weights.reduce((t,x)=>t+x,0n)
 if(total*BigInt(orientation)<=0n)return false
 return C.every((x,j)=>4n*total*x===weights.reduce((t,k,i)=>t+k*faces[i].reduce((acc,v)=>acc+P[v][j],0n),0n))
}catch{return false}}
const pivots=new Set(['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'])
const rotationModes=new Set(['XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE'])
const flagsKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
function nativeCursor(o){
 if(!keys(o,['mode','location','locationBits','matrixBits','eulerBits','quaternionBits','axisAngleBits'])||!rotationModes.has(o.mode))return null
 const p=rawVector(o.locationBits,3,1000,{normal:false}),m=rawVector(o.matrixBits,16,1000000,{normal:false})
 if(!p||!m||!wireEq(o.location,p)||!wireEq(m.slice(12),[0,0,0,1])||!eq(translation.map(i=>o.matrixBits[i]),o.locationBits)||
  !rawVector(o.eulerBits,3,1000000,{normal:false})||!rawVector(o.quaternionBits,4,1000000,{normal:false})||
  !rawVector(o.axisAngleBits,4,1000000,{normal:false}))return null
 return {mode:o.mode,location:[...o.location],locationBits:[...o.locationBits],matrixBits:[...o.matrixBits],
  eulerBits:[...o.eulerBits],quaternionBits:[...o.quaternionBits],axisAngleBits:[...o.axisAngleBits]}
}
function volumeTopology(t,count,cells){
 if(!keys(t,['edges','faces','hidden'])||!dense(count,3)||!(eq(count,[4,6,4])||eq(count,[5,9,6]))||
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
 if(!keys(v,metadataKeys)||!sha(v.ownershipDigest)||!cardinality(v.count,v.shellFamily)||
  v.actionBlock!==null&&(typeof v.actionBlock!=='string'||!v.actionBlock.trim()))return null
 const shared=validateGeometryOriginMeshMetadata(pick(v,metadataKeys.filter(k=>!['ownershipDigest','worldBits','shellFamily'].includes(k))))
 if(!shared||!identity(shared.transform)||!rowsBits(shared.positionsBits,shared.count[0],1000)||
  !rowsBits(v.worldBits,shared.count[0],2000)||!same(v.worldBits,worldOf(shared.positionsBits,shared.transform.originBits)))return null
 return freeze({...shared,ownershipDigest:v.ownershipDigest,worldBits:v.worldBits.map(p=>[...p]),shellFamily:v.shellFamily})
}
export const validateOriginToVolumeMeshMetadata=nativeMetadata
export function validateOriginToVolumeContextMetadata(v){
 if(!keys(v,['block',...contextKeys])||v.block!==null||!versionBuild(v.nativeVersion,v.buildHash)||
  !pivots.has(v.pivot)||v.centerSource!==originToVolumeCenterSource||!keys(v.flags,flagsKeys)||
  !flagsKeys.every(k=>v.flags[k]===false))return null
 const cursor=nativeCursor(v.cursor)
 return cursor?freeze({block:null,nativeVersion:[...v.nativeVersion],buildHash:v.buildHash,pivot:v.pivot,
  flags:Object.fromEntries(flagsKeys.map(k=>[k,false])),centerSource:originToVolumeCenterSource,cursor}):null
}
export function validateOriginToVolumePlan(v,command){
 const d=parseOriginToVolumeCommand(command)
 if(!d||!keys(v,planKeys)||v.kind!==originToVolumeKind||v.target!==d.target||v.object!==d.object||
  !name(v.scene)||!frame(v.frame)||!subframe(v.subframe)||!sha(v.protectedDigest)||!sha(v.ownershipDigest))return null
 const stock=v.stockTopology
 if(stock!==null&&(!keys(stock,['before','afterExpected'])||!sha(stock.before)||!sha(stock.afterExpected)||stock.before===stock.afterExpected||!eq(v.nativeVersion,[5,3,1])||v.buildHash!=='6dba84d904e6'))return null
 const ctx=validateOriginToVolumeContextMetadata({block:null,...pick(v,contextKeys)}),saved=archive(v.archivedSelection)
 const common={block:null,actionBlock:null,mesh:v.mesh,count:v.count,witnessCells:v.witnessCells,
  protectedDigest:v.protectedDigest,ownershipDigest:v.ownershipDigest,worldBits:v.worldBits,shellFamily:v.shellFamily}
 const before=nativeMetadata({...common,positionsBits:v.positionsBeforeBits,transform:v.transformBefore})
 const after=nativeMetadata({...common,positionsBits:v.positionsAfterBits,transform:v.transformAfterExpected})
 if(!ctx||!saved||!before||!after)return null
 const topology=volumeTopology(v.topology,before.count,before.witnessCells)
 const center=rawVector(v.centerBits,3,1000)
 if(!topology||!center||!wireEq(v.center,center)||
  !volumeCenterMatches(topology,before.positionsBits,v.centerBits,before.shellFamily)||
  !same(after.transform,expectedTransform(before.transform,after.transform.originBits))||
  !exactCompensation(before.positionsBits,after.positionsBits,v.centerBits,before.transform.originBits,after.transform.originBits,before.worldBits))return null
 return freeze({kind:originToVolumeKind,...d,mesh:before.mesh,...pick(ctx,contextKeys),
  center:[...center],centerBits:[...v.centerBits],count:[...before.count],witnessCells:before.witnessCells,
  positionsBeforeBits:before.positionsBits,positionsAfterBits:after.positionsBits,topology,
  scene:v.scene,frame:v.frame,subframe:v.subframe,archivedSelection:saved,protectedDigest:before.protectedDigest,
  transformBefore:before.transform,transformAfterExpected:after.transform,worldBits:before.worldBits,ownershipDigest:before.ownershipDigest,shellFamily:before.shellFamily,stockTopology:stock===null?null:{...stock}})
}
export function validateOriginToVolumePreflight(v,rawRequest){
 const r=parseOriginToVolumePreflight(rawRequest)
 if(!r||!keys(v,[...planKeys,'revision','sequence','proof'])||v.revision!==r.revision||v.sequence!==r.sequence||!sha(v.proof))return null
 const plan=validateOriginToVolumePlan(pick(v,planKeys),r.selection)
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
export function validateOriginToVolumeNativeReceipt(v,expected){
 const p=validateOriginToVolumePlan(expected,expected&&pick(expected,['target','object']))
 if(!p||!keys(v,receiptKeys)||v.actualProtectedDigest!==p.protectedDigest||v.actualOwnershipDigest!==p.ownershipDigest||
  !same(archive(v.archivedSelectionBefore),p.archivedSelection)||!same(archive(v.archivedSelectionAfter),p.archivedSelection))return null
 const native=nativeReceipt(v.native,p)
 const actual=nativeMetadata({block:null,actionBlock:null,mesh:p.mesh,count:p.count,witnessCells:p.witnessCells,positionsBits:p.positionsAfterBits,
  transform:v.actualTransform,protectedDigest:v.actualProtectedDigest,ownershipDigest:v.actualOwnershipDigest,worldBits:native?.worldBits,shellFamily:p.shellFamily})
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
// Exact native member publications (only three row fields may translate on
// the target). All other properties on every row, including unknown fields,
// are frozen. This is not an exemption for optional peer data as a class.
const peerFields=Object.freeze([
 ['keepOffset','objectKeepOffsetEnabled','objectKeepOffsetContext'],
 ['individualSnap','objectIndividualSnapEnabled','objectIndividualSnapContext'],
 ['activeSnap','objectActiveSnapEnabled','objectActiveSnapContext']])
const rowPeerKeys=new Set(peerFields.map(x=>x[0]))
const shapeOverlay=new Set(['collapseWireEnabled','deleteEdgeLoopEnabled','subdivideWireEnabled','extrudeVertexEnabled','objectDeleteEnabled','materialPreserveEnabled','objectShadeEnabled','objectKeepOffsetEnabled','objectIndividualSnapEnabled','objectActiveSnapEnabled','geometryOriginEnabled','objectAutoSmoothEnabled','objectAutoSmoothAngleEnabled','originToGeometryEnabled','originToSurfaceEnabled','originToVolumeEnabled','revision','undo','redo','cursor','history','lastAdd','token'])
const stableOptionalTop=['geometryOriginContext','originToGeometryContext','originToSurfaceContext','objectAutoSmoothCapability','objectAutoSmoothContext','cursorOriginReset']
const peerMetaKeys=['block','origin','originBits','matrix','matrixBits','witnessCells']
// The other explicit 13 proof families are distinct, never accepted as a
// Volume receipt. Any unclassified post-result top key also refuses.
export const originToVolumePeerReceiptKeys=Object.freeze(['collapseWire','deleteEdgeLoop','subdivideWire','extrudeVertex','objectDeletion','objectKeepOffset','objectIndividualSnap','objectActiveSnap','objectGeometryOrigin','objectAutoSmooth','objectAutoSmoothAngle','objectOriginToGeometry','objectOriginToSurface'])
const otherReceiptKeys=Object.freeze(['objectShading','individualInset','shrinkFatten','bisect','extrudeNormals','planarizeFaces','splitNonplanar','deleteLoose','degenerateDissolve','solidifyFaces','spinWire','outset','individualExtrude','vertexBevel','gridFill','knifeFoldedPathResult','knifePathResult','knifeResult','toSphere','proportionalMove','materialSlotCreateBind','materialSlotBind','materialSlotEmptyAdd','materialSlotLinkMode','materialSlotMove','materialSlotRename','materialSlotRemove','materialSlotAttach','materialSlotColor','materialSlotCreate','materialSlotAssign','materialSlotActivate','uvReset','uvPin','uvRename','uvAverage','uvPack','uvActivate','uvCreate','uvUnwrap'])
const receiptTopKeys=new Set([...stableTop,...stableOptionalTop,'version','buildHash','scene','frame','mesh','objects','context','originToVolumeContext','objectOriginToVolume',...peerFields.map(x=>x[2]),...shapeOverlay])
const noOtherReceipt=state=>![...originToVolumePeerReceiptKeys,...otherReceiptKeys].some(k=>Object.hasOwn(state,k))
function actualShapeKeys(state,rawWorker){
 // Existing shape() adds these fixed boolean gates plus journal fields. Raw
 // never has them. Public may omit disabled opt-ins; explicit false is not
 // a fabricated truthy capability. Token is ignored only as browser auth.
 for(const k of shapeOverlay){if(!Object.hasOwn(state,k))continue;if(rawWorker)return false;if(k.endsWith('Enabled')&&typeof state[k]!=='boolean')return false}
 return true
}
function fullComparable(state){return safeCopy(Object.fromEntries(Object.entries(state).filter(([k])=>!shapeOverlay.has(k))))}
function publicCaps(state){return safeCopy(Object.fromEntries([...shapeOverlay].filter(k=>k.endsWith('Enabled')&&Object.hasOwn(state,k)).map(k=>[k,state[k]])))}
function peerMember(v,row,t=null){
 if(!keys(v,peerMetaKeys))return false
 if(v.block!==null)return typeof v.block==='string'&&v.block.trim().length>0&&v.block.length<=4096&&peerMetaKeys.slice(1).every(k=>v[k]===null)
 const p=rawVector(v.originBits,3,1000,{normal:false}),m=rawVector(v.matrixBits,16,1000000,{normal:false})
 if(row.kind!=='MESH'||!dense(row.count,3)||!row.count.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=120000)||!Number.isSafeInteger(v.witnessCells)||v.witnessCells<row.count.reduce((x,y)=>x+y,t?3*row.count[2]:0)||v.witnessCells>120000||!p||!m||!wireEq(v.origin,p)||!wireEq(v.matrix,m)||!eq(translation.map(i=>v.matrixBits[i]),v.originBits)||!wireEq(m.slice(12),[0,0,0,1]))return false
 const d=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
 if(!Number.isFinite(d)||d<=1e-8)return false
 return !t||(same(v.originBits,t.originBits)&&same(v.matrixBits,t.matrixBits)&&wireEq(v.origin,t.origin)&&wireEq(v.matrix,t.matrix))
}
function peerContext(v,c){
 if(!keys(v,['block','pivot','flags','cursor','cursorBits'])||v.block!==null&&(typeof v.block!=='string'||!v.block.trim()||v.block.length>4096))return false
 if(v.pivot!==null&&v.pivot!==c.pivot||v.flags!==null&&!same(v.flags,c.flags))return false
 if(v.cursor===null||v.cursorBits===null){if(v.block===null||v.cursor!==null||v.cursorBits!==null)return false}
 else{const cursor=rawVector(v.cursorBits,3,1000,{normal:false});if(!cursor||!wireEq(v.cursor,cursor)||!eq(v.cursorBits,c.cursor.locationBits)||!wireEq(v.cursor,c.cursor.location))return false}
 return v.block!==null||v.pivot===c.pivot&&same(v.flags,c.flags)&&v.cursor!==null
}
function peerPublication(state,rows,p,c,t,rawWorker){
 const out={}
 for(const [field,gate,ctx]of peerFields){
  // Worker publishes context/rows only when enabled. shape adds the bool
  // capability. Compare inferred RAW presence with actual public gate.
  const present=Object.hasOwn(state,ctx),rowPresence=rows.map(r=>Object.hasOwn(r,field))
  const enabled=rawWorker?present:state[gate]===true
  if(!enabled){if(present||rowPresence.some(Boolean))return null;out[field]={enabled:false,context:null};continue}
  const meta=state[ctx]
  if(!present||!rowPresence.every(Boolean)||!peerContext(meta,c)||field==='keepOffset'&&meta.block===null&&c.pivot!=='MEDIAN_POINT'||!rows.every(row=>peerMember(row[field],row,row.name===p.object?t:null)&&(meta.block===null||row[field].block!==null)))return null
  out[field]={enabled:true,context:meta}
 }
 return out
}
function transitionExact(x,y,rowBefore,rowAfter,p){
 if(!peerMember(x,rowBefore,p.transformBefore)||!peerMember(y,rowAfter,p.transformAfterExpected)||x.block!==y.block||x.witnessCells!==y.witnessCells)return false
 return x.block===null||same(x,y)
}
function closedDiagnostics(m,p){
 const hiddenV=new Set(p.topology.hidden.v),hiddenE=new Set(p.topology.hidden.e);return dense(m.edgeFaceCounts,p.topology.edges.length)&&p.topology.edges.every((e,i)=>Object.is(m.edgeFaceCounts[i],hiddenE.has(i)||e.some(v=>hiddenV.has(v))?null:2))&&dense(m.nonManifoldEdges,0)&&keys(m.looseGeometry,['v','e','f'])&&['v','e','f'].every(k=>dense(m.looseGeometry[k],0))
}
// Existing mesh eligibility hints are never used as Volume authority.
// Explicit native target-only peers may report their own newly captured
// source/pose/digests; validate exact typed shape/published actual positions.
// Preserve *all other unknown target mesh fields* unless they are these
// named existing operation availability diagnostics from worker.snapshot.
const targetHintKeys=new Set(['meshWriteBlock','gridFillBlock','vertexBevelBlock','shrinkFattenBlock','shrinkFattenRange','bisectBlock','planarizeFacesBlock','splitNonplanarBlock','degenerateDissolveBlock','degenerateDissolveCandidates','solidifyFacesBlock','outsetBlock','individualExtrudeBlock','individualInsetBlock','extrudeNormalsBlock','deleteLooseBlock','spinWireBlock','collapseWireBlock','deleteEdgeLoopBlock','deleteEdgeLoopCandidates','subdivideWireBlock','subdivideWireCandidates','extrudeVertexBlock','extrudeVertexCandidates','proportionalMoveBlock','knifeBlock','knifePathBlock','knifeFoldedPathBlock','dimensionsEditBlock','materialSlotBindBlock','materialSlotCreateBindBlock','materialSlotEmptyAddBlock','materialSlotLinkModeBlock','materialSlotMoveBlock','materialSlotRenameBlock','materialSlotRemoveBlock','materialSlotAttachBlock','materialSlotSelectionBlock','materialSlotColorBlock','materialSlotCreateBlock','materialSlotAssignBlock','materialSlotActivateBlock','uvResetBlock','uvPinBlock','uvRenameBlock','uvAverageBlock','uvPackBlock','uvActivateBlock','uvCreateBlock','uvUnwrapBlock','modifierStackOrderBlock','planarDecimatePreviewBlock','arrayPreviewBlock','subdivisionPreviewBlock','triangulatePreviewBlock','weldPreviewBlock','edgeSplitPreviewBlock'])
const targetPeerMetaNames=['geometryOrigin','originToGeometry','originToSurface','objectAutoSmooth']
const targetMutableKeys=new Set(['vertices','position','matrix','originToVolume',...targetPeerMetaNames,...targetHintKeys])
const targetPeerSpec=[['geometryOrigin',validateGeometryOriginMeshMetadata,false],['originToGeometry',validateOriginToGeometryMeshMetadata,true],['originToSurface',validateOriginToSurfaceMeshMetadata,true]]
const blockText=x=>typeof x==='string'&&x.trim().length>0&&x.length<=4096
// Compare each genuine existing worker context against the same native
// Volume scene/pivot/flags/cursor. A stable forged context is not a witness.
// Existing origin adapters publish fixed full-null context when blocked,
// with blocked mesh; CORE21 instead publishes an exact singleton block.
function oldOriginContext(v,p,validate,fields,extra){
 if(!keys(v,['block',...fields]))return false
 if(v.block!==null)return blockText(v.block)&&fields.every(k=>v[k]===null)
 const expected={block:null,nativeVersion:p.nativeVersion,pivot:p.pivot,flags:p.flags,cursor:p.cursor,...extra}
 const parsed=validate(v)
 return !!parsed&&same(parsed,expected)
}
function knownTargetContexts(state,m,p){
 const centerMode=p.pivot==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN'
 const base=['nativeVersion','pivot','flags','cursor']
 const specs=[
  ['geometryOrigin','geometryOriginContext',validateGeometryOriginContextMetadata,[...base,'centerMode'],{centerMode}],
  ['originToGeometry','originToGeometryContext',validateOriginToGeometryContextMetadata,[...base,'buildHash','centerMode'],{buildHash:p.buildHash,centerMode}],
  ['originToSurface','originToSurfaceContext',validateOriginToSurfaceContextMetadata,[...base,'buildHash','centerSource'],{buildHash:p.buildHash,centerSource:'SURFACE_AREA'}]]
 for(const [key,ctx,validate,fields,extra]of specs){
  if(!Object.hasOwn(m,key))continue
  if(!oldOriginContext(state[ctx],p,validate,fields,extra)||state[ctx].block!==null&&m[key]?.block===null)return false
 }
 if(Object.hasOwn(m,'objectAutoSmoothAngleStock')){
  // CORE22 worker/shape gate is a strict child of CORE21. Ordinary Volume
  // source has no modifiers, so the only genuine native Angle publication
  // is the worker's exact no-stock block (even on unsupported 4.3).
  if(!Object.hasOwn(m,'objectAutoSmooth')||!same(m.objectAutoSmoothAngleStock,{block:'Existing exact native stock modifier required'}))return false
 }
 if(Object.hasOwn(m,'objectAutoSmooth')){
  const cap=state.objectAutoSmoothCapability,ctx=state.objectAutoSmoothContext
  const parsedCap=validateAutoSmoothCapability(cap)
  if(parsedCap){
   if(!same(parsedCap.nativeVersion,p.nativeVersion)||parsedCap.buildHash!==p.buildHash)return false
  }else if(!keys(cap,['block'])||!blockText(cap.block)||!same(ctx,{block:'Unsupported native stock context'}))return false
  const parsedCtx=validateAutoSmoothContextMetadata(ctx)
  if(parsedCtx){
   if(!parsedCap||!same(parsedCtx,{block:null,scene:p.scene,frame:p.frame,subframe:p.subframe,pivot:p.pivot,flags:p.flags,cursor:p.cursor,archivedSelection:p.archivedSelection}))return false
  }else if(!keys(ctx,['block'])||!blockText(ctx.block)||m.objectAutoSmooth?.block===null)return false
 }
 return true
}
function targetPeerReadback(state,m,p,t,bits,rawWorker,after){
 const supported=[['geometryOrigin','geometryOriginEnabled',['geometryOriginContext']],['originToGeometry','originToGeometryEnabled',['originToGeometryContext']],['originToSurface','originToSurfaceEnabled',['originToSurfaceContext']],['objectAutoSmooth','objectAutoSmoothEnabled',['objectAutoSmoothContext','objectAutoSmoothCapability']],['objectAutoSmoothAngleStock','objectAutoSmoothAngleEnabled',[]]]
 for(const [key,gate,ctx]of supported){const present=Object.hasOwn(m,key),published=ctx.map(k=>Object.hasOwn(state,k)),enabled=rawWorker?present:state[gate]===true;if(enabled!==present||published.some(b=>b!==enabled))return null}

 if(!knownTargetContexts(state,m,p))return null
 const records={}
 for(const [key,validate,world]of targetPeerSpec){if(!Object.hasOwn(m,key))continue;const x=m[key];const fields=['block','actionBlock','mesh','count','witnessCells','positionsBits','transform','protectedDigest',...(world?['ownershipDigest','worldBits']:[])];if(!keys(x,fields))return null
  if(x.block!==null){if(!blockText(x.block)||!fields.slice(1).every(k=>x[k]===null))return null;records[key]=x;continue}
  if(!validate(x)||!same(x.transform,t)||!same(x.positionsBits,bits)||x.mesh!==p.mesh||!same(x.count,p.count)||world&&!same(x.worldBits,p.worldBits))return null;records[key]=x
 }
 if(Object.hasOwn(m,'objectAutoSmoothStock'))return null // ordinary target cannot already own stock modifier
 if(Object.hasOwn(m,'objectAutoSmooth')){
  const v=m.objectAutoSmooth
  if(keys(v,['block','canAdd'])&&blockText(v.block)&&v.canAdd===false){
   if(p.stockTopology!==null)return null
   records.objectAutoSmooth=v
  }else if(validateAutoSmoothSourceMetadata(v)&&v.mesh===p.mesh&&same(v.count,p.count)&&v.loopCount===3*p.count[2]&&v.faceCount===p.count[2]&&
   p.stockTopology!==null&&v.topologyDigest===(after?p.stockTopology.afterExpected:p.stockTopology.before))records.objectAutoSmooth=v
  else return null
 }else if(p.stockTopology!==null)return null
 return records
}
function targetPeersStable(a,b,p){
 if(!keys(a,Object.keys(b)))return false
 for(const k of Object.keys(a)){const x=a[k],y=b[k];if(x.block!==y.block)return false;if(x.block!==null){if(!same(x,y))return false;continue}
  if(k==='objectAutoSmooth'){
   // Actual CORE21 topologyDigest includes exact target matrix/co/position.
   // It may change ONLY to the precomputed native issued digest. All other
   // stock metadata remains exact under the original source/protected rules.
   if(p.stockTopology===null||x.topologyDigest!==p.stockTopology.before||y.topologyDigest!==p.stockTopology.afterExpected)return false
   const stable=o=>Object.fromEntries(Object.entries(o).filter(([key])=>!['sourceDigest','protectedDigest','topologyDigest'].includes(key)));if(!same(stable(x),stable(y)))return false
  }else{
   // CORE23/24 projection excludes exactly target origin and local coords,
   // so their native protected/ownership hashes must remain. CORE20's
   // protected projection includes target transform: permit only its typed
   // actual digest transition, never grant its action or infer a digest.
   const mutable=['actionBlock','positionsBits','transform',...(k==='geometryOrigin'?['protectedDigest']:[])];const stable=o=>Object.fromEntries(Object.entries(o).filter(([key])=>!mutable.includes(key)));if(!same(stable(x),stable(y)))return false
  }
 }
 return true
}

function stableDisplay(before,after,p){
 if(!same(before.source,after.source)||!same(before.ordinaryTarget,after.ordinaryTarget)||!targetPeersStable(before.targetPeer,after.targetPeer,p)||!same(before.peers,after.peers)||!same(before.context,after.context)||!same(before.top,after.top)||!same(before.peerPublication,after.peerPublication)||!dense(after.objects,before.objects.length))return false
 for(let i=0;i<before.objects.length;i++){
  const a=before.objects[i],b=after.objects[i];if(a.name!==b.name)return false
  if(a.name!==p.object){if(!same(a,b))return false;continue}
  const other=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!rowPeerKeys.has(k)));if(!same(other(a),other(b)))return false
  for(const [field]of peerFields){if(Object.hasOwn(a,field)!==Object.hasOwn(b,field))return false;if(Object.hasOwn(a,field)&&!transitionExact(a[field],b[field],a,b,p))return false}
 }
 return true
}

function readback(state,p,{after=false,rawWorker=false}={}){
 try{
  if(!object(state)||!noOtherReceipt(state)||!after&&Object.hasOwn(state,'objectOriginToVolume')||!actualShapeKeys(state,rawWorker)||!has(state,[...stableTop,'scene','frame','version','buildHash','mesh','objects','context','originToVolumeContext',
   ...(!rawWorker?['originToVolumeEnabled']:[])])||!has(state.timeline,['frame','subframe'])||!Array.isArray(state.layout)||state.layout.length>4096||!dense(state.layout,state.layout.length)||
   !(state.sceneCamera===null||object(state.sceneCamera))||(!rawWorker&&state.originToVolumeEnabled!==true)||state.scene!==p.scene||state.frame!==p.frame||
   state.timeline?.frame!==p.frame||state.timeline?.subframe!==p.subframe||state.version!==p.nativeVersion.join('.')||state.buildHash!==p.buildHash||
   !same(archive(state.objectSelection),p.archivedSelection)||!keys(state.transformPivot,['mode','cursorWorld'])||
   state.transformPivot.mode!==p.pivot||!wireEq(state.transformPivot.cursorWorld,p.cursor.location))return null
  const context=validateOriginToVolumeContextMetadata(state.originToVolumeContext)
  if(!context||!same(context,{block:null,...pick(p,contextKeys)}))return null
  const m=state.mesh,meta=validateOriginToVolumeMeshMetadata(m?.originToVolume)
  const t=after?p.transformAfterExpected:p.transformBefore,bits=after?p.positionsAfterBits:p.positionsBeforeBits
  if(!meta||(after?meta.actionBlock===null:meta.actionBlock!==null)||meta.mesh!==p.mesh||!eq(meta.count,p.count)||meta.witnessCells!==p.witnessCells||
   meta.shellFamily!==p.shellFamily||meta.protectedDigest!==p.protectedDigest||meta.ownershipDigest!==p.ownershipDigest||!same(meta.positionsBits,bits)||!same(meta.worldBits,p.worldBits)||!same(meta.transform,t))return null
  if(!has(m,[...sourceKeys,'vertices','position','matrix','originToVolume'])||m.name!==p.object||m.editable!==true||m.objectHidden!==false||m.meshUsers!==1||
   m.mirror!==false||m.sharedObjectTransform!==false||!dense(m.modifiers,0)||!dense(m.modifierInfo,0)||m.evaluated!==null||
   !eq(m.count,p.count)||!wireEq(m.matrix,t.matrix)||!wireEq(m.position,t.origin)||
   !wireEq(m.rotation,[0,0,0])||!wireEq(m.scale,[1,1,1])||
   !keys(m.transformLocks,['position','rotation','scale'])||!Object.values(m.transformLocks).every(x=>eq(x,[false,false,false]))||
   !displayPositions(m.vertices,bits)||!geometryDisplay(m,p.count)||!closedDiagnostics(m,p)||!same(m.edges,p.topology.edges)||!same(m.faces,p.topology.faces)||!same(m.hidden,p.topology.hidden))return null
  const all=state.objects
  if(!Array.isArray(all)||all.length>4096||!dense(all,all.length)||!all.every(r=>has(r,publicRows)&&name(r.name))||new Set(all.map(r=>r.name)).size!==all.length)return null
  const map=new Map(all.map(r=>[r.name,r])),row=map.get(p.object)
  if(!row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||row.viewportGloballyHidden!==false||
   row.selectableInView!==true||row.parent!==null||all.some(x=>x.parent===p.object)||row.inspection!==null||!dense(row.collections,1)||!name(row.collections[0])||!eq(row.count,p.count)||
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
  const publication=peerPublication(state,all,p,context,t,rawWorker),targetPeer=targetPeerReadback(state,m,p,t,bits,rawWorker,after);if(!publication||!targetPeer)return null
  const ordinaryTarget=Object.fromEntries(Object.entries(m).filter(([k])=>!targetMutableKeys.has(k)))
  return safeCopy({targetPeer,ordinaryTarget,source:{...pick(m,sourceKeys),...(Object.hasOwn(m,'triNormals')?{triNormals:m.triNormals}:{})},
   objects:all,peers,context,peerPublication:publication,top:pick(state,[...stableTop,...stableOptionalTop.filter(k=>Object.hasOwn(state,k))])})
 }catch{return null}
}
export function matchOriginToVolumePlanReadback(expected,state,{rawWorker=false}={}){
 const p=validateOriginToVolumePlan(expected,expected&&pick(expected,['target','object']))
 return !!p&&!!readback(state,p,{rawWorker})
}
const issued=new WeakSet()
export function captureOriginToVolumePublicBefore(state,expected,{rawWorker=false}={}){
 const p=validateOriginToVolumePlan(expected,expected&&pick(expected,['target','object']))
 if(!p||(rawWorker?Object.hasOwn(state??{},'revision'):!Object.hasOwn(state??{},'revision')||!rev(state?.revision)))return null
 const display=readback(state,p,{rawWorker})
 if(!display)return null
 let comparable,capabilities;try{comparable=fullComparable(state);capabilities=rawWorker?null:publicCaps(state)}catch{return null}
 const before=freeze({plan:p,revision:rawWorker?null:state.revision,rawWorker,display,comparable,capabilities})
 issued.add(before);return before
}
export function isOriginToVolumePublicBefore(before,expected,revision){
 const p=validateOriginToVolumePlan(expected,expected&&pick(expected,['target','object']))
 return !!p&&issued.has(before)&&before.rawWorker===(revision===undefined)&&before.revision===(revision===undefined?null:revision)&&same(before.plan,p)
}
// Server raw and shaped states are the same native snapshot (shape() is a
// shallow top-level projection); no independent public display authority.
export function matchOriginToVolumeBeforePair(raw,before){
 return issued.has(raw)&&issued.has(before)&&raw.rawWorker===true&&raw.revision===null&&
  before.rawWorker===false&&rev(before.revision)&&same(raw.plan,before.plan)&&same(raw.display,before.display)&&same(raw.comparable,before.comparable)
}
// Future UI adapter contract: independently validate only an exact typed
// transition bound to the locally issued public before. This detached pair
// alone NEVER authorizes a result; validateCommit must re-read the full
// actual public response and independently validate all rows/receipt.
export function validateOriginToVolumePeerReadback(transition,expected,before){
 try{
  const p=validateOriginToVolumePlan(expected,expected&&pick(expected,['target','object']))
  if(!p||!issued.has(before)||before.rawWorker||!same(before.plan,p)||!keys(transition,['field','gate','contextField','context','before','after','object'])||transition.object!==p.object)return false
  const spec=peerFields.find(x=>x[0]===transition.field&&x[1]===transition.gate&&x[2]===transition.contextField);if(!spec)return false
  const [field]=spec,pub=before.display.peerPublication[field],row=before.display.objects.find(x=>x.name===p.object)
  if(!row||!pub?.enabled||!same(pub.context,transition.context)||!Object.hasOwn(row,field)||!same(row[field],transition.before))return false
  return transitionExact(row[field],transition.after,row,row,p)
 }catch{return false}
}
export function validateOriginToVolumeCommit(result,expected,oldRevision,before){
 const rawWorker=oldRevision===undefined
 if(!object(result)||!noOtherReceipt(result)||!Object.hasOwn(result,'objectOriginToVolume')||!Object.keys(result).every(k=>receiptTopKeys.has(k))||Object.hasOwn(result,'token')||
  (rawWorker?Object.hasOwn(result,'revision'):!Object.hasOwn(result,'revision')||!rev(oldRevision)||result.revision!==oldRevision+1)||
  !isOriginToVolumePublicBefore(before,expected,oldRevision))return false
 const p=before.plan,native=validateOriginToVolumeNativeReceipt(result.objectOriginToVolume,p)
 const display=native&&readback(result,p,{after:true,rawWorker})
 return !!display&&stableDisplay(before.display,display,p)&&(rawWorker||same(before.capabilities,publicCaps(result)))
}
// Verify real raw and shaped actual result correspond in full; no separate
// authority for a coherently modified public-only post result.
export function matchOriginToVolumeActualPair(raw,publicResult){
 try{return object(raw)&&object(publicResult)&&actualShapeKeys(raw,true)&&actualShapeKeys(publicResult,false)&&same(fullComparable(raw),fullComparable(publicResult))}catch{return false}
}
export const originToVolumeUiAdapter=Object.freeze({validatePreflight:validateOriginToVolumePreflight,capturePublicBefore:captureOriginToVolumePublicBefore,isPublicBefore:isOriginToVolumePublicBefore,validatePeerReadback:validateOriginToVolumePeerReadback,validateCommit:validateOriginToVolumeCommit})
