import {captureGltfExportScope,sameGltfExportScope,gltfExportDefaults,gltfExportDraftAllowed,
 gltfExportCommand,readGltfExportResponse,GltfExportResponseError} from './gltf-export-ui.mjs'

const closed=Object.freeze({open:false,phase:'closed',scope:null,draft:null,error:''})
const staleText='工程版本、工作区或选区已变化，请关闭后重新打开导出。'

export function createGltfExportController({getLive,request,download,onState}){
 let state=closed,pending=null
 function publish(next){state=Object.freeze(next);onState(state)}
 function open(){
  if(state.open||pending)return false
  const scope=captureGltfExportScope(getLive())
  if(!scope)return false
  publish({open:true,phase:'editing',scope,draft:Object.freeze(gltfExportDefaults()),error:''})
  return true
 }
 function close(){
  if(!state.open)return false
  // An aborted transport may settle later. Hold its lease until it actually does.
  pending?.abort.abort()
  publish(closed);return true
 }
 function observe(){
  if(!state.open||state.phase==='stale'||sameGltfExportScope(state.scope,captureGltfExportScope(getLive())))return
  pending?.abort.abort()
  publish({...state,phase:'stale',error:staleText})
 }
 function updateDraft(draft){
  observe()
  if(!['editing','error'].includes(state.phase)||!gltfExportDraftAllowed(state.scope,draft))return false
  publish({...state,phase:'editing',draft:Object.freeze({...draft}),error:''})
  return true
 }
 async function confirm(){
  observe()
  if(pending||!['editing','error'].includes(state.phase))return false
  const {scope,draft}=state
  const payload=gltfExportCommand(scope,getLive(),draft)
  if(!payload)return false
  const attempt={abort:new AbortController(),scope}
  pending=attempt
  publish({...state,phase:'exporting',error:''})
  const current=()=>pending===attempt&&!attempt.abort.signal.aborted&&state.open&&state.phase==='exporting'&&
    sameGltfExportScope(scope,captureGltfExportScope(getLive()))
  try{
   if(!current()){observe();return false}
   const response=await request(payload,{signal:attempt.abort.signal})
   if(!current()){observe();return false}
   const result=await readGltfExportResponse(response,payload)
   if(!current()){observe();return false}
   download(result)
   publish(closed)
   return true
  }catch(error){
   if(!current()){observe();return false}
   if(error instanceof GltfExportResponseError&&error.status===409){
    publish({...state,phase:'stale',error:error.message})
   }else{
    publish({...state,phase:'error',error:error instanceof GltfExportResponseError?
      error.message:'导出或下载失败，请重试。没有修改当前工程。'})
   }
   return false
  }finally{
   if(pending===attempt)pending=null
  }
 }
 return {open,close,updateDraft,confirm,observe,getState:()=>state}
}
