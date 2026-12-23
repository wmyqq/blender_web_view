/** MAT-14: validate an intent to move the active native slot by one position. */
import {MATERIAL_SLOT_UI_LIMIT,readMaterialSlots} from '../mat-01/material-slots-ui.mjs'

const faceLimit=30_000
const count=x=>Number.isSafeInteger(x)&&x>=0
const encoder=new TextEncoder()
const nativeName=x=>typeof x==='string'&&x.length>0&&!/[\u0000\ud800-\udfff]/u.test(x)&&encoder.encode(x).length<=63
const workspaceName=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const denied=reason=>({scope:null,reason})
const steps=Object.freeze({UP:-1,DOWN:1})
const validDirection=dir=>dir==='UP'||dir==='DOWN'
const target=(index,direction)=>index+steps[direction]

export function materialMoveEligibility(state){
  if(!state)return denied('尚未读取原生材质槽。')
  if(state.display!=='object')return denied('请切换到物体模式再重排材质槽。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!nativeName(state.object)||
    !workspaceName(state.workspace)||!count(state.faceCount)||state.faceCount>faceLimit)
    return denied(state.disabledReason||'当前对象不能重排材质槽。')
  if(state.moveBlock!==null)return denied(
    typeof state.moveBlock==='string'&&state.moveBlock.trim()?state.moveBlock:'尚未确认原生材质槽可以重排。')
  const table=readMaterialSlots(state.info)
  if(table.block)return denied(table.block)
  const num=table.slots.length,index=table.activeIndex
  if(num<2||num>MATERIAL_SLOT_UI_LIMIT||!count(index)||index>=num)
    return denied('重排需要至少两个材质槽和一个原生活动槽。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,
    faceCount:state.faceCount,slotCount:num,index,tableKey:JSON.stringify(table.slots),
  })}
}
const fields=['epoch','revision','object','workspace','faceCount','slotCount','index','tableKey']
function validScope(s){
  return !!s&&nativeName(s.object)&&workspaceName(s.workspace)&&count(s.epoch)&&count(s.revision)&&
    count(s.faceCount)&&s.faceCount<=faceLimit&&count(s.slotCount)&&s.slotCount>=2&&s.slotCount<=MATERIAL_SLOT_UI_LIMIT&&
    count(s.index)&&s.index<s.slotCount&&typeof s.tableKey==='string'
}
const sameScope=(a,b)=>validScope(a)&&validScope(b)&&fields.every(k=>a[k]===b[k])

export function materialMoveDirectionBlock(eligibility,table,direction,pending){
  if(!validDirection(direction))return '不支持的移动方向。'
  if(pending)return '正在等待 Blender 确认材质槽顺序。'
  const scope=eligibility?.scope
  if(!validScope(scope))return eligibility?.reason||'当前对象不能重排材质槽。'
  if(!table||table.block||scope.index!==table.activeIndex||scope.slotCount!==table.slots.length||
      scope.tableKey!==JSON.stringify(table.slots))return '原生材质槽已经变化，请重新确认活动槽。'
  const next=target(scope.index,direction)
  if(next<0)return '活动材质槽已在顶部。'
  if(next>=scope.slotCount)return '活动材质槽已在底部。'
  return null
}

export function captureMaterialMove(eligibility,table,direction,pending){
  if(materialMoveDirectionBlock(eligibility,table,direction,pending)!==null)return null
  return Object.freeze({scope:eligibility.scope,direction})
}
export function materialMoveCommand(intent,state){
  if(!validDirection(intent?.direction))return null
  const live=materialMoveEligibility(state).scope
  if(!sameScope(intent.scope,live))return null
  const next=target(live.index,intent.direction)
  if(next<0||next>=live.slotCount)return null
  return {op:'material_slot_move',object:live.object,revision:live.revision,data:{
    index:live.index,fromCount:live.slotCount,direction:intent.direction,
  }}
}

/** Native archive readback must show exactly the two adjacent slots swapped, no optimistic reorder. */
export function matchesMaterialMoveReceipt(reply,intent){
  const {scope,direction}=intent??{}
  if(!validScope(scope)||!validDirection(direction)||reply?.mesh?.name!==scope.object||
      reply.revision!==scope.revision+1||reply.mesh.count?.[2]!==scope.faceCount)return false
  const next=target(scope.index,direction)
  if(next<0||next>=scope.slotCount)return false
  const table=readMaterialSlots(reply.mesh.materialSlotInfo),receipt=reply.materialSlotMove
  if(table.block||table.slots.length!==scope.slotCount||table.activeIndex!==next||!receipt||
      receipt.index!==scope.index||receipt.fromCount!==scope.slotCount||receipt.direction!==direction||
      receipt.activeIndex!==next||!count(receipt.remappedFaces)||receipt.remappedFaces>scope.faceCount)return false
  let old
  try{old=JSON.parse(scope.tableKey)}catch{return false}
  if(!Array.isArray(old)||old.length!==scope.slotCount)return false
  ;[old[scope.index],old[next]]=[old[next],old[scope.index]]
  return JSON.stringify(old.map((row,i)=>({...row,index:i})))===JSON.stringify(table.slots)
}
