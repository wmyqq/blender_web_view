import {materialReuseRequestContext,readMaterialReuseCatalog} from '../mat-09/material-slot-attach.mjs'

const count=value=>Number.isSafeInteger(value)&&value>=0
const enc=new TextEncoder()
const exactName=value=>typeof value==='string'&&value.length>0&&
  !/[\u0000\ud800-\udfff]/u.test(value)&&enc.encode(value).length<=63
const deny=reason=>({scope:null,reason})
const readError=reason=>({catalog:null,reason})
const fields=['epoch','revision','object','workspace','faceCount','slotCount','index','tableKey']
const requestFields=['epoch','revision','object','request','q','index']

export function materialBindEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return deny('尚未读取原生材质槽。')
  if(state.display!=='object')return deny('请切换到物体模式再绑定已有材质。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!count(state.faceCount)||
      !exactName(state.object)||typeof state.workspace!=='string'||!state.workspace)
    return deny(state.disabledReason||'当前对象不能绑定已有材质。')
  if(state.bindBlock!==null)return deny(typeof state.bindBlock==='string'&&state.bindBlock?state.bindBlock:'尚未取得绑定材质的权限。')
  const table=readMaterialSlots(state.info)
  if(table.block)return deny(table.block)
  const index=table.activeIndex
  if(index===null)return deny('请先选择原生已有的活动空槽。')
  const slot=table.slots[index]
  if(slot?.link!=='DATA')return deny('只支持给真正的空 DATA 槽绑定材质，不写 OBJECT 槽。')
  if(slot.material!==null||slot.dataMaterialName!==null)return deny('当前活动槽已有材质，本操作不替换。')
  const originalSlots=table.slots.map(row=>Object.freeze({...row,material:row.material===null?null:Object.freeze({
    ...row.material,diffuseColor:row.material.diffuseColor===null?null:Object.freeze([...row.material.diffuseColor]),
  })}))
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,faceCount:state.faceCount,
    slotCount:table.slots.length,index,tableKey:JSON.stringify(originalSlots),sourceSlots:Object.freeze(originalSlots),
    localMaterialNames:Object.freeze(table.slots.flatMap(row=>row.material?.origin==='LOCAL'?[row.material.name]:[])),
  })}
}

export function sameMaterialBindScope(before,current){
  return !!before&&!!current&&fields.every(key=>before[key]===current[key])
}

export function materialBindRequestContext(scope,request,q){
  const base=materialReuseRequestContext(scope,request,q)
  return !!base&&count(scope.index)?Object.freeze({...base,index:scope.index}):null
}

function sameRequest(before,live){
  return !!before&&!!live&&requestFields.every(key=>before[key]===live[key])
}

export function readMaterialBindCatalog(reply,captured,current){
  if(!sameRequest(captured,current)||(Object.hasOwn(reply??{},'index')&&reply.index!==current.index))return readError('这次空槽材质目录已经过期，请重新读取。')
  return readMaterialReuseCatalog(reply,captured,current)
}

export function materialBindCommand(draft,state,readMaterialSlots,invalidated=false){
  if(invalidated||!draft||!exactName(draft.name))return null
  const live=materialBindEligibility(state,readMaterialSlots).scope
  if(!sameMaterialBindScope(draft.scope,live))return null
  const expected=materialBindRequestContext(live,state.catalogRequest,state.query)
  if(!sameRequest(draft.catalog?.context,expected)||!Array.isArray(draft.catalog.entries)||
      !draft.catalog.entries.some(row=>row.name===draft.name))return null
  return {op:'material_slot_bind',object:live.object,revision:live.revision,data:{index:live.index,fromCount:live.slotCount,name:draft.name}}
}

export function matchesMaterialBindReceipt(result,scope,name,readMaterialSlots){
  if(!scope||!exactName(name)||!result||result.revision!==scope.revision+1||result.mesh?.name!==scope.object||
      result.mesh?.count?.[2]!==scope.faceCount||typeof readMaterialSlots!=='function')return false
  const receipt=result.materialSlotBind
  if(receipt?.index!==scope.index||receipt?.name!==name)return false
  const table=readMaterialSlots(result.mesh?.materialSlotInfo)
  if(table.block||table.activeIndex!==scope.index||table.slots.length!==scope.slotCount||
      !Array.isArray(scope.sourceSlots)||scope.sourceSlots.length!==scope.slotCount)return false
  return table.slots.every((slot,i)=>i===scope.index?
    slot.index===i&&slot.link==='DATA'&&slot.dataMaterialName===name&&slot.material?.name===name&&slot.material.origin==='LOCAL':
    JSON.stringify(slot)===JSON.stringify(scope.sourceSlots[i]))
}
