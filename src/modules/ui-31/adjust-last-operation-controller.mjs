import {captureAdjustLastOperationScope,sameAdjustLastOperationScope,matchesAppliedAdjustment,
 adjustmentDraft,adjustLastOperationCommand} from './adjust-last-operation-ui.mjs'

const closed=Object.freeze({open:false,phase:'closed',scope:null,draft:null,error:''})
const staleText='工程版本、物体或工作区已变化，请重新打开调整上一步。'
export function createAdjustLastOperationController({getLive,submit,onState}){
 let state=closed,pending=null
 function publish(next){state=Object.freeze(next);onState(state)}
 function open(){
  if(state.open||pending)return false
  const scope=captureAdjustLastOperationScope(getLive())
  if(!scope)return false
  publish({open:true,phase:'editing',scope,draft:adjustmentDraft(scope),error:''})
  return true
 }
 function close(){
  // This request commits native state: do not promise cancellation or abort
  // a state-changing request after it has been dispatched.
  if(!state.open||(pending&&state.phase==='applying'))return false
  publish(closed);return true
 }
 function observe(){
  if(!state.open||state.phase==='stale')return
  const scope=captureAdjustLastOperationScope(getLive(),{ignoreAvailable:!!pending})
  if(sameAdjustLastOperationScope(state.scope,scope))return
  if(pending&&matchesAppliedAdjustment(pending.scope,scope,pending.params))return
  publish({...state,phase:'stale',error:staleText})
 }
 function updateDraft(draft){
  observe()
  if(pending||!['editing','error'].includes(state.phase)||!draft||
    typeof draft!=='object'||Array.isArray(draft))return false
  const fields=state.scope.fields
  if(Object.keys(draft).length!==fields.length||!fields.every(f=>Object.prototype.hasOwnProperty.call(draft,f.key)&&
    ['string','number','boolean'].includes(typeof draft[f.key])))return false
  publish({...state,phase:'editing',draft:Object.freeze({...draft}),error:''});return true
 }
 async function confirm(){
  observe()
  if(pending||!['editing','error'].includes(state.phase))return false
  const payload=adjustLastOperationCommand(state.scope,getLive(),state.draft)
  if(!payload)return false
  const attempt={scope:state.scope,params:payload.data.params}
  pending=attempt
  publish({...state,phase:'applying',error:''})
  try{
   // A synchronous listener can invalidate the original scope before sending.
   if(state.phase!=='applying'||!sameAdjustLastOperationScope(attempt.scope,captureAdjustLastOperationScope(getLive(),{ignoreAvailable:true}))){
    observe();return false
   }
   const succeeded=await submit(payload)
   observe()
   if(!state.open||state.phase==='stale')return false
   if(succeeded===true&&matchesAppliedAdjustment(attempt.scope,captureAdjustLastOperationScope(getLive(),{ignoreAvailable:true}),attempt.params)){
    publish(closed);return true
   }
   // A lost response or rejection must not auto-repeat a possibly committed
   // write. Observe authoritative state again before enabling manual retry.
   const current=captureAdjustLastOperationScope(getLive(),{ignoreAvailable:true})
   if(!sameAdjustLastOperationScope(attempt.scope,current)){
    publish({...state,phase:'stale',error:staleText});return false
   }
   publish({...state,phase:'error',error:'Blender 未确认调整结果，请查看操作状态后重试。'})
   return false
  }catch(error){
   observe()
   if(state.open&&state.phase!=='stale')publish({...state,phase:'error',error:'调整失败或响应中断，请查看工程状态后重试。'})
   return false
  }finally{
   if(pending===attempt)pending=null
  }
 }
 return {open,close,observe,updateDraft,confirm,getState:()=>state}
}
