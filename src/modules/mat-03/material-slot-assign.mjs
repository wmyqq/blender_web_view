export const MATERIAL_ASSIGN_MAX_FACES=2_000
const index=value=>Number.isSafeInteger(value)&&value>=0
const hasName=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!value.includes('\0')
const block=reason=>({scope:null,reason})
const slotKey=slot=>JSON.stringify([slot.index,slot.link,slot.material?.name??null,slot.material?.origin??null,slot.dataMaterialName])

const edgeKey=(a,b)=>index(a)&&index(b)&&a!==b?(a<b?a+':'+b:b+':'+a):null

// Polygon vertex pairs identify a loop edge only when that pair has one
// original edge. Blender verifies the exact loop.edge_index for ambiguous data.
function inspectHiddenEdges(hiddenIds,edges,boundaryKeys){
  if(!hiddenIds.length)return {conflict:false,deferred:false}
  if(!Array.isArray(edges))return {conflict:false,deferred:true}
  const targets=new Map()
  let deferred=false
  for(const id of hiddenIds){
    const edge=index(id)?edges[id]:null
    const key=Array.isArray(edge)&&edge.length===2?edgeKey(edge[0],edge[1]):null
    if(key===null){deferred=true;continue}
    if(boundaryKeys.has(key))targets.set(key,0)
  }
  if(!targets.size)return {conflict:false,deferred}
  for(const edge of edges){
    const key=Array.isArray(edge)&&edge.length===2?edgeKey(edge[0],edge[1]):null
    if(key===null){deferred=true;continue}
    if(targets.has(key))targets.set(key,targets.get(key)+1)
  }
  if(!deferred&&[...targets.values()].some(n=>n===1))return {conflict:true,deferred:false}
  return {conflict:false,deferred:true}
}

export function materialAssignEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return block('尚未读取材质槽。')
  if(state.display!=='edit'||state.mode!=='f')return block('请切换到编辑模式的面选择。')
  if(state.enabled!==true||!index(state.epoch)||!index(state.revision)||!hasName(state.object))
    return block(state.disabledReason||'当前网格不能分配面材质。')
  if(state.assignBlock!==null)
    return block(typeof state.assignBlock==='string'&&state.assignBlock?state.assignBlock:'尚未取得分配材质的权限。')
  const materialSlots=readMaterialSlots(state.info)
  if(materialSlots.block)return block(materialSlots.block)
  const slot=materialSlots.activeIndex===null?null:materialSlots.slots[materialSlots.activeIndex]
  if(!slot)return block('当前没有可读的原生活动材质槽。')
  if(!Array.isArray(state.faces)||!Array.isArray(state.selectedIds)||!state.selectedIds.length)
    return block('请先选择要分配材质的原始面。')
  if(state.selectedIds.length>MATERIAL_ASSIGN_MAX_FACES)
    return block('选区超过单次材质分配面数上限：'+MATERIAL_ASSIGN_MAX_FACES+'。')
  if(['v','e','f'].some(key=>!Array.isArray(state.hidden?.[key])))return block('尚未取得原始网格的可见范围。')
  const hiddenFaces=new Set(state.hidden.f),hiddenPoints=new Set(state.hidden.v),seen=new Set()
  const checkEdges=state.hidden.e.length>0
  const boundaryKeys=new Set()
  for(const id of state.selectedIds){
    const face=index(id)?state.faces[id]:null
    if(!Array.isArray(face)||face.length<3||hiddenFaces.has(id)||seen.has(id))
      return block('选区含隐藏、重复或无效的原始面；本次不会忽略其中任何一面。')
    seen.add(id)
    for(let i=0;i<face.length;i++){
      const v=face[i]
      if(!index(v))return block('选区包含无效的原始面角，未提交。')
      if(hiddenPoints.has(v))return block('所选面关联隐藏点，不能分配材质。')
      if(checkEdges){
        const key=edgeKey(v,face[(i+1)%face.length])
        if(key!==null)boundaryKeys.add(key)
      }
    }
  }
  const checked=inspectHiddenEdges(state.hidden.e,state.edges,boundaryKeys)
  if(checked.conflict)return block('所选面关联隐藏边，不能分配材质。')
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,index:slot.index,
    materialName:slot.material?.name??null,slotSignature:slotKey(slot),edgeCheckDeferred:checked.deferred,ids:Object.freeze([...state.selectedIds]),
  })}
}

const fields=['epoch','revision','object','index','materialName','slotSignature','edgeCheckDeferred']
export function sameMaterialAssignScope(capture,live){
  return !!capture&&!!live&&fields.every(key=>capture[key]===live[key])&&
    Array.isArray(capture.ids)&&Array.isArray(live.ids)&&capture.ids.length===live.ids.length&&
    capture.ids.every((id,i)=>id===live.ids[i])
}

export function materialAssignCommand(capture,state,readMaterialSlots){
  const live=materialAssignEligibility(state,readMaterialSlots).scope
  if(!sameMaterialAssignScope(capture,live))return null
  return {op:'material_slot_assign',object:live.object,revision:live.revision,data:{mode:'f',index:live.index,ids:[...live.ids]}}
}
