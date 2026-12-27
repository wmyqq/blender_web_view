import {referenceFileType,REFERENCE_IMAGE_MAX_BYTES,REFERENCE_IMAGE_MAX_DIMENSION,REFERENCE_IMAGE_MAX_PIXELS} from './reference-image-file.mjs'

export const REFERENCE_IMAGE_KINDS=Object.freeze(['REFERENCE','BACKGROUND'])
export const REFERENCE_IMAGE_LIMITS=Object.freeze({displaySize:Object.freeze([.0001,1000]),opacity:Object.freeze([0,1])})
const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
const positiveInteger=n=>Number.isSafeInteger(n)&&n>0
const revision=n=>Number.isSafeInteger(n)&&n>=0
const name=n=>typeof n==='string'&&n.length>0&&n.length<=256&&!/\p{Cc}/u.test(n)
const bounded=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
const close=(a,b)=>bounded(a,-1000,1000)&&bounded(b,-1000,1000)&&Math.fround(a)===Math.fround(b)
const pair=x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isSafeInteger(n)&&n>=0)
const selection=x=>Array.isArray(x)&&x.every(name)&&new Set(x).size===x.length
const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])

function shortFloat(value){
 for(let n=1;n<=9;n++){
  const candidate=Number(value.toPrecision(n))
  if(close(candidate,value))return String(candidate)
 }
 return String(value)
}

export function referenceImageOptions(draft,action){
 if(!draft||!['add','edit'].includes(action))return null
 const out={}
 for(const key of Object.keys(REFERENCE_IMAGE_LIMITS)){
  const raw=draft[key]
  const value=typeof raw==='string'&&numeric.test(raw.trim())?Number(raw):raw
  if(!bounded(value,...REFERENCE_IMAGE_LIMITS[key]))return null
  out[key]=value===0?0:value
 }
 if(action==='add'){
  if(!REFERENCE_IMAGE_KINDS.includes(draft.kind))return null
  out.kind=draft.kind
 }
 return out
}

const sameDimensions=(a,b)=>a===null&&b===null||equal(a,b)

export function referenceState(entry){
 const r=entry?.inspection?.referenceImage
 if(entry?.kind!=='EMPTY'||entry.inspection?.type!=='IMAGE'||!name(entry.name)||!r||r.name!==entry.name||
  !name(r.imageName)||!(r.dimensions===null||pair(r.dimensions))||typeof r.packed!=='boolean'||
  !Number.isFinite(r.displaySize)||r.displaySize<0||!bounded(r.opacity,0,1)||
  (r.kind!=null&&!REFERENCE_IMAGE_KINDS.includes(r.kind))||
  (r.format!=null&&(typeof r.format!=='string'||!/^[A-Za-z0-9_]{1,32}$/.test(r.format))))return null
 return Object.freeze({...r,dimensions:r.dimensions===null?null:Object.freeze([...r.dimensions])})
}

export function referenceImageDraft(scope){
 if(scope?.action==='add')return {displaySize:'5',opacity:'1',kind:'REFERENCE'}
 const r=scope?.reference
 return r?{displaySize:shortFloat(r.displaySize),opacity:shortFloat(r.opacity),kind:r.kind}:null
}

// The host supplies its current unproxied scope (no modal owner identity is
// inferred here). A selection switch, stale document, or different reference
// property state cannot apply a previously rendered dialog.
export function captureReferenceScope(live,action,{allowUnavailable=false}={}){
 if(!live||!['add','edit'].includes(action)||(!allowUnavailable&&(live.enabled!==true||live.blocked===true))||
  live.display!=='object'||!revision(live.epoch)||!revision(live.revision)||!name(live.workspace)||
  !selection(live.selected)||!(live.active===null||name(live.active)))return null
 const selected=Object.freeze([...live.selected])
 let reference=null
 if(action==='edit'){
  reference=referenceState(live.target)
  if(!reference||selected.length!==1||selected[0]!==reference.name||live.active!==reference.name||
   live.target?.referenceImageEditable===false||reference.editable!==true)return null
 }
 return Object.freeze({action,revision:live.revision,epoch:live.epoch,workspace:live.workspace,
  active:live.active,selected,reference})
}

export function sameReferenceScope(a,b){
 if(!a||!b||!['action','revision','epoch','workspace','active'].every(k=>a[k]===b[k])||
  !equal(a.selected,b.selected)||!!a.reference!==!!b.reference)return false
 if(!a.reference)return true
 return ['name','imageName','packed','displaySize','opacity','kind','format'].every(k=>a.reference[k]===b.reference[k])&&
  sameDimensions(a.reference.dimensions,b.reference.dimensions)
}

function verifiedFile(descriptor){
 const {file,name:filename,mime,width,height,url}=descriptor??{}
 return ['image/png','image/jpeg'].includes(mime)&&referenceFileType(file)===mime&&filename===file.name&&positiveInteger(width)&&positiveInteger(height)&&
  width<=REFERENCE_IMAGE_MAX_DIMENSION&&height<=REFERENCE_IMAGE_MAX_DIMENSION&&width*height<=REFERENCE_IMAGE_MAX_PIXELS&&
  typeof url==='string'&&url.startsWith('data:'+mime+';base64,')
}

