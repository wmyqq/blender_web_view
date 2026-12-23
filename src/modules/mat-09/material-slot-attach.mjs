export const MATERIAL_REUSE_SLOT_LIMIT=128
export const MATERIAL_REUSE_DIRECTORY_LIMIT=128
const enc=new TextEncoder()
const counter=value=>Number.isSafeInteger(value)&&value>=0
// Existing native names are literal, including leading/trailing whitespace.
const nativeName=value=>typeof value==='string'&&value.length>0&&
  !/[\u0000\ud800-\udfff]/u.test(value)&&enc.encode(value).length<=63
export const MATERIAL_REUSE_QUERY_LIMIT_BYTES=63
export const validMaterialReuseQuery=value=>typeof value==='string'&&!/[\u0000\ud800-\udfff]/u.test(value)&&
  enc.encode(value).length<=MATERIAL_REUSE_QUERY_LIMIT_BYTES
const fail=reason=>({scope:null,reason})
const directoryFail=reason=>({catalog:null,reason})
const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value)

export function materialReuseEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return fail('尚未读取原生材质槽。')
  if(state.display!=='object')return fail('请切换到物体模式再追加已有材质。')
  if(state.enabled!==true||!counter(state.epoch)||!counter(state.revision)||!nativeName(state.object)||
      !counter(state.faceCount))return fail(state.disabledReason||'当前网格不能追加已有材质。')
  if(state.reuseBlock!==null)return fail(
    typeof state.reuseBlock==='string'&&state.reuseBlock?state.reuseBlock:'尚未取得追加已有材质的权限。')
  const table=readMaterialSlots(state.info)
  if(table.block)return fail(table.block)
  if(table.slots.length>=MATERIAL_REUSE_SLOT_LIMIT)return fail('这个对象的材质槽数量已达上限。')
  if((table.slots.length===0)!==(table.activeIndex===null))return fail('尚未确认 Blender 原有活动槽。')
  const localMaterialNames=Object.freeze(table.slots.flatMap(row=>row.material?.origin==='LOCAL'?[row.material.name]:[]))
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,faceCount:state.faceCount,
    slotCount:table.slots.length,activeIndex:table.activeIndex,tableKey:JSON.stringify(table.slots),localMaterialNames,
  })}
}

const fields=['epoch','revision','object','faceCount','slotCount','activeIndex','tableKey']
export function sameMaterialReuseScope(before,current){
  return !!before&&!!current&&fields.every(key=>before[key]===current[key])
}

export function materialReuseRequestContext(scope,request,q){
  if(!scope||!counter(scope.epoch)||!counter(scope.revision)||!nativeName(scope.object)||!counter(request)||!validMaterialReuseQuery(q))return null
  return Object.freeze({epoch:scope.epoch,revision:scope.revision,object:scope.object,request,q})
}

function sameRequest(before,live){
  return !!before&&!!live&&['epoch','revision','object','request','q'].every(key=>before[key]===live[key])
}

export function readMaterialReuseCatalog(reply,captured,current){
  if(!sameRequest(captured,current)||reply?.revision!==current.revision||
      reply?.object!==current.object||reply?.q!==current.q)return directoryFail('这次材质目录已过期，请重新读取。')
  if(!plain(reply))return directoryFail('没有收到有效的本地材质目录。')
  if(typeof reply.block==='string'&&reply.block.trim())return directoryFail(reply.block)
  if(reply.block!==null||typeof reply.truncated!=='boolean'||!Array.isArray(reply.materials)||
      reply.materials.length>MATERIAL_REUSE_DIRECTORY_LIMIT)return directoryFail('材质目录格式或上限不受支持。')
  const entries=[],seen=new Set()
  for(const row of reply.materials){
    if(!plain(row)||Object.keys(row).length!==1||!nativeName(row.name)||seen.has(row.name)||!row.name.includes(current.q))
      return directoryFail('目录包含无法精确识别的本地材质。')
    seen.add(row.name);entries.push(Object.freeze({name:row.name}))
  }
  return {reason:null,catalog:Object.freeze({context:captured,truncated:reply.truncated,entries:Object.freeze(entries)})}
}

export function materialReuseCommand(draft,state,readMaterialSlots,invalidated=false){
  if(invalidated||!draft||!nativeName(draft.name))return null
  const live=materialReuseEligibility(state,readMaterialSlots).scope
  if(!sameMaterialReuseScope(draft.scope,live))return null
  const expected=materialReuseRequestContext(live,state.catalogRequest,state.query)
  if(!sameRequest(draft.catalog?.context,expected)||!Array.isArray(draft.catalog.entries)||
    !draft.catalog.entries.some(entry=>entry.name===draft.name))return null
  return {op:'material_slot_attach',object:live.object,revision:live.revision,
    data:{name:draft.name,fromCount:live.slotCount,fromIndex:live.activeIndex}}
}
