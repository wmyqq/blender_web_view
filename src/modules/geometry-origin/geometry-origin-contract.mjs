// CORE20 certificate validation, not a geometry-writing implementation.
// Genuine native origin_set alone changes original mesh positions. The
// source-model checks below validate a bounded native worker receipt.
import {float32Bits,float32FromBits,decodeKeepOffsetVector} from '../snap-keep-offset/keep-offset-contract.mjs'
export {float32Bits,float32FromBits}
export const geometryOriginOp='geometry_to_origin'
export const geometryOriginTarget='GEOMETRY_ORIGIN'
export const geometryOriginKind='GEOMETRY_ORIGIN_MOVE'
const flagsKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
const planKeys=['kind','target','object','mesh','nativeVersion','pivot','flags','centerMode','center','centerBits','count','witnessCells',
 'positionsBeforeBits','positionsAfterBits','topology','transform','cursor','scene','frame','subframe','archivedSelection','protectedDigest']
const pivots=new Set(['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'])
const eulers=new Set(['XYZ','XZY','YXZ','YZX','ZXY','ZYX'])
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const keys=(o,k)=>obj(o)&&Object.keys(o).length===k.length&&k.every(n=>Object.hasOwn(o,n))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const seq=n=>Number.isSafeInteger(n)&&n>0
const rev=n=>Number.isSafeInteger(n)&&n>=0
const hex64=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&dense(a,a.length)&&dense(b,b.length)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const immutable=o=>{if(obj(o)||Array.isArray(o)){for(const v of Object.values(o))immutable(v);Object.freeze(o)}return o}
const supportedVersion=v=>eq(v,[4,3,2])||eq(v,[5,3,1])
const modeFor=p=>pivots.has(p)?p==='BOUNDING_BOX_CENTER'?'BOUNDS':'MEDIAN':null
const finiteNormal=x=>Number.isFinite(x)&&(x===0||Math.abs(x)>=2**-126)
const flags=f=>keys(f,flagsKeys)&&flagsKeys.every(k=>f[k]===false)?Object.fromEntries(flagsKeys.map(k=>[k,false])):null
const validId=(id,n)=>Number.isSafeInteger(id)&&id>=0&&id<n
const ids=(a,n)=>Array.isArray(a)&&a.length<=n&&dense(a,a.length)&&a.every((v,i)=>validId(v,n)&&(!i||v>a[i-1]))
const count=c=>dense(c,3)&&Number.isSafeInteger(c[0])&&c[0]>=1&&c[0]<=1024&&c.slice(1).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=30000)
const budget=(cells,c,loops=0)=>Number.isSafeInteger(cells)&&cells>=c.reduce((n,x)=>n+x,loops)&&cells<=120000
function archive(s){
 if(!keys(s,['active','selected'])||(s.active!==null&&!name(s.active))||!Array.isArray(s.selected)||
  s.selected.length>4096||!dense(s.selected,s.selected.length)||!s.selected.every(name)||new Set(s.selected).size!==s.selected.length)return null
 return {active:s.active,selected:[...s.selected]}
}
function sameArchive(a,b){const x=archive(a),y=archive(b);return !!x&&!!y&&same(x,y)}
export function parseGeometryOriginCommand(d){
 return keys(d,['target','object'])&&d.target===geometryOriginTarget&&name(d.object)?immutable({target:geometryOriginTarget,object:d.object}):null
}
export function parseGeometryOriginPreflight(r){
 if(!keys(r,['object','revision','sequence','selection'])||!rev(r.revision)||!seq(r.sequence))return null
 const command=parseGeometryOriginCommand(r.selection)
 return command&&r.object===command.object?immutable({object:r.object,revision:r.revision,sequence:r.sequence,selection:command}):null
}
export function parseGeometryOriginConfirm(r){
 if(!keys(r,['op','object','revision','data'])||r.op!==geometryOriginOp||!rev(r.revision)||
  !keys(r.data,['target','object','sequence','proof','confirm'])||!seq(r.data.sequence)||!hex64(r.data.proof)||r.data.confirm!==true)return null
 const command=parseGeometryOriginCommand({target:r.data.target,object:r.data.object})
 return command&&r.object===command.object?immutable({op:geometryOriginOp,object:r.object,revision:r.revision,data:{...command,sequence:r.data.sequence,proof:r.data.proof,confirm:true}}):null
}
export function parseGeometryOriginCancel(r){
 return keys(r,['object','revision','sequence','proof'])&&name(r.object)&&rev(r.revision)&&seq(r.sequence)&&hex64(r.proof)?
  immutable({object:r.object,revision:r.revision,sequence:r.sequence,proof:r.proof}):null
}
function decodeBitsVector(bits,n,limit,normal=false,noNegativeZero=false){
 if(!dense(bits,n))return null
 const a=bits.map(float32FromBits)
 return a.some(x=>x===null||Math.abs(x)>limit||(normal&&!finiteNormal(x))||(noNegativeZero&&Object.is(x,-0)))?null:a
}
export function decodeGeometryOriginPositions(bits,n,{source=false}={}){
 if(!Number.isSafeInteger(n)||n<1||n>1024||!dense(bits,n))return null
 const a=bits.map(p=>decodeBitsVector(p,3,1000,true,source))
 return a.some(x=>!x)?null:a
}
function checkedRound(n){
 if(!finiteNormal(n)||Math.abs(n)>1024000)throw Error('unsupported native center arithmetic')
 return Math.fround(n)
}
function centerWitness(positions,version,mode){
 let sums=[0,0,0]
 if(mode==='BOUNDS'){
  for(let i=0;i<3;i++)sums[i]=checkedRound(checkedRound(Math.min(...positions.map(p=>p[i]))+Math.max(...positions.map(p=>p[i])))*.5)
  return sums
 }
 // 4.3 sequential original index order; 5.3 one 1024-point chunk and
 // final reduction into a +0 accumulator. Distinct scope, no >1024 claim.
 for(const row of positions)for(let i=0;i<3;i++)sums[i]=checkedRound(sums[i]+row[i])
 if(eq(version,[5,3,1]))sums=sums.map(x=>checkedRound(0+x))
 const factor=checkedRound(1/positions.length)
 return sums.map(x=>checkedRound(x*factor))
}
function validateTopology(t,c,cells){
 if(!keys(t,['edges','faces','hidden'])||!dense(t.edges,c[1])||!dense(t.faces,c[2])||!keys(t.hidden,['v','e','f']))return null
 if(!t.edges.every(e=>dense(e,2)&&e.every(i=>validId(i,c[0]))&&e[0]!==e[1]))return null
 let loops=0
 for(const p of t.faces){
  if(!Array.isArray(p)||p.length<3||p.length>c[0]||!dense(p,p.length)||!p.every(i=>validId(i,c[0]))||new Set(p).size!==p.length)return null
  loops+=p.length;if(loops>120000)return null
 }
 if(!budget(cells,c,loops)||!ids(t.hidden.v,c[0])||!ids(t.hidden.e,c[1])||!ids(t.hidden.f,c[2]))return null
 return {edges:t.edges.map(e=>[...e]),faces:t.faces.map(f=>[...f]),hidden:{v:[...t.hidden.v],e:[...t.hidden.e],f:[...t.hidden.f]}}
}
function transform(t){
 if(!keys(t,['matrix','matrixBits','origin','originBits','rotationMode','eulerBits','quaternionBits','axisAngleBits','scaleBits'])||!eulers.has(t.rotationMode))return null
 const m=decodeKeepOffsetVector(t.matrix,t.matrixBits,16,1000000),p=decodeKeepOffsetVector(t.origin,t.originBits,3,1000)
 const e=decodeBitsVector(t.eulerBits,3,1000000),q=decodeBitsVector(t.quaternionBits,4,1000000),
  a=decodeBitsVector(t.axisAngleBits,4,1000000),s=decodeBitsVector(t.scaleBits,3,1000)
 if(!m||!p||!e||!q||!a||!s||s.some(x=>x<=0)||!eq(m.slice(12),[0,0,0,1])||!eq([3,7,11].map(i=>t.matrixBits[i]),t.originBits))return null
 const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
 if(!Number.isFinite(det)||det<=1e-8)return null
 return {matrix:[...t.matrix],matrixBits:[...t.matrixBits],origin:[...t.origin],originBits:[...t.originBits],rotationMode:t.rotationMode,
  eulerBits:[...t.eulerBits],quaternionBits:[...t.quaternionBits],axisAngleBits:[...t.axisAngleBits],scaleBits:[...t.scaleBits]}
}
function cursor(t){
 if(!keys(t,['mode','location','locationBits','matrixBits','eulerBits','quaternionBits','axisAngleBits'])||
  !(eulers.has(t.mode)||t.mode==='QUATERNION'||t.mode==='AXIS_ANGLE'))return null
 const p=decodeKeepOffsetVector(t.location,t.locationBits,3,1000),m=decodeBitsVector(t.matrixBits,16,1000000),
  e=decodeBitsVector(t.eulerBits,3,1000000),q=decodeBitsVector(t.quaternionBits,4,1000000),a=decodeBitsVector(t.axisAngleBits,4,1000000)
 if(!p||!m||!e||!q||!a||!eq(m.slice(12),[0,0,0,1])||!eq([3,7,11].map(i=>m[i]),p))return null
 return {mode:t.mode,location:[...t.location],locationBits:[...t.locationBits],matrixBits:[...t.matrixBits],eulerBits:[...t.eulerBits],quaternionBits:[...t.quaternionBits],axisAngleBits:[...t.axisAngleBits]}
}
export function validateGeometryOriginPlan(v,command){
 const d=parseGeometryOriginCommand(command)
 if(!d||!keys(v,planKeys)||v.kind!==geometryOriginKind||v.target!==geometryOriginTarget||v.object!==d.object||!name(v.mesh)||
  !supportedVersion(v.nativeVersion)||!pivots.has(v.pivot)||modeFor(v.pivot)!==v.centerMode||!count(v.count)||!budget(v.witnessCells,v.count)||
  !hex64(v.protectedDigest)||!name(v.scene)||!Number.isSafeInteger(v.frame)||Math.abs(v.frame)>2147483647||
  typeof v.subframe!=='number'||!Number.isFinite(v.subframe)||v.subframe<0||v.subframe>1||Math.fround(v.subframe)!==v.subframe)return null
 const f=flags(v.flags),saved=archive(v.archivedSelection),t=transform(v.transform),cur=cursor(v.cursor),topology=validateTopology(v.topology,v.count,v.witnessCells)
 const before=decodeGeometryOriginPositions(v.positionsBeforeBits,v.count[0],{source:true}),after=decodeGeometryOriginPositions(v.positionsAfterBits,v.count[0])
 const center=decodeKeepOffsetVector(v.center,v.centerBits,3,1000)
 if(!f||!saved||!t||!cur||!topology||!before||!after||!center||!center.some(x=>x!==0)||!center.every(finiteNormal))return null
 try{
  if(!eq(centerWitness(before,v.nativeVersion,v.centerMode).map(float32Bits),v.centerBits))return null
  const expected=before.map(row=>row.map((x,i)=>checkedRound(x+(-center[i]))))
  if(!expected.every((row,i)=>row.every(x=>Math.abs(x)<=1000)&&eq(row.map(float32Bits),v.positionsAfterBits[i]))||
   !expected.some((row,i)=>!eq(row,before[i]))||
   topology.edges.some(([a,b])=>!eq(before[a],before[b])&&eq(after[a],after[b])))return null
 }catch{return null}
 return immutable({kind:geometryOriginKind,target:geometryOriginTarget,object:d.object,mesh:v.mesh,nativeVersion:[...v.nativeVersion],pivot:v.pivot,flags:f,
  centerMode:v.centerMode,center:[...v.center],centerBits:[...v.centerBits],count:[...v.count],witnessCells:v.witnessCells,
  positionsBeforeBits:v.positionsBeforeBits.map(p=>[...p]),positionsAfterBits:v.positionsAfterBits.map(p=>[...p]),topology,transform:t,cursor:cur,
  scene:v.scene,frame:v.frame,subframe:v.subframe,archivedSelection:saved,protectedDigest:v.protectedDigest})
}
export function validateGeometryOriginPreflight(v,raw){
 const r=parseGeometryOriginPreflight(raw)
 if(!r||!keys(v,[...planKeys,'revision','sequence','proof'])||v.revision!==r.revision||v.sequence!==r.sequence||!hex64(v.proof))return null
 const plan=validateGeometryOriginPlan(Object.fromEntries(planKeys.map(k=>[k,v[k]])),r.selection)
 return plan?immutable({plan,revision:r.revision,sequence:r.sequence,proof:v.proof}):null
}
export function validateGeometryOriginContextMetadata(m){
 if(!keys(m,['block','nativeVersion','pivot','flags','centerMode','cursor'])||m.block!==null||!supportedVersion(m.nativeVersion)||!pivots.has(m.pivot)||modeFor(m.pivot)!==m.centerMode)return null
 const f=flags(m.flags),c=cursor(m.cursor)
 return f&&c?immutable({block:null,nativeVersion:[...m.nativeVersion],pivot:m.pivot,flags:f,centerMode:m.centerMode,cursor:c}):null
}
export function validateGeometryOriginMeshMetadata(m){
 if(!keys(m,['block','actionBlock','mesh','count','witnessCells','positionsBits','transform','protectedDigest'])||m.block!==null||
  !(m.actionBlock===null||typeof m.actionBlock==='string'&&m.actionBlock.length>0&&m.actionBlock.length<=4096)||
  !name(m.mesh)||!count(m.count)||!budget(m.witnessCells,m.count)||!hex64(m.protectedDigest)||
  !decodeGeometryOriginPositions(m.positionsBits,m.count[0]))return null
 const t=transform(m.transform)
 return t?immutable({block:null,actionBlock:m.actionBlock,mesh:m.mesh,count:[...m.count],witnessCells:m.witnessCells,
  positionsBits:m.positionsBits.map(p=>[...p]),transform:t,protectedDigest:m.protectedDigest}):null
}
// Snapshot vertices are rounded to 7 decimal places for display. This is not
// the native raw position authority; exact receipt bits are always mandatory.
export function matchesGeometryOriginDisplay(vertices,bits){
 const raw=Array.isArray(bits)?decodeGeometryOriginPositions(bits,bits.length):null
 if(!raw||!dense(vertices,raw.length))return false
 return vertices.every((row,i)=>dense(row,3)&&row.every((x,j)=>typeof x==='number'&&Number.isFinite(x)&&Number(x.toFixed(7))===x&&
  Math.abs(x-raw[i][j])<=5e-8+Number.EPSILON*Math.max(1,Math.abs(raw[i][j]))))
}
export function validateGeometryOriginCommit(result,expected,oldRevision){
 const plan=validateGeometryOriginPlan(expected,expected&&{target:expected.target,object:expected.object})
 const receipt=result?.objectGeometryOrigin
 if(!plan||!obj(result)||!keys(receipt,[...planKeys,'archivedSelectionBefore','archivedSelectionAfter'])||
  (oldRevision===undefined?Object.hasOwn(result,'revision'):!rev(oldRevision)||oldRevision===Number.MAX_SAFE_INTEGER||result.revision!==oldRevision+1)||
  !sameArchive(receipt.archivedSelectionBefore,plan.archivedSelection)||!sameArchive(receipt.archivedSelectionAfter,plan.archivedSelection)||
  !sameArchive(result.objectSelection,plan.archivedSelection)||result.scene!==plan.scene||result.frame!==plan.frame||
  result.timeline?.frame!==plan.frame||result.timeline?.subframe!==plan.subframe||result.version!==plan.nativeVersion.join('.')||
  result.transformPivot?.mode!==plan.pivot||!eq(result.transformPivot?.cursorWorld,plan.cursor.location))return false
 const confirmed=validateGeometryOriginPlan(Object.fromEntries(planKeys.map(k=>[k,receipt[k]])),{target:plan.target,object:plan.object})
 if(!confirmed||!same(confirmed,plan))return false
 const meta=validateGeometryOriginContextMetadata(result.geometryOriginContext)
 if(!meta||!same(meta,{block:null,nativeVersion:plan.nativeVersion,pivot:plan.pivot,flags:plan.flags,centerMode:plan.centerMode,cursor:plan.cursor}))return false
 const mesh=result.mesh,m=validateGeometryOriginMeshMetadata(mesh?.geometryOrigin)
 if(!mesh||mesh.name!==plan.object||!m||m.mesh!==plan.mesh||!eq(m.count,plan.count)||m.witnessCells!==plan.witnessCells||
  m.protectedDigest!==plan.protectedDigest||!same(m.transform,plan.transform)||!same(m.positionsBits,plan.positionsAfterBits)||
  !eq(mesh.count,plan.count)||!eq(mesh.position,plan.transform.origin)||!eq(mesh.matrix,plan.transform.matrix)||
  !same(mesh.edges,plan.topology.edges)||!same(mesh.faces,plan.topology.faces)||
  !keys(mesh.hidden,['v','e','f'])||!['v','e','f'].every(k=>eq(mesh.hidden[k],plan.topology.hidden[k]))||
  !matchesGeometryOriginDisplay(mesh.vertices,plan.positionsAfterBits))return false
 if(!Array.isArray(result.objects)||result.objects.length>4096||!dense(result.objects,result.objects.length))return false
 const all=new Set()
 for(const row of result.objects){
  if(!obj(row)||!name(row.name)||all.has(row.name))return false
  all.add(row.name)
  if(row.name===plan.object&&(row.kind!=='MESH'||!eq(row.count,plan.count)))return false
 }
 return all.has(plan.object)
}
