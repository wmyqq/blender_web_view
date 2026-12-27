const formats=['GLB','GLTF'], scopes=['SCENE','SELECTED']
const draftKeys=['format','scope','applyModifiers']
const integer=value=>Number.isSafeInteger(value)&&value>=0
const encoder=new TextEncoder()
const sameNames=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const scopeName=name=>typeof name==='string'&&name.length>0&&!name.includes('\0')
const validName=name=>scopeName(name)&&!/[\uD800-\uDFFF]/u.test(name)&&encoder.encode(name).length<=255
const maxNames=2048,maxRequestBytes=4*1024*1024
const media={GLB:'model/gltf-binary',GLTF:'application/zip'}

export const gltfExportDefaults=()=>({format:'GLB',scope:'SCENE',applyModifiers:false})

export function captureGltfExportScope(live){
 const {enabled,revision,epoch,workspace,objects}=live??{}
 if(enabled!==true||!integer(revision)||!integer(epoch)||typeof workspace!=='string'||!workspace||
    !Array.isArray(objects)||!objects.every(scopeName)||new Set(objects).size!==objects.length)return null
 return Object.freeze({revision,epoch,workspace,objects:Object.freeze([...objects].sort())})
}
export function sameGltfExportScope(a,b){
 return !!a&&!!b&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&sameNames(a.objects,b.objects)
}
export function validGltfExportDraft(draft){
 return !!draft&&typeof draft==='object'&&!Array.isArray(draft)&&Object.keys(draft).length===draftKeys.length&&
   draftKeys.every(key=>Object.hasOwn(draft,key))&&formats.includes(draft.format)&&scopes.includes(draft.scope)&&
   typeof draft.applyModifiers==='boolean'
}
function exportPayload(scope,draft){
 if(!scope||!validGltfExportDraft(draft)||
   (draft.scope==='SELECTED'&&(scope.objects.length===0||scope.objects.length>maxNames||!scope.objects.every(validName))))return null
 const payload={revision:scope.revision,format:draft.format,scope:draft.scope,
   objects:draft.scope==='SELECTED'?[...scope.objects]:[],applyModifiers:draft.applyModifiers}
 return encoder.encode(JSON.stringify(payload)).length<=maxRequestBytes?payload:null
}
export const gltfExportDraftAllowed=(scope,draft)=>exportPayload(scope,draft)!==null
export function gltfExportCommand(scope,live,draft){
 return sameGltfExportScope(scope,captureGltfExportScope(live))?exportPayload(scope,draft):null
}
export function gltfExportFilename(format,revision){
 return formats.includes(format)&&integer(revision)?`scene-R${revision}.${format==='GLB'?'glb':'gltf.zip'}`:null
}

export class GltfExportResponseError extends Error {
 constructor(message,status=0){super(message);this.name='GltfExportResponseError';this.status=status}
}
const invalid=()=>new GltfExportResponseError('下载内容与所选格式不符，未下载文件。')
const maxResponseBytes=128*1024*1024
export async function readGltfExportResponse(response,request){
 if(!response||typeof response.headers?.get!=='function'||typeof response.blob!=='function')throw invalid()
 if(response.status!==200){
  if(response.status===409)throw new GltfExportResponseError('工程版本已变化，请关闭后重新打开导出。',409)
  let problem
  if(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='application/json'){
   try{const data=await response.json();if(typeof data?.error==='string'&&data.error.trim()&&data.error.length<=200)problem=data.error.trim()}catch{}
  }
  throw new GltfExportResponseError(problem||'Blender 未能导出，请检查工程后重试。',response.status)
 }
 const expected=gltfExportFilename(request?.format,request?.revision)
 if(!expected||response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!==media[request.format])throw invalid()
 // Backend provides a fixed ASCII filename; never turn an arbitrary header into a download path.
 const disposition=/^attachment;\s*filename=(?:"([^"]+)"|([^;\s]+))\s*$/i.exec(response.headers.get('content-disposition')??'')
 if((disposition?.[1]??disposition?.[2])!==expected)throw invalid()
 const givenLength=response.headers.get('content-length')
 const announced=givenLength===null?null:Number(givenLength)
 if(givenLength!==null&&(!/^[0-9]+$/.test(givenLength)||!integer(announced)||announced>maxResponseBytes))throw invalid()
 const bytes=await response.blob()
 if(!(bytes instanceof Blob)||bytes.size<12||bytes.size>maxResponseBytes||(announced!==null&&bytes.size!==announced))throw invalid()
 const prefix=new DataView(await bytes.slice(0,12).arrayBuffer())
 if(request.format==='GLB'){
  if(prefix.getUint32(0,true)!==0x46546c67||prefix.getUint32(4,true)!==2||prefix.getUint32(8,true)!==bytes.size)throw invalid()
 }else if(prefix.getUint32(0,true)!==0x04034b50)throw invalid()
 return {bytes,filename:expected}
}
export function downloadGltfExport({bytes,filename}){
 const url=URL.createObjectURL(bytes), a=document.createElement('a')
 try{
  a.href=url;a.download=filename;a.hidden=true;document.body.append(a);a.click()
 }finally{
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30_000)
 }
}
