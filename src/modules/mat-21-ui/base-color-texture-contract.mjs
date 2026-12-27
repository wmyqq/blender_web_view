const sameScope=(r,s)=>r?.object===s.object&&r.revision===s.revision&&r.index===s.index&&r.fromCount===s.fromCount&&r.material===s.material
const nativeFormat=mime=>mime==='image/png'?'PNG':mime==='image/jpeg'?'JPEG':null
const dims=(d,w,h,fmt)=>Array.isArray(d)&&d.length===2&&(d[0]===w&&d[1]===h||fmt==='JPEG'&&d[0]===h&&d[1]===w)
export function validateTextureInfo(r,scope){
  if(!sameScope(r,scope)||typeof r.editable!=='boolean'||!(r.baseColorLinked===null||typeof r.baseColorLinked==='boolean')||
     !(r.block===null||typeof r.block==='string'))return false
  const t=r.texture
  return t===null||!!t&&typeof t.nodeName==='string'&&typeof t.packed==='boolean'&&
    (t.imageName===null||typeof t.imageName==='string')&&(t.dimensions===null||
      Array.isArray(t.dimensions)&&t.dimensions.length===2&&t.dimensions.every(n=>Number.isSafeInteger(n)&&n>0))
}
export function validateTextureStage(r,scope,d){
  const fmt=nativeFormat(d?.mime)
  return !!fmt&&sameScope(r,scope)&&typeof r.uploadId==='string'&&/^[0-9a-f]{48}$/.test(r.uploadId)&&
    r.filename===d.name&&r.size===d.file.size&&r.format===fmt&&dims(r.dimensions,d.width,d.height,fmt)
}
export function validateTextureReceipt(r,scope,d){
  const info=r?.baseColorTexture,t=info?.texture,fmt=nativeFormat(d?.mime)
  return !!fmt&&r.revision===scope.revision+1&&r.mesh?.name===scope.object&&info?.index===scope.index&&
    info.fromCount===scope.fromCount&&info.material===scope.material&&info.baseColorLinked===true&&
    t?.packed===true&&t.source==='FILE'&&t.colorSpace==='sRGB'&&t.format===fmt&&t.mime===d.mime&&
    typeof t.nodeName==='string'&&typeof t.imageName==='string'&&dims(t.dimensions,d.width,d.height,fmt)&&
    typeof t.packedPath==='string'&&/^\/\/textures\/base-color-[0-9a-f]{64}\.(png|jpg|jpeg)$/.test(t.packedPath)
}
export function packedTextureUrl(r,scope,info){
  const t=info?.texture,mime=t?.mime,raw=r?.imageBase64
  if(!sameScope(r,scope)||!t?.packed||!['image/png','image/jpeg'].includes(mime)||r.mime!==mime||
    typeof raw!=='string'||raw.length<8||raw.length>Math.ceil((12*1024*1024)/3)*4||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)||raw.length%4!==0)return null
  return 'data:'+mime+';base64,'+raw
}
