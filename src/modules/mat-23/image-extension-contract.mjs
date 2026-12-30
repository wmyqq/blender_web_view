export const EXTENSIONS=Object.freeze(['REPEAT','EXTEND','MIRROR'])
const isMode=v=>EXTENSIONS.includes(v)
const sameScope=(r,s)=>r?.object===s.object&&r.revision===s.revision&&r.index===s.index&&r.fromCount===s.fromCount&&r.material===s.material
const metadata=['nodeName','imageName','interpolation','extension','projection','asset']
export function validExtensionInfo(r,s){
 return !!r&&!!s&&sameScope(r,s)&&typeof r.editable==='boolean'&&
  (r.block===null||typeof r.block==='string')&&metadata.every(k=>r[k]===null||typeof r[k]==='string')&&
  (!r.editable||r.block===null&&isMode(r.extension)&&!!r.nodeName&&!!r.imageName&&/^[0-9a-f]{64}$/.test(r.asset))
}
export function extensionCommand(scope,r,draft){
 if(!scope?.canWrite||!validExtensionInfo(r,scope)||!r.editable||!isMode(draft)||draft===r.extension)return null
 return {index:scope.index,fromCount:scope.fromCount,material:scope.material,nodeName:r.nodeName,imageName:r.imageName,
  asset:r.asset,fromExtension:r.extension,extension:draft}
}
export function extensionReceipt(r,scope,command,before){
 const t=r?.imageExtension
 return r?.revision===scope.revision+1&&r.mesh?.name===scope.object&&!!t&&t.editable===true&&t.block===null&&
  ['index','fromCount','material','nodeName','imageName','asset','extension'].every(k=>t[k]===command[k])&&
  t.interpolation===before.interpolation&&t.projection===before.projection
}