export function referenceImageIntent(scope,live,draft,descriptor,confirmed){
 if(confirmed!==true||!sameReferenceScope(scope,captureReferenceScope(live,scope?.action))||
  scope.revision===Number.MAX_SAFE_INTEGER)return null
 const options=referenceImageOptions(draft,scope.action)
 if(!options)return null
 const common={scope,revision:scope.revision,options:Object.freeze(options)}
 if(scope.action==='add'){
  if(!verifiedFile(descriptor))return null
  return Object.freeze({...common,action:'add',file:descriptor.file,filename:descriptor.name,mime:descriptor.mime,
   dimensions:Object.freeze([descriptor.width,descriptor.height])})
 }
 const r=scope.reference
 if(close(options.displaySize,r.displaySize)&&close(options.opacity,r.opacity))return null
 return Object.freeze({...common,action:'edit',request:Object.freeze({op:'reference_image_update',object:r.name,
   revision:scope.revision,data:common.options})})
}

export function referenceUploadRequest(intent,token){
 if(intent?.action!=='add'||typeof token!=='string'||!token||/\p{Cc}/u.test(token))return null
 const {revision,filename,options,file}=intent
 if(!Number.isSafeInteger(revision)||revision<0||!['image/png','image/jpeg'].includes(intent.mime)||referenceFileType(file)!==intent.mime||filename!==file.name||
  !referenceImageOptions(options,'add'))return null
 const query=new URLSearchParams({revision:String(revision),filename,displaySize:String(options.displaySize),
  opacity:String(options.opacity),kind:options.kind})
 return {url:'/api/reference-image?'+query,init:{method:'POST',headers:{'Content-Type':'application/octet-stream',
  'X-Modeler-Token':token},body:file}}
}

const normalizeFormat=f=>String(f??'').toUpperCase()
export function validReferenceReceipt(reply,intent){
 const r=reply?.referenceImage,s=intent?.scope
 if(!s||reply?.revision!==s.revision+1||!r||!name(r.name)||!Array.isArray(reply.objects))return false
 const all=reply.objects.filter(o=>o.name===r.name)
 if(all.length!==1)return false
 const actual=referenceState(all[0])
 if(!actual||!pair(r.dimensions)||!equal(r.dimensions,actual.dimensions)||
  !['name','imageName','displaySize','opacity','packed','format','kind','editable','useAlpha','depth','side'].every(k=>r[k]===actual[k])||
  !close(r.displaySize,intent.options.displaySize)||!close(r.opacity,intent.options.opacity))return false
 if(intent.action==='add'){
  const format=intent.mime==='image/png'?'PNG':'JPEG'
  const flags={REFERENCE:['DEFAULT','DOUBLE_SIDED'],BACKGROUND:['BACK','FRONT']}[intent.options.kind]
  const dimensions=equal(r.dimensions,intent.dimensions)||format==='JPEG'&&equal(r.dimensions,[...intent.dimensions].reverse())
  return r.packed===true&&r.editable===true&&r.useAlpha===true&&normalizeFormat(r.format)===format&&
   r.kind===intent.options.kind&&flags&&r.depth===flags[0]&&r.side===flags[1]&&dimensions&&
   reply.objectSelection?.active===r.name&&equal(reply.objectSelection?.selected,[r.name])
 }
 const before=s.reference
 return intent.action==='edit'&&r.name===before.name&&r.imageName===before.imageName&&
  r.packed===before.packed&&equal(r.dimensions,before.dimensions)&&r.kind===before.kind&&r.format===before.format&&
  ['useAlpha','depth','side','showPerspective','showOrthographic','onlyAxisAligned'].every(k=>r[k]===before[k])&&
  (before.offset==null&&r.offset==null||equal(before.offset,r.offset))
}

export function referenceContentRequest(reference,expectedRevision,token,signal){
 if(!reference||reference.packed!==true||!name(reference.name)||!revision(expectedRevision)||
  typeof token!=='string'||!token||/\p{Cc}/u.test(token))return null
 return {url:'/api/reference-image-content?'+new URLSearchParams({object:reference.name,revision:String(expectedRevision)}),
  init:{method:'GET',headers:{'X-Modeler-Token':token},signal}}
}

export function referenceContentUrl(reply,reference,expectedRevision){
 if(!reference||reference.packed!==true||!revision(expectedRevision)||reply?.revision!==expectedRevision||
  reply.object!==reference.name)return null
 const allowed={PNG:'image/png',JPEG:'image/jpeg'}[normalizeFormat(reference.format)]
 const raw=reply.imageBase64
 if(!allowed||reply.mime!==allowed||typeof raw!=='string'||raw.length<8||raw.length>4*Math.ceil(REFERENCE_IMAGE_MAX_BYTES/3)||
  raw.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))return null
 const bytes=raw.length/4*3-(raw.endsWith('==')?2:raw.endsWith('=')?1:0)
 if(bytes>REFERENCE_IMAGE_MAX_BYTES||(allowed==='image/png'?!raw.startsWith('iVBORw0KGgo'):!raw.startsWith('/9j/')))return null
 return 'data:'+allowed+';base64,'+raw
}
