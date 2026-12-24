// CORE19 selected-active native-oracle receipt contract. This is validation, never a geometry
// operation: it authenticates source/target binary32 witnesses and refuses
// drift. Native worker alone modifies coordinates.
export const activeSnapOp='objects_to_active'
export const activeSnapTarget='OBJECT_SELECTION_TO_ACTIVE'
export const activeSnapKind='OBJECT_ACTIVE_SNAP'
const flagsKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
const commandKeys=['target','objects','active']
const planKeys=['kind','target','objects','active','nativeOrder','changed','members','anchor','anchorBits','cursor','cursorBits','pivot','flags','scene','frame','subframe','archivedSelection']
const memberKeys=['object','before','after','matrixBefore','matrixAfter','beforeBits','afterBits','matrixBeforeBits','matrixAfterBits','count']
const archiveKeys=['active','selected']
const pivots=new Set(['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'])
const isObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const keys=(o,k)=>isObject(o)&&Object.keys(o).length===k.length&&k.every(n=>Object.hasOwn(o,n))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const seq=n=>Number.isSafeInteger(n)&&n>0
const rev=n=>Number.isSafeInteger(n)&&n>=0
const token=p=>typeof p==='string'&&/^[0-9a-f]{64}$/.test(p)
const name=n=>typeof n==='string'&&n.length>=1&&n.length<=256&&
 [...n].every(c=>{const x=c.codePointAt(0);return x>=32&&!(x>=127&&x<=159)&&!(x>=0xd800&&x<=0xdfff)})
