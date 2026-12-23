/** MAT-10: fingerprint one precisely identified, native-approved unused slot. */
export const MATERIAL_REMOVE_SLOT_LIMIT=128
export const MATERIAL_REMOVE_FACE_LIMIT=30_000
const encoder=new TextEncoder()
const count=x=>Number.isSafeInteger(x)&&x>=0
const nativeName=x=>typeof x==='string'&&x.length>0&&!/[\u0000\ud800-\udfff]/u.test(x)&&encoder.encode(x).length<=63
const workspaceName=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!x.includes('\0')
const denied=reason=>({scope:null,reason})

export function materialRemoveEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return denied('尚未读取原生材质槽。')
  if(state.display!=='object')return denied('请切换到物体模式再移除材质槽。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!nativeName(state.object)||
    !workspaceName(state.workspace)||!count(state.faceCount)||state.faceCount>MATERIAL_REMOVE_FACE_LIMIT)
    return denied(state.disabledReason||'当前对象不可移除材质槽。')
  if(state.removeBlock!==null)return denied(
    typeof state.removeBlock==='string'&&state.removeBlock?state.removeBlock:'尚未确认活动槽未被原始面引用。')
  const table=readMaterialSlots(state.info)
  if(table.block)return denied(table.block)
  const slotCount=table.slots.length,index=table.activeIndex
  if(!slotCount||slotCount>MATERIAL_REMOVE_SLOT_LIMIT||!count(index)||index>=slotCount)
    return denied('当前没有可确认的原生活动材质槽。')
  if(slotCount===1&&state.faceCount>0)
    return denied('对象仍有原始面，不能移除最后一个材质槽。')
  const slot=table.slots[index]
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,
    faceCount:state.faceCount,slotCount,index,tableKey:JSON.stringify(table.slots),
    link:slot.link,materialName:slot.material?.name??null,dataMaterialName:slot.dataMaterialName,
    higherCount:slotCount-index-1,
  })}
}

const fields=['epoch','revision','object','workspace','faceCount','slotCount','index',
  'tableKey','link','materialName','dataMaterialName','higherCount']
export function sameMaterialRemoveScope(a,b){
  return validMaterialRemoveSession(a)&&validMaterialRemoveSession(b)&&fields.every(k=>a[k]===b[k])
}

export function materialRemoveCommand(captured,state,readMaterialSlots,invalidated=false){
  if(invalidated)return null
  const live=materialRemoveEligibility(state,readMaterialSlots).scope
  if(!sameMaterialRemoveScope(captured,live))return null
  return {op:'material_slot_remove',object:live.object,revision:live.revision,data:{index:live.index,fromCount:live.slotCount}}
}

export function validMaterialRemoveSession(session){
  return !!session&&nativeName(session.object)&&workspaceName(session.workspace)&&
    count(session.epoch)&&count(session.revision)&&count(session.faceCount)&&session.faceCount<=MATERIAL_REMOVE_FACE_LIMIT&&
    count(session.slotCount)&&session.slotCount>0&&session.slotCount<=MATERIAL_REMOVE_SLOT_LIMIT&&
    !(session.slotCount===1&&session.faceCount>0)&&
    count(session.index)&&session.index<session.slotCount&&session.higherCount===session.slotCount-session.index-1&&
    typeof session.tableKey==='string'&&(session.link==='DATA'||session.link==='OBJECT')&&
    (session.materialName===null||nativeName(session.materialName))&&
    (session.dataMaterialName===null||nativeName(session.dataMaterialName))&&
    (session.link!=='DATA'||session.materialName===session.dataMaterialName)
}

/** Validate authoritative worker readback; never infer remaining slots optimistically. */
export function matchesMaterialRemoveReceipt(reply,captured,readMaterialSlots){
  if(!validMaterialRemoveSession(captured)||typeof readMaterialSlots!=='function'||
      reply?.mesh?.name!==captured.object||reply.revision!==captured.revision+1||
      reply.mesh.count?.[2]!==captured.faceCount)return false
  const table=readMaterialSlots(reply.mesh.materialSlotInfo),receipt=reply.materialSlotRemove
  if(table.block||!receipt||receipt.index!==captured.index||receipt.remainingCount!==captured.slotCount-1||
      receipt.activeIndex!==table.activeIndex||table.slots.length!==receipt.remainingCount||
      !count(receipt.remappedFaces)||receipt.remappedFaces>captured.faceCount||
      (receipt.remainingCount>0?table.activeIndex===null:table.activeIndex!==null))return false
  let old
  try{old=JSON.parse(captured.tableKey)}catch{return false}
  if(!Array.isArray(old)||old.length!==captured.slotCount)return false
  const remaining=old.filter((_,i)=>i!==captured.index).map((row,i)=>({...row,index:i}))
  return JSON.stringify(remaining)===JSON.stringify(table.slots)
}
