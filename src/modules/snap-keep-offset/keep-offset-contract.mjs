// CORE17 native-oracle receipt contract. This is validation, never a geometry
// operation: it authenticates source/target binary32 witnesses and refuses
// drift. Native worker alone modifies coordinates.
export const keepOffsetOp='objects_to_cursor_keep_offset'
export const keepOffsetTarget='OBJECT_SELECTION_KEEP_OFFSET'
export const keepOffsetKind='OBJECT_KEEP_OFFSET'
const flagsKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
const commandKeys=['target','objects','active']
const planKeys=['kind','target','objects','active','nativeOrder','offset','offsetBits','members','cursor','cursorBits','pivot','flags','scene','frame','subframe','archivedSelection']
const memberKeys=['object','before','after','matrixBefore','matrixAfter','beforeBits','afterBits','matrixBeforeBits','matrixAfterBits','count']
const archiveKeys=['active','selected']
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
const copyCommand=(d)=>({target:keepOffsetTarget,objects:[...d.objects],active:d.active})
export function parseKeepOffsetCommand(d){
 if(!keys(d,commandKeys)||d.target!==keepOffsetTarget||!names(d.objects,2,64)||!name(d.active)||!d.objects.includes(d.active))return null
 return immutable(copyCommand(d))
}
export function parseKeepOffsetPreflight(raw){
 if(!keys(raw,['object','revision','sequence','selection'])||!rev(raw.revision)||!seq(raw.sequence))return null
 const command=parseKeepOffsetCommand(raw.selection)
 if(!command||raw.object!==command.active)return null
 return immutable({object:raw.object,revision:raw.revision,sequence:raw.sequence,selection:command})
}
export function parseKeepOffsetConfirm(raw){
 if(!keys(raw,['op','object','revision','data'])||raw.op!==keepOffsetOp||!rev(raw.revision)||
  !keys(raw.data,[...commandKeys,'sequence','proof','confirm'])||!seq(raw.data.sequence)||!token(raw.data.proof)||raw.data.confirm!==true)return null
 const command=parseKeepOffsetCommand(Object.fromEntries(commandKeys.map(k=>[k,raw.data[k]])))
 if(!command||raw.object!==command.active)return null
 return immutable({op:keepOffsetOp,object:raw.object,revision:raw.revision,data:{...command,sequence:raw.data.sequence,proof:raw.data.proof,confirm:true}})
}
export function parseKeepOffsetCancel(raw){
 if(!keys(raw,['object','revision','sequence','proof'])||!name(raw.object)||!rev(raw.revision)||!seq(raw.sequence)||!token(raw.proof))return null
 return immutable({object:raw.object,revision:raw.revision,sequence:raw.sequence,proof:raw.proof})
}
export function float32Bits(n){
 if(typeof n!=='number'||!Number.isFinite(n)||Math.fround(n)!==n)return null
 const v=new DataView(new ArrayBuffer(4));v.setFloat32(0,n,true)
 return Array.from({length:4},(_,i)=>v.getUint8(i).toString(16).padStart(2,'0')).join('')
}
export function float32FromBits(hex){
 if(typeof hex!=='string'||!/^[0-9a-f]{8}$/.test(hex))return null
 const v=new DataView(new ArrayBuffer(4))
 for(let i=0;i<4;i++)v.setUint8(i,parseInt(hex.slice(2*i,2*i+2),16))
 const n=v.getFloat32(0,true)
 return Number.isFinite(n)?n:null
}
function numericVector(values,n,limit){
 return dense(values,n)&&values.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=limit&&Math.fround(x)===x)
}
// Wire JSON canonicalizes signed zero. Raw LE bits are the sign authority;
// all other numbers must equal their represented finite binary32 exactly.
export function decodeKeepOffsetVector(values,bits,n,limit){
 if(!numericVector(values,n,limit)||!dense(bits,n))return null
 const decoded=bits.map(float32FromBits)
 if(decoded.some((x,i)=>x===null||x!==values[i]))return null
 return decoded
}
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
 const before=decodeKeepOffsetVector(m.before,m.beforeBits,3,1000),after=decodeKeepOffsetVector(m.after,m.afterBits,3,1000)
 const mb=decodeKeepOffsetVector(m.matrixBefore,m.matrixBeforeBits,16,1000000),ma=decodeKeepOffsetVector(m.matrixAfter,m.matrixAfterBits,16,1000000)
 if(!before||!after||!mb||!ma||equalList(before,after)||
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
export function validateKeepOffsetPlan(value,command){
 const d=parseKeepOffsetCommand(command)
 if(!d||!keys(value,planKeys)||value.kind!==keepOffsetKind||value.target!==keepOffsetTarget||
  value.active!==d.active||!equalList(value.objects,d.objects)||!names(value.nativeOrder,d.objects.length,d.objects.length)||
  value.nativeOrder.some(n=>!d.objects.includes(n))||!dense(value.members,d.objects.length)||
  value.pivot!=='MEDIAN_POINT'||!keys(value.flags,flagsKeys)||flagsKeys.some(k=>value.flags[k]!==false)||
  !name(value.scene)||!Number.isSafeInteger(value.frame)||Math.abs(value.frame)>2147483647||
  typeof value.subframe!=='number'||!Number.isFinite(value.subframe)||value.subframe<0||value.subframe>1||Math.fround(value.subframe)!==value.subframe)return null
 const saved=archive(value.archivedSelection)
 const cursor=decodeKeepOffsetVector(value.cursor,value.cursorBits,3,1000)
 const offset=decodeKeepOffsetVector(value.offset,value.offsetBits,3,2000)
 if(!saved||!cursor||!offset)return null
 const members=value.members.map((m,i)=>validatedMember(m,value.nativeOrder[i]))
 if(members.some(m=>!m)||members.reduce((n,m)=>n+m.output.count.reduce((x,y)=>x+y,0),0)>120000)return null
 try{
  // Revalidate native ordered translation certificate using its exact f32
  // evaluation order. Never compare after-before to the nominal delta.
  const sums=[0,0,0]
  for(const m of members)for(let i=0;i<3;i++){
   checkedRound(m.before[i]);sums[i]=checkedRound(sums[i]+m.before[i])
  }
  const factor=checkedRound(1/members.length)
  const center=sums.map(x=>checkedRound(x*factor))
  const actual=cursor.map((x,i)=>{checkedRound(x);return checkedRound(x-center[i])})
  if(!bitEqual(actual,value.offsetBits)||actual.reduce((n,x)=>n+x*x,0)<=1e-12)return null
  for(const m of members){
   const target=m.before.map((x,i)=>checkedRound(x+checkedRound(checkedRound(x+actual[i])-x)))
   if(target.some(x=>Math.abs(x)>1000)||!bitEqual(target,m.output.afterBits))return null
  }
 }catch{return null}
 return immutable({
  kind:keepOffsetKind,target:keepOffsetTarget,objects:[...d.objects],active:d.active,nativeOrder:[...value.nativeOrder],
  offset:[...value.offset],offsetBits:[...value.offsetBits],members:members.map(m=>m.output),
  cursor:[...value.cursor],cursorBits:[...value.cursorBits],pivot:'MEDIAN_POINT',
  flags:Object.fromEntries(flagsKeys.map(k=>[k,false])),scene:value.scene,frame:value.frame,subframe:value.subframe,
  archivedSelection:saved
 })
}
export function validateKeepOffsetPreflight(value,request){
 const r=parseKeepOffsetPreflight(request)
 if(!r||!keys(value,[...planKeys,'revision','sequence','proof'])||
  value.revision!==r.revision||value.sequence!==r.sequence||!token(value.proof))return null
 const plan=validateKeepOffsetPlan(Object.fromEntries(planKeys.map(k=>[k,value[k]])),r.selection)
 return plan?immutable({plan,revision:r.revision,sequence:r.sequence,proof:value.proof}):null
}
// Validate both the native worker precommit response (revision omitted) and
// the final public API response (oldRevision passed; revision must be +1).
// Snapshot numeric zero may normalize; receipt raw bits remain exact.
export function validateKeepOffsetCommit(result,expected,oldRevision){
 const command=expected&&{target:expected.target,objects:expected.objects,active:expected.active}
 const plan=validateKeepOffsetPlan(expected,command)
 const receipt=result?.objectKeepOffset
 if(!plan||!isObject(result)||!keys(receipt,[...planKeys,'archivedSelectionBefore','archivedSelectionAfter'])||
  (oldRevision!==undefined&&(!rev(oldRevision)||oldRevision===Number.MAX_SAFE_INTEGER||result.revision!==oldRevision+1))||
  (oldRevision===undefined&&Object.hasOwn(result,'revision'))||
  !sameArchive(receipt.archivedSelectionBefore,plan.archivedSelection)||
  !sameArchive(receipt.archivedSelectionAfter,plan.archivedSelection)||
  !sameArchive(result.objectSelection,plan.archivedSelection)||
  result.scene!==plan.scene||result.frame!==plan.frame||result.transformPivot?.mode!==plan.pivot||
  !equalList(result.transformPivot?.cursorWorld,plan.cursor))return false
 const confirmed=validateKeepOffsetPlan(Object.fromEntries(planKeys.map(k=>[k,receipt[k]])),command)
 if(!confirmed||!canonicalJSON(confirmed,plan))return false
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
