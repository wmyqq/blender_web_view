import {bridgeEdgeLoopsEligibility,sameBridgeEdgeLoopsScope,bridgeEdgeLoopsPreviewCommand,
 bridgeEdgeLoopsCancel,validBridgeEdgeLoopsPreview,bridgeEdgeLoopsCommand} from './bridge-edge-loops-ui.mjs'

// No optimistic writes. Retire proofs on stale selections, failed receipts,
// and dismissal before making the controller available for a new request.
export function createBridgeEdgeLoopsController({getLive,getDraft,blocked,preview,cancel,commit,onState,onCommitError=()=>{}}){
 let session=null,sequence=0,state=Object.freeze({phase:'idle',stage:'',scope:null,sequence:null,preview:null})
 function publish(phase,attempt,stage='',result=null){
  state=Object.freeze({phase,stage,scope:attempt?.scope??null,sequence:attempt?.sequence??null,preview:result})
  onState(state)
 }
 function idle(attempt){
  if(session!==attempt)return
  session=null;publish('idle',null)
 }
 function current(attempt){
  return session===attempt&&!attempt.cancelled&&!blocked()&&
   sameBridgeEdgeLoopsScope(attempt.scope,bridgeEdgeLoopsEligibility(getLive(),getDraft()))
 }
 async function retire(attempt,result){
  const payload=bridgeEdgeLoopsCancel(attempt.scope,result,attempt.sequence)
  if(payload)try{await cancel(payload)}catch{/* do not reuse failed retirement proof */}
 }
 async function request(attempt,payload){
  let result
  try{result=await preview(payload)}catch(e){
   if(!current(attempt)){idle(attempt);return}
   publish('error',attempt,e?.message||'未能计算 Blender 原生桥接预览；未写入存档')
   return
  }
  if(!current(attempt)){await retire(attempt,result);idle(attempt);return}
  if(!validBridgeEdgeLoopsPreview(result,attempt.scope,attempt.sequence)){
   await retire(attempt,result)
   if(!current(attempt)){idle(attempt);return}
   publish('error',attempt,'桥接预览数据无法核验；未写入存档')
   return
  }
  attempt.preview=result
  publish('ready',attempt,'Blender 原生桥接预览就绪；未写入存档',result)
 }
 function open(){
  if(state.phase!=='idle'||blocked()||sequence>=Number.MAX_SAFE_INTEGER)return false
  const live=getLive(),draft=getDraft(),scope=bridgeEdgeLoopsEligibility(live,draft)
  if(!scope)return false
  const payload=bridgeEdgeLoopsPreviewCommand(scope,live,draft,++sequence)
  if(!payload)return false
  const attempt={scope,sequence,cancelled:false,preview:null}
  session=attempt;publish('pending',attempt,'正在计算 Blender 原生桥接预览…')
  if(!current(attempt)){idle(attempt);return false}
  void request(attempt,payload);return true
 }
 function cancelCurrent(){
  const attempt=session
  if(!attempt||attempt.cancelled||state.phase==='committing')return false
  attempt.cancelled=true
  if(state.phase==='error'){idle(attempt);return true}
  const ready=state.phase==='ready'
  publish('retiring',attempt,'正在取消原生桥接预览…')
  if(ready)void retire(attempt,attempt.preview).finally(()=>idle(attempt))
  // Pending response, if any, is retired after its exact token is known.
  return true
 }
 function observe(){
  if(session&&['pending','ready','error'].includes(state.phase)&&!current(session))cancelCurrent()
 }
 async function apply(captured,confirmed){
  const attempt=session
  if(confirmed!==true||!attempt||state!==captured||state.phase!=='ready')return false
  if(!current(attempt)){cancelCurrent();return false}
  const payload=bridgeEdgeLoopsCommand(attempt.scope,getLive(),getDraft(),attempt.preview,attempt.sequence,true)
  if(!payload){cancelCurrent();return false}
  publish('committing',attempt,'正在提交 Blender 原生桥接…')
  let ok=false
  try{
   if(current(attempt))ok=(await commit(payload,{scope:attempt.scope,preview:attempt.preview,sequence:attempt.sequence}))===true
  }catch(e){onCommitError(e)}
  finally{if(!ok)await retire(attempt,attempt.preview);idle(attempt)}
  return ok
 }
 return {open,cancel:cancelCurrent,observe,apply,getState:()=>state}
}
