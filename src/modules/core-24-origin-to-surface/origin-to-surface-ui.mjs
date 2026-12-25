// CORE24: independent UI ceremony for native Origin to Center of Mass (Surface). No geometry write in JS.
import {
 originToSurfaceOp,originToSurfaceTarget,originToSurfaceKind,parseOriginToSurfaceCommand,
 parseOriginToSurfacePreflight,parseOriginToSurfaceConfirm,parseOriginToSurfaceCancel,
 validateOriginToSurfaceContextMetadata,validateOriginToSurfaceMeshMetadata,validateOriginToSurfacePreflight,
 captureOriginToSurfacePublicBefore,isOriginToSurfacePublicBefore,validateOriginToSurfaceCommit,
} from './origin-to-surface-contract.mjs'
import {float32FromBits} from '../geometry-origin/geometry-origin-contract.mjs'
const natural=n=>Number.isSafeInteger(n)&&n>=0
const name=v=>typeof v==='string'&&v.length>0&&v.length<=256
// Distinguish number bits including signed zero, reject non-JSON/cycles and
// bounded exact witness only. No rounding and no aliases to live Vue refs.
function key(value){
 let cells=0
 const k=(v,depth=0)=>{
  if(++cells>2000000||depth>32)throw Error('public witness budget')
  if(v===null)return ['null']
  if(typeof v==='number'&&Number.isFinite(v))return ['n',Object.is(v,-0)?'-0':String(v)]
  if(typeof v==='string'||typeof v==='boolean')return [typeof v,v]
  if(Array.isArray(v)&&v.length<=120000&&Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)).every(Boolean))return ['a',v.map(x=>k(x,depth+1))]
  if(v&&typeof v==='object'&&!Array.isArray(v))return ['o',Object.entries(v).map(([s,x])=>[s,k(x,depth+1)])]
  throw Error('invalid public witness')
 }
 try{return JSON.stringify(k(value))}catch{return null}
}
// Presentation-only comparison, mirroring the existing v2 certificate's
// exact Python round(f32,7) ties-even rule. Never compute a target origin or
// positions to send. This early check only avoids enabling stale UI rows.
function displayValue(bits){
 if(float32FromBits(bits)===null)return null
 const u=parseInt(bits.slice(6,8)+bits.slice(4,6)+bits.slice(2,4)+bits.slice(0,2),16)
 const exponent=(u>>>23)&255,fraction=u&0x7fffff
 const units=exponent===0?BigInt(fraction):BigInt(0x800000|fraction)<<BigInt(exponent-1)
 const n=units*10000000n,d=1n<<149n
 let q=n/d
 const r=n%d
 if(2n*r>d||2n*r===d&&(q&1n)!==0n)q++
 return Number(u>>>31?-q:q)/1e7
}
function sourceDisplay(vertices,bits){
 return Array.isArray(vertices)&&vertices.length===bits.length&&Array.from({length:bits.length},(_,i)=>Object.hasOwn(vertices,i)&&
  Array.isArray(vertices[i])&&vertices[i].length===3&&[0,1,2].every(j=>Object.hasOwn(vertices[i],j)&&
   typeof vertices[i][j]==='number'&&Number.isFinite(vertices[i][j])&&vertices[i][j]===displayValue(bits[i][j]))).every(Boolean)
}
const sourceFields=['name','count','editable','vertices','position','matrix','edges','faces','hidden','tri','rotation','scale','dimensions','transformLocks','objectHidden',
 'meshUsers','sharedObjectTransform','mirror','vertexGroupInfo','uvInfo','uvRoleInfo','materialSlotInfo','materialColors','sharpEdges','seamEdges','faceMaterialKeys',
 'modifiers','modifierInfo','edgeFaceCounts','nonManifoldEdges','looseGeometry','evaluated','originToSurface']
