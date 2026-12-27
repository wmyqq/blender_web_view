const textOrNull=v=>v===null||typeof v==='string'
const numberOrNull=v=>v===null||Number.isFinite(v)
export function validShapeKeyName(name){
  return typeof name==='string'&&!!name&&name===name.trim()&&
    !/[\p{Cc}\p{Cs}\uFEFF]/u.test(name)&&new TextEncoder().encode(name).length<=63
}
export function validateShapeKeys(info){
  if(!info||!textOrNull(info.basis)||!textOrNull(info.active)||typeof info.useRelative!=='boolean'||
    typeof info.editable!=='boolean'||!textOrNull(info.block)||!Array.isArray(info.keys))return false
  const names=new Set()
  for(const k of info.keys){
    if(!k||typeof k.name!=='string'||!k.name||names.has(k.name)||!textOrNull(k.relativeKey)||
      typeof k.isBasis!=='boolean'||typeof k.mute!=='boolean'||![k.value,k.sliderMin,k.sliderMax].every(numberOrNull))return false
    names.add(k.name)
  }
  return (!info.basis||names.has(info.basis))&&(!info.active||names.has(info.active))&&
    info.keys.every(k=>(k.relativeKey===null||names.has(k.relativeKey))&&k.isBasis===(k.name===info.basis))
}
export function validateShapeKeyReceipt(reply,scope,op,data){
  if(reply?.revision!==scope.revision+1||reply?.mesh?.name!==scope.object||!validateShapeKeys(reply.shapeKeys))return false
  const keys=reply.shapeKeys.keys
  if(op==='shape_key_create')return typeof data?.name==='string'&&keys.some(k=>k.name===data.name)&&!!reply.shapeKeys.basis
  if(op==='shape_key_parameters'){
    const row=keys.find(k=>k.name===data?.key)
    return !!row&&!row.isBasis&&Object.entries(data).every(([k,v])=>k==='key'||
      ['value','sliderMin','sliderMax'].includes(k)&&row[k]===Math.fround(v)||
      ['mute','relativeKey'].includes(k)&&row[k]===v)
  }
  if(op==='shape_key_rename')return typeof data?.newName==='string'&&!keys.some(k=>k.name===data.key)&&keys.some(k=>k.name===data.newName)
  return false
}
export function buildShapeKeyIntent(info,draft){
  if(!validateShapeKeys(info)||!info.editable||!draft||!validShapeKeyName(draft.name)||
     info.keys.some(k=>k.name===draft.name))return null
  if(draft.action==='create')return {op:'shape_key_create',data:{name:draft.name}}
  if(draft.action==='rename'&&info.keys.some(k=>k.name===draft.key))
    return {op:'shape_key_rename',data:{key:draft.key,newName:draft.name}}
  return null
}
