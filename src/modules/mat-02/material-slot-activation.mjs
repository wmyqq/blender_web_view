const count=value=>Number.isSafeInteger(value)&&value>=0
const name=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!value.includes('\0')
const deny=reason=>({scope:null,reason})
const signature=slot=>JSON.stringify([slot.index,slot.link,slot.material?.name??null,
  slot.material?.origin??null,slot.dataMaterialName])

// readMaterialSlots is injected so the App and the panel share MAT01's typed
// acceptance policy without importing each other's component state.
export function materialSlotActivationEligibility(state,readMaterialSlots){
  if(!state||typeof readMaterialSlots!=='function')return deny('尚未读取原生材质槽。')
  const info=readMaterialSlots(state.info)
  if(info.block)return deny(info.block)
  if(!info.slots.length)return deny('当前对象没有已有材质槽。')
  if(state.display!=='object'&&state.display!=='edit')return deny('当前模式不可设置活动材质槽。')
  const geometryMode=state.display, domain=geometryMode==='edit'?state.domain:null
  if(geometryMode==='edit'&&!['v','e','f'].includes(domain))return deny('尚未确认编辑选择域。')
  if(geometryMode==='edit'&&state.interactionBlocked)return deny('请先确认或取消当前编辑操作。')
  if(geometryMode==='edit'&&state.editEnabled!==true)return deny('编辑模式只允许对独立、可写的网格设置活动材质槽。')
  if(state.enabled!==true||!count(state.epoch)||!count(state.revision)||!name(state.object))
    return deny(state.disabledReason||'仅可为单个可写的活动网格设置材质槽。')
  if(state.activateBlock!==null)
    return deny(typeof state.activateBlock==='string'&&state.activateBlock?state.activateBlock:'尚未取得设置活动材质槽的权限。')
  if(info.activeIndex===null)return deny('无法确认 Blender 当前的活动材质槽。')
  if(info.slots.length<2)return deny('只有一个材质槽，已经是原生活动槽。')
  const signatures=Object.freeze(info.slots.map(signature))
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,fromIndex:info.activeIndex,geometryMode,domain,
    signatures,
  })}
}

export function captureMaterialSlotActivation(scope,index){
  if(!scope||!count(index)||index===scope.fromIndex||!Array.isArray(scope.signatures)||
      typeof scope.signatures[index]!=='string'||typeof scope.signatures[scope.fromIndex]!=='string')return null
  return Object.freeze({
    epoch:scope.epoch,revision:scope.revision,object:scope.object,geometryMode:scope.geometryMode,domain:scope.domain,
    index,fromIndex:scope.fromIndex,sourceSignature:scope.signatures[scope.fromIndex],targetSignature:scope.signatures[index],
  })
}

export function materialSlotActivationCommand(captured,state,readMaterialSlots){
  if(!captured)return null
  const live=captureMaterialSlotActivation(materialSlotActivationEligibility(state,readMaterialSlots).scope,captured.index)
  const fields=['epoch','revision','object','index','fromIndex','sourceSignature','targetSignature','geometryMode','domain']
  if(!live||!fields.every(key=>captured[key]===live[key]))return null
  return {op:'material_slot_activate',object:live.object,revision:live.revision,data:{index:live.index,fromIndex:live.fromIndex}}
}