export function captureOriginToSurfaceScope(live){
 const {enabled,state,mesh,object,selection,display,tool,epoch,generation,workspace,camera,projection,canvas}=live??{}
 if(enabled!==true||state?.originToSurfaceEnabled!==true||display!=='object'||tool!=='select'||
   !canvas||canvas.isConnected!==true||!canvas.ownerDocument||!selection||selection.active!==object||!Array.isArray(selection.selected)||
   selection.selected.length!==1||selection.selected[0]!==object||!natural(state.revision)||state.revision===Number.MAX_SAFE_INTEGER||
   !natural(epoch)||!natural(generation)||!name(state.scene)||!Number.isSafeInteger(state.frame)||
   state.timeline?.frame!==state.frame||!Number.isFinite(state.timeline?.subframe)||![workspace,camera,projection].every(name)||
   mesh!==state.mesh||mesh?.name!==object||mesh.editable!==true||mesh.objectHidden!==false)return null
 const command=parseOriginToSurfaceCommand({target:originToSurfaceTarget,object})
 const context=validateOriginToSurfaceContextMetadata(state.originToSurfaceContext)
 const native=validateOriginToSurfaceMeshMetadata(mesh.originToSurface)
 if(!command||!context||!native||native.actionBlock!==null||state.version!==context.nativeVersion.join('.')||
  state.buildHash!==context.buildHash||state.transformPivot?.mode!==context.pivot||
  key(state.transformPivot?.cursorWorld)!==key(context.cursor.location)||key(mesh.position)!==key(native.transform.origin)||
  key(mesh.matrix)!==key(native.transform.matrix)||key(mesh.count)!==key(native.count)||!sourceDisplay(mesh.vertices,native.positionsBits)||!Array.isArray(state.objects)||state.objects.length>4096)return null
 // Only actual native-promoted, strictly single identity original triangular
 // scope. This is a read-only display check, not a surface-center calculation.
 if(mesh.meshUsers!==1||mesh.sharedObjectTransform!==false||mesh.mirror!==false||mesh.evaluated!==null||
  !Array.isArray(mesh.modifiers)||mesh.modifiers.length!==0||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length!==0||
  key(mesh.rotation)!==key([0,0,0])||key(mesh.scale)!==key([1,1,1])||
  !mesh.transformLocks||Object.keys(mesh.transformLocks).sort().join(',')!=='position,rotation,scale'||
  !Object.values(mesh.transformLocks).every(x=>key(x)===key([false,false,false]))||
  !Array.isArray(mesh.faces)||mesh.faces.length!==native.count[2]||!Array.isArray(mesh.tri)||mesh.tri.length!==mesh.faces.length||
  !mesh.faces.every((f,i)=>Array.isArray(f)&&f.length===3&&[0,1,2].every(j=>Object.hasOwn(f,j)&&Number.isSafeInteger(f[j])&&f[j]>=0&&f[j]<native.count[0])&&
   new Set(f).size===3&&[0,1,2].some(axis=>f.every(j=>native.positionsBits[j][axis]===native.positionsBits[f[0]][axis]))&&Array.isArray(mesh.tri[i])&&mesh.tri[i].length===4&&[0,1,2].every(j=>mesh.tri[i][j]===f[j])&&mesh.tri[i][3]===i))return null
 const row=state.objects.find(r=>r?.name===object)
 if(!row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||row.viewportGloballyHidden!==false||
  row.selectableInView!==true||row.parent!==null||row.inspection!==null||!Array.isArray(row.collections)||row.collections.length!==1||
  key(row.count)!==key(native.count)||state.objects.some(r=>r?.parent===object))return null
 const fingerprint=key({source:Object.fromEntries([...sourceFields,...(Object.hasOwn(mesh,'triNormals')?['triNormals']:[])].map(s=>[s,mesh[s]])),
  context,stateContext:state.context,rows:state.objects,timeline:state.timeline,scene:state.scene,frame:state.frame,
  nativeArchiveSelection:state.objectSelection,transformPivot:state.transformPivot,sceneCamera:state.sceneCamera,layout:state.layout})
 return fingerprint===null?null:Object.freeze({state,mesh,selection,canvas,document:canvas.ownerDocument,object,revision:state.revision,epoch,generation,workspace,camera,projection,display,tool,command,key:fingerprint})
}
export function sameOriginToSurfaceScope(a,b){
 return !!a&&!!b&&['state','mesh','selection','canvas','document','object','revision','epoch','generation','workspace','camera','projection','display','tool','key'].every(k=>a[k]===b[k])
}
const requestFor=(s,sequence)=>s?parseOriginToSurfacePreflight({object:s.object,revision:s.revision,sequence,selection:s.command}):null
export const originToSurfacePreflightCommand=(scope,live,sequence)=>sameOriginToSurfaceScope(scope,captureOriginToSurfaceScope(live))?requestFor(scope,sequence):null
const issued=new WeakSet()
export function acceptOriginToSurfacePreflight(reply,scope,live,sequence){
 if(!sameOriginToSurfaceScope(scope,captureOriginToSurfaceScope(live)))return null
 const req=requestFor(scope,sequence),approved=req&&validateOriginToSurfacePreflight(reply,req)
 if(!approved)return null
 // Capture the REAL public before at READY, from source state, never from
 // reply echo or post-commit readback. Canonical frozen plan and proof.
 const before=captureOriginToSurfacePublicBefore(live.state,approved.plan)
 if(!before)return null
 const ready=Object.freeze({...approved,before,scope});issued.add(ready)
 return ready
}
export function originToSurfaceCancelCommand(reply,scope,sequence){
 const req=requestFor(scope,sequence),approved=req&&validateOriginToSurfacePreflight(reply,req)
 return approved?parseOriginToSurfaceCancel({object:scope.object,revision:scope.revision,sequence,proof:approved.proof}):null
}
const consumed=new WeakSet()
export function createOriginToSurfaceAuthority({ready,scope,sequence,confirmation,liveNow}={}){
 if(!issued.has(ready)||consumed.has(ready)||ready.scope!==scope||ready.sequence!==sequence||
  confirmation?.confirm!==true||confirmation.sequence!==sequence||confirmation.plan!==ready.plan||typeof liveNow!=='function'||
  !isOriginToSurfacePublicBefore(ready.before,ready.plan,scope.revision))return null
 const fresh=allowBusy=>sameOriginToSurfaceScope(scope,captureOriginToSurfaceScope(liveNow(allowBusy)))
 if(!fresh(false))return null
 const command=parseOriginToSurfaceConfirm({op:originToSurfaceOp,object:scope.object,revision:scope.revision,data:{...scope.command,sequence,proof:ready.proof,confirm:true}})
 if(!command)return null
 consumed.add(ready)
 let sent=false,done=false,cancelled=false
 return Object.freeze({kind:originToSurfaceKind,command,plan:ready.plan,
  checkRequest(op,data,object){
   if(done||sent)return false
   const next=parseOriginToSurfaceConfirm({op,data,object,revision:scope.revision})
   if(!next||key(next)!==key(command)||!fresh(false)){done=true;return false}
   sent=true;return true
  },
  checkReceipt(result){
   if(done||!sent)return false
   done=true
   return fresh(true)&&validateOriginToSurfaceCommit(result,ready.plan,scope.revision,ready.before)
  },
  cancel(){
   if(cancelled)return null
   cancelled=true;done=true
   return parseOriginToSurfaceCancel({object:scope.object,revision:scope.revision,sequence,proof:ready.proof})
  }})
}
