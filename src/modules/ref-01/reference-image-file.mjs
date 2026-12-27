// Input is a user-selected local raster File. The preview does not contact
// the server and never renders an arbitrary URL, SVG, or browser MIME guess.
export const REFERENCE_IMAGE_ACCEPT='.png,.jpg,.jpeg,image/png,image/jpeg'
export const REFERENCE_IMAGE_MAX_BYTES=12*1024*1024
export const REFERENCE_IMAGE_MAX_DIMENSION=8192
export const REFERENCE_IMAGE_MAX_PIXELS=32*1024*1024

const invalid=(message='不支持的图片：请选择 PNG 或 JPEG。')=>new TypeError(message)
const pngHeader=[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]
const jpegFrame=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf])
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const imageMime=name=>/\.png$/i.test(name)?'image/png':/\.jpe?g$/i.test(name)?'image/jpeg':null

export function referenceFileType(file){
 const name=file?.name
 const mime=typeof name==='string'&&name.length>=5&&name.length<=255&&
  !/[/\\<>:"|?*\p{Cc}\p{Cf}\p{Cs}]/u.test(name)&&new TextEncoder().encode(name).length<=255&&
  /[^. ]/.test(name.slice(0,name.lastIndexOf('.')))?imageMime(name):null
 return mime&&typeof file?.slice==='function'&&typeof file?.arrayBuffer==='function'&&
  int(file.size,1,REFERENCE_IMAGE_MAX_BYTES)&&(!file.type||file.type===mime||file.type==='application/octet-stream')?mime:null
}

export function referenceImageHeader(bytes,mime){
 if(!(bytes instanceof Uint8Array))throw invalid()
 let width,height
 if(mime==='image/png'&&bytes.length>=33&&pngHeader.every((b,i)=>bytes[i]===b)){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  width=view.getUint32(16);height=view.getUint32(20)
 }else if(mime==='image/jpeg'&&bytes.length>=12&&bytes[0]===0xff&&bytes[1]===0xd8){
  let i=2
  while(i+4<bytes.length&&bytes[i]===0xff){
   while(bytes[i]===0xff)i++
   const marker=bytes[i++]
   if(marker===0xda||marker===0xd9)break
   if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue
   const length=(bytes[i]<<8)|bytes[i+1]
   if(length<2||i+length>bytes.length)break
   if(jpegFrame.has(marker)&&length>=8){
    height=(bytes[i+3]<<8)|bytes[i+4];width=(bytes[i+5]<<8)|bytes[i+6];break
   }
   i+=length
  }
 }
 if(!int(width,1,REFERENCE_IMAGE_MAX_DIMENSION)||!int(height,1,REFERENCE_IMAGE_MAX_DIMENSION)||width*height>REFERENCE_IMAGE_MAX_PIXELS)
  throw invalid('图片头不完整、格式不符或尺寸超出参考图上限。')
 return {width,height}
}

function readDataUrl(file,mime){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onerror=reader.onabort=()=>reject(invalid('未能读取所选图片。'))
  reader.onload=()=>{
   const value=reader.result
   if(typeof value!=='string'||!/^data:[^,]*;base64,/.test(value)){reject(invalid('未能读取所选图片。'));return}
   // Normalize empty/unreliable OS MIME labels only after validating bytes.
   resolve('data:'+mime+';base64,'+value.slice(value.indexOf(',')+1))
  }
  reader.readAsDataURL(file)
 })
}

function decodeDataUrl(url){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve({width:image.naturalWidth,height:image.naturalHeight})
  image.onerror=()=>reject(invalid('浏览器无法解码所选图片。'))
  image.src=url
 })
}

export async function prepareReferenceFile(file,{read=readDataUrl,decode=decodeDataUrl}={}){
 const mime=referenceFileType(file)
 if(!mime)throw invalid('请选择大小符合上限的 PNG 或 JPEG 图片。')
 const bytes=await (mime==='image/png'?file.slice(0,33).arrayBuffer():file.arrayBuffer())
 const {width,height}=referenceImageHeader(new Uint8Array(bytes),mime)
 const url=await read(file,mime)
 if(typeof url!=='string'||!url.startsWith('data:'+mime+';base64,'))
  throw invalid('无法生成本地预览。')
 const decoded=await decode(url)
 const straight=decoded?.width===width&&decoded?.height===height
 const oriented=mime==='image/jpeg'&&decoded?.width===height&&decoded?.height===width
 if(!straight&&!oriented)throw invalid('预览尺寸与原始图片头不一致。')
 return Object.freeze({file,name:file.name,mime,width,height,url})
}
