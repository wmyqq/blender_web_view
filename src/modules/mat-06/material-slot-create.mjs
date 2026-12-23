export const MATERIAL_CREATE_NAME_BYTES=63
export const MATERIAL_CREATE_SLOT_LIMIT=128
export const DEFAULT_MATERIAL_CREATE_HEX='#808080'
const enc=new TextEncoder()
const counter=value=>Number.isSafeInteger(value)&&value>=0
const fail=reason=>({scope:null,reason})
const rawName=name=>typeof name==='string'&&name.length>0&&
  !/[\u0000\ud800-\udfff]/u.test(name)&&enc.encode(name).length<=MATERIAL_CREATE_NAME_BYTES

export function materialCreateName(name,knownNames=[]){
  const bytes=typeof name==='string'?enc.encode(name).length:0
  const fail=error=>({error,bytes})
  if(typeof name!=='string'||!name.trim())return fail('请输入非空的材质名。')
  if(name!==name.trim())return fail('材质名不能有首尾空白，请在输入框明确修改。')
  if(/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(name))return fail('材质名含控制字符或不完整的 Unicode 字符。')
  if(bytes>MATERIAL_CREATE_NAME_BYTES)return fail('材质名最长 63 个 UTF-8 字节。')
  if(!Array.isArray(knownNames)||knownNames.includes(name))return fail('已有材质使用这个确切名称。')
  return {error:null,bytes}
}

export function materialCreateLinearRgb(hex){
  if(typeof hex!=='string'||hex.length!==7||!/^#[0-9a-f]{6}$/i.test(hex))return null
  return [1,3,5].map(start=>{
    const c=Number.parseInt(hex.slice(start,start+2),16)/255
    return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
  })
}

export function materialCreateEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return fail('尚未读取原生材质槽。')
  if(state.display!=='object')return fail('请切换到物体模式再新建材质。')
  if(state.enabled!==true||!counter(state.epoch)||!counter(state.revision)||!rawName(state.object)||
      !counter(state.faceCount))return fail(state.disabledReason||'当前网格不能新建材质。')
  if(state.createBlock!==null)return fail(
    typeof state.createBlock==='string'&&state.createBlock?state.createBlock:'尚未取得新建材质的权限。')
  const table=readMaterialSlots(state.info)
  if(table.block)return fail(table.block)
  if(table.slots.length>=MATERIAL_CREATE_SLOT_LIMIT)return fail('这个对象的材质槽数量已达上限。')
  if((table.slots.length===0)!==(table.activeIndex===null))return fail('尚未确认 Blender 原有活动槽。')
  const knownNames=[],seen=new Set()
  for(const row of table.slots)for(const name of [row.material?.name,row.dataMaterialName]){
    if(name&&!seen.has(name)){seen.add(name);knownNames.push(name)}
  }
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,faceCount:state.faceCount,
    slotCount:table.slots.length,activeIndex:table.activeIndex,tableKey:JSON.stringify(table.slots),
    knownNames:Object.freeze(knownNames),
  })}
}

const scopeFields=['epoch','revision','object','faceCount','slotCount','activeIndex','tableKey']
export function sameMaterialCreateScope(before,current){
  return !!before&&!!current&&scopeFields.every(key=>before[key]===current[key])
}

export function materialCreateCommand(draft,state,readMaterialSlots,invalidated=false){
  if(invalidated||!draft)return null
  const live=materialCreateEligibility(state,readMaterialSlots).scope
  if(!sameMaterialCreateScope(draft.scope,live)||materialCreateName(draft.name,live.knownNames).error)return null
  const color=materialCreateLinearRgb(draft.hex)
  if(!color)return null
  return {op:'material_slot_create',object:live.object,revision:live.revision,data:{name:draft.name,color}}
}
