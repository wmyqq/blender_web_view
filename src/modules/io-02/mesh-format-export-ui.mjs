const formats=['OBJ','FBX'], scopes=['SCENE','SELECTED']
const draftKeys=['format','scope','applyModifiers','globalScale','axisForward','axisUp','exportMaterials']
export const meshFormatAxes=Object.freeze(['X','-X','Y','-Y','Z','-Z'])
export const meshFormatScaleLimits=Object.freeze({OBJ:Object.freeze([0.0001,10000]),FBX:Object.freeze([0.001,1000])})
const integer=value=>Number.isSafeInteger(value)&&value>=0
const encoder=new TextEncoder()
const sameNames=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const scopeName=name=>typeof name==='string'&&name.length>0&&!name.includes('\0')
const validName=name=>scopeName(name)&&!/[\uD800-\uDFFF]/u.test(name)&&encoder.encode(name).length<=255
const maxNames=2048,maxRequestBytes=4*1024*1024
const media={OBJ:'application/zip',FBX:'application/octet-stream'}

export const meshFormatExportDefaults=()=>({format:'OBJ',scope:'SCENE',applyModifiers:true,globalScale:1,axisForward:'-Z',axisUp:'Y',exportMaterials:true})

export function captureMeshFormatExportScope(live){
 const {enabled,revision,epoch,workspace,objects}=live??{}
 if(enabled!==true||!integer(revision)||!integer(epoch)||typeof workspace!=='string'||!workspace||
    !Array.isArray(objects)||!objects.every(scopeName)||new Set(objects).size!==objects.length)return null
 return Object.freeze({revision,epoch,workspace,objects:Object.freeze([...objects].sort())})
}
export function sameMeshFormatExportScope(a,b){
 return !!a&&!!b&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&sameNames(a.objects,b.objects)
}
// Retain incomplete numeric text and temporary conflicting axes while editing.
export function validMeshFormatExportDraft(draft){
 return !!draft&&typeof draft==='object'&&!Array.isArray(draft)&&Object.keys(draft).length===draftKeys.length&&
   draftKeys.every(key=>Object.hasOwn(draft,key))&&formats.includes(draft.format)&&scopes.includes(draft.scope)&&
   typeof draft.applyModifiers==='boolean'&&typeof draft.exportMaterials==='boolean'&&
   (typeof draft.globalScale==='number'||typeof draft.globalScale==='string'&&draft.globalScale.length<=64)&&
   meshFormatAxes.includes(draft.axisForward)&&meshFormatAxes.includes(draft.axisUp)
}
function validScale(format,value){
 const num=typeof value==='number'?value:
  typeof value==='string'&&/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(value.trim())?Number(value):NaN
 const range=meshFormatScaleLimits[format]
 return range&&Number.isFinite(num)&&num>=range[0]&&num<=range[1]?num:null
}
export function meshFormatSelectedAllowed(scope){
 if(!scope||scope.objects.length===0||scope.objects.length>maxNames||!scope.objects.every(validName))return false
 // Request limit is 4 MiB; reserve body metadata in addition to selected names.
 return encoder.encode(JSON.stringify(scope.objects)).length+1024<=maxRequestBytes
}
export function meshFormatDraftProblem(draft){
 if(!validMeshFormatExportDraft(draft))return '导出参数无效。'
 const range=meshFormatScaleLimits[draft.format]
 if(validScale(draft.format,draft.globalScale)===null)return `比例须在 ${range[0]} 到 ${range[1]} 之间。`
 if(draft.axisForward.slice(-1)===draft.axisUp.slice(-1))return '前向轴与向上轴必须使用不同的坐标轴。'
 return ''
}
function exportPayload(scope,draft){
 if(!scope||meshFormatDraftProblem(draft)||(draft.scope==='SELECTED'&&!meshFormatSelectedAllowed(scope)))return null
 const payload={revision:scope.revision,format:draft.format,scope:draft.scope,
   objects:draft.scope==='SELECTED'?[...scope.objects]:[],applyModifiers:draft.applyModifiers,
   globalScale:validScale(draft.format,draft.globalScale),axisForward:draft.axisForward,axisUp:draft.axisUp,exportMaterials:draft.exportMaterials}
 return encoder.encode(JSON.stringify(payload)).length<=maxRequestBytes?payload:null
}
export const meshFormatExportDraftAllowed=(scope,draft)=>exportPayload(scope,draft)!==null
export function meshFormatExportCommand(scope,live,draft){
 return sameMeshFormatExportScope(scope,captureMeshFormatExportScope(live))?exportPayload(scope,draft):null
}
export function meshFormatExportFilename(format,revision){
 return formats.includes(format)&&integer(revision)?`scene-R${revision}.${format==='OBJ'?'obj.zip':'fbx'}`:null
}

export class MeshFormatExportResponseError extends Error {
 constructor(message,status=0){super(message);this.name='MeshFormatExportResponseError';this.status=status}
}
const invalid=()=>new MeshFormatExportResponseError('下载内容与所选格式不符，未下载文件。')
const maxResponseBytes=128*1024*1024
export async function readMeshFormatExportResponse(response,request){
 if(!response||typeof response.headers?.get!=='function'||typeof response.blob!=='function')throw invalid()
 if(response.status!==200){
  if(response.status===409)throw new MeshFormatExportResponseError('工程版本已变化，请关闭后重新打开导出。',409)
  let problem
  if(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='application/json'){
   try{const data=await response.json();if(typeof data?.error==='string'&&data.error.trim()&&data.error.length<=200)problem=data.error.trim()}catch{}
  }
  throw new MeshFormatExportResponseError(problem||'Blender 未能导出，请检查工程后重试。',response.status)
 }
 const expected=meshFormatExportFilename(request?.format,request?.revision)
 if(!expected||response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!==media[request.format])throw invalid()
 // Backend provides a fixed ASCII filename; never turn an arbitrary header into a download path.
 const disposition=/^attachment;\s*filename=(?:"([^"]+)"|([^;\s]+))\s*$/i.exec(response.headers.get('content-disposition')??'')
 if((disposition?.[1]??disposition?.[2])!==expected)throw invalid()
 const givenLength=response.headers.get('content-length')
 const announced=givenLength===null?null:Number(givenLength)
 if(givenLength!==null&&(!/^[0-9]+$/.test(givenLength)||!integer(announced)||announced>maxResponseBytes))throw invalid()
 const bytes=await response.blob()
 if(!(bytes instanceof Blob)||bytes.size<27||bytes.size>maxResponseBytes||(announced!==null&&bytes.size!==announced))throw invalid()
 const prefix=new Uint8Array(await bytes.slice(0,27).arrayBuffer())
 if(request.format==='FBX'){
  const magic=encoder.encode('Kaydara FBX Binary  \0\x1a\0')
  if(!magic.every((byte,i)=>prefix[i]===byte)||new DataView(prefix.buffer).getUint32(23,true)<7000)throw invalid()
 }else if(new DataView(prefix.buffer).getUint32(0,true)!==0x04034b50)throw invalid()
 return {bytes,filename:expected}
}
export function downloadMeshFormatExport({bytes,filename}){
 const url=URL.createObjectURL(bytes), a=document.createElement('a')
 try{
  a.href=url;a.download=filename;a.hidden=true;document.body.append(a);a.click()
 }finally{
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30_000)
 }
}
