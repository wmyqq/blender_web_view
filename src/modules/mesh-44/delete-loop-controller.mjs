import {deleteLoopEligibility,sameDeleteLoopScope,deleteLoopPreviewCommand,validDeleteLoopPreview,
  deleteLoopCommand,cancelDeleteLoopCommand} from './delete-loop-ui.mjs'

// One read-only preview and one explicitly confirmed native write at a time.
// The host supplies live-state checks, authenticated HTTP, and the normal App
// edit/receipt-acceptance path. This controller never computes a new mesh.
export function createDeleteLoopController({getLive,blocked,preview,cancel,commit,onState,onCommitError=()=>{}}){
 let session=null,seq=0,state=Object.freeze({phase:'idle',stage:''})
 function publish(phase,attempt,stage='',reply=null){
  state=Object.freeze({phase,stage,scope:attempt?.scope??null,sequence:attempt?.sequence??null,
    preview:reply})
  onState(state)
 }
 function current(attempt){
  return session===attempt&&!attempt.cancelled&&!blocked()&&
    sameDeleteLoopScope(attempt.scope,deleteLoopEligibility(getLive()))
 }
 // Malformed core data is never presented or accepted. If the exact request's
 // envelope still carries its server token, retire it without interpreting it.
 function retirement(attempt,reply){
  const valid=cancelDeleteLoopCommand(attempt.scope,reply,attempt.sequence)
  if(valid)return valid
  if(reply?.object===attempt.scope.object&&reply.revision===attempt.scope.revision&&
     reply.sequence===attempt.sequence&&typeof reply.proof==='string'&&/^[0-9a-f]{64}$/.test(reply.proof))
    return {object:reply.object,revision:reply.revision,sequence:reply.sequence,proof:reply.proof}
  return null
 }
 async function retire(attempt,reply){
  const request=retirement(attempt,reply)
  if(request)try{await cancel(request)}catch{/* Server may already have invalidated the nonce. Never retry. */}
 }
 function idle(attempt){
  if(session!==attempt)return
  session=null;publish('idle',null)
 }
 async function requestPreview(attempt,cmd){
  let reply
  try{reply=await preview(cmd)}catch(e){
   if(session!==attempt)return
   if(!current(attempt)){idle(attempt);return}
   publish('error',attempt,e?.message||'无法取得原生删除边循环预览；未写入')
   return
  }
  // Serialize cancellation and subsequent open: an abandoned HTTP request
  // cannot race a newer preview into the server's single proof slot.
  if(!current(attempt)){
   await retire(attempt,reply);idle(attempt);return
  }
  if(!validDeleteLoopPreview(reply,attempt.scope,attempt.sequence)){
   await retire(attempt,reply)
   if(!current(attempt)){idle(attempt);return}
   publish('error',attempt,'原生删除边循环预览回执无法确认；未写入');return
  }
  attempt.preview=reply;publish('ready',attempt,'预览就绪 · 未写入存档',reply)
 }
 function open(){
  if(state.phase!=='idle'||blocked()||seq>=Number.MAX_SAFE_INTEGER)return false
  const live=getLive(),scope=deleteLoopEligibility(live)
  if(!scope)return false
  const sequence=++seq,cmd=deleteLoopPreviewCommand(scope,live,sequence)
  if(!cmd)return false
  const attempt={scope,sequence,cancelled:false,preview:null}
  session=attempt;publish('pending',attempt,'正在计算原生删除边循环预览…')
  void requestPreview(attempt,cmd)
  return true
 }
 function cancelCurrent(){
  const attempt=session
  if(!attempt||attempt.cancelled||state.phase==='committing')return false
  attempt.cancelled=true
  if(state.phase==='error'){idle(attempt);return true}
  const ready=state.phase==='ready'
  publish('retiring',attempt,'正在取消原生预览…')
  if(ready)void retire(attempt,attempt.preview).finally(()=>idle(attempt))
  // A pending request retires its returned nonce via requestPreview.
  return true
 }
 function observe(){
  if(session&&['pending','ready','error'].includes(state.phase)&&!current(session))cancelCurrent()
 }
 async function apply(captured,confirmed){
  const attempt=session
  if(confirmed!==true||state.phase!=='ready'||captured!==state||!attempt)return false
  if(!current(attempt)){cancelCurrent();return false}
  const cmd=deleteLoopCommand(attempt.scope,getLive(),attempt.preview,attempt.sequence,true)
  if(!cmd){cancelCurrent();return false}
  // Close and consume the client draft BEFORE dispatch, so repeat/double-click
  // cannot send twice. A failed/ambiguous commit must be manually verified.
  publish('committing',attempt,'正在提交原生删除边循环…')
  let ok=false
  try{if(current(attempt))ok=(await commit(cmd,{scope:attempt.scope,preview:attempt.preview,sequence:attempt.sequence}))===true}
  catch(e){onCommitError(e)}finally{
   if(!ok)await retire(attempt,attempt.preview)
   idle(attempt)
  }
  return ok
 }
 return {open,cancel:cancelCurrent,observe,apply,getState:()=>state}
}
