export const UV_PIN_MAX_FACES=2_000
export const UV_PIN_MAX_LOOPS=12_000
const encoder=new TextEncoder()
const validIndex=(value)=>Number.isSafeInteger(value)&&value>=0
const validName=(value,limit)=>typeof value==='string'&&value.length>0&&
  !/[\u0000\ud800-\udfff]/u.test(value)&&encoder.encode(value).length<=limit
const fail=(reason)=>({scope:null,reason})

export function uvPinEligibility(state){
  if(state?.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(state.enabled!==true||!validIndex(state.epoch)||!validIndex(state.revision)||!validIndex(state.intent)||
      !validName(state.object,256))return fail('当前状态不能写入 UV 固定点。')
  if(state.pinBlock!==null)return fail(
    typeof state.pinBlock==='string'&&state.pinBlock?state.pinBlock:'尚未取得 UV 固定点写入权限。')
  const uvMap=state.uvInfo?.active
  if(state.uvInfo?.block!==null||!validName(uvMap,63)||!Array.isArray(state.uvInfo.maps)||
      !state.uvInfo.maps.includes(uvMap))return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||(state.viewerOpen&&state.viewedMap!==uvMap))
    return fail('只能编辑原生活动 UV 图层。请切回该层，或关闭查看器后从 3D 视口操作。')
  if(!Array.isArray(state.faces)||!Array.isArray(state.ids)||!state.ids.length)
    return fail('请先在 3D 视口选择要处理的面。')
  if(state.ids.length>UV_PIN_MAX_FACES)return fail('选区面数超过单次上限：'+UV_PIN_MAX_FACES+'。')
  if(['v','e','f'].some(key=>!Array.isArray(state.hidden?.[key])))
    return fail('尚未取得原始网格的可见性。')
  if(['v','e','f'].some(key=>state.hidden[key].length))
    return fail('此版本不支持含隐藏元素的网格，请先显示所有网格元素。')
  const seen=new Set()
  let loopCount=0
  for(const id of state.ids){
    if(!validIndex(id)||id>=state.faces.length||!Array.isArray(state.faces[id])||state.faces[id].length<3||seen.has(id))
      return fail('选区含重复或无效的原始面，请重新选择；本次不会忽略其中任何一面。')
    seen.add(id)
    loopCount+=state.faces[id].length
    if(loopCount>UV_PIN_MAX_LOOPS)return fail('选区 UV 角点数超过单次上限：'+UV_PIN_MAX_LOOPS+'。')
  }
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,intent:state.intent,
    object:state.object,uvMap,viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,
    ids:Object.freeze([...state.ids]),loopCount})}
}

const scopeFields=['epoch','revision','intent','object','uvMap','viewerOpen','viewedMap','loopCount']
export function sameUvPinScope(before,current){
  return !!before&&!!current&&scopeFields.every(key=>before[key]===current[key])&&
    Array.isArray(before.ids)&&Array.isArray(current.ids)&&before.ids.length===current.ids.length&&
    before.ids.every((id,index)=>id===current.ids[index])
}

export function captureUvPinSession(state,pin){
  if(typeof pin!=='boolean')return null
  const scope=uvPinEligibility(state).scope
  return scope?Object.freeze({scope,pin}):null
}

export function uvPinCommand(session,state,invalidated=false){
  if(invalidated||typeof session?.pin!=='boolean')return null
  const current=uvPinEligibility(state).scope
  if(!sameUvPinScope(session.scope,current))return null
  return {op:'uv_pin',object:current.object,revision:current.revision,
    data:{uvMap:current.uvMap,ids:[...current.ids],pin:session.pin}}
}
