export const INTERPOLATIONS=Object.freeze(['Linear','Closest'])
const isMode=v=>INTERPOLATIONS.includes(v)
const sameScope=(r,s)=>r?.object===s.object&&r.revision===s.revision&&r.index===s.index&&r.fromCount===s.fromCount&&r.material===s.material
const metadataFields=['nodeName','imageName','interpolation','extension','projection','asset']
export function validInterpolationInfo(r,s){
 return !!r&&!!s&&sameScope(r,s)&&typeof r.editable==='boolean'&&
  (r.block===null||typeof r.block==='string')&&metadataFields.every(k=>r[k]===null||typeof r[k]==='string')&&
  (!r.editable||r.block===null&&isMode(r.interpolation)&&!!r.nodeName&&!!r.imageName&&/^[0-9a-f]{64}$/.test(r.asset))
}
export function interpolationCommand(scope,r,draft){
 if(!scope?.canWrite||!validInterpolationInfo(r,scope)||!r.editable||!isMode(draft)||draft===r.interpolation)return null
 return {index:scope.index,fromCount:scope.fromCount,material:scope.material,nodeName:r.nodeName,imageName:r.imageName,
  asset:r.asset,fromInterpolation:r.interpolation,interpolation:draft}
}
export function interpolationReceipt(r,scope,command,before){
 const t=r?.imageInterpolation
 return r?.revision===scope.revision+1&&r.mesh?.name===scope.object&&!!t&&t.editable===true&&t.block===null&&
  ['index','fromCount','material','nodeName','imageName','asset','interpolation'].every(k=>t[k]===command[k])&&
  t.extension===before.extension&&t.projection===before.projection
}
