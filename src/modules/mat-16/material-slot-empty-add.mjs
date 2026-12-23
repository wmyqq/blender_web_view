/** MAT-16: authorize one native append of an empty material slot. */
import {MATERIAL_SLOT_UI_LIMIT,readMaterialSlots} from '../mat-01/material-slots-ui.mjs'

const faceLimit=30_000
const encoder=new TextEncoder()
const count=x=>Number.isSafeInteger(x)&&x>=0
const nativeName=x=>typeof x==='string'&&x.length>0&&!/[\u0000\ud800-\udfff]/u.test(x)&&encoder.encode(x).length<=63
const workspaceName=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const isLink=x=>x==='DATA'||x==='OBJECT'
const denied=reason=>({scope:null,reason})

export function materialEmptyAddEligibility(state){
  if(!state)return denied('尚未读取原生材质槽。')
  if(state.display!=='object')return denied('请切换到物体模式再添加空材质槽。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!nativeName(state.object)||
    !workspaceName(state.workspace)||!count(state.faceCount)||state.faceCount>faceLimit)
    return denied(state.disabledReason||'当前对象不可添加空材质槽。')
  if(state.emptyAddBlock!==null)return denied(
    typeof state.emptyAddBlock==='string'&&state.emptyAddBlock.trim()?state.emptyAddBlock:'尚未确认 Blender 可添加空材质槽。')
  const table=readMaterialSlots(state.info)
  if(table.block)return denied(table.block)
  const slotCount=table.slots.length,index=table.activeIndex
  if(slotCount>=MATERIAL_SLOT_UI_LIMIT)return denied('这个对象的材质槽数量已达上限。')
  if((slotCount===0)!==(index===null))return denied('尚未确认 Blender 原有活动槽。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,
    faceCount:state.faceCount,slotCount,index,tableKey:JSON.stringify(table.slots),
    // The first slot follows native preferences. Never guess first DATA/OBJECT.
    fromLink:index===null?null:table.slots[index].link,
  })}
}
const fields=['epoch','revision','object','workspace','faceCount','slotCount','index','tableKey','fromLink']
function validScope(s){
  return !!s&&nativeName(s.object)&&workspaceName(s.workspace)&&count(s.epoch)&&count(s.revision)&&
    count(s.faceCount)&&s.faceCount<=faceLimit&&count(s.slotCount)&&s.slotCount<MATERIAL_SLOT_UI_LIMIT&&
    typeof s.tableKey==='string'&&(s.slotCount===0?s.index===null&&s.fromLink===null:
      count(s.index)&&s.index<s.slotCount&&isLink(s.fromLink))
}
const sameScope=(a,b)=>validScope(a)&&validScope(b)&&fields.every(k=>a[k]===b[k])

export function materialEmptyAddControlBlock(eligible,table,pending=false){
  if(pending)return '正在等待 Blender 读回新空材质槽。'
  const scope=eligible?.scope
  if(!validScope(scope))return eligible?.reason||'当前对象不可添加空材质槽。'
  if(!table||table.block||scope.index!==table.activeIndex||scope.slotCount!==table.slots.length||
      scope.tableKey!==JSON.stringify(table.slots))return '原生材质槽已经变化，请重新确认活动槽。'
  return null
}

export function captureMaterialEmptyAdd(eligible,table,pending=false){
  return materialEmptyAddControlBlock(eligible,table,pending)===null?eligible.scope:null
}
export function materialEmptyAddCommand(captured,state){
  const live=materialEmptyAddEligibility(state).scope
  if(!sameScope(captured,live))return null
  return {op:'material_slot_add_empty',object:live.object,revision:live.revision,data:{
    fromCount:live.slotCount,fromIndex:live.index,
  }}
}

/** Verify native full prefix + empty tail; never add an optimistic row. */
export function matchesMaterialEmptyAddReceipt(reply,captured){
  if(!validScope(captured)||reply?.mesh?.name!==captured.object||reply.revision!==captured.revision+1||
      reply.mesh.count?.[2]!==captured.faceCount)return false
  const table=readMaterialSlots(reply.mesh.materialSlotInfo),r=reply.materialSlotEmptyAdd
  const index=captured.slotCount
  if(table.block||table.slots.length!==index+1||table.activeIndex!==index||
      !r||r.index!==index||r.count!==index+1||!isLink(r.link)||
      captured.fromLink!==null&&r.link!==captured.fromLink)return false
  const tail=table.slots[index]
  return tail.index===index&&tail.link===r.link&&tail.material===null&&tail.dataMaterialName===null&&
    JSON.stringify(table.slots.slice(0,index))===captured.tableKey
}
