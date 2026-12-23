/** MAT-15: edit only the active native slot's DATA/OBJECT link mode. */
import {MATERIAL_SLOT_UI_LIMIT,readMaterialSlots} from '../mat-01/material-slots-ui.mjs'

const faceLimit=30_000
const encoder=new TextEncoder()
const count=x=>Number.isSafeInteger(x)&&x>=0
const nativeName=x=>typeof x==='string'&&x.length>0&&!/[\u0000\ud800-\udfff]/u.test(x)&&encoder.encode(x).length<=63
const optionalName=x=>x===null||nativeName(x)
const workspaceName=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const isLink=x=>x==='DATA'||x==='OBJECT'
const denied=reason=>({scope:null,reason})

export function materialLinkModeEligibility(state){
  if(!state)return denied('尚未读取原生材质槽。')
  if(state.display!=='object')return denied('请切换到物体模式再更改材质槽链接。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!nativeName(state.object)||
    !workspaceName(state.workspace)||!count(state.faceCount)||state.faceCount>faceLimit)
    return denied(state.disabledReason||'当前对象不可更改材质槽链接。')
  if(state.linkBlock!==null)return denied(
    typeof state.linkBlock==='string'&&state.linkBlock.trim()?state.linkBlock:'尚未确认原生材质槽链接可以更改。')
  const table=readMaterialSlots(state.info)
  if(table.block)return denied(table.block)
  const slotCount=table.slots.length,index=table.activeIndex
  if(!slotCount||slotCount>MATERIAL_SLOT_UI_LIMIT||!count(index)||index>=slotCount)
    return denied('当前没有可确认的原生活动材质槽。')
  const slot=table.slots[index]
  if(table.slots.some(row=>row.link==='OBJECT'&&row.material!==null))
    return denied('对象已有非空材质覆盖，不能更改链接。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,
    faceCount:state.faceCount,slotCount,index,tableKey:JSON.stringify(table.slots),
    fromLink:slot.link,materialName:slot.material?.name??null,dataMaterialName:slot.dataMaterialName,
  })}
}
const fields=['epoch','revision','object','workspace','faceCount','slotCount','index','tableKey',
  'fromLink','materialName','dataMaterialName']
function validScope(s){
  return !!s&&nativeName(s.object)&&workspaceName(s.workspace)&&count(s.epoch)&&count(s.revision)&&
    count(s.faceCount)&&s.faceCount<=faceLimit&&count(s.slotCount)&&s.slotCount>0&&s.slotCount<=MATERIAL_SLOT_UI_LIMIT&&
    count(s.index)&&s.index<s.slotCount&&typeof s.tableKey==='string'&&isLink(s.fromLink)&&
    optionalName(s.materialName)&&optionalName(s.dataMaterialName)&&
    (s.fromLink==='DATA'?s.materialName===s.dataMaterialName:s.materialName===null)
}
const sameScope=(a,b)=>validScope(a)&&validScope(b)&&fields.every(k=>a[k]===b[k])
export function validMaterialLinkModeIntent(intent){
  return validScope(intent?.scope)&&isLink(intent.link)&&intent.link!==intent.scope.fromLink
}
export function sameMaterialLinkModeIntent(a,b){
  return validMaterialLinkModeIntent(a)&&validMaterialLinkModeIntent(b)&&a.link===b.link&&sameScope(a.scope,b.scope)
}
export function materialLinkModeConfirmationCurrent(intent,eligible){
  return validMaterialLinkModeIntent(intent)&&sameScope(intent.scope,eligible?.scope)
}
export function materialLinkModeControlBlock(eligible,table,pending=false){
  if(pending)return '正在等待 Blender 确认材质槽链接。'
  const scope=eligible?.scope
  if(!validScope(scope))return eligible?.reason||'当前对象不可更改材质槽链接。'
  if(!table||table.block||scope.index!==table.activeIndex||scope.slotCount!==table.slots.length||
      scope.tableKey!==JSON.stringify(table.slots))return '原生材质槽已经变化，请重新确认活动槽。'
  return null
}
export function captureMaterialLinkMode(eligible,table,link,pending=false){
  if(materialLinkModeControlBlock(eligible,table,pending)!==null)return null
  const intent={scope:eligible.scope,link}
  return validMaterialLinkModeIntent(intent)?Object.freeze(intent):null
}

export function materialLinkModeCommand(intent,state,invalidated=false){
  if(invalidated||!materialLinkModeConfirmationCurrent(intent,materialLinkModeEligibility(state)))return null
  const s=intent.scope
  return {op:'material_slot_link_mode',object:s.object,revision:s.revision,data:{
    index:s.index,fromLink:s.fromLink,link:intent.link,
  }}
}
export const materialLinkModeAfterName=intent=>validMaterialLinkModeIntent(intent)&&intent.link==='DATA'
  ? intent.scope.dataMaterialName:null

/** Check authority says only one row link changed, not updating any local slot optimistically. */
export function matchesMaterialLinkModeReceipt(reply,intent){
  if(!validMaterialLinkModeIntent(intent))return false
  const {scope:s,link}=intent
  if(reply?.mesh?.name!==s.object||reply.revision!==s.revision+1||reply.mesh.count?.[2]!==s.faceCount)return false
  const table=readMaterialSlots(reply.mesh.materialSlotInfo),r=reply.materialSlotLinkMode
  if(table.block||table.slots.length!==s.slotCount||table.activeIndex!==s.index||
      !r||r.index!==s.index||r.fromLink!==s.fromLink||r.link!==link)return false
  const changed=table.slots[s.index]
  if(changed.link!==link||changed.dataMaterialName!==s.dataMaterialName||
      (changed.material?.name??null)!==materialLinkModeAfterName(intent))return false
  let old
  try{old=JSON.parse(s.tableKey)}catch{return false}
  if(!Array.isArray(old)||old.length!==s.slotCount)return false
  // In OBJECT mode, the MAT01 inspector intentionally does not send a
  // backing Material ID's rich metadata. On restore, match its exact
  // native name; native guard verifies the original backing pointer.
  return table.slots.every((row,i)=>i===s.index||JSON.stringify(row)===JSON.stringify(old[i]))
}