const names=(a,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&dense(a,a.length)&&a.every(name)&&new Set(a).size===a.length
const equalList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&dense(a,a.length)&&dense(b,b.length)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const immutable=o=>{if(isObject(o)||Array.isArray(o)){for(const v of Object.values(o))immutable(v);Object.freeze(o)}return o}
const canonicalJSON=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const copyCommand=(d)=>({target:activeSnapTarget,objects:[...d.objects],active:d.active})
export function parseActiveSnapCommand(d){
 if(!keys(d,commandKeys)||d.target!==activeSnapTarget||!names(d.objects,2,64)||!name(d.active)||!d.objects.includes(d.active))return null
 return immutable(copyCommand(d))
}
export function parseActiveSnapPreflight(raw){
 if(!keys(raw,['object','revision','sequence','selection'])||!rev(raw.revision)||!seq(raw.sequence))return null
 const command=parseActiveSnapCommand(raw.selection)
 if(!command||raw.object!==command.active)return null
 return immutable({object:raw.object,revision:raw.revision,sequence:raw.sequence,selection:command})
}
export function parseActiveSnapConfirm(raw){
 if(!keys(raw,['op','object','revision','data'])||raw.op!==activeSnapOp||!rev(raw.revision)||
  !keys(raw.data,[...commandKeys,'sequence','proof','confirm'])||!seq(raw.data.sequence)||!token(raw.data.proof)||raw.data.confirm!==true)return null
 const command=parseActiveSnapCommand(Object.fromEntries(commandKeys.map(k=>[k,raw.data[k]])))
 if(!command||raw.object!==command.active)return null
 return immutable({op:activeSnapOp,object:raw.object,revision:raw.revision,data:{...command,sequence:raw.data.sequence,proof:raw.data.proof,confirm:true}})
}
export function parseActiveSnapCancel(raw){
 if(!keys(raw,['object','revision','sequence','proof'])||!name(raw.object)||!rev(raw.revision)||!seq(raw.sequence)||!token(raw.proof))return null
 return immutable({object:raw.object,revision:raw.revision,sequence:raw.sequence,proof:raw.proof})
}
// Shared finite LE binary32 wire primitives only; CORE17 plan/proof are not reused.
import {float32Bits,float32FromBits,decodeKeepOffsetVector} from '../snap-keep-offset/keep-offset-contract.mjs'
export {float32Bits,float32FromBits}
export const decodeActiveSnapVector=decodeKeepOffsetVector
function archive(s){
 if(!keys(s,archiveKeys)||(s.active!==null&&!name(s.active))||!names(s.selected,0,4096))return null
 return {active:s.active,selected:[...s.selected]}
}
function sameArchive(a,b){const aa=archive(a),bb=archive(b);return !!aa&&!!bb&&aa.active===bb.active&&equalList(aa.selected,bb.selected)}
function count(c){
 return dense(c,3)&&c.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=120000)&&c.reduce((a,b)=>a+b,0)<=120000
}
function checkedRound(n){
 if(!Number.isFinite(n)||Math.abs(n)>128000||(n!==0&&Math.abs(n)<2**-126))throw Error('unsupported native arithmetic')
 return Math.fround(n)
}
function bitEqual(a,b){return equalList(a.map(float32Bits),b)}
function validatedMember(m,object){
 if(!keys(m,memberKeys)||m.object!==object||!count(m.count))return null
 const before=decodeActiveSnapVector(m.before,m.beforeBits,3,1000),after=decodeActiveSnapVector(m.after,m.afterBits,3,1000)
 const mb=decodeActiveSnapVector(m.matrixBefore,m.matrixBeforeBits,16,1000000),ma=decodeActiveSnapVector(m.matrixAfter,m.matrixAfterBits,16,1000000)
 if(!before||!after||!mb||!ma||
  !equalList(mb.slice(12),[0,0,0,1])||!equalList(ma.slice(12),[0,0,0,1]))return null
 const t=[3,7,11]
 if(!equalList(t.map(i=>m.matrixBeforeBits[i]),m.beforeBits)||!equalList(t.map(i=>m.matrixAfterBits[i]),m.afterBits)||
  m.matrixBeforeBits.some((b,i)=>!t.includes(i)&&b!==m.matrixAfterBits[i]))return null
 // The actual native leaf rejects singular and nonordinary root bases before
 // publishing. Confirm finite positive determinant rather than infer scale.
 const det=mb[0]*(mb[5]*mb[10]-mb[6]*mb[9])-mb[1]*(mb[4]*mb[10]-mb[6]*mb[8])+mb[2]*(mb[4]*mb[9]-mb[5]*mb[8])
 if(!Number.isFinite(det)||det<=1e-8)return null
 const output={object,before:[...m.before],after:[...m.after],matrixBefore:[...m.matrixBefore],matrixAfter:[...m.matrixAfter],
  beforeBits:[...m.beforeBits],afterBits:[...m.afterBits],matrixBeforeBits:[...m.matrixBeforeBits],matrixAfterBits:[...m.matrixAfterBits],count:[...m.count]}
 return {output,before,after}
}
export function validateActiveSnapPlan(value,command){
 const d=parseActiveSnapCommand(command)
 if(!d||!keys(value,planKeys)||value.kind!==activeSnapKind||value.target!==activeSnapTarget||
  value.active!==d.active||!equalList(value.objects,d.objects)||!names(value.nativeOrder,d.objects.length,d.objects.length)||
  value.nativeOrder.some(n=>!d.objects.includes(n))||!dense(value.members,d.objects.length)||
  !pivots.has(value.pivot)||!keys(value.flags,flagsKeys)||flagsKeys.some(k=>value.flags[k]!==false)||
  !name(value.scene)||!Number.isSafeInteger(value.frame)||Math.abs(value.frame)>2147483647||
  typeof value.subframe!=='number'||!Number.isFinite(value.subframe)||value.subframe<0||value.subframe>1||Math.fround(value.subframe)!==value.subframe)return null
 const saved=archive(value.archivedSelection)
 const cursor=decodeActiveSnapVector(value.cursor,value.cursorBits,3,1000)
 const anchor=decodeActiveSnapVector(value.anchor,value.anchorBits,3,1000)
 if(!saved||!cursor||!cursor.every(normalCoordinate)||!anchor||!anchor.every(normalCoordinate)||!names(value.changed,1,d.objects.length))return null
 const members=value.members.map((m,i)=>validatedMember(m,value.nativeOrder[i]))
 if(members.some(m=>!m)||members.reduce((n,m)=>n+m.output.count.reduce((x,y)=>x+y,0),0)>120000)return null
 try{
  // Validate native per-object sub/add float32 witness from the captured
  // active anchor, not the cursor, centroid, common offset or forced q==anchor.
  // The active member must be bit-exact untouched, including signed zero.
  const active=members.find(m=>m.output.object===d.active)
  if(!equalList(active.output.beforeBits,value.anchorBits)||!equalList(active.output.afterBits,value.anchorBits)||
   !equalList(active.output.matrixBeforeBits,active.output.matrixAfterBits))return null
  const changed=[]
  for(const m of members){
   const target=m.before.map((x,i)=>{
    checkedRound(x);checkedRound(anchor[i])
    return checkedRound(x+checkedRound(anchor[i]-x))
   })
   if(target.some(x=>Math.abs(x)>1000)||!bitEqual(target,m.output.afterBits))return null
   if(!equalList(target,m.before))changed.push(m.output.object)
  }
  if(!changed.length||!equalList(value.changed,changed))return null
 }catch{return null}
 return immutable({
  kind:activeSnapKind,target:activeSnapTarget,objects:[...d.objects],active:d.active,nativeOrder:[...value.nativeOrder],
  changed:[...value.changed],members:members.map(m=>m.output),
  anchor:[...value.anchor],anchorBits:[...value.anchorBits],cursor:[...value.cursor],cursorBits:[...value.cursorBits],pivot:value.pivot,
  flags:Object.fromEntries(flagsKeys.map(k=>[k,false])),scene:value.scene,frame:value.frame,subframe:value.subframe,
  archivedSelection:saved
 })
}
export function validateActiveSnapPreflight(value,request){
 const r=parseActiveSnapPreflight(request)
 if(!r||!keys(value,[...planKeys,'revision','sequence','proof'])||
  value.revision!==r.revision||value.sequence!==r.sequence||!token(value.proof))return null
 const plan=validateActiveSnapPlan(Object.fromEntries(planKeys.map(k=>[k,value[k]])),r.selection)
 return plan?immutable({plan,revision:r.revision,sequence:r.sequence,proof:value.proof}):null
}
const normalCoordinate=x=>x===0||Math.abs(x)>=2**-126
const contextKeys=['block','pivot','flags','cursor','cursorBits']
const metaKeys=['block','origin','originBits','matrix','matrixBits','witnessCells']
export function validateActiveSnapContextMetadata(meta){
 if(!keys(meta,contextKeys)||meta.block!==null||!pivots.has(meta.pivot)||
  !keys(meta.flags,flagsKeys)||flagsKeys.some(k=>meta.flags[k]!==false)||
  !decodeActiveSnapVector(meta.cursor,meta.cursorBits,3,1000)||!meta.cursor.every(normalCoordinate))return null
 return immutable({block:null,pivot:meta.pivot,flags:Object.fromEntries(flagsKeys.map(k=>[k,false])),
  cursor:[...meta.cursor],cursorBits:[...meta.cursorBits]})
}
export function validateActiveSnapMemberMetadata(meta,counts){
 if(!keys(meta,metaKeys)||meta.block!==null||!count(counts)||
  !Number.isSafeInteger(meta.witnessCells)||meta.witnessCells<counts.reduce((n,x)=>n+x,0)||meta.witnessCells>120000)return null
 const p=decodeActiveSnapVector(meta.origin,meta.originBits,3,1000),m=decodeActiveSnapVector(meta.matrix,meta.matrixBits,16,1000000)
 if(!p||!p.every(normalCoordinate)||!m||!equalList(m.slice(12),[0,0,0,1])||
  !equalList([3,7,11].map(i=>meta.matrixBits[i]),meta.originBits))return null
 const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
 if(!Number.isFinite(det)||det<=1e-8)return null
 return immutable({block:null,origin:[...meta.origin],originBits:[...meta.originBits],matrix:[...meta.matrix],
  matrixBits:[...meta.matrixBits],witnessCells:meta.witnessCells})
}
// Validate both the native worker precommit response (revision omitted) and
// the final public API response (oldRevision passed; revision must be +1).
// Snapshot numeric zero may normalize; receipt raw bits remain exact.
export function validateActiveSnapCommit(result,expected,oldRevision){
 const command=expected&&{target:expected.target,objects:expected.objects,active:expected.active}
 const plan=validateActiveSnapPlan(expected,command)
 const receipt=result?.objectActiveSnap
 if(!plan||!isObject(result)||!keys(receipt,[...planKeys,'archivedSelectionBefore','archivedSelectionAfter'])||
  (oldRevision!==undefined&&(!rev(oldRevision)||oldRevision===Number.MAX_SAFE_INTEGER||result.revision!==oldRevision+1))||
  (oldRevision===undefined&&Object.hasOwn(result,'revision'))||
  !sameArchive(receipt.archivedSelectionBefore,plan.archivedSelection)||
  !sameArchive(receipt.archivedSelectionAfter,plan.archivedSelection)||
  !sameArchive(result.objectSelection,plan.archivedSelection)||
  result.scene!==plan.scene||result.frame!==plan.frame||result.timeline?.frame!==plan.frame||result.timeline?.subframe!==plan.subframe||result.transformPivot?.mode!==plan.pivot||
  !equalList(result.transformPivot?.cursorWorld,plan.cursor))return false
 const confirmed=validateActiveSnapPlan(Object.fromEntries(planKeys.map(k=>[k,receipt[k]])),command)
 if(!confirmed||!canonicalJSON(confirmed,plan))return false
 const group=validateActiveSnapContextMetadata(result.objectActiveSnapContext)
 if(!group||group.pivot!==plan.pivot||!equalList(group.cursorBits,plan.cursorBits)||
  !equalList(group.cursor,plan.cursor)||!Array.isArray(result.objects)||result.objects.length>4096||!dense(result.objects,result.objects.length))return false
 const compact=new Set(),allNames=new Set();let cells=0
 for(const row of result.objects){
  if(!isObject(row)||!name(row.name)||allNames.has(row.name))return false
  allNames.add(row.name)
  const m=plan.members.find(x=>x.object===row.name)
  if(!m)continue
  compact.add(row.name)
  const meta=validateActiveSnapMemberMetadata(row.activeSnap,row.count)
  if(row.kind!=='MESH'||!meta||!equalList(row.count,m.count)||!equalList(meta.originBits,m.afterBits)||
   !equalList(meta.matrixBits,m.matrixAfterBits)||!equalList(meta.origin,m.after)||!equalList(meta.matrix,m.matrixAfter))return false
  cells+=meta.witnessCells
 }
 if(compact.size!==plan.members.length||cells>120000)return false
 const active=plan.members.find(m=>m.object===plan.active),mesh=result.mesh
 if(!mesh||mesh.name!==plan.active||!equalList(mesh.matrix,active.matrixAfter)||
  !equalList(mesh.position,active.after)||!equalList(mesh.count,active.count)||
  !Array.isArray(result.context)||result.context.length>4096)return false
 const matched=new Set()
 for(const row of result.context){
  if(!isObject(row)||!name(row.name))return false
  const member=plan.members.find(m=>m.object===row.name)
  if(!member)continue
  if(matched.has(row.name)||row.name===plan.active||row.kind!=='MESH'||!equalList(row.matrix,member.matrixAfter))return false
  matched.add(row.name)
 }
 return true
}
