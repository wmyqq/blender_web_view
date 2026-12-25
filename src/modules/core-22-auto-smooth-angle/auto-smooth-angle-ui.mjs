// CORE22 independent readonly stock eligibility and single-use browser authority.
// The native proof, verified current snapshot, and actual receipt remain authority.
import {autoSmoothAngleWitness} from '../core-21-auto-smooth/auto-smooth-contract.mjs'
import {autoSmoothAngleKind,autoSmoothAngleOp,parseAutoSmoothAnglePreflight,parseAutoSmoothAngleConfirm,
 parseAutoSmoothAngleCancel,validateAutoSmoothAnglePreflight,captureAutoSmoothAngleReadback,
 captureAutoSmoothAnglePublicBefore,matchAutoSmoothAnglePlanReadback,validateAutoSmoothAngleCommit} from './auto-smooth-angle-contract.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const uint=x=>Number.isSafeInteger(x)&&x>=0
const text=x=>typeof x==='string'&&x.length>0&&x.length<=256
const sameSingleton=(selection,object)=>selection?.active===object&&Array.isArray(selection.selected)&&selection.selected.length===1&&selection.selected[0]===object
const scopeFields=['state','mesh','selection','object','revision','epoch','generation','workspace','camera','projection','canvas','button']
const readyIntents=new WeakMap()
const signature=(s)=>JSON.stringify({mesh:s.mesh,objects:s.objects,capability:s.objectAutoSmoothCapability,ctx:s.objectAutoSmoothContext})
export function captureStockAngleScope(live){
 const {enabled,state,mesh,selection,object,display,tool,epoch,generation,workspace,camera,projection,canvas,button}=live??{}
 if(enabled!==true||display!=='object'||tool!=='select'||!text(object)||!sameSingleton(selection,object)||
  !uint(state?.revision)||state.revision===Number.MAX_SAFE_INTEGER||!uint(epoch)||!uint(generation)||![workspace,camera,projection].every(text)||
  canvas?.isConnected!==true||button?.isConnected!==true||mesh?.name!==object||mesh!==state.mesh)return null
 const read=captureAutoSmoothAngleReadback(state)
 if(!read||read.object!==object)return null
 // Snapshot objects themselves remain application-owned; immutable scalar
 // signature additionally detects in-place presentation tamper/selection ABA.
 return Object.freeze({state,mesh,selection,object,revision:state.revision,epoch,generation,workspace,camera,projection,canvas,button,
  read,signature:signature(state)})
}
export function sameStockAngleScope(a,b){
 return !!a&&!!b&&scopeFields.every(k=>a[k]===b[k])&&a.signature===b.signature&&eq(a.read,b.read)
}
export function stockAngleTarget(scope,value){
 const current=scope?.read?.stock?.angleBits,w=autoSmoothAngleWitness(value)
 return w&&current&&w.angleBits!==current?w:null
}
export function captureStockAngleIntent(scope,live){
 if(!sameStockAngleScope(scope,captureStockAngleScope(live))||!uint(live.angleGeneration))return null
 const w=stockAngleTarget(scope,live.angleDegrees)
 if(!w)return null
 const command=Object.freeze({mode:'OBJECT',selected:Object.freeze([scope.object]),angleDegrees:w.angleDegrees})
 return Object.freeze({scope,command,angleGeneration:live.angleGeneration})
}
function freshIntent(intent,live){
 return !!intent&&sameStockAngleScope(intent.scope,captureStockAngleScope(live))&&intent.angleGeneration===live.angleGeneration&&Object.is(intent.command.angleDegrees,live.angleDegrees)
}
function requestFor(intent,sequence){
 return intent&&parseAutoSmoothAnglePreflight({object:intent.scope.object,revision:intent.scope.revision,sequence,selection:intent.command})
}
export function stockAnglePreflightCommand(intent,live,sequence){
 return freshIntent(intent,live)?requestFor(intent,sequence):null
}
export function acceptStockAnglePreflight(reply,intent,live,sequence){
 const request=stockAnglePreflightCommand(intent,live,sequence),approval=request&&validateAutoSmoothAnglePreflight(reply,request)
 if(!approval||!matchAutoSmoothAnglePlanReadback(approval.plan,live.state))return null
 const before=captureAutoSmoothAnglePublicBefore(live.state,approval.plan)
 if(!before)return null
 const ready=Object.freeze({approval,before});readyIntents.set(ready,intent);return ready
}
export function stockAngleCancelCommand(reply,intent,sequence){
 const r=requestFor(intent,sequence),a=r&&validateAutoSmoothAnglePreflight(reply,r)
 return a?parseAutoSmoothAngleCancel({object:r.object,revision:r.revision,sequence,proof:a.proof}):null
}
export function stockAngleCancelApproved(ready,intent,sequence){
 const a=ready?.approval
 return a?stockAngleCancelCommand({...a.plan,revision:a.revision,sequence:a.sequence,proof:a.proof},intent,sequence):null
}
export function createStockAngleAuthority({ready,intent,sequence,confirmation,liveNow}={}){
 const a=ready?.approval
 if(!a||readyIntents.get(ready)!==intent||typeof liveNow!=='function'||!confirmation||Object.keys(confirmation).length!==3||
  confirmation.plan!==a.plan||confirmation.sequence!==sequence||confirmation.confirm!==true||
  a.sequence!==sequence||!freshIntent(intent,liveNow(false))||
  !matchAutoSmoothAnglePlanReadback(a.plan,liveNow(false).state))return null
 const request=requestFor(intent,sequence),v=request&&validateAutoSmoothAnglePreflight({...a.plan,revision:a.revision,sequence:a.sequence,proof:a.proof},request)
 if(!v||!ready.before||ready.before.revision!==intent.scope.revision||!eq(ready.before.plan,v.plan))return null
 const command=parseAutoSmoothAngleConfirm({op:autoSmoothAngleOp,object:request.object,revision:request.revision,
  data:{...request.selection,sequence,proof:v.proof,confirm:true}})
 if(!command)return null
 let sent=false,closed=false,cancelled=false
 return Object.freeze({kind:autoSmoothAngleKind,command,plan:a.plan,
  checkRequest:(op,data,object)=>{
   if(sent||closed)return false
   const next=parseAutoSmoothAngleConfirm({op,object,revision:request.revision,data})
   if(!next||!eq(next,command)||!freshIntent(intent,liveNow(false))){closed=true;return false}
   sent=true;return true
  },
  checkReceipt:r=>{
   if(!sent||closed)return false
   closed=true
   return freshIntent(intent,liveNow(true))&&validateAutoSmoothAngleCommit(r,a.plan,request.revision,ready.before)
  },
  cancel:()=>{
   if(cancelled)return null
   cancelled=true;closed=true
   return parseAutoSmoothAngleCancel({object:request.object,revision:request.revision,sequence,proof:v.proof})
  }
 })
}
