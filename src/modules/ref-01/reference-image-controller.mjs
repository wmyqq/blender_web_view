import {prepareReferenceFile} from './reference-image-file.mjs'
import {captureReferenceScope,sameReferenceScope,referenceImageDraft,referenceImageIntent,validReferenceReceipt} from './reference-image-ui.mjs'

const readFailure='无法读取这张本地图片。请选择另一张 PNG 或 JPEG。'
const stale='项目或选择已变化，未提交。请重新打开工具。'
const uncertain='无法确认存档结果。请先同步并核对历史，不要重复提交。'
const rejected='Blender 拒绝了此提交，未写入存档。请检查图片和参数。'

// This controller owns transient browser state only. All writes are delegated
// to the host after exact draft/version reconfirmation. File decoding never
// contacts the host, and stale async completions are discarded.
export function createReferenceImageController({getLive,onState,commit,onReceipt,onError=()=>{},prepareFile=prepareReferenceFile}){
 let state=Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''})
 let session=null
 function publish(next){
  state=Object.freeze(next)
  onState(state)
 }
 function update(changes){publish({...state,...changes})}
 function isCurrent(attempt,{allowUnavailable=false}={}){
  return session===attempt&&!attempt.stale&&sameReferenceScope(attempt.scope,
   captureReferenceScope(getLive(),attempt.scope.action,{allowUnavailable}))
 }
 function close(message=''){
  if(state.phase==='committing')return false
  session=null
  publish({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message})
  return true
 }
 function open(action){
  if(session)return false
  const scope=captureReferenceScope(getLive(),action)
  if(!scope)return false
  const draft=referenceImageDraft(scope)
  session={scope,load:0,stale:false}
  publish({open:true,phase:action==='add'?'draft':'ready',scope,draft:Object.freeze(draft),descriptor:null,message:''})
  return true
 }
 function configure(draft){
  if(!session||['committing','uncertain'].includes(state.phase)||!isCurrent(session)||!draft)return false
  update({draft:Object.freeze({displaySize:draft.displaySize,opacity:draft.opacity,kind:draft.kind})})
  return true
 }
 async function choose(file){
  const attempt=session
  if(!attempt||attempt.scope.action!=='add'||!isCurrent(attempt)||!file||
   ['committing','uncertain'].includes(state.phase))return false
  const load=++attempt.load
  update({phase:'reading',descriptor:null,message:'读取本地图片，未上传…'})
  try{
   const descriptor=await prepareFile(file)
   if(load!==attempt.load||!isCurrent(attempt))return false
   update({phase:'ready',descriptor,message:'本地预览就绪。应用后将原图打包进 .blend。'})
   return true
  }catch(e){
   if(load!==attempt.load||!isCurrent(attempt))return false
   update({phase:'error',descriptor:null,message:e instanceof TypeError&&e.message?e.message:readFailure})
   return false
  }
 }
 function clearImage(){
  if(!session||session.scope.action!=='add'||!isCurrent(session)||['committing','uncertain'].includes(state.phase))return false
  session.load++
  update({phase:'draft',descriptor:null,message:''})
  return true
 }
 function canApply(){
  return state.phase==='ready'&&!!session&&isCurrent(session)&&
   !!referenceImageIntent(session.scope,getLive(),state.draft,state.descriptor,true)
 }
 function observe(){
  if(!session)return
  const pending=state.phase==='committing'
  if(isCurrent(session,{allowUnavailable:pending}))return
  if(pending)session.stale=true
  else close(stale)
 }
 async function apply(captured,confirmed){
  const attempt=session
  if(captured!==state||confirmed!==true||!attempt||!canApply())return false
  const intent=referenceImageIntent(attempt.scope,getLive(),state.draft,state.descriptor,true)
  if(!intent)return false
  update({phase:'committing',message:'Blender 正在写入原生项目…'})
  if(!isCurrent(attempt,{allowUnavailable:true})){update({phase:'ready',message:stale});return false}
  let reply
  try{reply=await commit(intent)}catch(e){
   const code=e?.code??e?.status
   if(isCurrent(attempt,{allowUnavailable:true})&&[400,413,415,422].includes(code)){
    update({phase:'ready',message:rejected})
   }else if(code===409){
    update({phase:'uncertain',descriptor:null,message:stale})
   }else{
    update({phase:'uncertain',descriptor:null,message:uncertain})
   }
   onError(e,intent)
   return false
  }
  if(!isCurrent(attempt,{allowUnavailable:true})||!validReferenceReceipt(reply,intent)){
   update({phase:'uncertain',descriptor:null,message:uncertain})
   onError(null,intent)
   return false
  }
  session=null
  publish({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''})
  onReceipt(reply,intent)
  return true
 }
 return {open,close,choose,clearImage,configure,canApply,observe,apply,getState:()=>state}
}
