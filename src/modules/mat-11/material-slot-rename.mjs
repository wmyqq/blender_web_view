/** MAT-11: exact native local Material ID title, not a mesh or slot rename. */
export const MATERIAL_NAME_LIMIT_BYTES=63
const encoder=new TextEncoder()
const validUnicode=s=>typeof s==='string'&&!/[\u0000\ud800-\udfff]/u.test(s)
const oldNativeName=s=>validUnicode(s)&&s.length>0&&s.length<=MATERIAL_NAME_LIMIT_BYTES&&
  encoder.encode(s).length<=MATERIAL_NAME_LIMIT_BYTES
const noNewControls=/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u
const count=x=>Number.isSafeInteger(x)&&x>=0
const workspaceName=x=>validUnicode(x)&&x.length>0&&x.length<=256
const fail=reason=>({scope:null,reason})

export function materialRenameEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return fail('尚未读取原生材质槽。')
  if(state.display!=='object')return fail('请切换到物体模式再重命名材质。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!oldNativeName(state.object)||
      !workspaceName(state.workspace)||!count(state.faceCount))
    return fail(state.disabledReason||'当前对象不能重命名材质。')
  if(state.renameBlock!==null)return fail(typeof state.renameBlock==='string'&&state.renameBlock?
    state.renameBlock:'尚未确认活动材质为本项目本地独占标准材质。')
  const table=readMaterialSlots(state.info)
  if(table.block)return fail(table.block)
  const idx=table.activeIndex,slot=idx===null?null:table.slots[idx]
  if(!slot?.material||slot.link!=='DATA'||slot.material.origin!=='LOCAL'||slot.material.useNodes!==true||
    slot.dataMaterialName!==slot.material.name)
    return fail('当前活动槽不是有效的本地网格材质。')
  const name=slot.material.name
  if(!oldNativeName(name)||name.startsWith('.'))return fail('此原生材质名称不可重命名。')
  const others=new Set()
  for(const s of table.slots)if(s.index!==idx){
    if(s.material)others.add(s.material.name)
    if(s.dataMaterialName!==null)others.add(s.dataMaterialName)
  }
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,workspace:state.workspace,
    faceCount:state.faceCount,slotCount:table.slots.length,index:idx,fromName:name,
    tableKey:JSON.stringify(table.slots),knownOtherNames:Object.freeze([...others]),
  })}
}

export function validMaterialRenameSession(s){
  return !!s&&oldNativeName(s.object)&&workspaceName(s.workspace)&&count(s.epoch)&&count(s.revision)&&
    count(s.faceCount)&&count(s.slotCount)&&s.slotCount>0&&s.slotCount<=128&&
    count(s.index)&&s.index<s.slotCount&&oldNativeName(s.fromName)&&!s.fromName.startsWith('.')&&
    typeof s.tableKey==='string'&&Array.isArray(s.knownOtherNames)
}
const fields=['epoch','revision','object','workspace','faceCount','slotCount','index','fromName','tableKey']
export function sameMaterialRenameScope(a,b){
  return validMaterialRenameSession(a)&&validMaterialRenameSession(b)&&fields.every(k=>a[k]===b[k])
}

// Keep the literal entered string; do not trim, truncate, normalize or append a suffix.
export function validateMaterialRenameName(raw,session){
  const invalid=(error,bytes=null)=>({name:null,error,bytes,unchanged:false})
  if(!validMaterialRenameSession(session))return invalid('尚未确认原生材质。')
  if(typeof raw!=='string')return invalid('请输入新的材质名称。')
  if(raw.length>4096)return invalid('名称超过 63 个 UTF-8 字节。')
  const bytes=encoder.encode(raw).length
  if(raw===session.fromName)return {name:null,error:null,bytes,unchanged:true}
  if(!raw.length)return invalid('请输入新的材质名称。',bytes)
  if(noNewControls.test(raw))return invalid('名称不能含换行、控制字符或不完整的 Unicode。',bytes)
  if(raw!==raw.trim())return invalid('名称开头和结尾不能有空白；不会自动删除空白。',bytes)
  if(raw.startsWith('.'))return invalid('名称不能以英文句点开头。',bytes)
  if(bytes>MATERIAL_NAME_LIMIT_BYTES)return invalid('名称超过 63 个 UTF-8 字节。',bytes)
  if(session.knownOtherNames.includes(raw))return invalid('当前对象的其他材质槽已使用此名称。',bytes)
  return {name:raw,error:null,bytes,unchanged:false}
}

export function materialRenameCommand(draft,state,readMaterialSlots,invalidated=false){
  if(invalidated||!draft)return null
  const live=materialRenameEligibility(state,readMaterialSlots).scope
  if(!sameMaterialRenameScope(draft.scope,live))return null
  const result=validateMaterialRenameName(draft.newName,live)
  if(result.name===null)return null
  return {op:'material_slot_rename',object:live.object,revision:live.revision,
    data:{index:live.index,fromName:live.fromName,newName:result.name}}
}

export function matchesMaterialRenameReceipt(reply,captured,newName,readMaterialSlots){
  if(!validMaterialRenameSession(captured)||typeof readMaterialSlots!=='function'||
    validateMaterialRenameName(newName,captured).name!==newName||
    reply?.mesh?.name!==captured.object||reply.revision!==captured.revision+1||
    reply.mesh.count?.[2]!==captured.faceCount)return false
  const table=readMaterialSlots(reply.mesh.materialSlotInfo),receipt=reply.materialSlotRename
  if(table.block||!receipt||receipt.index!==captured.index||receipt.fromName!==captured.fromName||
    receipt.newName!==newName||table.activeIndex!==captured.index||table.slots.length!==captured.slotCount)return false
  let before
  try{before=JSON.parse(captured.tableKey)}catch{return false}
  const old=before?.[captured.index]
  if(!Array.isArray(before)||before.length!==captured.slotCount||old?.material?.name!==captured.fromName||
    old.dataMaterialName!==captured.fromName||old.link!=='DATA')return false
  const after=before.map((s,i)=>i===captured.index?
    {...s,material:{...s.material,name:newName},dataMaterialName:newName}:s)
  return JSON.stringify(after)===JSON.stringify(table.slots)
}
