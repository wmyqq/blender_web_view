export const COLOR_SPACES=Object.freeze(['sRGB','Non-Color'])
const isMode=v=>COLOR_SPACES.includes(v)
const sameScope=(r,s)=>r?.object===s.object&&r.revision===s.revision&&r.index===s.index&&r.fromCount===s.fromCount&&r.material===s.material
const metadata=['nodeName','imageName','interpolation','extension','projection','colorSpace','asset']
export function validColorSpaceInfo(r,s){
 return !!r&&!!s&&sameScope(r,s)&&typeof r.editable==='boolean'&&
  (r.block===null||typeof r.block==='string')&&metadata.every(k=>r[k]===null||typeof r[k]==='string')&&
  (r.imageUsers===null||Number.isSafeInteger(r.imageUsers)&&r.imageUsers>=0)&&
  (!r.editable||r.block===null&&r.imageUsers===1&&isMode(r.colorSpace)&&!!r.nodeName&&!!r.imageName&&/^[0-9a-f]{64}$/.test(r.asset))
}
export function colorSpaceCommand(scope,r,draft){
 if(!scope?.canWrite||!validColorSpaceInfo(r,scope)||!r.editable||!isMode(draft)||draft===r.colorSpace)return null
 return {index:scope.index,fromCount:scope.fromCount,material:scope.material,nodeName:r.nodeName,imageName:r.imageName,
  asset:r.asset,fromColorSpace:r.colorSpace,colorSpace:draft}
}
export function colorSpaceReceipt(r,scope,command,before){
 const t=r?.imageColorSpace
 return r?.revision===scope.revision+1&&r.mesh?.name===scope.object&&!!t&&t.editable===true&&t.block===null&&t.imageUsers===1&&
  ['index','fromCount','material','nodeName','imageName','asset','colorSpace'].every(k=>t[k]===command[k])&&
  ['interpolation','extension','projection'].every(k=>t[k]===before[k])
}
