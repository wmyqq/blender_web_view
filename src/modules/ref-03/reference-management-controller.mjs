import {
 captureReferenceManagementScope,sameReferenceManagementScope,referenceManagementDraft,setReferenceManagementDraft,
 referenceManagementIntent,managementActionEnabled,validReferenceManagementReceipt,
} from './reference-management-ui.mjs'

const stale='场景、版本或选择已变更，已丢弃未提交的调整。'
const uncertain='无法验证 Blender 存档结果。请先同步并检查历史，不要重复提交。'

export function createReferenceManagementController({getLive,getTarget,onState,commit,onReceipt,onError=()=>{}}){
 let session=null
 let state=Object.freeze({phase:'idle',action:'transform',draft:null,message:''})
 function publish(next){state=Object.freeze(next);onState(state)}
 function reset(message='',action=state.action){session=null;publish({phase:'idle',action,draft:null,message})}
 function scope(allowUnavailable=false){
  return captureReferenceManagementScope(getLive(),getTarget(),{allowUnavailable})
 }
 function current(attempt,allowUnavailable=false){
  return attempt===session&&!attempt.stale&&sameReferenceManagementScope(attempt.scope,scope(allowUnavailable))
 }
 function setAction(action){
  if(state.phase!=='idle'||!['transform','flags','visibility','parent'].includes(action))return false
  reset('',action)
  return true
 }
 function set(key,value,index){
  if(!['idle','draft'].includes(state.phase))return false
  const here=scope()
  if(!here||!managementActionEnabled(here.view,state.action)||session&&!current(session))return false
  const next=setReferenceManagementDraft(state.draft??referenceManagementDraft(here.view,state.action),here.view,
   state.action,key,value,index)
  if(!next)return false
  if(!session)session={scope:here,stale:false}
  publish({...state,phase:'draft',draft:next,message:''})
  return true
 }
 function cancel(){
  if(state.phase!=='draft')return false
  reset()
  return true
 }
 function observe(){
  if(!session)return
  if(state.phase==='pending'){
   if(!current(session,true))session.stale=true
   return
  }
  if(state.phase==='uncertain'){
   // A different target or selection alone does not prove the last write
   // resolved. Wait for a new host generation, revision, or workspace.
   const live=getLive()
   if(live?.revision!==session.scope.revision||live?.epoch!==session.scope.epoch||
      live?.workspace!==session.scope.workspace)reset()
   return
  }
  if(!current(session))reset(stale)
 }
 function getIntent(){
  return state.phase==='draft'&&session&&current(session)
   ?referenceManagementIntent(session.scope,getLive(),state.draft,state.action,true):null
 }
 async function apply(rendered,confirmed){
  if(rendered!==state||confirmed!==true)return false
  const request=getIntent(),attempt=session
  if(!request)return false
  publish({...state,phase:'pending',message:'Blender 正在保存参考对象…'})
  if(!current(attempt,true)){reset(stale);return false}
  let reply
  try{reply=await commit(request)}catch(error){
   const code=error?.code??error?.status
   if([400,413,415,422].includes(code)&&current(attempt,true)){
    publish({...state,phase:'draft',message:error?.message||'Blender 拒绝调整，未写入存档。'})
   }else{
    publish({...state,phase:'uncertain',message:uncertain})
   }
   onError(error,request)
   return false
  }
  if(!current(attempt,true)||!validReferenceManagementReceipt(reply,attempt.scope,request)){
   publish({...state,phase:'uncertain',message:uncertain})
   onError(null,request)
   return false
  }
  reset('已保存参考对象。')
  onReceipt(reply,request)
  return true
 }
 return {setAction,set,cancel,observe,apply,canApply:()=>!!getIntent(),getState:()=>state}
}
