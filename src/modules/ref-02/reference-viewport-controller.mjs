import {
 captureReferenceViewportScope,sameReferenceViewportScope,referenceViewportDraft,referenceViewportValues,
 referenceViewportIntent,validReferenceViewportReceipt,
} from './reference-viewport-ui.mjs'

const stale='场景版本或选择已变更，已丢弃本地调整。'
const uncertain='无法确认 Blender 存档结果。请先同步并核对历史，不要重复提交。'

// Inline controls are deliberate drafts. An in-flight edit blocks duplicate
// dispatch, and neither a selection switch nor a later reply can retarget it.
export function createReferenceViewportController({getLive,onState,commit,onReceipt,onError=()=>{}}){
 let session=null
 let state=Object.freeze({phase:'idle',draft:null,message:''})
 function publish(next){state=Object.freeze(next);onState(state)}
 function reset(message=''){session=null;publish({phase:'idle',draft:null,message})}
 function current(attempt,allowUnavailable=false){
  return attempt===session&&!attempt.stale&&sameReferenceViewportScope(attempt.scope,
   captureReferenceViewportScope(getLive(),{allowUnavailable}))
 }
 function set(key,value){
  if(!['idle','draft'].includes(state.phase))return false
  const scope=captureReferenceViewportScope(getLive())
  if(!scope||session&&!current(session))return false
  const draft={...(state.draft??referenceViewportDraft(scope.view))}
  if(!Object.hasOwn(draft,key))return false
  draft[key]=value
  const values=referenceViewportValues(draft,scope.view)
  if(!values)return false
  if(!session)session={scope,stale:false}
  publish({phase:'draft',draft:values,message:''})
  return true
 }
 function cancel(){
  if(state.phase==='pending'||state.phase==='uncertain')return false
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
   const live=getLive()
   // A host resync, document switch, or different selection resolves the
   // uncertainty gate; ordinary edits and retry stay disabled until then.
   if(live?.revision!==session.scope.revision||live?.epoch!==session.scope.epoch||
      live?.active!==session.scope.active)reset()
   return
  }
  if(!current(session))reset(stale)
 }
 function getIntent(){
  return state.phase==='draft'&&session&&current(session)
   ?referenceViewportIntent(session.scope,getLive(),state.draft,true):null
 }
 async function apply(rendered,confirmed){
  if(rendered!==state||confirmed!==true)return false
  const request=getIntent(),attempt=session
  if(!request)return false
  publish({...state,phase:'pending',message:'Blender 正在保存显示属性…'})
  if(!current(attempt,true)){reset(stale);return false}
  let reply
  try{reply=await commit(request)}catch(error){
   const code=error?.code??error?.status
   if([400,413,415,422].includes(code)&&current(attempt,true)){
    publish({...state,phase:'draft',message:error?.message||'Blender 拒绝了这组显示属性，未写入存档。'})
   }else{
    publish({...state,phase:'uncertain',message:uncertain})
   }
   onError(error,request)
   return false
  }
  if(!current(attempt,true)||!validReferenceViewportReceipt(reply,attempt.scope,request)){
   publish({...state,phase:'uncertain',message:uncertain})
   onError(null,request)
   return false
  }
  reset('已保存显示属性。')
  onReceipt(reply,request)
  return true
 }
 return {set,cancel,observe,apply,canApply:()=>!!getIntent(),getState:()=>state}
}
