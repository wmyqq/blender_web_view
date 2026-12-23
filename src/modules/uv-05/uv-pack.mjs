// UV-05: validate user input for the Blender 4.3.2-tested fixed pack contract.
// No geometry solve or browser-side pack implementation.
export const UV_PACK_OPTIONS=Object.freeze({min:.001,max:.05,defaultMargin:.01,marginMethod:'FRACTION',
  destination:'UNIT_TILE',shapeMethod:'AABB',rotateMethod:'CARDINAL',scale:true,mergeOverlap:false,pinPolicy:'REJECT_PINNED'})
const encoder=new TextEncoder()
const exactMap=name=>typeof name==='string'&&name.length>0&&!/[\u0000\ud800-\udfff]/u.test(name)&&encoder.encode(name).length<=63
const indexed=value=>Number.isSafeInteger(value)&&value>=0
const block=reason=>({reason,scope:null})

export function uvPackEligibility(state){
  if(!state?.enabled||!indexed(state.epoch)||!indexed(state.revision)||typeof state.object!=='string'||!state.object||
      state.object.length>256||state.object.includes('\0'))return block('当前状态不能打包原生活动 UV 图层。')
  if(state.packBlock!==null)return block(state.packBlock??'尚未取得打包活动 UV 的权限。')
  if(!Array.isArray(state.maps)||state.maps.length>64||state.maps.some(name=>!exactMap(name))||new Set(state.maps).size!==state.maps.length||
      !exactMap(state.active)||!state.maps.includes(state.active))return block('当前网格没有可确认的原生活动 UV 图层。')
  if(!indexed(state.faceCount)||state.faceCount<1||!indexed(state.loopCount)||state.loopCount<state.faceCount*3){
    return block('当前网格没有可打包的完整面角点数据。')
  }
  if(['v','e','f'].some(mode=>state.hidden?.[mode]?.length>0)){
    return block('整图打包需要完整网格，请先显示全部网格元素。')
  }
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==state.active){
    return block('只能打包原生活动 UV 图层。请查看活动图层，或关闭查看器后再操作。')
  }
  return {reason:null,scope:Object.freeze({epoch:state.epoch,revision:state.revision,object:state.object,
    uvMap:state.active,maps:Object.freeze([...state.maps]),viewerOpen:state.viewerOpen,
    viewedMap:state.viewerOpen?state.viewedMap:null,faceCount:state.faceCount,loopCount:state.loopCount})}
}

const scopeKeys=['epoch','revision','object','uvMap','viewerOpen','viewedMap','faceCount','loopCount']
export function sameUvPackScope(captured,current){
  return !!captured&&!!current&&scopeKeys.every(key=>captured[key]===current[key])&&Array.isArray(captured.maps)&&
    Array.isArray(current.maps)&&captured.maps.length===current.maps.length&&captured.maps.every((name,i)=>name===current.maps[i])
}

export function uvPackMargin(value,limits){
  const {min,max}=limits??{}
  if(!Number.isFinite(min)||!Number.isFinite(max)||min<0||max<min||!Number.isFinite(value)||value<min||value>max){
    return null
  }
  return value===0?0:value
}

// Controlled text draft, so click-to-confirm never uses the previously committed numeric model.
export function parseUvPackMargin(text,limits){
  const {min,max}=limits??{}
  if(!Number.isFinite(min)||!Number.isFinite(max)||min<0||max<min){
    return {margin:null,error:'尚未取得图层打包的边距范围。'}
  }
  const input=typeof text==='string'?text.trim():''
  if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(input)){
    return {margin:null,error:'请输入有限的数字边距。'}
  }
  const margin=uvPackMargin(Number(input),limits)
  return {margin,error:margin===null?`边距必须在 ${min} 和 ${max} 之间。`:null}
}

// Native fixed options and safety checks are deliberately not frontend overrides.
export function uvPackCommand(draft,currentState,marginLimits){
  if(!draft?.scope||draft.invalidated)return null
  const current=uvPackEligibility(currentState).scope
  if(!sameUvPackScope(draft.scope,current))return null
  const margin=uvPackMargin(draft.margin,marginLimits)
  return margin===null?null:{op:'uv_pack',object:current.object,data:{uvMap:current.uvMap,margin}}
}
